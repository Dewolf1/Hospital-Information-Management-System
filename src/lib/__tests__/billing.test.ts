import { describe, expect, it } from "vitest";
import { calculateBillTotals } from "../billing";

describe("calculateBillTotals", () => {
  it("calculates subtotal, discount, tax, grandTotal, and balance accurately", () => {
    const result = calculateBillTotals(
      [
        { quantity: 2, unitPrice: 1500 },
        { quantity: 1, unitPrice: 800 },
      ],
      300,
      5,
      1000
    );

    expect(result.subtotal).toBe(3800);
    expect(result.discount).toBe(300);
    // taxable = 3500, 5% = 175
    expect(result.taxAmount).toBe(175);
    expect(result.grandTotal).toBe(3675);
    expect(result.paidAmount).toBe(1000);
    expect(result.balance).toBe(2675);
    expect(result.paymentStatus).toBe("PARTIALLY_PAID");
  });

  it("marks bill PAID when paidAmount covers grandTotal", () => {
    const result = calculateBillTotals(
      [{ quantity: 1, unitPrice: 1000 }],
      0,
      10,
      1100
    );

    expect(result.grandTotal).toBe(1100);
    expect(result.balance).toBe(0);
    expect(result.paymentStatus).toBe("PAID");
  });

  it("marks bill UNPAID when paidAmount is 0", () => {
    const result = calculateBillTotals(
      [{ quantity: 1, unitPrice: 500 }],
      0,
      0,
      0
    );

    expect(result.grandTotal).toBe(500);
    expect(result.balance).toBe(500);
    expect(result.paymentStatus).toBe("UNPAID");
  });

  it("clamps discount so it never exceeds subtotal", () => {
    const result = calculateBillTotals(
      [{ quantity: 1, unitPrice: 400 }],
      900,
      5,
      0
    );

    expect(result.discount).toBe(400);
    expect(result.grandTotal).toBe(0);
    expect(result.balance).toBe(0);
  });
});

