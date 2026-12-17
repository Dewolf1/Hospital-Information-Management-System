import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/rbac";

const admissionSchema = z.object({
  patientId: z.string().min(1, "Patient is required"),
  doctorId: z.string().min(1, "Attending doctor is required"),
  bedId: z.string().min(1, "Bed selection is required"),
  department: z.string().min(2, "Department is required"),
  reason: z.string().min(3, "Reason for admission is required"),
});

export async function GET(req: NextRequest) {
  const auth = await requireAuth(req);
  if (auth.error) return auth.error;

  const status = req.nextUrl.searchParams.get("status") || "";

  const admissions = await prisma.admission.findMany({
    where: status ? { status } : undefined,
    orderBy: { admissionAt: "desc" },
    include: {
      patient: { select: { id: true, uhid: true, fullName: true, age: true, gender: true, phone: true } },
      doctor: { select: { id: true, name: true, department: true } },
      bed: { include: { ward: true } },
      bills: {
        select: {
          id: true,
          billNumber: true,
          grandTotal: true,
          paidAmount: true,
          balance: true,
          paymentStatus: true,
        },
      },
      discharge: true,
    },
  });

  return NextResponse.json({ admissions });
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth(req, ["ADMIN", "RECEPTION", "DOCTOR", "NURSE"]);
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const parsed = admissionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid admission data" },
        { status: 400 }
      );
    }

    const { patientId, doctorId, bedId, department, reason } = parsed.data;

    const result = await prisma.$transaction(async (tx) => {
      // Check if patient already has an active admission
      const existingAdm = await tx.admission.findFirst({
        where: { patientId, status: "ADMITTED" },
      });
      if (existingAdm) {
        throw new Error("PATIENT_ALREADY_ADMITTED");
      }

      // Atomically verify & claim available bed
      const bed = await tx.bed.findUnique({ where: { id: bedId } });
      if (!bed) {
        throw new Error("BED_NOT_FOUND");
      }
      if (bed.status !== "AVAILABLE") {
        throw new Error(`BED_NOT_AVAILABLE:${bed.status}`);
      }

      const updatedBed = await tx.bed.updateMany({
        where: { id: bedId, status: "AVAILABLE" },
        data: { status: "OCCUPIED" },
      });
      if (updatedBed.count === 0) {
        throw new Error("BED_RACE_CONDITION");
      }

      const admission = await tx.admission.create({
        data: {
          patientId,
          doctorId,
          bedId,
          department: department.trim(),
          reason: reason.trim(),
          status: "ADMITTED",
        },
        include: {
          patient: { select: { id: true, uhid: true, fullName: true } },
          doctor: { select: { id: true, name: true, department: true } },
          bed: { include: { ward: true } },
        },
      });

      return admission;
    });

    return NextResponse.json({ admission: result }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "PATIENT_ALREADY_ADMITTED") {
      return NextResponse.json(
        { error: "Patient already has an active inpatient admission." },
        { status: 409 }
      );
    }
    if (msg === "BED_NOT_FOUND") {
      return NextResponse.json({ error: "Selected bed not found." }, { status: 404 });
    }
    if (msg.startsWith("BED_NOT_AVAILABLE") || msg === "BED_RACE_CONDITION") {
      return NextResponse.json(
        { error: "Selected bed is not available for allocation." },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: "Failed to admit patient" },
      { status: 500 }
    );
  }
}

