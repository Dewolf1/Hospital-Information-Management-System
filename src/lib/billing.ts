export interface BillItemInput {
  quantity: number;
  unitPrice: number;
}

export interface BillTotals {
  subtotal: number;
  discount: number;
  taxRate: number;
  taxAmount: number;
  grandTotal: number;
  paidAmount: number;
  balance: number;
  paymentStatus: "UNPAID" | "PARTIALLY_PAID" | "PAID";
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function calculateBillTotals(
  items: BillItemInput[],
  discount = 0,
  taxRate = 5,
  paidAmount = 0
): BillTotals {
  const subtotal = round2(
    items.reduce((sum, item) => sum + Math.max(0, item.quantity) * Math.max(0, item.unitPrice), 0)
  );
  const safeDiscount = round2(Math.min(Math.max(0, discount), subtotal));
  const taxableAmount = Math.max(0, subtotal - safeDiscount);
  const safeTaxRate = Math.max(0, taxRate);
  const taxAmount = round2((taxableAmount * safeTaxRate) / 100);
  const grandTotal = round2(taxableAmount + taxAmount);
  const safePaid = round2(Math.max(0, paidAmount));
  const balance = round2(Math.max(0, grandTotal - safePaid));

  let paymentStatus: "UNPAID" | "PARTIALLY_PAID" | "PAID" = "UNPAID";
  if (grandTotal > 0 && balance <= 0) {
    paymentStatus = "PAID";
  } else if (safePaid > 0 && balance > 0) {
    paymentStatus = "PARTIALLY_PAID";
  }

  return {
    subtotal,
    discount: safeDiscount,
    taxRate: safeTaxRate,
    taxAmount,
    grandTotal,
    paidAmount: safePaid,
    balance,
    paymentStatus,
  };
}

