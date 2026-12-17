import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/rbac";

const updateBedSchema = z.object({
  status: z.enum(["AVAILABLE", "CLEANING", "MAINTENANCE"]),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(req, ["ADMIN", "NURSE"]);
  if (auth.error) return auth.error;

  const { id } = await params;
  try {
    const body = await req.json();
    const parsed = updateBedSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid bed status. Cannot manually set OCCUPIED." },
        { status: 400 }
      );
    }

    const activeAdmission = await prisma.admission.findFirst({
      where: { bedId: id, status: "ADMITTED" },
    });
    if (activeAdmission) {
      return NextResponse.json(
        { error: "Cannot change status of a bed currently occupied by an inpatient." },
        { status: 409 }
      );
    }

    const bed = await prisma.bed.update({
      where: { id },
      data: { status: parsed.data.status },
    });

    return NextResponse.json({ bed });
  } catch {
    return NextResponse.json(
      { error: "Failed to update bed status" },
      { status: 500 }
    );
  }
}

