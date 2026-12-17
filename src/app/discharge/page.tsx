"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { AlertTriangle, FileCheck2, ShieldAlert } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/StatusBadge";
import { formatCurrency, formatDateTime } from "@/lib/utils";

interface AdmissionItem {
  id: string;
  admissionAt: string;
  department: string;
  reason: string;
  status: string;
  patient: { id: string; uhid: string; fullName: string };
  doctor: { name: string };
  bed: { bedNumber: string; ward: { name: string } };
  bills: Array<{
    id: string;
    billNumber: string;
    grandTotal: number;
    paidAmount: number;
    balance: number;
    paymentStatus: string;
  }>;
}

interface DischargeRecord {
  id: string;
  dischargeAt: string;
  diagnosis: string;
  summary: string;
  advice: string;
  finalStatus: string;
  overrideReason: string | null;
  patient: { id: string; uhid: string; fullName: string };
  admission: {
    doctor: { name: string };
    bed: { bedNumber: string; ward: { name: string } };
  };
}

function DischargeInner() {
  const searchParams = useSearchParams();
  const initialAdmId = searchParams.get("admissionId") || "";

  const [admissions, setAdmissions] = useState<AdmissionItem[]>([]);
  const [discharges, setDischarges] = useState<DischargeRecord[]>([]);
  const [selectedAdmId, setSelectedAdmId] = useState(initialAdmId);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [form, setForm] = useState({
    diagnosis: "",
    summary: "",
    advice: "",
    followUpDate: "",
    adminOverride: false,
    overrideReason: "",
  });

  async function loadAll() {
    setLoading(true);
    try {
      const [admRes, disRes] = await Promise.all([
        fetch("/api/admissions?status=ADMITTED"),
        fetch("/api/discharges"),
      ]);
      const [admData, disData] = await Promise.all([
        admRes.json(),
        disRes.json(),
      ]);
      const activeList: AdmissionItem[] = admData.admissions || [];
      setAdmissions(activeList);
      setDischarges(disData.discharges || []);
      if (!selectedAdmId && activeList.length > 0) {
        setSelectedAdmId(activeList[0].id);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  const selectedAdm = admissions.find((a) => a.id === selectedAdmId);
  const outstandingBalance =
    selectedAdm?.bills.reduce((sum, b) => sum + b.balance, 0) ?? 0;

  async function handleDischarge(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedAdm) return;

    const confirmed = window.confirm(
      `Finalize discharge for ${selectedAdm.patient.fullName} and release Bed ${selectedAdm.bed.bedNumber}?`
    );
    if (!confirmed) return;

    setError("");
    setSuccess("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/discharges", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          admissionId: selectedAdm.id,
          ...form,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Discharge failed");
        return;
      }
      setSuccess(
        `Patient ${selectedAdm.patient.fullName} discharged! Bed ${selectedAdm.bed.bedNumber} is now AVAILABLE.`
      );
      setForm({
        diagnosis: "",
        summary: "",
        advice: "",
        followUpDate: "",
        adminOverride: false,
        overrideReason: "",
      });
      setSelectedAdmId("");
      loadAll();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AppShell
      title="Patient Discharge"
      subtitle="Verify final billing clearance, record discharge summary, and release bed"
    >
      <div className="space-y-6">
        {success && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            {success}
          </div>
        )}

        {loading ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            Loading active admissions...
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Active Inpatients */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-500">
                Ready for Discharge ({admissions.length})
              </h2>
              {admissions.length === 0 ? (
                <p className="text-sm text-slate-500">No active inpatients.</p>
              ) : (
                <div className="space-y-2">
                  {admissions.map((adm) => {
                    const dues = adm.bills.reduce((s, b) => s + b.balance, 0);
                    return (
                      <button
                        key={adm.id}
                        type="button"
                        onClick={() => {
                          setSelectedAdmId(adm.id);
                          setError("");
                        }}
                        className={`w-full rounded-lg border p-3 text-left transition-colors ${
                          selectedAdmId === adm.id
                            ? "border-teal-600 bg-teal-50/70"
                            : "border-slate-200 hover:bg-slate-50"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-semibold text-slate-900">
                            {adm.patient.fullName}
                          </span>
                          <span className="font-mono text-xs font-semibold text-teal-700">
                            {adm.bed.bedNumber}
                          </span>
                        </div>
                        <div className="mt-1 text-xs text-slate-500">
                          {adm.patient.uhid} • {adm.doctor.name}
                        </div>
                        <div className="mt-1 text-xs font-medium">
                          {dues > 0 ? (
                            <span className="text-rose-600">
                              Pending Dues: {formatCurrency(dues)}
                            </span>
                          ) : (
                            <span className="text-emerald-600">
                              Billing Cleared
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Discharge Form */}
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-2">
              {!selectedAdm ? (
                <div className="py-12 text-center text-sm text-slate-500">
                  Select an active inpatient to initiate discharge.
                </div>
              ) : (
                <form onSubmit={handleDischarge} className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-4">
                    <div>
                      <h2 className="text-lg font-bold text-slate-900">
                        {selectedAdm.patient.fullName} ({selectedAdm.patient.uhid})
                      </h2>
                      <p className="text-xs text-slate-500">
                        Bed {selectedAdm.bed.bedNumber} ({selectedAdm.bed.ward.name}) •
                        Admitted {formatDateTime(selectedAdm.admissionAt)}
                      </p>
                    </div>
                    <StatusBadge status={selectedAdm.status} />
                  </div>

                  {/* Billing Gate Banner */}
                  {outstandingBalance > 0 ? (
                    <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
                      <div className="flex items-start gap-2.5">
                        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
                        <div>
                          <div className="font-semibold">
                            Outstanding Balance:{" "}
                            {formatCurrency(outstandingBalance)}
                          </div>
                          <p className="mt-1 text-xs">
                            Discharge cannot be finalized while dues are pending,
                            unless an authorized Admin performs an audited override.
                          </p>
                          <Link
                            href="/billing"
                            className="mt-2 inline-block text-xs font-semibold text-rose-900 underline"
                          >
                            Go to Billing & Settle Dues →
                          </Link>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-800">
                      All linked bills are settled (Balance: ₹0.00). Ready for
                      standard discharge.
                    </div>
                  )}

                  {error && (
                    <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
                      {error}
                    </div>
                  )}

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Final Diagnosis *
                    </label>
                    <input
                      required
                      value={form.diagnosis}
                      onChange={(e) =>
                        setForm({ ...form, diagnosis: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      placeholder="Final clinical diagnosis at discharge"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Discharge Summary *
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={form.summary}
                      onChange={(e) =>
                        setForm({ ...form, summary: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      placeholder="Hospital course, procedures performed, condition at discharge..."
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">
                        Discharge Advice *
                      </label>
                      <input
                        required
                        value={form.advice}
                        onChange={(e) =>
                          setForm({ ...form, advice: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                        placeholder="Medications, diet, activity restrictions"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">
                        Follow-up Date
                      </label>
                      <input
                        type="date"
                        value={form.followUpDate}
                        onChange={(e) =>
                          setForm({ ...form, followUpDate: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  {/* Admin Override Option when dues exist */}
                  {outstandingBalance > 0 && (
                    <div className="rounded-xl border border-purple-200 bg-purple-50/60 p-4">
                      <label className="flex items-center gap-2 text-xs font-semibold text-purple-900">
                        <input
                          type="checkbox"
                          checked={form.adminOverride}
                          onChange={(e) =>
                            setForm({ ...form, adminOverride: e.target.checked })
                          }
                          className="rounded border-purple-300"
                        />
                        <ShieldAlert className="h-4 w-4 text-purple-700" />
                        Authorized Admin Override (Audited)
                      </label>
                      {form.adminOverride && (
                        <input
                          required
                          placeholder="Document mandatory override reason (e.g. Insurance TPA guarantee letter received)..."
                          value={form.overrideReason}
                          onChange={(e) =>
                            setForm({ ...form, overrideReason: e.target.value })
                          }
                          className="mt-2.5 w-full rounded-lg border border-purple-300 bg-white px-3 py-2 text-xs"
                        />
                      )}
                    </div>
                  )}

                  <div className="flex justify-end border-t border-slate-200 pt-4">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-60"
                    >
                      <FileCheck2 className="h-4 w-4" />
                      {submitting
                        ? "Finalizing..."
                        : "Complete Discharge & Release Bed"}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}

        {/* Discharge History */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="mb-3 text-base font-semibold text-slate-900">
            Completed Discharges ({discharges.length})
          </h2>
          {discharges.length === 0 ? (
            <p className="text-sm text-slate-500">
              No discharges completed yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <th className="pb-2.5 font-medium">Patient</th>
                    <th className="pb-2.5 font-medium">Bed Released</th>
                    <th className="pb-2.5 font-medium">Final Diagnosis</th>
                    <th className="pb-2.5 font-medium">Discharged At</th>
                    <th className="pb-2.5 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {discharges.map((d) => (
                    <tr key={d.id}>
                      <td className="py-3 pr-3 font-medium text-slate-900">
                        {d.patient.fullName}
                        <div className="font-mono text-xs text-slate-500">
                          {d.patient.uhid}
                        </div>
                      </td>
                      <td className="py-3 pr-3 text-xs text-slate-600">
                        {d.admission.bed.bedNumber} ({d.admission.bed.ward.name})
                      </td>
                      <td className="py-3 pr-3 text-xs text-slate-700">
                        {d.diagnosis}
                      </td>
                      <td className="py-3 pr-3 text-xs text-slate-500">
                        {formatDateTime(d.dischargeAt)}
                      </td>
                      <td className="py-3">
                        <StatusBadge status={d.finalStatus} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}

export default function DischargePage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm">Loading...</div>}>
      <DischargeInner />
    </Suspense>
  );
}

