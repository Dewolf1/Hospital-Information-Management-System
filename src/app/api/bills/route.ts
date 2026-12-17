import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/rbac";
import { calculateBillTotals } from "@/lib/billing";

const billItemSchema = z.object({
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

const createBillSchema = z.object({
  patientId: z.string().min(1, "Patient is required"),
  admissionId: z.string().optional().nullable(),
  discount: z.coerce.number().min(0).default(0),
  taxRate: z.coerce.number().min(0).max(50).default(5),
  items: z.array(billItemSchema).min(1, "At least one bill item is required"),
});

async function generateBillNumber(): Promise<string> {
  const year = new Date().getFullYear();
  const count = await prisma.bill.count();
  let seq = count + 1;
  while (true) {
    const candidate = `INV-${year}-${String(seq).padStart(4, "0")}`;
    const exists = await prisma.bill.findUnique({
      where: { billNumber: candidate },
      select: { id: true },
    });
    if (!exists) return candidate;
    seq += 1;
  }
}

export async function GET(req: NextRequest) {
  const auth = await requireAuth(req);
  if (auth.error) return auth.error;

  const status = req.nextUrl.searchParams.get("status") || "";

  const bills = await prisma.bill.findMany({
    where: status ? { paymentStatus: status } : undefined,
    orderBy: { createdAt: "desc" },
    include: {
      patient: { select: { id: true, uhid: true, fullName: true, phone: true } },
      admission: {
        select: {
          id: true,
          status: true,
          bed: { select: { bedNumber: true, ward: { select: { name: true } } } },
        },
      },
      items: { orderBy: { createdAt: "asc" } },
      payments: {
        orderBy: { paidAt: "desc" },
        include: { recordedBy: { select: { name: true } } },
      },
    },
  });

  return NextResponse.json({ bills });
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth(req, ["ADMIN", "RECEPTION", "BILLING"]);
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const parsed = createBillSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid bill data" },
        { status: 400 }
      );
    }

    const { patientId, admissionId, discount, taxRate, items } = parsed.data;
    const totals = calculateBillTotals(items, discount, taxRate, 0);
    const billNumber = await generateBillNumber();

    const bill = await prisma.bill.create({
      data: {
        billNumber,
        patientId,
        admissionId: admissionId || null,
        subtotal: totals.subtotal,
        discount: totals.discount,
        taxRate: totals.taxRate,
        taxAmount: totals.taxAmount,
        grandTotal: totals.grandTotal,
        paidAmount: 0,
        balance: totals.balance,
        paymentStatus: totals.paymentStatus,
        items: {
          create: items.map((item) => ({
            category: item.category,
            description: item.description.trim(),
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            total: Math.round(item.quantity * item.unitPrice * 100) / 100,
          })),
        },
      },
      include: {
        patient: { select: { id: true, uhid: true, fullName: true } },
        items: true,
        payments: true,
      },
    });

    return NextResponse.json({ bill }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to create bill" },
      { status: 500 }
    );
  }
}

