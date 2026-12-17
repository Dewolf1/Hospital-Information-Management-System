import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/rbac";

const prescriptionItemSchema = z.object({
  medicine: z.string().min(1),
  dosage: z.string().min(1),
  frequency: z.string().min(1),
  duration: z.string().min(1),
});

const consultationSchema = z.object({
  appointmentId: z.string().min(1, "Appointment is required"),
  symptoms: z.string().min(2, "Symptoms are required"),
  diagnosis: z.string().min(2, "Diagnosis is required"),
  notes: z.string().min(2, "Visit notes are required"),
  advice: z.string().default(""),
  prescription: z.array(prescriptionItemSchema).default([]),
});

export async function GET(req: NextRequest) {
  const auth = await requireAuth(req);
  if (auth.error) return auth.error;

  const consultations = await prisma.consultation.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      patient: { select: { id: true, uhid: true, fullName: true, age: true, gender: true } },
      doctor: { select: { id: true, name: true, department: true } },
      appointment: { select: { id: true, dateTime: true, slot: true, status: true } },
    },
  });

  return NextResponse.json({ consultations });
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth(req, ["ADMIN", "DOCTOR"]);
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const parsed = consultationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid consultation data" },
        { status: 400 }
      );
    }

    const { appointmentId, symptoms, diagnosis, notes, advice, prescription } = parsed.data;

    const appointment = await prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: { consultation: true },
    });

    if (!appointment) {
      return NextResponse.json({ error: "Appointment not found" }, { status: 404 });
    }
    if (appointment.status === "CANCELLED") {
      return NextResponse.json(
        { error: "Cannot record consultation for a cancelled appointment" },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const consultation = appointment.consultation
        ? await tx.consultation.update({
            where: { id: appointment.consultation.id },
            data: {
              symptoms: symptoms.trim(),
              diagnosis: diagnosis.trim(),
              notes: notes.trim(),
              advice: advice.trim(),
              prescription: JSON.stringify(prescription),
            },
          })
        : await tx.consultation.create({
            data: {
              appointmentId,
              patientId: appointment.patientId,
              doctorId: appointment.doctorId,
              symptoms: symptoms.trim(),
              diagnosis: diagnosis.trim(),
              notes: notes.trim(),
              advice: advice.trim(),
              prescription: JSON.stringify(prescription),
            },
          });

      await tx.appointment.update({
        where: { id: appointmentId },
        data: { status: "COMPLETED" },
      });

      return consultation;
    });

    return NextResponse.json({ consultation: result }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to save consultation" },
      { status: 500 }
    );
  }
}

