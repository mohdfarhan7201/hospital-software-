"use client";

import React, { useState } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { newId, todayISO, useStore } from "@/lib/store";
import { formatDate } from "@/lib/utils";
import { ArrowLeftRight, Plus, Printer } from "lucide-react";
import { toast } from "sonner";
import { printDocument } from "../../billing/_lib/print";
import { btnPrimary, btnSecondary, btnSuccess, cardCls, Field, inputCls, Modal, ModalActions } from "../../billing/_lib/ui";
import { isExpired, useStock } from "../../pharmacy/_lib/data";

interface StockTransfer {
  id: string;
  transferNo: string;
  fromStore: string;
  toStore: string;
  item: string;
  quantity: number;
  date: string;
  status: "Completed" | "In Transit";
}

const CENTRAL = "Main Central Drug Warehouse";
const SUB_STORES = [
  "OT Emergency Pharmacy Sub-store",
  "Coronary Care Unit (CCU) Emergency Crash Cart",
  "Emergency Room Sub-store",
  "ICU Sub-store",
  "OPD Pharmacy Counter",
];

const seedTransfers: StockTransfer[] = [
  { id: "tr-2", transferNo: "TRF-2026-093", fromStore: CENTRAL, toStore: SUB_STORES[1], item: "Amiodarone 150mg Ampoules", quantity: 20, date: "2026-11-17", status: "In Transit" },
  { id: "tr-1", transferNo: "TRF-2026-092", fromStore: CENTRAL, toStore: SUB_STORES[0], item: "Propofol 1% Injection (20ml)", quantity: 50, date: "2026-11-16", status: "Completed" },
];

export default function StockTransfersPage() {
  const { medicines, changeStock } = useStock();
  const [transfers, setTransfers] = useStore("inventory:transfers", seedTransfers);
  const [form, setForm] = useState<{ medicineId: string; toStore: string; qty: string } | null>(null);
  const available = medicines.filter((m) => m.stockQty > 0 && !isExpired(m));

  const open = () => {
    if (!available.length) return void toast.error("No usable stock is available to transfer.");
    setForm({ medicineId: available[0].id, toStore: SUB_STORES[0], qty: "" });
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    const med = available.find((m) => m.id === form.medicineId);
    const qty = Number(form.qty);
    if (!med) return void toast.error("Select a medicine.");
    if (!Number.isInteger(qty) || qty < 1 || qty > med.stockQty) return void toast.error(`Quantity must be between 1 and ${med.stockQty}.`);
    const next = transfers.reduce((m, t) => Math.max(m, Number(t.transferNo.split("-").pop())), 0) + 1;
    const transferNo = `TRF-2026-${String(next).padStart(3, "0")}`;
    setTransfers((prev) => [
      { id: newId("tr"), transferNo, fromStore: CENTRAL, toStore: form.toStore, item: med.name, quantity: qty, date: todayISO(), status: "In Transit" },
      ...prev,
    ]);
    changeStock({ [med.id]: -qty });
    setForm(null);
    toast.success(`${transferNo} dispatched.`);
  };

  const receive = (t: StockTransfer) => {
    setTransfers((prev) => prev.map((x) => (x.id === t.id ? { ...x, status: "Completed" } : x)));
    toast.success(`${t.transferNo} received at ${t.toStore}.`);
  };

  const print = (t: StockTransfer) =>
    printDocument({
      title: `Gate Pass / Delivery Challan ${t.transferNo}`,
      meta: [
        ["Date", formatDate(t.date)],
        ["From", t.fromStore],
        ["To", t.toStore],
        ["Status", t.status],
      ],
      columns: ["Item", "Quantity"],
      rows: [[t.item, t.quantity]],
      note: "Issued by: ____________        Received by: ____________",
    });

  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[
          { label: "NuvertOS", href: "/dashboard" },
          { label: "Inventory", href: "/inventory/stock" },
          { label: "Department Transfers" },
        ]}
        title="Inter-Department Stock & Pharmacy Transfers"
        description="Move medicines from central stock to sub-stores and crash carts."
      >
        <button onClick={open} className={btnPrimary}>
          <Plus className="w-4 h-4" /> New Stock Transfer
        </button>
      </PageHeader>

      <div className={cardCls}>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {transfers.map((t) => (
            <div key={t.id} className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-bold text-blue-600">{t.transferNo}</span>
                  <StatusBadge status={t.status} variant={t.status === "Completed" ? "success" : "info"} />
                  <span className="text-slate-400">{formatDate(t.date)}</span>
                </div>
                <p className="font-bold text-sm text-slate-900 dark:text-slate-100 mt-1">
                  {t.item} ({t.quantity} Units)
                </p>
                <div className="flex flex-wrap items-center gap-2 text-slate-500 mt-1">
                  <span>From: {t.fromStore}</span>
                  <ArrowLeftRight className="w-3.5 h-3.5 text-blue-500" />
                  <span className="font-semibold text-slate-800 dark:text-slate-200">To: {t.toStore}</span>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 self-end md:self-center">
                {t.status === "In Transit" && (
                  <button onClick={() => receive(t)} className={btnSuccess}>
                    Mark Received
                  </button>
                )}
                <button onClick={() => print(t)} className={btnSecondary}>
                  <Printer className="w-3.5 h-3.5" /> Print Gate Pass
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {form && (
        <Modal title="New Stock Transfer" onClose={() => setForm(null)}>
          <form onSubmit={submit} noValidate className="space-y-3">
            <Field label="Medicine">
              <select value={form.medicineId} onChange={(e) => setForm({ ...form, medicineId: e.target.value })} className={inputCls}>
                {available.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} (stock {m.stockQty})
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Destination">
              <select value={form.toStore} onChange={(e) => setForm({ ...form, toStore: e.target.value })} className={inputCls}>
                {SUB_STORES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </Field>
            <Field label="Quantity">
              <input type="number" min={1} value={form.qty} onChange={(e) => setForm({ ...form, qty: e.target.value })} className={inputCls} />
            </Field>
            <ModalActions onCancel={() => setForm(null)} submitLabel="Dispatch" />
          </form>
        </Modal>
      )}
    </DashboardShell>
  );
}
