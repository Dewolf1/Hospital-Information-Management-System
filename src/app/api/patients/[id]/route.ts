import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/rbac";

const updatePatientSchema = z.object({
  fullName: z.string().min(2).optional(),
  age: z.coerce.number().int().min(0).max(130).optional(),
  dob: z.string().optional().nullable(),
  gender: z.enum(["Male", "Female", "Other"]).optional(),
  phone: z.string().min(7).optional(),
  email: z.string().email().optional().or(z.literal("")).nullable(),
  address: z.string().min(3).optional(),
  bloodGroup: z.string().optional().nullable(),
  emergencyContactName: z.string().min(2).optional(),
  emergencyContactPhone: z.string().min(7).optional(),
});

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(req);
  if (auth.error) return auth.error;

  const { id } = await params;
  const patient = await prisma.patient.findUnique({
    where: { id },
    include: {
      appointments: {
        orderBy: { dateTime: "desc" },
        include: {
          doctor: { select: { id: true, name: true, department: true } },
          consultation: true,
        },
      },
      admissions: {
        orderBy: { admissionAt: "desc" },
        include: {
          doctor: { select: { id: true, name: true, department: true } },
          bed: { include: { ward: true } },
          discharge: true,
        },
      },
      bills: {
        orderBy: { createdAt: "desc" },
        include: {
          items: true,
          payments: true,
        },
      },
      discharges: {
        orderBy: { dischargeAt: "desc" },
      },
    },
  });

  if (!patient) {
    return NextResponse.json({ error: "Patient not found" }, { status: 404 });
  }

  return NextResponse.json({ patient });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(req, ["ADMIN", "RECEPTION"]);
  if (auth.error) return auth.error;

  const { id } = await params;
  try {
    const body = await req.json();
    const parsed = updatePatientSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid patient update" },
        { status: 400 }
      );
    }

    const existing = await prisma.patient.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Patient not found" }, { status: 404 });
    }

    const patient = await prisma.patient.update({
      where: { id },
      data: {
        ...parsed.data,
        email: parsed.data.email === "" ? null : parsed.data.email,
      },
    });

    return NextResponse.json({ patient });
  } catch {
    return NextResponse.json(
      { error: "Failed to update patient" },
      { status: 500 }
    );
  }
}

