"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BedDouble, Plus, X } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/StatusBadge";
import { formatCurrency, formatDateTime } from "@/lib/utils";

interface Bed {
  id: string;
  bedNumber: string;
  status: string;
  admissions: Array<{
    patient: { id: string; uhid: string; fullName: string };
  }>;
}

interface Ward {
  id: string;
  name: string;
  type: string;
  dailyRate: number;
  beds: Bed[];
}

interface Admission {
  id: string;
  admissionAt: string;
  department: string;
  reason: string;
  status: string;
  patient: { id: string; uhid: string; fullName: string };
  doctor: { id: string; name: string };
  bed: { id: string; bedNumber: string; ward: { name: string } };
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

export default function AdmissionsPage() {
  const [wards, setWards] = useState<Ward[]>([]);
  const [admissions, setAdmissions] = useState<Admission[]>([]);
  const [patients, setPatients] = useState<PatientOption[]>([]);
  const [doctors, setDoctors] = useState<DoctorOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [form, setForm] = useState({
    patientId: "",
    doctorId: "",
    bedId: "",
    department: "",
    reason: "",
  });

  async function loadData() {
    setLoading(true);
    try {
      const [bedsRes, admRes, patRes, docRes] = await Promise.all([
        fetch("/api/beds"),
        fetch("/api/admissions"),
        fetch("/api/patients"),
        fetch("/api/doctors"),
      ]);
      const [bedsData, admData, patData, docData] = await Promise.all([
        bedsRes.json(),
        admRes.json(),
        patRes.json(),
        docRes.json(),
      ]);
      const wardList: Ward[] = bedsData.wards || [];
      setWards(wardList);
      setAdmissions(admData.admissions || []);
      setPatients(patData.patients || []);
      setDoctors(docData.doctors || []);

      const firstAvailBed = wardList
        .flatMap((w) => w.beds)
        .find((b) => b.status === "AVAILABLE");

      setForm((prev) => ({
        ...prev,
        patientId: prev.patientId || patData.patients?.[0]?.id || "",
        doctorId: prev.doctorId || docData.doctors?.[0]?.id || "",
        department: prev.department || docData.doctors?.[0]?.department || "",
        bedId: firstAvailBed?.id || "",
      }));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const availableBeds = wards.flatMap((w) =>
    w.beds
      .filter((b) => b.status === "AVAILABLE")
      .map((b) => ({
        ...b,
        wardName: w.name,
        dailyRate: w.dailyRate,
      }))
  );

  async function handleAdmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/admissions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Failed to admit patient");
      return;
    }
    setShowModal(false);
    setSuccess(
      `Admitted ${data.admission.patient.fullName} to Bed ${data.admission.bed.bedNumber}`
    );
    setForm((prev) => ({ ...prev, reason: "" }));
    loadData();
  }

  async function toggleBedStatus(bedId: string, nextStatus: string) {
    const res = await fetch(`/api/beds/${bedId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) loadData();
  }

  return (
    <AppShell
      title="IPD Admissions & Bed Management"
      subtitle="Allocate available beds, monitor ward occupancy, and manage inpatients"
    >
      <div className="space-y-6">
        {success && (
          <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            <span>{success}</span>
            <button type="button" onClick={() => setSuccess("")}>
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => {
              setError("");
              setShowModal(true);
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
          >
            <Plus className="h-4 w-4" />
            Admit Patient & Allocate Bed
          </button>
        </div>

        {/* Ward & Bed Board */}
        {loading ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            Loading ward & bed board...
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {wards.map((ward) => (
              <div
                key={ward.id}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
              >
                <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <div>
                    <h3 className="font-semibold text-slate-900">{ward.name}</h3>
                    <p className="text-xs text-slate-500">
                      {ward.type.replace(/_/g, " ")} •{" "}
                      {formatCurrency(ward.dailyRate)} / day
                    </p>
                  </div>
                  <span className="text-xs font-medium text-slate-600">
                    {ward.beds.filter((b) => b.status === "AVAILABLE").length} /{" "}
                    {ward.beds.length} available
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {ward.beds.map((bed) => {
                    const occupant = bed.admissions[0]?.patient;
                    return (
                      <div
                        key={bed.id}
                        className={`rounded-lg border p-3 ${
                          bed.status === "AVAILABLE"
                            ? "border-emerald-200 bg-emerald-50/40"
                            : bed.status === "OCCUPIED"
                            ? "border-rose-200 bg-rose-50/40"
                            : "border-slate-200 bg-slate-50"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="flex items-center gap-1 font-mono text-xs font-bold text-slate-900">
                            <BedDouble className="h-3.5 w-3.5" />
                            {bed.bedNumber}
                          </span>
                        </div>
                        <div className="mt-1.5">
                          <StatusBadge status={bed.status} />
                        </div>
                        {occupant ? (
                          <div className="mt-2 truncate text-[11px] font-medium text-slate-700">
                            {occupant.fullName}
                          </div>
                        ) : (
                          <div className="mt-2 flex gap-1">
                            {bed.status !== "AVAILABLE" && (
                              <button
                                type="button"
                                onClick={() => toggleBedStatus(bed.id, "AVAILABLE")}
                                className="rounded bg-white px-1.5 py-0.5 text-[10px] font-medium text-emerald-700 shadow-2xs ring-1 ring-emerald-200 hover:bg-emerald-50"
                              >
                                Mark Avail
                              </button>
                            )}
                            {bed.status === "AVAILABLE" && (
                              <button
                                type="button"
                                onClick={() => toggleBedStatus(bed.id, "CLEANING")}
                                className="rounded bg-white px-1.5 py-0.5 text-[10px] font-medium text-amber-700 shadow-2xs ring-1 ring-amber-200 hover:bg-amber-50"
                              >
                                Cleaning
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Admissions List */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="mb-4 text-base font-semibold text-slate-900">
            Inpatient Admissions ({admissions.length})
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="pb-2.5 font-medium">Patient</th>
                  <th className="pb-2.5 font-medium">Ward / Bed</th>
                  <th className="pb-2.5 font-medium">Attending Doctor</th>
                  <th className="pb-2.5 font-medium">Admitted At</th>
                  <th className="pb-2.5 font-medium">Status</th>
                  <th className="pb-2.5 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {admissions.map((adm) => (
                  <tr key={adm.id} className="hover:bg-slate-50">
                    <td className="py-3 pr-3">
                      <Link
                        href={`/patients/${adm.patient.id}`}
                        className="font-medium text-slate-900 hover:text-teal-600"
                      >
                        {adm.patient.fullName}
                      </Link>
                      <div className="font-mono text-xs text-slate-500">
                        {adm.patient.uhid}
                      </div>
                    </td>
                    <td className="py-3 pr-3">
                      <span className="font-mono text-xs font-semibold text-teal-700">
                        {adm.bed.bedNumber}
                      </span>
                      <div className="text-xs text-slate-500">
                        {adm.bed.ward.name}
                      </div>
                    </td>
                    <td className="py-3 pr-3">
                      <div className="text-slate-800">{adm.doctor.name}</div>
                      <div className="text-xs text-slate-500">
                        {adm.department}
                      </div>
                    </td>
                    <td className="py-3 pr-3 text-xs text-slate-600">
                      {formatDateTime(adm.admissionAt)}
                    </td>
                    <td className="py-3 pr-3">
                      <StatusBadge status={adm.status} />
                    </td>
                    <td className="py-3 text-right">
                      {adm.status === "ADMITTED" && (
                        <Link
                          href={`/discharge?admissionId=${adm.id}`}
                          className="rounded border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                        >
                          Discharge
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Admit Patient Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-lg font-bold text-slate-900">
                Admit Patient (IPD)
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

            <form onSubmit={handleAdmit} className="space-y-3.5">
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
                  Attending Doctor *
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

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Select Available Bed *
                </label>
                {availableBeds.length === 0 ? (
                  <div className="rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-700">
                    No available beds right now.
                  </div>
                ) : (
                  <select
                    required
                    value={form.bedId}
                    onChange={(e) => setForm({ ...form, bedId: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    {availableBeds.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.bedNumber} — {b.wardName} ({formatCurrency(b.dailyRate)}/day)
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Reason for Admission *
                </label>
                <textarea
                  required
                  rows={2}
                  value={form.reason}
                  onChange={(e) => setForm({ ...form, reason: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  placeholder="Clinical indication for inpatient admission..."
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
                  disabled={availableBeds.length === 0}
                  className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
                >
                  Admit & Lock Bed
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}

