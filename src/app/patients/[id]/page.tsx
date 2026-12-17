"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Edit3, Save } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/StatusBadge";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/utils";

interface PatientDetail {
  id: string;
  uhid: string;
  fullName: string;
  age: number;
  dob: string | null;
  gender: string;
  phone: string;
  email: string | null;
  address: string;
  bloodGroup: string | null;
  emergencyContactName: string;
  emergencyContactPhone: string;
  createdAt: string;
  appointments: Array<{
    id: string;
    dateTime: string;
    slot: string;
    department: string;
    reason: string;
    status: string;
    doctor: { name: string; department: string };
    consultation: { diagnosis: string; notes: string; advice: string } | null;
  }>;
  admissions: Array<{
    id: string;
    admissionAt: string;
    department: string;
    reason: string;
    status: string;
    doctor: { name: string };
    bed: { bedNumber: string; ward: { name: string } };
    discharge: { dischargeAt: string; diagnosis: string; finalStatus: string } | null;
  }>;
  bills: Array<{
    id: string;
    billNumber: string;
    grandTotal: number;
    paidAmount: number;
    balance: number;
    paymentStatus: string;
    createdAt: string;
  }>;
}

export default function PatientProfilePage() {
  const params = useParams<{ id: string }>();
  const [patient, setPatient] = useState<PatientDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  async function loadPatient() {
    setLoading(true);
    try {
      const res = await fetch(`/api/patients/${params.id}`);
      if (!res.ok) return;
      const data = await res.json();
      setPatient(data.patient);
      setPhone(data.patient.phone);
      setAddress(data.patient.address);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPatient();
  }, [params.id]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg("");
    try {
      const res = await fetch(`/api/patients/${params.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, address }),
      });
      if (res.ok) {
        setEditing(false);
        setMsg("Patient details updated.");
        loadPatient();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell
      title={patient ? `${patient.fullName} (${patient.uhid})` : "Patient Profile"}
      subtitle="Complete clinical, admission, billing, and discharge history"
    >
      <div className="space-y-6">
        <Link
          href="/patients"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Patient Registry
        </Link>

        {loading ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            Loading patient profile...
          </div>
        ) : !patient ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
            Patient record not found.
          </div>
        ) : (
          <>
            {msg && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
                {msg}
              </div>
            )}

            {/* Demographics Card */}
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <span className="font-mono text-xs font-semibold text-teal-700">
                    {patient.uhid}
                  </span>
                  <h2 className="text-xl font-bold text-slate-900">
                    {patient.fullName}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {patient.age} years • {patient.gender} • Blood Group:{" "}
                    {patient.bloodGroup || "N/A"} • Registered{" "}
                    {formatDate(patient.createdAt)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditing(!editing)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  {editing ? "Cancel Edit" : "Edit Contact"}
                </button>
              </div>

              {editing ? (
                <form onSubmit={handleSave} className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Phone
                    </label>
                    <input
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Address
                    </label>
                    <input
                      required
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <button
                      type="submit"
                      disabled={saving}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700"
                    >
                      <Save className="h-3.5 w-3.5" />
                      {saving ? "Saving..." : "Save Changes"}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-3">
                  <div>
                    <div className="text-xs text-slate-500">Phone & Email</div>
                    <div className="font-medium text-slate-800">{patient.phone}</div>
                    <div className="text-xs text-slate-500">
                      {patient.email || "No email on file"}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Address</div>
                    <div className="font-medium text-slate-800">
                      {patient.address}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Emergency Contact</div>
                    <div className="font-medium text-slate-800">
                      {patient.emergencyContactName}
                    </div>
                    <div className="text-xs text-slate-500">
                      {patient.emergencyContactPhone}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Appointments & Consultations */}
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
              <h3 className="mb-3 text-base font-semibold text-slate-900">
                Appointments & Consultations ({patient.appointments.length})
              </h3>
              {patient.appointments.length === 0 ? (
                <p className="text-sm text-slate-500">No appointments recorded.</p>
              ) : (
                <div className="space-y-3">
                  {patient.appointments.map((appt) => (
                    <div
                      key={appt.id}
                      className="rounded-lg border border-slate-200 p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-semibold text-slate-900">
                            {appt.doctor.name}
                          </span>{" "}
                          <span className="text-xs text-slate-500">
                            ({appt.department}) • {formatDate(appt.dateTime)} at{" "}
                            {appt.slot}
                          </span>
                        </div>
                        <StatusBadge status={appt.status} />
                      </div>
                      <p className="mt-1 text-xs text-slate-600">
                        Reason: {appt.reason}
                      </p>
                      {appt.consultation && (
                        <div className="mt-3 rounded-md bg-slate-50 p-3 text-xs text-slate-700">
                          <div>
                            <strong>Diagnosis:</strong> {appt.consultation.diagnosis}
                          </div>
                          <div className="mt-1">
                            <strong>Notes:</strong> {appt.consultation.notes}
                          </div>
                          {appt.consultation.advice && (
                            <div className="mt-1">
                              <strong>Advice:</strong> {appt.consultation.advice}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Admissions & Discharges */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
                <h3 className="mb-3 text-base font-semibold text-slate-900">
                  IPD Admissions & Discharge ({patient.admissions.length})
                </h3>
                {patient.admissions.length === 0 ? (
                  <p className="text-sm text-slate-500">No IPD admissions.</p>
                ) : (
                  <div className="space-y-3">
                    {patient.admissions.map((adm) => (
                      <div
                        key={adm.id}
                        className="rounded-lg border border-slate-200 p-3.5 text-sm"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-slate-900">
                            Bed {adm.bed.bedNumber} ({adm.bed.ward.name})
                          </span>
                          <StatusBadge status={adm.status} />
                        </div>
                        <div className="mt-1 text-xs text-slate-600">
                          Doctor: {adm.doctor.name} • Admitted{" "}
                          {formatDateTime(adm.admissionAt)}
                        </div>
                        <div className="mt-1 text-xs text-slate-500">
                          Reason: {adm.reason}
                        </div>
                        {adm.discharge && (
                          <div className="mt-2 rounded bg-emerald-50/70 p-2 text-xs text-emerald-900">
                            Discharged {formatDateTime(adm.discharge.dischargeAt)} •{" "}
                            <StatusBadge status={adm.discharge.finalStatus} />
                            <div className="mt-1">
                              Final Diagnosis: {adm.discharge.diagnosis}
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Billing History */}
              <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
                <h3 className="mb-3 text-base font-semibold text-slate-900">
                  Billing History ({patient.bills.length})
                </h3>
                {patient.bills.length === 0 ? (
                  <p className="text-sm text-slate-500">No bills generated.</p>
                ) : (
                  <div className="space-y-3">
                    {patient.bills.map((bill) => (
                      <div
                        key={bill.id}
                        className="rounded-lg border border-slate-200 p-3.5 text-sm"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-xs font-semibold text-slate-800">
                            {bill.billNumber}
                          </span>
                          <StatusBadge status={bill.paymentStatus} />
                        </div>
                        <div className="mt-2 flex justify-between text-xs text-slate-600">
                          <span>Total: {formatCurrency(bill.grandTotal)}</span>
                          <span>Paid: {formatCurrency(bill.paidAmount)}</span>
                          <span className="font-semibold text-rose-600">
                            Bal: {formatCurrency(bill.balance)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}

