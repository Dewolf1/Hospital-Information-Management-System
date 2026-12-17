import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/rbac";
import { calculateBillTotals } from "@/lib/billing";

const paymentSchema = z.object({
  amount: z.coerce.number().positive("Payment amount must be greater than 0"),
  mode: z.enum(["CASH", "CARD", "UPI", "BANK_TRANSFER", "INSURANCE"]),
  reference: z.string().optional().nullable(),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(req, ["ADMIN", "RECEPTION", "BILLING"]);
  if (auth.error) return auth.error;

  const { id } = await params;
  try {
    const body = await req.json();
    const parsed = paymentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid payment data" },
        { status: 400 }
      );
    }

    const bill = await prisma.bill.findUnique({
      where: { id },
      include: { items: true },
    });
    if (!bill) {
      return NextResponse.json({ error: "Bill not found" }, { status: 404 });
    }
    if (bill.balance <= 0) {
      return NextResponse.json(
        { error: "This bill is already fully paid." },
        { status: 400 }
      );
    }
    if (parsed.data.amount > bill.balance + 0.01) {
      return NextResponse.json(
        {
          error: `Payment amount (${parsed.data.amount}) exceeds outstanding balance (${bill.balance}).`,
        },
        { status: 400 }
      );
    }

    const newPaid = Math.round((bill.paidAmount + parsed.data.amount) * 100) / 100;
    const totals = calculateBillTotals(
      bill.items.map((i) => ({ quantity: i.quantity, unitPrice: i.unitPrice })),
      bill.discount,
      bill.taxRate,
      newPaid
    );

    const updated = await prisma.bill.update({
      where: { id },
      data: {
        paidAmount: totals.paidAmount,
        balance: totals.balance,
        paymentStatus: totals.paymentStatus,
        payments: {
          create: {
            amount: parsed.data.amount,
            mode: parsed.data.mode,
            reference: parsed.data.reference?.trim() || null,
            recordedById: auth.user.id,
          },
        },
      },
      include: {
        patient: { select: { id: true, uhid: true, fullName: true } },
        items: { orderBy: { createdAt: "asc" } },
        payments: {
          orderBy: { paidAt: "desc" },
          include: { recordedBy: { select: { name: true } } },
        },
      },
    });

    return NextResponse.json({ bill: updated }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to record payment" },
      { status: 500 }
    );
  }
}

