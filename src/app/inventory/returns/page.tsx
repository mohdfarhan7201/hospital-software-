"use client";

import React, { useState } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { useAuth } from "@/contexts/AuthContext";
import { canAccess } from "@/config/navigation";
import { newId, useStore } from "@/lib/store";
import { Plus, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { btnDanger, btnPrimary, cardCls, Field, inputCls, Modal, ModalActions } from "../../billing/_lib/ui";
import { useStock } from "../../pharmacy/_lib/data";

interface IndentReturn {
  id: string;
  returnNo: string;
  fromWard: string;
  medicineId: string;
  medicine: string;
  batch: string;
  quantity: number;
  reason: string;
  status: "Restocked into Pharmacy" | "Awaiting Inspection" | "Rejected";
}

const WARDS = ["Male Medical Ward (Floor 2)", "Female Medical Ward", "Maternity Ward", "Coronary ICU (CCU)", "OT Suite 01", "Emergency"];

const seedReturns: IndentReturn[] = [
  {
    id: "ret-2",
    returnNo: "RET-2026-020",
    fromWard: "OT Suite 01",
    medicineId: "med-4",
    medicine: "Pantocid 40 IV",
    batch: "BN-2026-302",
    quantity: 6,
    reason: "Unopened unused surgical vial return",
    status: "Awaiting Inspection",
  },
  {
    id: "ret-1",
    returnNo: "RET-2026-019",
    fromWard: "Male Medical Ward (Floor 2)",
    medicineId: "med-1",
    medicine: "Augmentin 625 Duo",
    batch: "BN-2026-891",
    quantity: 14,
    reason: "Patient discharged before consuming full course",
    status: "Restocked into Pharmacy",
  },
];

export default function IndentReturnsPage() {
  const { user } = useAuth();
  const { medicines, changeStock } = useStock();
  const [returns, setReturns] = useStore("inventory:returns", seedReturns);
  const [form, setForm] = useState<{ ward: string; medicineId: string; qty: string; reason: string } | null>(null);
  const canInspect = user.role !== "Nurse";

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    const med = medicines.find((m) => m.id === form.medicineId);
    const qty = Number(form.qty);
    if (!med) return void toast.error("Select a medicine.");
    if (!Number.isInteger(qty) || qty < 1) return void toast.error("Quantity must be a whole number of 1 or more.");
    if (!form.reason.trim()) return void toast.error("Enter the reason for the return.");
    const next = returns.reduce((m, r) => Math.max(m, Number(r.returnNo.split("-").pop())), 0) + 1;
    const returnNo = `RET-2026-${String(next).padStart(3, "0")}`;
    setReturns((prev) => [
      {
        id: newId("ret"),
        returnNo,
        fromWard: form.ward,
        medicineId: med.id,
        medicine: med.name,
        batch: med.batchNumber,
        quantity: qty,
        reason: form.reason.trim(),
        status: "Awaiting Inspection",
      },
      ...prev,
    ]);
    setForm(null);
    toast.success(`${returnNo} raised for pharmacy inspection.`);
  };

  const decide = (r: IndentReturn, status: IndentReturn["status"]) => {
    setReturns((prev) => prev.map((x) => (x.id === r.id ? { ...x, status } : x)));
    if (status === "Restocked into Pharmacy") {
      changeStock({ [r.medicineId]: r.quantity });
      toast.success(`${r.quantity} units of ${r.medicine} restocked.`);
    } else {
      toast.info(`${r.returnNo} rejected. Stock unchanged.`);
    }
  };

  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[
          { label: "NuvertOS", href: "/dashboard" },
          { label: "Inventory", href: canAccess(user.role, "/inventory/stock") ? "/inventory/stock" : undefined },
          { label: "Indent Returns" },
        ]}
        title="Ward Medication Returns & Re-Stocking Audit"
        description="Return unopened ward medicines; pharmacy verifies and restocks them."
      >
        <button onClick={() => setForm({ ward: WARDS[0], medicineId: medicines[0]?.id ?? "", qty: "", reason: "" })} className={btnPrimary}>
          <Plus className="w-4 h-4" /> New Return
        </button>
      </PageHeader>

      <div className={cardCls}>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {returns.map((r) => (
            <div key={r.id} className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-bold text-blue-600">{r.returnNo}</span>
                  <StatusBadge status={r.status} variant={r.status === "Rejected" ? "danger" : r.status === "Awaiting Inspection" ? "warning" : "success"} />
                  <span className="text-slate-400">From: {r.fromWard}</span>
                </div>
                <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 mt-1">
                  {r.medicine} ({r.quantity} Units)
                </h3>
                <p className="text-slate-500 font-mono mt-0.5">
                  Batch: {r.batch} • Reason: {r.reason}
                </p>
              </div>
              <div className="self-end md:self-center">
                {r.status === "Awaiting Inspection" && canInspect && (
                  <div className="flex flex-wrap gap-2">
                    <button onClick={() => decide(r, "Restocked into Pharmacy")} className={btnPrimary}>
                      <CheckCircle2 className="w-4 h-4" /> Verify & Re-Stock
                    </button>
                    <button onClick={() => decide(r, "Rejected")} className={btnDanger}>
                      Reject
                    </button>
                  </div>
                )}
                {r.status === "Awaiting Inspection" && !canInspect && <span className="text-amber-600 font-semibold">Awaiting pharmacy</span>}
                {r.status === "Restocked into Pharmacy" && (
                  <span className="text-emerald-600 font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-4 h-4" /> Restocked
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {form && (
        <Modal title="New Ward Return" onClose={() => setForm(null)}>
          <form onSubmit={submit} noValidate className="space-y-3">
            <Field label="From Ward">
              <select value={form.ward} onChange={(e) => setForm({ ...form, ward: e.target.value })} className={inputCls}>
                {WARDS.map((w) => (
                  <option key={w}>{w}</option>
                ))}
              </select>
            </Field>
            <Field label="Medicine">
              <select value={form.medicineId} onChange={(e) => setForm({ ...form, medicineId: e.target.value })} className={inputCls}>
                {medicines.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} (batch {m.batchNumber})
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Quantity">
              <input type="number" min={1} value={form.qty} onChange={(e) => setForm({ ...form, qty: e.target.value })} className={inputCls} />
            </Field>
            <Field label="Reason">
              <input value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} className={inputCls} />
            </Field>
            <ModalActions onCancel={() => setForm(null)} submitLabel="Raise Return" />
          </form>
        </Modal>
      )}
    </DashboardShell>
  );
}
