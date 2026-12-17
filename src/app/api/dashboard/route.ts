import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/rbac";

export async function GET(req: NextRequest) {
  const auth = await requireAuth(req);
  if (auth.error) return auth.error;

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date();
  endOfDay.setHours(23, 59, 59, 999);

  const [
    totalPatients,
    todayAppointmentsCount,
    beds,
    activeAdmissionsCount,
    unpaidBills,
    recentAppointments,
    activeAdmissions,
  ] = await Promise.all([
    prisma.patient.count(),
    prisma.appointment.count({
      where: {
        dateTime: { gte: startOfDay, lte: endOfDay },
        status: { not: "CANCELLED" },
      },
    }),
    prisma.bed.findMany({ select: { status: true } }),
    prisma.admission.count({ where: { status: "ADMITTED" } }),
    prisma.bill.findMany({
      where: { paymentStatus: { in: ["UNPAID", "PARTIALLY_PAID"] } },
      select: { balance: true },
    }),
    prisma.appointment.findMany({
      take: 6,
      orderBy: { dateTime: "desc" },
      include: {
        patient: { select: { id: true, uhid: true, fullName: true } },
        doctor: { select: { id: true, name: true, department: true } },
      },
    }),
    prisma.admission.findMany({
      where: { status: "ADMITTED" },
      take: 6,
      orderBy: { admissionAt: "desc" },
      include: {
        patient: { select: { id: true, uhid: true, fullName: true } },
        doctor: { select: { id: true, name: true } },
        bed: { include: { ward: { select: { name: true } } } },
      },
    }),
  ]);

  const occupiedBeds = beds.filter((b) => b.status === "OCCUPIED").length;
  const availableBeds = beds.filter((b) => b.status === "AVAILABLE").length;
  const pendingDues = unpaidBills.reduce((sum, b) => sum + b.balance, 0);

  return NextResponse.json({
    summary: {
      totalPatients,
      todayAppointments: todayAppointmentsCount,
      totalBeds: beds.length,
      occupiedBeds,
      availableBeds,
      activeAdmissions: activeAdmissionsCount,
      pendingDues,
    },
    recentAppointments,
    activeAdmissions,
  });
}

