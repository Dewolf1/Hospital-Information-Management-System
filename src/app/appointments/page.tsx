"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CalendarPlus, Search, X } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/StatusBadge";
import { formatDate } from "@/lib/utils";

interface Appointment {
  id: string;
  dateTime: string;
  slot: string;
  department: string;
  reason: string;
  status: string;
  patient: { id: string; uhid: string; fullName: string; phone: string };
  doctor: { id: string; name: string; department: string };
  consultation: { id: string; diagnosis: string } | null;
}

interface PatientOption {
  id: string;
  uhid: string;
  fullName: string;
}

interface DoctorOption {
  id: string;
  name: string;
  department: string;
}

const TIME_SLOTS = [
  "09:00 AM",
  "09:30 AM",
  "10:00 AM",
  "10:30 AM",
  "11:00 AM",
  "11:30 AM",
  "12:00 PM",
  "02:00 PM",
  "02:30 PM",
  "03:00 PM",
  "03:30 PM",
  "04:00 PM",
  "04:30 PM",
];

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [patients, setPatients] = useState<PatientOption[]>([]);
  const [doctors, setDoctors] = useState<DoctorOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");
  const [query, setQuery] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [showModal, setShowModal] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const todayStr = new Date().toISOString().split("T")[0];
  const [form, setForm] = useState({
    patientId: "",
    doctorId: "",
    department: "",
    date: todayStr,
    slot: "10:00 AM",
    reason: "",
  });

  async function loadAll() {
    setLoading(true);
    try {
      const [apptRes, patRes, docRes] = await Promise.all([
        fetch(
          `/api/appointments?status=${encodeURIComponent(statusFilter)}&q=${encodeURIComponent(query)}`
        ),
        fetch("/api/patients"),
        fetch("/api/doctors"),
      ]);
      const [apptData, patData, docData] = await Promise.all([
        apptRes.json(),
        patRes.json(),
        docRes.json(),
      ]);
      setAppointments(apptData.appointments || []);
      setPatients(patData.patients || []);
      setDoctors(docData.doctors || []);
      if (docData.doctors?.length && !form.doctorId) {
        setForm((prev) => ({
          ...prev,
          doctorId: docData.doctors[0].id,
          department: docData.doctors[0].department,
        }));
      }
      if (patData.patients?.length && !form.patientId) {
        setForm((prev) => ({ ...prev, patientId: patData.patients[0].id }));
      }
    } finally {
      setLoading(false);
    }
  }

 useEffect(() => {
  loadAll();
}, [statusFilter]);

