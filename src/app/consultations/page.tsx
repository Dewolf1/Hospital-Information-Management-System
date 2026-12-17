"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ClipboardCheck, Plus, Trash2 } from "lucide-react";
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
  patient: { id: string; uhid: string; fullName: string; age: number; gender: string };
  doctor: { id: string; name: string; department: string };
  consultation: { id: string; diagnosis: string } | null;
}

interface PrescriptionRow {
  medicine: string;
  dosage: string;
  frequency: string;
  duration: string;
}

function ConsultationsInner() {
  const searchParams = useSearchParams();
  const initialApptId = searchParams.get("appointmentId") || "";

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [selectedId, setSelectedId] = useState(initialApptId);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [symptoms, setSymptoms] = useState("");
  const [diagnosis, setDiagnosis] = useState("");
  const [notes, setNotes] = useState("");
  const [advice, setAdvice] = useState("");
  const [prescription, setPrescription] = useState<PrescriptionRow[]>([
    { medicine: "", dosage: "", frequency: "", duration: "" },
  ]);

  async function loadAppointments() {
    setLoading(true);
    try {
      const res = await fetch("/api/appointments");
      const data = await res.json();
      const list: Appointment[] = (data.appointments || []).filter(
        (a: Appointment) => a.status !== "CANCELLED"
      );
      setAppointments(list);
      if (!selectedId && list.length > 0) {
        const pending = list.find((a) => a.status !== "COMPLETED") || list[0];
        setSelectedId(pending.id);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAppointments();
  }, []);

  const selectedAppt = appointments.find((a) => a.id === selectedId);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedId) return;
    setError("");
    setSuccess("");
    setSubmitting(true);

    const validRx = prescription.filter((r) => r.medicine.trim() !== "");

    try {
      const res = await fetch("/api/consultations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          appointmentId: selectedId,
          symptoms,
          diagnosis,
          notes,
          advice,
          prescription: validRx,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save consultation");
        return;
      }
      setSuccess(
        `Consultation saved and appointment marked COMPLETED for ${selectedAppt?.patient.fullName}.`
      );
      setSymptoms("");
      setDiagnosis("");
      setNotes("");
      setAdvice("");
      setPrescription([{ medicine: "", dosage: "", frequency: "", duration: "" }]);
      loadAppointments();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AppShell
      title="Doctor Consultation"
      subtitle="Record clinical symptoms, diagnosis, visit notes, and prescriptions"
    >
      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Loading appointments...
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Left: Appointment Queue */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-500">
              OPD Queue ({appointments.length})
            </h2>
            <div className="space-y-2">
              {appointments.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(a.id);
                    setError("");
                    setSuccess("");
                  }}
                  className={`w-full rounded-lg border p-3 text-left transition-colors ${
                    selectedId === a.id
                      ? "border-teal-600 bg-teal-50/70"
                      : "border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      {a.patient.fullName}
                    </span>
                    <StatusBadge status={a.status} />
                  </div>
                  <div className="mt-1 text-xs text-slate-500">
                    {a.patient.uhid} • {formatDate(a.dateTime)} {a.slot}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-600">
                    {a.doctor.name} ({a.department})
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Right: Consultation Form */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-2">
            {!selectedAppt ? (
              <div className="py-12 text-center text-sm text-slate-500">
                Select an appointment from the queue to record a consultation.
              </div>
            ) : (
              <form onSubmit={handleSave} className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-4">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      {selectedAppt.patient.fullName}{" "}
                      <span className="font-mono text-xs font-normal text-slate-500">
                        ({selectedAppt.patient.uhid})
                      </span>
                    </h2>
                    <p className="text-xs text-slate-500">
                      {selectedAppt.patient.age} yrs • {selectedAppt.patient.gender} •
                      Reason: {selectedAppt.reason}
                    </p>
                  </div>
                  <StatusBadge status={selectedAppt.status} />
                </div>

                {error && (
                  <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
                    {error}
                  </div>
                )}
                {success && (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800">
                    {success}
                  </div>
                )}

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Symptoms & Vitals *
                  </label>
                  <textarea
                    required
                    rows={2}
                    value={symptoms}
                    onChange={(e) => setSymptoms(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    placeholder="e.g. Fever 101°F, dry cough, BP 120/80 mmHg"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Diagnosis *
                  </label>
                  <input
                    required
                    value={diagnosis}
                    onChange={(e) => setDiagnosis(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    placeholder="e.g. Acute Viral Upper Respiratory Infection"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Clinical Visit Notes *
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    placeholder="Examination findings, investigations ordered..."
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Advice & Follow-up
                  </label>
                  <input
                    value={advice}
                    onChange={(e) => setAdvice(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    placeholder="Rest, hydration, review in 5 days"
                  />
                </div>

                {/* Prescription */}
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                      Prescription Items
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setPrescription([
                          ...prescription,
                          { medicine: "", dosage: "", frequency: "", duration: "" },
                        ])
                      }
                      className="inline-flex items-center gap-1 text-xs font-medium text-teal-600 hover:underline"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Medicine
                    </button>
                  </div>
                  <div className="space-y-2">
                    {prescription.map((row, idx) => (
                      <div
                        key={idx}
                        className="grid grid-cols-1 gap-2 sm:grid-cols-12"
                      >
                        <input
                          placeholder="Medicine name"
                          value={row.medicine}
                          onChange={(e) => {
                            const next = [...prescription];
                            next[idx].medicine = e.target.value;
                            setPrescription(next);
                          }}
                          className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs sm:col-span-4"
                        />
                        <input
                          placeholder="Dosage (e.g. 500mg)"
                          value={row.dosage}
                          onChange={(e) => {
                            const next = [...prescription];
                            next[idx].dosage = e.target.value;
                            setPrescription(next);
                          }}
                          className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs sm:col-span-3"
                        />
                        <input
                          placeholder="Frequency (e.g. BD)"
                          value={row.frequency}
                          onChange={(e) => {
                            const next = [...prescription];
                            next[idx].frequency = e.target.value;
                            setPrescription(next);
                          }}
                          className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs sm:col-span-2"
                        />
                        <input
                          placeholder="Duration"
                          value={row.duration}
                          onChange={(e) => {
                            const next = [...prescription];
                            next[idx].duration = e.target.value;
                            setPrescription(next);
                          }}
                          className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs sm:col-span-2"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setPrescription(
                              prescription.filter((_, i) => i !== idx)
                            )
                          }
                          className="flex items-center justify-center rounded-lg border border-slate-200 p-1.5 text-slate-400 hover:text-rose-600 sm:col-span-1"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end border-t border-slate-200 pt-4">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-60"
                  >
                    <ClipboardCheck className="h-4 w-4" />
                    {submitting
                      ? "Saving..."
                      : "Save Consultation & Complete Visit"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </AppShell>
  );
}

export default function ConsultationsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm">Loading...</div>}>
      <ConsultationsInner />
    </Suspense>
  );
}

