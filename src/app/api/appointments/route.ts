import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/rbac";
import { isPastDate } from "@/lib/utils";

const appointmentSchema = z.object({
  patientId: z.string().min(1, "Patient is required"),
  doctorId: z.string().min(1, "Doctor is required"),
  department: z.string().min(2, "Department is required"),
  date: z.string().min(8, "Date is required"), // YYYY-MM-DD
  slot: z.string().min(3, "Time slot is required"), // e.g. "10:00 AM"
  reason: z.string().min(2, "Reason for visit is required"),
});

function parseSlotDateTime(dateStr: string, slot: string): Date {
  const match = slot.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  const d = new Date(`${dateStr}T00:00:00`);
  if (match) {
    let hours = parseInt(match[1], 10);
    const minutes = parseInt(match[2], 10);
    const period = match[3].toUpperCase();
    if (period === "PM" && hours !== 12) hours += 12;
    if (period === "AM" && hours === 12) hours = 0;
    d.setHours(hours, minutes, 0, 0);
  }
  return d;
}

export async function GET(req: NextRequest) {
  const auth = await requireAuth(req);
  if (auth.error) return auth.error;

  const status = req.nextUrl.searchParams.get("status") || "";
  const doctorId = req.nextUrl.searchParams.get("doctorId") || "";
  const q = req.nextUrl.searchParams.get("q")?.trim() || "";

  const appointments = await prisma.appointment.findMany({
    where: {
      ...(status ? { status } : {}),
      ...(doctorId ? { doctorId } : {}),
      ...(q
        ? {
            OR: [
              { patient: { fullName: { contains: q } } },
              { patient: { uhid: { contains: q } } },
              { doctor: { name: { contains: q } } },
            ],
          }
        : {}),
    },
    orderBy: { dateTime: "desc" },
    include: {
      patient: { select: { id: true, uhid: true, fullName: true, phone: true, age: true, gender: true } },
      doctor: { select: { id: true, name: true, department: true, speciality: true, consultationFee: true } },
      consultation: { select: { id: true, diagnosis: true } },
    },
  });

  return NextResponse.json({ appointments });
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth(req, ["ADMIN", "RECEPTION"]);
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const parsed = appointmentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid appointment data" },
        { status: 400 }
      );
    }

    const { patientId, doctorId, department, date, slot, reason } = parsed.data;
    if (isPastDate(date)) {
      return NextResponse.json(
        { error: "Cannot book an appointment in the past. Please choose today or a future date." },
        { status: 400 }
      );
    }

    const dateTime = parseSlotDateTime(date, slot);
    if (Number.isNaN(dateTime.getTime())) {
      return NextResponse.json({ error: "Invalid date or slot" }, { status: 400 });
    }

    // Prevent duplicate booking for the same doctor and time slot (unless cancelled)
    const startOfDay = new Date(dateTime);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(dateTime);
    endOfDay.setHours(23, 59, 59, 999);

    const conflict = await prisma.appointment.findFirst({
      where: {
        doctorId,
        slot,
        dateTime: { gte: startOfDay, lte: endOfDay },
        status: { not: "CANCELLED" },
      },
    });

    if (conflict) {
      return NextResponse.json(
        {
          error: `Doctor already has an active appointment at ${slot} on ${date}. Please choose another slot.`,
        },
        { status: 409 }
      );
    }

    const appointment = await prisma.appointment.create({
      data: {
        patientId,
        doctorId,
        department,
        dateTime,
        slot,
        reason: reason.trim(),
        status: "BOOKED",
      },
      include: {
        patient: { select: { id: true, uhid: true, fullName: true } },
        doctor: { select: { id: true, name: true, department: true } },
      },
    });

    return NextResponse.json({ appointment }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to book appointment" },
      { status: 500 }
    );
  }
}

