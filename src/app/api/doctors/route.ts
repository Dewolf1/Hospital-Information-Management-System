import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/rbac";

const doctorSchema = z.object({
  name: z.string().min(2, "Doctor name is required"),
  department: z.string().min(2, "Department is required"),
  speciality: z.string().min(2, "Speciality is required"),
  phone: z.string().min(7, "Phone number is required"),
  consultationFee: z.coerce.number().min(0).default(500),
  availability: z.string().min(3, "Availability is required"),
});

export async function GET(req: NextRequest) {
  const auth = await requireAuth(req);
  if (auth.error) return auth.error;

  const doctors = await prisma.doctor.findMany({
    orderBy: { name: "asc" },
    include: {
      _count: {
        select: { appointments: true, admissions: true },
      },
    },
  });

  return NextResponse.json({ doctors });
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth(req, ["ADMIN"]);
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const parsed = doctorSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid doctor data" },
        { status: 400 }
      );
    }

    const doctor = await prisma.doctor.create({
      data: parsed.data,
    });

    return NextResponse.json({ doctor }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to create doctor" },
      { status: 500 }
    );
  }
}

