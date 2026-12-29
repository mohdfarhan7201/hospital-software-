"use client";

import React, { useState } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { newId, todayISO, useStore } from "@/lib/store";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Plus, Printer } from "lucide-react";
import { toast } from "sonner";
import { printDocument } from "../../billing/_lib/print";
import { btnPrimary, btnSecondary, cardCls, Field, inputCls, Modal, ModalActions } from "../../billing/_lib/ui";
import { useTpas } from "../../insurance/_lib/data";

interface SettlementBatch {
  id: string;
  batchNumber: string;
  tpaName: string;
  claimsCount: number;
  totalClaimed: number;
  settledAmount: number;
  settlementDate: string;
  status: "Settled" | "Under Reconciliation";
  bankRef?: string;
}

const seedBatches: SettlementBatch[] = [
  {
    id: "set-1",
    batchNumber: "SET-TPA-2026-89",
    tpaName: "MediAssist Insurance TPA Pvt Ltd",
    claimsCount: 18,
    totalClaimed: 840000,
    settledAmount: 765000,
    settlementDate: "2026-11-15",
    status: "Settled",
  },
  {
    id: "set-2",
    batchNumber: "SET-TPA-2026-90",
    tpaName: "Family Health Plan Insurance TPA Ltd (FHPL)",
    claimsCount: 12,
    totalClaimed: 520000,
    settledAmount: 480000,
    settlementDate: "2026-11-16",
    status: "Under Reconciliation",
  },
];

