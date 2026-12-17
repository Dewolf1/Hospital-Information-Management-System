"use client";

import { cn } from "@/lib/utils";

const STATUS_STYLES: Record<string, string> = {
  // Appointment statuses
  BOOKED: "bg-sky-50 text-sky-700 border-sky-200",
  CONFIRMED: "bg-indigo-50 text-indigo-700 border-indigo-200",
  CHECKED_IN: "bg-amber-50 text-amber-700 border-amber-200",
  COMPLETED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  CANCELLED: "bg-rose-50 text-rose-700 border-rose-200",

  // Bed statuses
  AVAILABLE: "bg-emerald-50 text-emerald-700 border-emerald-200",
  OCCUPIED: "bg-rose-50 text-rose-700 border-rose-200",
  CLEANING: "bg-amber-50 text-amber-700 border-amber-200",
  MAINTENANCE: "bg-slate-100 text-slate-700 border-slate-300",

  // Admission statuses
  ADMITTED: "bg-sky-50 text-sky-700 border-sky-200",
  DISCHARGED: "bg-slate-100 text-slate-700 border-slate-300",

  // Payment statuses
  UNPAID: "bg-rose-50 text-rose-700 border-rose-200",
  PARTIALLY_PAID: "bg-amber-50 text-amber-700 border-amber-200",
  PAID: "bg-emerald-50 text-emerald-700 border-emerald-200",

  // Discharge
  ADMIN_OVERRIDE: "bg-purple-50 text-purple-700 border-purple-200",

  // Roles
  ADMIN: "bg-purple-50 text-purple-700 border-purple-200",
  RECEPTION: "bg-sky-50 text-sky-700 border-sky-200",
  DOCTOR: "bg-teal-50 text-teal-700 border-teal-200",
  NURSE: "bg-pink-50 text-pink-700 border-pink-200",
  BILLING: "bg-amber-50 text-amber-700 border-amber-200",
};

export function StatusBadge({ status }: { status: string }) {
  const style =
    STATUS_STYLES[status] || "bg-slate-100 text-slate-700 border-slate-200";
  const label = status.replace(/_/g, " ");

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-tight",
        style
      )}
    >
      {label}
    </span>
  );
}

