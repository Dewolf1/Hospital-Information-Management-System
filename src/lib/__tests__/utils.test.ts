import { describe, expect, it } from "vitest";
import { cn, formatCurrency, formatDate, isPastDate } from "../utils";

describe("shared utilities", () => {
  it("merges Tailwind classes cleanly with cn", () => {
    expect(cn("px-2 py-1", "px-4")).toBe("py-1 px-4");
  });

  it("formats INR currency values", () => {
    const formatted = formatCurrency(1500);
    expect(formatted).toContain("1,500.00");
  });

  it("formats ISO dates into readable strings", () => {
    const formatted = formatDate("2026-12-17T10:00:00.000Z");
    expect(formatted).toContain("2026");
  });

  it("detects past dates accurately with isPastDate", () => {
    const ref = new Date("2026-12-17T12:00:00");
    expect(isPastDate("2026-12-16", ref)).toBe(true);
    expect(isPastDate("2026-12-17", ref)).toBe(false);
    expect(isPastDate("2026-12-18", ref)).toBe(false);
  });
});

