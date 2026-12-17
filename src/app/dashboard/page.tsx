"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  BedDouble,
  CalendarClock,
  IndianRupee,
  Search,
  UserCheck,
  Users,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/StatusBadge";
import { formatCurrency, formatDateTime } from "@/lib/utils";

interface DashboardData {
  summary: {
    totalPatients: number;
    todayAppointments: number;
    totalBeds: number;
    occupiedBeds: number;
    availableBeds: number;
    activeAdmissions: number;
    pendingDues: number;
  };
  recentAppointments: Array<{
    id: string;
    dateTime: string;
    slot: string;
    status: string;
    reason: string;
    patient: { id: string; uhid: string; fullName: string };
    doctor: { id: string; name: string; department: string };
  }>;
  activeAdmissions: Array<{
    id: string;
    admissionAt: string;
    department: string;
    reason: string;
    patient: { id: string; uhid: string; fullName: string };
    doctor: { id: string; name: string };
    bed: { bedNumber: string; ward: { name: string } };
  }>;
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  useEffect(() => {
    fetch("/api/dashboard")
      .then((res) => res.json())
      .then((d) => setData(d))
      .finally(() => setLoading(false));
  }, []);

  const filteredAppointments =
    data?.recentAppointments.filter((a) => {
      const matchesSearch =
        !search ||
        a.patient.fullName.toLowerCase().includes(search.toLowerCase()) ||
        a.patient.uhid.toLowerCase().includes(search.toLowerCase()) ||
        a.doctor.name.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = statusFilter === "ALL" || a.status === statusFilter;
      return matchesSearch && matchesStatus;
    }) ?? [];

  return (
    <AppShell
      title="Hospital Dashboard"
      subtitle="Real-time overview of OPD, IPD beds, active admissions, and billing dues"
    >
      {loading || !data ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white p-5"
            />
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Summary Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Total Patients
                </span>
                <Users className="h-5 w-5 text-sky-600" />
              </div>
              <div className="mt-3 text-2xl font-bold text-slate-900">
                {data.summary.totalPatients}
              </div>
              <Link
                href="/patients"
                className="mt-1 inline-block text-xs font-medium text-teal-600 hover:underline"
              >
                View registry →
              </Link>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Today&apos;s OPD
                </span>
                <CalendarClock className="h-5 w-5 text-indigo-600" />
              </div>
              <div className="mt-3 text-2xl font-bold text-slate-900">
                {data.summary.todayAppointments}
              </div>
              <Link
                href="/appointments"
                className="mt-1 inline-block text-xs font-medium text-teal-600 hover:underline"
              >
                Manage appointments →
              </Link>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Beds (Occ / Avail)
                </span>
                <BedDouble className="h-5 w-5 text-teal-600" />
              </div>
              <div className="mt-3 text-2xl font-bold text-slate-900">
                {data.summary.occupiedBeds}{" "}
                <span className="text-base font-normal text-slate-400">
                  / {data.summary.availableBeds} avail
                </span>
              </div>
              <Link
                href="/admissions"
                className="mt-1 inline-block text-xs font-medium text-teal-600 hover:underline"
              >
                Bed board ({data.summary.totalBeds} total) →
              </Link>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Active Inpatients
                </span>
                <UserCheck className="h-5 w-5 text-emerald-600" />
              </div>
              <div className="mt-3 text-2xl font-bold text-slate-900">
                {data.summary.activeAdmissions}
              </div>
              <Link
                href="/discharge"
                className="mt-1 inline-block text-xs font-medium text-teal-600 hover:underline"
              >
                Discharge queue →
              </Link>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Pending Dues
                </span>
                <IndianRupee className="h-5 w-5 text-rose-600" />
              </div>
              <div className="mt-3 text-2xl font-bold text-rose-600">
                {formatCurrency(data.summary.pendingDues)}
              </div>
              <Link
                href="/billing"
                className="mt-1 inline-block text-xs font-medium text-teal-600 hover:underline"
              >
                Collect payments →
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
            {/* Appointments Report */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs xl:col-span-2">
              <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    Recent Appointments Report
                  </h2>
                  <p className="text-xs text-slate-500">
                    Search by patient, UHID, or doctor and filter by status
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search..."
                      className="rounded-lg border border-slate-300 py-1.5 pl-8 pr-3 text-xs focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-teal-600 focus:outline-none"
                  >
                    <option value="ALL">All Statuses</option>
                    <option value="BOOKED">Booked</option>
                    <option value="CONFIRMED">Confirmed</option>
                    <option value="CHECKED_IN">Checked In</option>
                    <option value="COMPLETED">Completed</option>
                    <option value="CANCELLED">Cancelled</option>
                  </select>
                </div>
              </div>

              {filteredAppointments.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-200 py-8 text-center text-sm text-slate-500">
                  No appointments match your filter.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                        <th className="pb-2.5 font-medium">Patient</th>
                        <th className="pb-2.5 font-medium">Doctor</th>
                        <th className="pb-2.5 font-medium">Slot</th>
                        <th className="pb-2.5 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredAppointments.map((appt) => (
                        <tr key={appt.id} className="hover:bg-slate-50">
                          <td className="py-3 pr-3">
                            <Link
                              href={`/patients/${appt.patient.id}`}
                              className="font-medium text-slate-900 hover:text-teal-600"
                            >
                              {appt.patient.fullName}
                            </Link>
                            <div className="text-xs text-slate-500">
                              {appt.patient.uhid}
                            </div>
                          </td>
                          <td className="py-3 pr-3">
                            <div className="text-slate-800">{appt.doctor.name}</div>
                            <div className="text-xs text-slate-500">
                              {appt.doctor.department}
                            </div>
                          </td>
                          <td className="py-3 pr-3 text-xs text-slate-600">
                            {appt.slot}
                          </td>
                          <td className="py-3">
                            <StatusBadge status={appt.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Active Inpatients */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-semibold text-slate-900">
                  Active Inpatients
                </h2>
                <Link
                  href="/admissions"
                  className="text-xs font-medium text-teal-600 hover:underline"
                >
                  View all
                </Link>
              </div>
              {data.activeAdmissions.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-200 py-8 text-center text-sm text-slate-500">
                  No active inpatients.
                </div>
              ) : (
                <div className="space-y-3">
                  {data.activeAdmissions.map((adm) => (
                    <div
                      key={adm.id}
                      className="rounded-lg border border-slate-200 p-3 hover:bg-slate-50"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <Link
                            href={`/patients/${adm.patient.id}`}
                            className="text-sm font-semibold text-slate-900 hover:text-teal-600"
                          >
                            {adm.patient.fullName}
                          </Link>
                          <div className="text-xs text-slate-500">
                            {adm.patient.uhid} • {adm.doctor.name}
                          </div>
                        </div>
                        <span className="rounded-md bg-teal-50 px-2 py-0.5 text-xs font-semibold text-teal-700">
                          {adm.bed.bedNumber}
                        </span>
                      </div>
                      <div className="mt-1.5 text-xs text-slate-500">
                        {adm.bed.ward.name} • Admitted {formatDateTime(adm.admissionAt)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}

