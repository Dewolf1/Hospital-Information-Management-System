import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/rbac";

const patientSchema = z.object({
  fullName: z.string().min(2, "Full name must be at least 2 characters"),
  age: z.coerce.number().int().min(0).max(130),
  dob: z.string().optional().nullable(),
  gender: z.enum(["Male", "Female", "Other"]),
  phone: z.string().min(7, "Valid phone number is required"),
  email: z.string().email().optional().or(z.literal("")).nullable(),
  address: z.string().min(3, "Address is required"),
  bloodGroup: z.string().optional().nullable(),
  emergencyContactName: z.string().min(2, "Emergency contact name is required"),
  emergencyContactPhone: z.string().min(7, "Emergency contact phone is required"),
});

async function generateUhid(): Promise<string> {
  const year = new Date().getFullYear();
  const count = await prisma.patient.count();
  let seq = count + 1;
  while (true) {
    const candidate = `HIMS-${year}-${String(seq).padStart(4, "0")}`;
    const exists = await prisma.patient.findUnique({
      where: { uhid: candidate },
      select: { id: true },
    });
    if (!exists) return candidate;
    seq += 1;
  }
}

export async function GET(req: NextRequest) {
  const auth = await requireAuth(req);
  if (auth.error) return auth.error;

  const q = req.nextUrl.searchParams.get("q")?.trim() || "";

  const patients = await prisma.patient.findMany({
    where: q
      ? {
          OR: [
            { fullName: { contains: q } },
            { uhid: { contains: q } },
            { phone: { contains: q } },
          ],
        }
      : undefined,
    orderBy: { createdAt: "desc" },
    include: {
      _count: {
        select: {
          appointments: true,
          admissions: true,
          bills: true,
        },
      },
    },
  });

  return NextResponse.json({ patients });
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth(req, ["ADMIN", "RECEPTION"]);
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const parsed = patientSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid patient data" },
        { status: 400 }
      );
    }

    const uhid = await generateUhid();
    const patient = await prisma.patient.create({
      data: {
        uhid,
        fullName: parsed.data.fullName.trim(),
        age: parsed.data.age,
        dob: parsed.data.dob || null,
        gender: parsed.data.gender,
        phone: parsed.data.phone.trim(),
        email: parsed.data.email || null,
        address: parsed.data.address.trim(),
        bloodGroup: parsed.data.bloodGroup || null,
        emergencyContactName: parsed.data.emergencyContactName.trim(),
        emergencyContactPhone: parsed.data.emergencyContactPhone.trim(),
      },
    });

    return NextResponse.json({ patient }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to register patient" },
      { status: 500 }
    );
  }
}

