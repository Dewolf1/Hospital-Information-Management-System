import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/rbac";

const updateDoctorSchema = z.object({
  name: z.string().min(2).optional(),
  department: z.string().min(2).optional(),
  speciality: z.string().min(2).optional(),
  phone: z.string().min(7).optional(),
  consultationFee: z.coerce.number().min(0).optional(),
  availability: z.string().min(3).optional(),
  active: z.boolean().optional(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(req, ["ADMIN"]);
  if (auth.error) return auth.error;

  const { id } = await params;
  try {
    const body = await req.json();
    const parsed = updateDoctorSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid update" },
        { status: 400 }
      );
    }

    const doctor = await prisma.doctor.update({
      where: { id },
      data: parsed.data,
    });

    return NextResponse.json({ doctor });
  } catch {
    return NextResponse.json(
      { error: "Failed to update doctor" },
      { status: 500 }
    );
  }
}

