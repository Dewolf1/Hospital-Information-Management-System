"use client";

import { useEffect, useState } from "react";
import { CreditCard, Plus, Receipt, X } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/StatusBadge";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import { calculateBillTotals } from "@/lib/billing";

interface BillItem {
  id: string;
  category: string;
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

interface Payment {
  id: string;
  amount: number;
  mode: string;
  reference: string | null;
  paidAt: string;
  recordedBy: { name: string };
}

interface Bill {
  id: string;
  billNumber: string;
  subtotal: number;
  discount: number;
  taxRate: number;
  taxAmount: number;
  grandTotal: number;
  paidAmount: number;
  balance: number;
  paymentStatus: string;
  createdAt: string;
  patient: { id: string; uhid: string; fullName: string };
  admission: {
    id: string;
    bed: { bedNumber: string; ward: { name: string } };
  } | null;
  items: BillItem[];
  payments: Payment[];
}

interface PatientOption {
  id: string;
  uhid: string;
  fullName: string;
}

interface AdmissionOption {
  id: string;
  patient: { id: string; fullName: string; uhid: string };
  bed: { bedNumber: string; ward: { name: string; dailyRate: number } };
}

const CATEGORIES = [
  "CONSULTATION",
  "ROOM_BED",
  "PROCEDURE",
  "LAB",
  "PHARMACY",
  "OTHER",
];

export default function BillingPage() {
  const [bills, setBills] = useState<Bill[]>([]);
  const [patients, setPatients] = useState<PatientOption[]>([]);
  const [admissions, setAdmissions] = useState<AdmissionOption[]>([]);
  const [selectedBillId, setSelectedBillId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // New Bill Form
  const [newBill, setNewBill] = useState({
    patientId: "",
    admissionId: "",
    discount: 0,
    taxRate: 5,
    items: [
      {
        category: "ROOM_BED",
        description: "Inpatient Bed Charge (1 Day)",
        quantity: 1,
        unitPrice: 1500,
      },
      {
        category: "CONSULTATION",
        description: "Doctor Consultation Fee",
        quantity: 1,
        unitPrice: 800,
      },
    ],
  });

  // Add Item Form
  const [addItem, setAddItem] = useState({
    category: "LAB",
    description: "",
    quantity: 1,
    unitPrice: 500,
  });

  // Record Payment Form
  const [payForm, setPayForm] = useState({
    amount: "",
    mode: "UPI",
    reference: "",
  });

  async function loadAll() {
    setLoading(true);
    try {
      const [billsRes, patRes, admRes] = await Promise.all([
        fetch("/api/bills"),
        fetch("/api/patients"),
        fetch("/api/admissions?status=ADMITTED"),
      ]);
      const [billsData, patData, admData] = await Promise.all([
        billsRes.json(),
        patRes.json(),
        admRes.json(),
      ]);
      const billList: Bill[] = billsData.bills || [];
      setBills(billList);
      setPatients(patData.patients || []);
      setAdmissions(admData.admissions || []);

      if (!selectedBillId && billList.length > 0) {
        setSelectedBillId(billList[0].id);
      }
      if (!newBill.patientId && patData.patients?.length) {
        setNewBill((prev) => ({ ...prev, patientId: patData.patients[0].id }));
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  const selectedBill = bills.find((b) => b.id === selectedBillId);
  const previewTotals = calculateBillTotals(
    newBill.items,
    newBill.discount,
    newBill.taxRate,
    0
  );

  async function handleCreateBill(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/bills", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...newBill,
        admissionId: newBill.admissionId || null,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Failed to create bill");
      return;
    }
    setShowCreateModal(false);
    setSuccess(`Bill ${data.bill.billNumber} created.`);
    setSelectedBillId(data.bill.id);
    loadAll();
  }

  async function handleAddItem(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedBill) return;
    setError("");
    const res = await fetch(`/api/bills/${selectedBill.id}/items`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(addItem),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Failed to add charge");
      return;
    }
    setAddItem({ category: "LAB", description: "", quantity: 1, unitPrice: 500 });
    setSuccess("Charge line added and totals recalculated.");
    loadAll();
  }

  async function handlePayment(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedBill) return;
    setError("");
    const res = await fetch(`/api/bills/${selectedBill.id}/payments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payForm),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Failed to record payment");
      return;
    }
    setPayForm({ amount: "", mode: "UPI", reference: "" });
    setSuccess("Payment recorded successfully.");
    loadAll();
  }

  return (
    <AppShell
      title="Billing & Payments"
      subtitle="Generate itemized invoices, add charges, and track payments & balances"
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
        {error && (
          <div className="flex items-center justify-between rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            <span>{error}</span>
            <button type="button" onClick={() => setError("")}>
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => {
              setError("");
              setShowCreateModal(true);
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
          >
            <Receipt className="h-4 w-4" />
            Create Itemized Bill
          </button>
        </div>

        {loading ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            Loading bills...
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Bills List */}
            <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
              <h2 className="mb-2 text-sm font-semibold uppercase tracking-wider text-slate-500">
                Invoices ({bills.length})
              </h2>
              {bills.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setSelectedBillId(b.id)}
                  className={`w-full rounded-lg border p-3 text-left transition-colors ${
                    selectedBillId === b.id
                      ? "border-teal-600 bg-teal-50/70"
                      : "border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-slate-800">
                      {b.billNumber}
                    </span>
                    <StatusBadge status={b.paymentStatus} />
                  </div>
                  <div className="mt-1 text-sm font-semibold text-slate-900">
                    {b.patient.fullName}
                  </div>
                  <div className="mt-1 flex justify-between text-xs text-slate-600">
                    <span>Total: {formatCurrency(b.grandTotal)}</span>
                    <span className="font-semibold text-rose-600">
                      Bal: {formatCurrency(b.balance)}
                    </span>
                  </div>
                </button>
              ))}
            </div>

            {/* Selected Bill Detail */}
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-2">
              {!selectedBill ? (
                <div className="py-12 text-center text-sm text-slate-500">
                  Select an invoice to view details or record a payment.
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
                    <div>
                      <span className="font-mono text-xs font-semibold text-teal-700">
                        {selectedBill.billNumber}
                      </span>
                      <h2 className="text-xl font-bold text-slate-900">
                        {selectedBill.patient.fullName} (
                        {selectedBill.patient.uhid})
                      </h2>
                      <p className="text-xs text-slate-500">
                        Created {formatDateTime(selectedBill.createdAt)}
                        {selectedBill.admission &&
                          ` • Bed ${selectedBill.admission.bed.bedNumber}`}
                      </p>
                    </div>
                    <StatusBadge status={selectedBill.paymentStatus} />
                  </div>

                  {/* Line Items */}
                  <div>
                    <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Itemized Charges
                    </h3>
                    <div className="overflow-x-auto rounded-lg border border-slate-200">
                      <table className="w-full text-left text-sm">
                        <thead className="bg-slate-50 text-xs text-slate-500">
                          <tr>
                            <th className="px-3 py-2">Category</th>
                            <th className="px-3 py-2">Description</th>
                            <th className="px-3 py-2 text-right">Qty</th>
                            <th className="px-3 py-2 text-right">Rate</th>
                            <th className="px-3 py-2 text-right">Total</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {selectedBill.items.map((item) => (
                            <tr key={item.id}>
                              <td className="px-3 py-2 text-xs font-medium text-slate-600">
                                {item.category.replace(/_/g, " ")}
                              </td>
                              <td className="px-3 py-2 text-slate-800">
                                {item.description}
                              </td>
                              <td className="px-3 py-2 text-right">
                                {item.quantity}
                              </td>
                              <td className="px-3 py-2 text-right">
                                {formatCurrency(item.unitPrice)}
                              </td>
                              <td className="px-3 py-2 text-right font-medium">
                                {formatCurrency(item.total)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Add Charge Line */}
                    <form
                      onSubmit={handleAddItem}
                      className="mt-3 grid grid-cols-1 gap-2 rounded-lg bg-slate-50 p-3 sm:grid-cols-12"
                    >
                      <select
                        value={addItem.category}
                        onChange={(e) =>
                          setAddItem({ ...addItem, category: e.target.value })
                        }
                        className="rounded border border-slate-300 bg-white px-2 py-1.5 text-xs sm:col-span-3"
                      >
                        {CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c.replace(/_/g, " ")}
                          </option>
                        ))}
                      </select>
                      <input
                        required
                        placeholder="Charge description..."
                        value={addItem.description}
                        onChange={(e) =>
                          setAddItem({
                            ...addItem,
                            description: e.target.value,
                          })
                        }
                        className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs sm:col-span-4"
                      />
                      <input
                        type="number"
                        min={1}
                        required
                        value={addItem.quantity}
                        onChange={(e) =>
                          setAddItem({
                            ...addItem,
                            quantity: Number(e.target.value),
                          })
                        }
                        className="rounded border border-slate-300 bg-white px-2 py-1.5 text-xs sm:col-span-1"
                      />
                      <input
                        type="number"
                        min={0}
                        required
                        value={addItem.unitPrice}
                        onChange={(e) =>
                          setAddItem({
                            ...addItem,
                            unitPrice: Number(e.target.value),
                          })
                        }
                        className="rounded border border-slate-300 bg-white px-2 py-1.5 text-xs sm:col-span-2"
                      />
                      <button
                        type="submit"
                        className="rounded bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-900 sm:col-span-2"
                      >
                        + Add Line
                      </button>
                    </form>
                  </div>

                  {/* Totals Summary */}
                  <div className="grid grid-cols-2 gap-4 rounded-xl bg-slate-50 p-4 text-sm sm:grid-cols-5">
                    <div>
                      <div className="text-xs text-slate-500">Subtotal</div>
                      <div className="font-semibold">
                        {formatCurrency(selectedBill.subtotal)}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500">Discount</div>
                      <div className="font-semibold">
                        -{formatCurrency(selectedBill.discount)}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500">
                        Tax ({selectedBill.taxRate}%)
                      </div>
                      <div className="font-semibold">
                        {formatCurrency(selectedBill.taxAmount)}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500">Grand Total</div>
                      <div className="font-bold text-slate-900">
                        {formatCurrency(selectedBill.grandTotal)}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500">
                        Outstanding Balance
                      </div>
                      <div className="text-base font-bold text-rose-600">
                        {formatCurrency(selectedBill.balance)}
                      </div>
                    </div>
                  </div>

                  {/* Record Payment */}
                  {selectedBill.balance > 0 && (
                    <form
                      onSubmit={handlePayment}
                      className="rounded-xl border border-teal-200 bg-teal-50/40 p-4"
                    >
                      <h3 className="mb-2.5 flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                        <CreditCard className="h-4 w-4 text-teal-700" />
                        Record Payment
                      </h3>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                        <input
                          type="number"
                          step="0.01"
                          min="1"
                          max={selectedBill.balance}
                          required
                          placeholder={`Max ${selectedBill.balance}`}
                          value={payForm.amount}
                          onChange={(e) =>
                            setPayForm({ ...payForm, amount: e.target.value })
                          }
                          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                        />
                        <select
                          value={payForm.mode}
                          onChange={(e) =>
                            setPayForm({ ...payForm, mode: e.target.value })
                          }
                          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                        >
                          <option value="UPI">UPI</option>
                          <option value="CARD">Card</option>
                          <option value="CASH">Cash</option>
                          <option value="BANK_TRANSFER">Bank Transfer</option>
                          <option value="INSURANCE">Insurance</option>
                        </select>
                        <input
                          placeholder="Txn Reference (optional)"
                          value={payForm.reference}
                          onChange={(e) =>
                            setPayForm({ ...payForm, reference: e.target.value })
                          }
                          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setPayForm({
                                ...payForm,
                                amount: String(selectedBill.balance),
                              })
                            }
                            className="rounded-lg border border-teal-300 bg-white px-2.5 py-2 text-xs font-medium text-teal-700 hover:bg-teal-50"
                          >
                            Full
                          </button>
                          <button
                            type="submit"
                            className="flex-1 rounded-lg bg-teal-600 px-3 py-2 text-sm font-semibold text-white hover:bg-teal-700"
                          >
                            Pay
                          </button>
                        </div>
                      </div>
                    </form>
                  )}

                  {/* Payments History */}
                  {selectedBill.payments.length > 0 && (
                    <div>
                      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Payment Receipts
                      </h3>
                      <div className="space-y-1.5 text-xs">
                        {selectedBill.payments.map((p) => (
                          <div
                            key={p.id}
                            className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2"
                          >
                            <span>
                              <strong>{formatCurrency(p.amount)}</strong> via{" "}
                              {p.mode}
                              {p.reference ? ` (${p.reference})` : ""}
                            </span>
                            <span className="text-slate-500">
                              {formatDateTime(p.paidAt)} • {p.recordedBy.name}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Create Bill Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-lg font-bold text-slate-900">
                Create Itemized Bill
              </h2>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateBill} className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Patient *
                  </label>
                  <select
                    required
                    value={newBill.patientId}
                    onChange={(e) =>
                      setNewBill({ ...newBill, patientId: e.target.value })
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
                    Link IPD Admission (optional)
                  </label>
                  <select
                    value={newBill.admissionId}
                    onChange={(e) =>
                      setNewBill({ ...newBill, admissionId: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="">None (OPD / General)</option>
                    {admissions.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.patient.fullName} — Bed {a.bed.bedNumber}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="text-xs font-semibold uppercase text-slate-600">
                    Bill Line Items
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setNewBill({
                        ...newBill,
                        items: [
                          ...newBill.items,
                          {
                            category: "OTHER",
                            description: "",
                            quantity: 1,
                            unitPrice: 500,
                          },
                        ],
                      })
                    }
                    className="inline-flex items-center gap-1 text-xs font-medium text-teal-600 hover:underline"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Row
                  </button>
                </div>
                <div className="space-y-2">
                  {newBill.items.map((item, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-2">
                      <select
                        value={item.category}
                        onChange={(e) => {
                          const next = [...newBill.items];
                          next[idx].category = e.target.value;
                          setNewBill({ ...newBill, items: next });
                        }}
                        className="col-span-3 rounded border border-slate-300 px-2 py-1.5 text-xs"
                      >
                        {CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c.replace(/_/g, " ")}
                          </option>
                        ))}
                      </select>
                      <input
                        required
                        placeholder="Description"
                        value={item.description}
                        onChange={(e) => {
                          const next = [...newBill.items];
                          next[idx].description = e.target.value;
                          setNewBill({ ...newBill, items: next });
                        }}
                        className="col-span-5 rounded border border-slate-300 px-2.5 py-1.5 text-xs"
                      />
                      <input
                        type="number"
                        min={1}
                        required
                        value={item.quantity}
                        onChange={(e) => {
                          const next = [...newBill.items];
                          next[idx].quantity = Number(e.target.value);
                          setNewBill({ ...newBill, items: next });
                        }}
                        className="col-span-2 rounded border border-slate-300 px-2 py-1.5 text-xs"
                      />
                      <input
                        type="number"
                        min={0}
                        required
                        value={item.unitPrice}
                        onChange={(e) => {
                          const next = [...newBill.items];
                          next[idx].unitPrice = Number(e.target.value);
                          setNewBill({ ...newBill, items: next });
                        }}
                        className="col-span-2 rounded border border-slate-300 px-2 py-1.5 text-xs"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block text-xs text-slate-600">
                    Discount (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={newBill.discount}
                    onChange={(e) =>
                      setNewBill({
                        ...newBill,
                        discount: Number(e.target.value),
                      })
                    }
                    className="w-full rounded border border-slate-300 px-2.5 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-600">
                    Tax (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={newBill.taxRate}
                    onChange={(e) =>
                      setNewBill({
                        ...newBill,
                        taxRate: Number(e.target.value),
                      })
                    }
                    className="w-full rounded border border-slate-300 px-2.5 py-1.5 text-sm"
                  />
                </div>
                <div className="col-span-2 flex items-end justify-end">
                  <div className="text-right">
                    <div className="text-xs text-slate-500">Grand Total</div>
                    <div className="text-lg font-bold text-slate-900">
                      {formatCurrency(previewTotals.grandTotal)}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
                >
                  Generate Bill
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}

