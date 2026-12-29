"use client";

import React, { useState } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { newId, todayISO, useStore } from "@/lib/store";
import { Medicine } from "@/types";
import { formatCurrency, formatDate } from "@/lib/utils";
import { AlertTriangle, Clock, ShieldAlert, Printer } from "lucide-react";
import { toast } from "sonner";
import { printDocument } from "../../billing/_lib/print";
import { btnDanger, btnSecondary, cardCls, Empty } from "../../billing/_lib/ui";
import { daysLeft, useStock } from "../../pharmacy/_lib/data";

interface DebitNote {
  id: string;
  noteNo: string;
  date: string;
  medicine: string;
  batch: string;
  manufacturer: string;
  qty: number;
  value: number;
}

const noNotes: DebitNote[] = [];

const WINDOWS = [
  { key: "all", label: "All Batches", max: Infinity },
  { key: "expired", label: "Expired", max: -1 },
  { key: "30", label: "Within 30 Days", max: 30 },
  { key: "60", label: "Within 60 Days", max: 60 },
  { key: "90", label: "Within 90 Days", max: 90 },
];

function band(days: number) {
  if (days < 0) return { label: "Expired", variant: "danger" as const };
  if (days <= 30) return { label: "Expiring in 30 Days", variant: "danger" as const };
  if (days <= 90) return { label: "Expiring in 90 Days", variant: "warning" as const };
  return { label: "Safe", variant: "success" as const };
}

export default function ExpiryTrackingPage() {
  const { medicines, changeStock } = useStock();
  const [notes, setNotes] = useStore("inventory:debitNotes", noNotes);
  const [windowKey, setWindowKey] = useState("all");

  const inStock = medicines.filter((m) => m.stockQty > 0).sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));
  const selected = WINDOWS.find((w) => w.key === windowKey)!;
  const visible = inStock.filter((m) => daysLeft(m.expiryDate) <= selected.max);

  const expired = inStock.filter((m) => daysLeft(m.expiryDate) < 0);
  const soon = inStock.filter((m) => daysLeft(m.expiryDate) >= 0 && daysLeft(m.expiryDate) <= 90);
  const safe = inStock.length - expired.length - soon.length;
  const units = (list: Medicine[]) => list.reduce((a, m) => a + m.stockQty, 0);

  const printNote = (n: DebitNote) =>
    printDocument({
      title: `Supplier Debit Note ${n.noteNo}`,
      meta: [
        ["Date", formatDate(n.date)],
        ["Manufacturer", n.manufacturer],
      ],
      columns: ["Medicine", "Batch", "Qty", "Value"],
      rows: [[n.medicine, n.batch, n.qty, formatCurrency(n.value)]],
      totals: [["Debit Amount", formatCurrency(n.value)]],
    });

  const returnToSupplier = (m: Medicine) => {
    if (!window.confirm(`Return all ${m.stockQty} units of ${m.name} (batch ${m.batchNumber}) to the supplier?`)) return;
    const noteNo = `DN-2026-${String(notes.length + 1).padStart(4, "0")}`;
    setNotes((prev) => [
      {
        id: newId("dn"),
        noteNo,
        date: todayISO(),
        medicine: m.name,
        batch: m.batchNumber,
        manufacturer: m.manufacturer,
        qty: m.stockQty,
        value: m.stockQty * m.purchasePrice,
      },
      ...prev,
    ]);
    changeStock({ [m.id]: -m.stockQty });
    toast.success(`Debit note ${noteNo} raised. Batch removed from stock.`);
  };

  const cards = [
    { title: "Expired", list: expired, icon: AlertTriangle, cls: "text-rose-600" },
    { title: "Expiring within 90 Days", list: soon, icon: Clock, cls: "text-amber-600" },
  ];

  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[
          { label: "NuvertOS", href: "/dashboard" },
          { label: "Inventory", href: "/inventory/stock" },
          { label: "Expiry Tracking" },
        ]}
        title="Drug Expiry Tracking & Quarantine Protocol"
        description="Watch near-expiry medicines and return them to suppliers with a debit note."
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        {cards.map((c) => (
          <div key={c.title} className={`${cardCls} flex items-center justify-between`}>
            <div>
              <p className={`font-bold uppercase ${c.cls}`}>{c.title}</p>
              <p className={`text-2xl font-bold font-mono mt-1 ${c.cls}`}>{c.list.length} Batch(es)</p>
              <p className="text-slate-500 mt-0.5">{units(c.list)} units</p>
            </div>
            <c.icon className={`w-8 h-8 opacity-60 ${c.cls}`} />
          </div>
        ))}
        <div className={`${cardCls} flex items-center justify-between`}>
          <div>
            <p className="font-bold uppercase text-emerald-600">Safe Shelf Validity</p>
            <p className="text-2xl font-bold font-mono text-emerald-600 mt-1">{inStock.length ? Math.round((safe / inStock.length) * 100) : 100}%</p>
            <p className="text-slate-500 mt-0.5">
              {safe} of {inStock.length} batches beyond 90 days
            </p>
          </div>
          <ShieldAlert className="w-8 h-8 text-emerald-500 opacity-60" />
        </div>
      </div>

      <div className={`${cardCls} space-y-4`}>
        <div className="flex flex-wrap gap-2">
          {WINDOWS.map((w) => (
            <button
              key={w.key}
              onClick={() => setWindowKey(w.key)}
              aria-pressed={windowKey === w.key}
              className={`px-3 py-1.5 rounded-lg font-semibold border ${
                windowKey === w.key ? "bg-blue-600 border-blue-600 text-white" : "border-slate-200 dark:border-slate-700"
              }`}
            >
              {w.label}
            </button>
          ))}
        </div>

        {visible.length === 0 && <Empty text="No batches in this window." />}
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {visible.map((m) => {
            const days = daysLeft(m.expiryDate);
            return (
              <div key={m.id} className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">{m.name}</h3>
                    <span className="font-mono text-slate-400">Batch: {m.batchNumber}</span>
                    <StatusBadge status={band(days).label} variant={band(days).variant} />
                  </div>
                  <p className="text-slate-500 mt-1">
                    Manufacturer: {m.manufacturer} • Stock: <strong>{m.stockQty} Units</strong>
                  </p>
                  <p className={`font-mono font-bold mt-0.5 ${days <= 90 ? "text-rose-600 dark:text-rose-400" : "text-slate-500"}`}>
                    Expiry: {formatDate(m.expiryDate)} ({days < 0 ? `expired ${-days} days ago` : `${days} days remaining`})
                  </p>
                </div>
                <button onClick={() => returnToSupplier(m)} className={`${btnDanger} self-end md:self-center`}>
                  Return to Supplier / Debit Note
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {notes.length > 0 && (
        <div className={`${cardCls} mt-6 space-y-2`}>
          <h2 className="font-bold text-sm text-slate-900 dark:text-slate-100">Debit Notes Raised</h2>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {notes.map((n) => (
              <div key={n.id} className="py-2.5 flex items-center justify-between gap-3">
                <p>
                  <span className="font-mono font-bold text-blue-600">{n.noteNo}</span> • {n.medicine} ({n.batch}) • {n.qty} units •{" "}
                  {formatCurrency(n.value)} • {formatDate(n.date)}
                </p>
                <button onClick={() => printNote(n)} className={btnSecondary}>
                  <Printer className="w-3.5 h-3.5" /> Print
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
