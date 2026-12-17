import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/rbac";
import { calculateBillTotals } from "@/lib/billing";

const addItemSchema = z.object({
  category: z.enum([
    "CONSULTATION",
    "ROOM_BED",
    "PROCEDURE",
    "LAB",
    "PHARMACY",
    "OTHER",
  ]),
  description: z.string().min(2, "Description is required"),
  quantity: z.coerce.number().int().min(1).default(1),
  unitPrice: z.coerce.number().min(0),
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
    const parsed = addItemSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid charge line" },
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

    const newItemTotal =
      Math.round(parsed.data.quantity * parsed.data.unitPrice * 100) / 100;
    const allItems = [
      ...bill.items.map((i) => ({ quantity: i.quantity, unitPrice: i.unitPrice })),
      { quantity: parsed.data.quantity, unitPrice: parsed.data.unitPrice },
    ];
    const totals = calculateBillTotals(
      allItems,
      bill.discount,
      bill.taxRate,
      bill.paidAmount
    );

    const updated = await prisma.bill.update({
      where: { id },
      data: {
        subtotal: totals.subtotal,
        taxAmount: totals.taxAmount,
        grandTotal: totals.grandTotal,
        balance: totals.balance,
        paymentStatus: totals.paymentStatus,
        items: {
          create: {
            category: parsed.data.category,
            description: parsed.data.description.trim(),
            quantity: parsed.data.quantity,
            unitPrice: parsed.data.unitPrice,
            total: newItemTotal,
          },
        },
      },
      include: {
        patient: { select: { id: true, uhid: true, fullName: true } },
        items: { orderBy: { createdAt: "asc" } },
        payments: { orderBy: { paidAt: "desc" } },
      },
    });

    return NextResponse.json({ bill: updated }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to add bill item" },
      { status: 500 }
    );
  }
}

