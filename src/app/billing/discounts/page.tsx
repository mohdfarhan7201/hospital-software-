"use client";

import React, { useState } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { useAuth } from "@/contexts/AuthContext";
import { formatCurrency } from "@/lib/utils";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Concession, invoiceStatus, isCollectable, money, newRecordId, useBilling, useConcessions } from "../_lib/data";
import { btnPrimary, cardCls, Field, inputCls, Modal, ModalActions } from "../_lib/ui";

const CATEGORIES = [
  "Senior Citizen Concession",
  "Staff Welfare Courtesy Concession",
  "BPL / Charity Waiver",
  "Corporate Tie-up Discount",
  "Management Discretion",
];

export default function DiscountsConcessionsPage() {
  const { user } = useAuth();
  const { invoices, setInvoices } = useBilling();
  const [concessions, setConcessions] = useConcessions();
  const [adding, setAdding] = useState(false);
  const [invoiceId, setInvoiceId] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [amount, setAmount] = useState("");
  const [search, setSearch] = useState("");

  const eligible = invoices.filter(isCollectable);
  const selected = invoices.find((i) => i.id === invoiceId);

  // Discounts given at billing time show up here too.
  const fromBills: Concession[] = invoices.flatMap((i) => {
    const logged = concessions.filter((c) => c.billNo === i.billNumber).reduce((a, c) => a + c.amount, 0);
    const extra = money(i.discount - logged);
    return extra > 0
      ? [
          {
            id: `bill-${i.id}`,
            patientName: i.patientName,
            uhid: i.uhid,
            billNo: i.billNumber,
            category: "Discount applied at billing",
            amount: extra,
            approvedBy: "Billing Desk",
          },
        ]
      : [];
  });
  const all = [...fromBills, ...concessions];
  const q = search.trim().toLowerCase();
  const visible = all.filter((c) => `${c.patientName} ${c.uhid} ${c.billNo} ${c.category}`.toLowerCase().includes(q));

  const open = () => {
    if (!eligible.length) return void toast.error("There is no unpaid invoice to discount.");
    setInvoiceId(eligible[0].id);
    setCategory(CATEGORIES[0]);
    setAmount("");
    setAdding(true);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return void toast.error("Select an invoice.");
    const value = Number(amount);
    if (!(value > 0) || value > selected.outstandingAmount) {
      return void toast.error(`Concession must be between 1 and ${formatCurrency(selected.outstandingAmount)}.`);
    }
    setConcessions((prev) => [
      {
        id: newRecordId("dsc"),
        patientName: selected.patientName,
        uhid: selected.uhid,
        billNo: selected.billNumber,
        category,
        amount: value,
        approvedBy: user.name,
      },
      ...prev,
    ]);
    setInvoices((prev) =>
      prev.map((i) => {
        if (i.id !== selected.id) return i;
        const total = money(i.totalAmount - value);
        return {
          ...i,
          discount: money(i.discount + value),
          totalAmount: total,
          outstandingAmount: money(Math.max(0, total - i.paidAmount)),
          status: invoiceStatus(total, i.paidAmount),
        };
      })
    );
    setAdding(false);
    toast.success(`Concession of ${formatCurrency(value)} applied to ${selected.billNumber}.`);
  };

  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[
          { label: "NuvertOS", href: "/dashboard" },
          { label: "Billing", href: "/billing" },
          { label: "Discounts & Concessions" },
        ]}
        title="Billing Concessions & Waiver Approvals"
        description="Apply concessions to unpaid bills and review the discount log."
      >
        <button onClick={open} className={btnPrimary}>
          <Plus className="w-4 h-4" /> Apply Concession
        </button>
      </PageHeader>

      <div className={`${cardCls} space-y-4`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <input aria-label="Search concessions" placeholder="Search by patient, UHID, bill..." value={search} onChange={(e) => setSearch(e.target.value)} className={`${inputCls} max-w-sm`} />
          <p className="font-bold">Total concessions: {formatCurrency(all.reduce((a, c) => a + c.amount, 0))}</p>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {visible.map((c) => (
            <div key={c.id} className="py-4 flex items-center justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">{c.patientName}</h3>
                  <span className="font-mono text-slate-400">({c.uhid})</span>
                  <StatusBadge status="Approved" />
                </div>
                <p className="text-blue-600 font-semibold mt-0.5">{c.category}</p>
                <p className="text-slate-500 mt-0.5">
                  Applied on {c.billNo} • Authorized by {c.approvedBy}
                </p>
              </div>
              <div className="text-right font-mono">
                <span className="text-base font-bold text-emerald-600">{formatCurrency(c.amount)}</span>
                <p className="text-[10px] text-slate-400 font-sans">Concession Applied</p>
              </div>
            </div>
          ))}
          {visible.length === 0 && <p className="py-8 text-center text-slate-400">No concessions found.</p>}
        </div>
      </div>

      {adding && (
        <Modal title="Apply Concession" onClose={() => setAdding(false)}>
          <form onSubmit={submit} noValidate className="space-y-3">
            <Field label="Unpaid Invoice">
              <select value={invoiceId} onChange={(e) => setInvoiceId(e.target.value)} className={inputCls}>
                {eligible.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.billNumber} - {i.patientName} (due {formatCurrency(i.outstandingAmount)})
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Concession Type">
              <select value={category} onChange={(e) => setCategory(e.target.value)} className={inputCls}>
                {CATEGORIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </Field>
            <Field label="Amount (₹)">
              <input type="number" min={0} step="any" value={amount} onChange={(e) => setAmount(e.target.value)} className={inputCls} />
            </Field>
            <ModalActions onCancel={() => setAdding(false)} submitLabel="Approve & Apply" />
          </form>
        </Modal>
      )}
    </DashboardShell>
  );
}