useEffect(() => {
  function handleKeyDown(e: KeyboardEvent) {
    if (
      e.key === "/" &&
      !(e.target instanceof HTMLInputElement) &&
      !(e.target instanceof HTMLTextAreaElement) &&
      !(e.target instanceof HTMLSelectElement) &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey
    ) {
      e.preventDefault();
      searchInputRef.current?.focus();
    }
  }

  window.addEventListener("keydown", handleKeyDown);

  return () => {
    window.removeEventListener("keydown", handleKeyDown);
  };
}, []);

  async function handleBook(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/appointments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Failed to book appointment");
      return;
    }
    setShowModal(false);
    setSuccess(
      `Appointment booked for ${data.appointment.patient.fullName} with ${data.appointment.doctor.name}`
    );
    setForm((prev) => ({ ...prev, reason: "" }));
    loadAll();
  }

  async function updateStatus(id: string, status: string) {
    const res = await fetch(`/api/appointments/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      loadAll();
    }
  }

  return (
    <AppShell
      title="Appointments & OPD"
      subtitle="Book outpatient visits, manage check-ins, and prevent double-booking"
    >
      <div className="space-y-4">
        {success && (
          <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            <span>{success}</span>
            <button type="button" onClick={() => setSuccess("")}>
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && loadAll()}
                placeholder="Search patient or doctor..."
                className="rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-teal-600 focus:outline-none"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
            >
              <option value="">All Statuses</option>
              <option value="BOOKED">Booked</option>
              <option value="CONFIRMED">Confirmed</option>
              <option value="CHECKED_IN">Checked In</option>
              <option value="COMPLETED">Completed</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
            <button
              type="button"
              onClick={loadAll}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Filter
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setError("");
              setShowModal(true);
            }}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
          >
            <CalendarPlus className="h-4 w-4" />
            Book Appointment
          </button>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
          {loading ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Loading appointments...
            </div>
          ) : appointments.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No appointments found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs uppercase text-slate-500">
                    <th className="px-4 py-3 font-medium">Patient</th>
                    <th className="px-4 py-3 font-medium">Doctor & Dept</th>
                    <th className="px-4 py-3 font-medium">Date & Slot</th>
                    <th className="px-4 py-3 font-medium">Reason</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {appointments.map((a) => (
                    <tr key={a.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <Link
                          href={`/patients/${a.patient.id}`}
                          className="font-medium text-slate-900 hover:text-teal-600"
                        >
                          {a.patient.fullName}
                        </Link>
                        <div className="font-mono text-xs text-slate-500">
                          {a.patient.uhid}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-slate-800">{a.doctor.name}</div>
                        <div className="text-xs text-slate-500">
                          {a.department}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700">
                        <div>{formatDate(a.dateTime)}</div>
                        <div className="font-semibold text-slate-900">
                          {a.slot}
                        </div>
                      </td>
                      <td className="max-w-xs truncate px-4 py-3 text-xs text-slate-600">
                        {a.reason}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={a.status} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex flex-wrap justify-end gap-1.5">
                          {a.status === "BOOKED" && (
                            <button
                              type="button"
                              onClick={() => updateStatus(a.id, "CONFIRMED")}
                              className="rounded border border-indigo-200 bg-indigo-50 px-2 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-100"
                            >
                              Confirm
                            </button>
                          )}
                          {(a.status === "BOOKED" || a.status === "CONFIRMED") && (
                            <button
                              type="button"
                              onClick={() => updateStatus(a.id, "CHECKED_IN")}
                              className="rounded border border-amber-200 bg-amber-50 px-2 py-1 text-xs font-medium text-amber-700 hover:bg-amber-100"
                            >
                              Check In
                            </button>
                          )}
                          {a.status !== "COMPLETED" && a.status !== "CANCELLED" && (
                            <>
                              <Link
                                href={`/consultations?appointmentId=${a.id}`}
                                className="rounded border border-teal-200 bg-teal-50 px-2 py-1 text-xs font-medium text-teal-700 hover:bg-teal-100"
                              >
                                Consult
                              </Link>
                              <button
                                type="button"
                                onClick={() => updateStatus(a.id, "CANCELLED")}
                                className="rounded border border-rose-200 bg-rose-50 px-2 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100"
                              >
                                Cancel
                              </button>
                            </>
                          )}
                          {a.status === "COMPLETED" && (
                            <Link
                              href={`/consultations?appointmentId=${a.id}`}
                              className="rounded border border-slate-200 px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
                            >
                              View Notes
                            </Link>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Book Appointment Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-lg font-bold text-slate-900">
                Book OPD Appointment
              </h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {error && (
              <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                {error}
              </div>
            )}

            <form onSubmit={handleBook} className="space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Patient *
                </label>
                <select
                  required
                  value={form.patientId}
                  onChange={(e) =>
                    setForm({ ...form, patientId: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  {patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.fullName} ({p.uhid})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Doctor *
                </label>
                <select
                  required
                  value={form.doctorId}
                  onChange={(e) => {
                    const doc = doctors.find((d) => d.id === e.target.value);
                    setForm({
                      ...form,
                      doctorId: e.target.value,
                      department: doc?.department || form.department,
                    });
                  }}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  {doctors.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} — {d.department}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Date *
                  </label>
                  <input
                    type="date"
                    required
                    min={todayStr}
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Time Slot *
                  </label>
                  <select
                    required
                    value={form.slot}
                    onChange={(e) => setForm({ ...form, slot: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    {TIME_SLOTS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Reason for Visit *
                </label>
                <textarea
                  required
                  rows={2}
                  value={form.reason}
                  onChange={(e) => setForm({ ...form, reason: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  placeholder="Chief complaint or follow-up reason..."
                />
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
                >
                  Book Slot
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}