export default function BulkSettlementPage() {
  const [batches, setBatches] = useStore("finance:settlementBatches", seedBatches);
  const [tpas] = useTpas();
  const [reconcileId, setReconcileId] = useState<string | null>(null);
  const [bankRef, setBankRef] = useState("");
  const [form, setForm] = useState<Record<string, string> | null>(null);
  const reconciling = batches.find((b) => b.id === reconcileId);

  const reconcile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reconciling) return;
    if (!bankRef.trim()) return void toast.error("Enter the bank UTR / reference number.");
    setBatches((prev) => prev.map((b) => (b.id === reconciling.id ? { ...b, status: "Settled", bankRef: bankRef.trim() } : b)));
    setReconcileId(null);
    toast.success(`${reconciling.batchNumber} reconciled with the bank statement.`);
  };

  const addBatch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    const count = Number(form.count);
    const claimed = Number(form.claimed);
    const credited = Number(form.credited);
    if (!Number.isInteger(count) || count < 1) return void toast.error("Enter the number of claims.");
    if (!(claimed > 0)) return void toast.error("Claimed amount must be greater than zero.");
    if (!(credited >= 0) || credited > claimed) return void toast.error("Credited amount must be between 0 and the claimed amount.");
    const next = batches.reduce((m, b) => Math.max(m, Number(b.batchNumber.split("-").pop())), 0) + 1;
    setBatches((prev) => [
      {
        id: newId("set"),
        batchNumber: `SET-TPA-2026-${next}`,
        tpaName: form.tpa,
        claimsCount: count,
        totalClaimed: claimed,
        settledAmount: credited,
        settlementDate: todayISO(),
        status: "Under Reconciliation",
      },
      ...prev,
    ]);
    setForm(null);
    toast.success("Settlement batch added.");
  };

  const print = (b: SettlementBatch) =>
    printDocument({
      title: `Settlement Advice ${b.batchNumber}`,
      meta: [
        ["TPA", b.tpaName],
        ["Date", formatDate(b.settlementDate)],
        ["Claims", String(b.claimsCount)],
        ["Status", b.status],
        ["Bank Reference", b.bankRef ?? "-"],
      ],
      totals: [
        ["Claimed", formatCurrency(b.totalClaimed)],
        ["Deduction", formatCurrency(b.totalClaimed - b.settledAmount)],
        ["Credited", formatCurrency(b.settledAmount)],
      ],
    });

  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[
          { label: "NuvertOS", href: "/dashboard" },
          { label: "Finance", href: "/billing" },
          { label: "Bulk Settlements" },
        ]}
        title="Insurance TPA Bulk Claim Settlements & Reconciliation"
        description="Reconcile bulk bank credits from TPAs and record TDS/co-pay deductions."
      >
        <button onClick={() => setForm({ tpa: tpas[0]?.name ?? "", count: "", claimed: "", credited: "" })} className={btnPrimary}>
          <Plus className="w-4 h-4" /> Add Settlement Batch
        </button>
      </PageHeader>

      <div className={cardCls}>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {batches.map((b) => (
            <div key={b.id} className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-bold text-blue-600">{b.batchNumber}</span>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">{b.tpaName}</h3>
                  <StatusBadge status={b.status} variant={b.status === "Settled" ? "success" : "warning"} />
                </div>
                <p className="text-slate-500 mt-1">
                  Settlement Date: {formatDate(b.settlementDate)} • Claims: {b.claimsCount}
                  {b.bankRef && ` • UTR: ${b.bankRef}`}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-4 self-end md:self-center">
                {(
                  [
                    ["Claimed", b.totalClaimed, "text-slate-700 dark:text-slate-300"],
                    ["Deduction", b.totalClaimed - b.settledAmount, "text-rose-600"],
                    ["Credited", b.settledAmount, "text-emerald-600"],
                  ] as const
                ).map(([label, value, cls]) => (
                  <div key={label}>
                    <p className="text-[10px] text-slate-400 uppercase">{label}</p>
                    <p className={`font-mono font-bold ${cls}`}>{formatCurrency(value)}</p>
                  </div>
                ))}
                {b.status === "Under Reconciliation" && (
                  <button
                    onClick={() => {
                      setBankRef("");
                      setReconcileId(b.id);
                    }}
                    className={btnPrimary}
                  >
                    Reconcile
                  </button>
                )}
                <button onClick={() => print(b)} className={btnSecondary}>
                  <Printer className="w-3.5 h-3.5" /> Print
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {reconciling && (
        <Modal title={`Reconcile ${reconciling.batchNumber}`} onClose={() => setReconcileId(null)}>
          <form onSubmit={reconcile} noValidate className="space-y-3">
            <p className="text-slate-500">Confirm that {formatCurrency(reconciling.settledAmount)} appears in the bank statement.</p>
            <Field label="Bank UTR / Reference">
              <input value={bankRef} onChange={(e) => setBankRef(e.target.value)} className={inputCls} />
            </Field>
            <ModalActions onCancel={() => setReconcileId(null)} submitLabel="Mark Settled" />
          </form>
        </Modal>
      )}

      {form && (
        <Modal title="Add Settlement Batch" onClose={() => setForm(null)}>
          <form onSubmit={addBatch} noValidate className="space-y-3">
            <Field label="TPA">
              <select value={form.tpa} onChange={(e) => setForm({ ...form, tpa: e.target.value })} className={inputCls}>
                {tpas.map((t) => (
                  <option key={t.id}>{t.name}</option>
                ))}
              </select>
            </Field>
            <Field label="Number of Claims">
              <input type="number" min={1} value={form.count} onChange={(e) => setForm({ ...form, count: e.target.value })} className={inputCls} />
            </Field>
            <Field label="Total Claimed (₹)">
              <input type="number" min={0} value={form.claimed} onChange={(e) => setForm({ ...form, claimed: e.target.value })} className={inputCls} />
            </Field>
            <Field label="Amount Credited (₹)">
              <input type="number" min={0} value={form.credited} onChange={(e) => setForm({ ...form, credited: e.target.value })} className={inputCls} />
            </Field>
            <ModalActions onCancel={() => setForm(null)} submitLabel="Save Batch" />
          </form>
        </Modal>
      )}
    </DashboardShell>
  );
}
