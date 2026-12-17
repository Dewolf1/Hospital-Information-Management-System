import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/rbac";

const dischargeSchema = z.object({
  admissionId: z.string().min(1, "Admission is required"),
  diagnosis: z.string().min(2, "Final diagnosis is required"),
  summary: z.string().min(5, "Discharge summary is required"),
  advice: z.string().min(2, "Discharge advice is required"),
  followUpDate: z.string().optional().nullable(),
  adminOverride: z.boolean().optional().default(false),
  overrideReason: z.string().optional().nullable(),
});

export async function GET(req: NextRequest) {
  const auth = await requireAuth(req);
  if (auth.error) return auth.error;

  const discharges = await prisma.discharge.findMany({
    orderBy: { dischargeAt: "desc" },
    include: {
      patient: { select: { id: true, uhid: true, fullName: true } },
      admission: {
        include: {
          doctor: { select: { name: true, department: true } },
          bed: { include: { ward: { select: { name: true } } } },
        },
      },
      overrideBy: { select: { name: true, role: true } },
    },
  });

  return NextResponse.json({ discharges });
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth(req, ["ADMIN", "DOCTOR", "NURSE", "BILLING"]);
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const parsed = dischargeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid discharge data" },
        { status: 400 }
      );
    }

    const {
      admissionId,
      diagnosis,
      summary,
      advice,
      followUpDate,
      adminOverride,
      overrideReason,
    } = parsed.data;

    const admission = await prisma.admission.findUnique({
      where: { id: admissionId },
      include: {
        bills: true,
        discharge: true,
        bed: true,
      },
    });

    if (!admission) {
      return NextResponse.json({ error: "Admission not found" }, { status: 404 });
    }
    if (admission.status === "DISCHARGED" || admission.discharge) {
      return NextResponse.json(
        { error: "Patient has already been discharged for this admission." },
        { status: 409 }
      );
    }

    // Check outstanding dues across bills linked to this admission (and any unpaid patient bills)
    const admissionBills = await prisma.bill.findMany({
      where: {
        OR: [{ admissionId }, { patientId: admission.patientId, admissionId: null }],
        paymentStatus: { in: ["UNPAID", "PARTIALLY_PAID"] },
      },
    });

    const outstandingBalance = admissionBills.reduce((sum, b) => sum + b.balance, 0);

    if (outstandingBalance > 0) {
      if (!adminOverride) {
        return NextResponse.json(
          {
            error: `Discharge blocked: Outstanding balance of ₹${outstandingBalance.toFixed(2)} must be settled before discharge.`,
            outstandingBalance,
            requiresOverride: true,
          },
          { status: 400 }
        );
      }

      if (auth.user.role !== "ADMIN") {
        return NextResponse.json(
          {
            error: "Only an authorised Admin can override discharge with pending dues.",
            outstandingBalance,
          },
          { status: 403 }
        );
      }

      if (!overrideReason || overrideReason.trim().length < 5) {
        return NextResponse.json(
          {
            error: "A documented override reason (min 5 characters) is required for Admin override.",
          },
          { status: 400 }
        );
      }
    }

    const isOverride = outstandingBalance > 0 && adminOverride;

    const discharge = await prisma.$transaction(async (tx) => {
      const created = await tx.discharge.create({
        data: {
          admissionId,
          patientId: admission.patientId,
          diagnosis: diagnosis.trim(),
          summary: summary.trim(),
          advice: advice.trim(),
          followUpDate: followUpDate || null,
          finalStatus: isOverride ? "ADMIN_OVERRIDE" : "COMPLETED",
          overrideReason: isOverride ? overrideReason!.trim() : null,
          overrideById: isOverride ? auth.user.id : null,
        },
        include: {
          patient: { select: { id: true, uhid: true, fullName: true } },
          admission: {
            include: {
              bed: { include: { ward: true } },
              doctor: { select: { name: true, department: true } },
            },
          },
        },
      });

      await tx.admission.update({
        where: { id: admissionId },
        data: { status: "DISCHARGED" },
      });

      await tx.bed.update({
        where: { id: admission.bedId },
        data: { status: "AVAILABLE" },
      });

      if (isOverride) {
        await tx.auditLog.create({
          data: {
            userId: auth.user.id,
            action: "DISCHARGE_OVERRIDE",
            entity: "Discharge",
            entityId: created.id,
            details: `Admin override discharge for admission ${admissionId} with pending dues ₹${outstandingBalance.toFixed(2)}. Reason: ${overrideReason!.trim()}`,
          },
        });
      }

      return created;
    });

    return NextResponse.json({ discharge }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to complete discharge" },
      { status: 500 }
    );
  }
}

