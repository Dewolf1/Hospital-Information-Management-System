import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/rbac";

const createBedSchema = z.object({
  wardId: z.string().min(1, "Ward is required"),
  bedNumber: z.string().min(2, "Bed number is required"),
});

export async function GET(req: NextRequest) {
  const auth = await requireAuth(req);
  if (auth.error) return auth.error;

  const wards = await prisma.ward.findMany({
    orderBy: { dailyRate: "asc" },
    include: {
      beds: {
        orderBy: { bedNumber: "asc" },
        include: {
          admissions: {
            where: { status: "ADMITTED" },
            take: 1,
            include: {
              patient: { select: { id: true, uhid: true, fullName: true } },
            },
          },
        },
      },
    },
  });

  return NextResponse.json({ wards });
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth(req, ["ADMIN"]);
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const parsed = createBedSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid bed data" },
        { status: 400 }
      );
    }

    const exists = await prisma.bed.findUnique({
      where: { bedNumber: parsed.data.bedNumber.trim().toUpperCase() },
    });
    if (exists) {
      return NextResponse.json(
        { error: "Bed number already exists" },
        { status: 409 }
      );
    }

    const bed = await prisma.bed.create({
      data: {
        wardId: parsed.data.wardId,
        bedNumber: parsed.data.bedNumber.trim().toUpperCase(),
        status: "AVAILABLE",
      },
    });

    return NextResponse.json({ bed }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to create bed" },
      { status: 500 }
    );
  }
}

