"use client";

import React, { useState } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { useAuth } from "@/contexts/AuthContext";
import { canAccess } from "@/config/navigation";
import { usePatients } from "@/lib/collections";
import { newId, todayISO, useStore } from "@/lib/store";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Plus, Printer } from "lucide-react";
import { toast } from "sonner";
import { isCollectable, PAY_MODES, PayMode, useBilling } from "../_lib/data";
import { printDocument } from "../_lib/print";
import { btnPrimary, btnSecondary, btnSuccess, cardCls, Empty, Field, inputCls, Modal, ModalActions } from "../_lib/ui";
import { seedDeposits, type DepositEntry } from "../_lib/deposits";


export default function DepositsManagementPage() {
  const { user } = useAuth();
  const { invoices, collect } = useBilling();
  const [patients] = usePatients();
  const [deposits, setDeposits] = useStore("billing:deposits", seedDeposits);
  const [search, setSearch] = useState("");

  const [adding, setAdding] = useState(false);
  const [patientId, setPatientId] = useState("");
  const [amount, setAmount] = useState("");
  const [mode, setMode] = useState<PayMode>("Cash");
  const [remarks, setRemarks] = useState("");

  const [adjustId, setAdjustId] = useState<string | null>(null);
  const [invoiceId, setInvoiceId] = useState("");
  const [adjustAmount, setAdjustAmount] = useState("");

  const dues = (uhid: string) => invoices.filter((i) => i.uhid === uhid && isCollectable(i));
  const adjusting = deposits.find((d) => d.id === adjustId);

  const openAdd = () => {
    setPatientId(patients[0]?.id ?? "");
    setAmount("");
    setMode("Cash");
    setRemarks("");
    setAdding(true);
  };

  const submitDeposit = (e: React.FormEvent) => {
    e.preventDefault();
    const patient = patients.find((p) => p.id === patientId);
    const value = Number(amount);
    if (!patient) return void toast.error("Select a patient.");
    if (!(value > 0)) return void toast.error("Deposit amount must be greater than zero.");
    setDeposits((prev) => [
      {
        id: newId("dep"),
        uhid: patient.uhid,
        patientName: patient.fullName,
        depositDate: todayISO(),
        amount: value,
        mode,
        balanceRemaining: value,
        remarks: remarks.trim() || "Advance deposit",
      },
      ...prev,
    ]);
    setAdding(false);
    toast.success(`Deposit of ${formatCurrency(value)} recorded.`);
  };

  const openAdjust = (d: DepositEntry) => {
    const first = dues(d.uhid)[0];
    if (!first) return;
    setAdjustId(d.id);
    setInvoiceId(first.id);
    setAdjustAmount(String(Math.min(d.balanceRemaining, first.outstandingAmount)));
  };

  const submitAdjust = (e: React.FormEvent) => {
    e.preventDefault();
    const inv = invoices.find((i) => i.id === invoiceId);
    if (!adjusting || !inv) return;
    const value = Number(adjustAmount);
    const max = Math.min(adjusting.balanceRemaining, inv.outstandingAmount);
    if (!(value > 0) || value > max) return void toast.error(`Amount must be between 1 and ${formatCurrency(max)}.`);
    if (!collect(inv.id, value, adjusting.mode)) return void toast.error("Adjustment failed.");
    setDeposits((prev) => prev.map((d) => (d.id === adjusting.id ? { ...d, balanceRemaining: d.balanceRemaining - value } : d)));
    setAdjustId(null);
    toast.success(`${formatCurrency(value)} adjusted against ${inv.billNumber}.`);
  };

  const print = (d: DepositEntry) =>
    printDocument({
      title: "Advance Deposit Receipt",
      meta: [
        ["Date", formatDate(d.depositDate)],
        ["Patient", `${d.patientName} (${d.uhid})`],
        ["Mode", d.mode],
        ["Remarks", d.remarks],
      ],
      totals: [
        ["Deposited", formatCurrency(d.amount)],
        ["Balance Remaining", formatCurrency(d.balanceRemaining)],
      ],
    });

  const q = search.trim().toLowerCase();
  const visible = deposits.filter((d) => `${d.patientName} ${d.uhid}`.toLowerCase().includes(q));

  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[
          { label: "NuvertOS", href: "/dashboard" },
          { label: "Billing", href: canAccess(user.role, "/billing") ? "/billing" : undefined },
          { label: "Deposits" },
        ]}
        title="Patient Advance Deposits & IPD Running Ledger"
        description="Track admission security deposits, adjust them against bills and see balances."
      >
        <button onClick={openAdd} className={btnPrimary}>
          <Plus className="w-4 h-4" /> Record Deposit
        </button>
      </PageHeader>

      <div className={`${cardCls} space-y-4`}>
        <input aria-label="Search deposits" placeholder="Search by patient name or UHID..." value={search} onChange={(e) => setSearch(e.target.value)} className={`${inputCls} max-w-sm`} />
        {visible.length === 0 && <Empty text="No deposits found." />}
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {visible.map((d) => (
            <div key={d.id} className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">{d.patientName}</h3>
                  <span className="font-mono text-slate-400">({d.uhid})</span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300">Mode: {d.mode}</span>
                </div>
                <p className="text-slate-500 mt-1">
                  Deposited On: {formatDate(d.depositDate)} • {d.remarks}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-4 self-end md:self-center">
                <div className="font-mono">
                  <p className="text-[10px] text-slate-400 uppercase font-sans">Total Deposited</p>
                  <p className="font-bold text-slate-800 dark:text-slate-200">{formatCurrency(d.amount)}</p>
                </div>
                <div className="font-mono">
                  <p className="text-[10px] text-slate-400 uppercase font-sans">Remaining</p>
                  <p className="font-bold text-emerald-600">{formatCurrency(d.balanceRemaining)}</p>
                </div>
                {d.balanceRemaining > 0 && dues(d.uhid).length > 0 && (
                  <button onClick={() => openAdjust(d)} className={btnSuccess}>
                    Adjust Against Bill
                  </button>
                )}
                <button onClick={() => print(d)} className={btnSecondary}>
                  <Printer className="w-3.5 h-3.5" /> Print
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {adding && (
        <Modal title="Record Advance Deposit" onClose={() => setAdding(false)}>
          <form onSubmit={submitDeposit} noValidate className="space-y-3">
            <Field label="Patient">
              <select value={patientId} onChange={(e) => setPatientId(e.target.value)} className={inputCls}>
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.fullName} ({p.uhid})
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Amount (₹)">
              <input type="number" min={0} value={amount} onChange={(e) => setAmount(e.target.value)} className={inputCls} />
            </Field>
            <Field label="Payment Mode">
              <select value={mode} onChange={(e) => setMode(e.target.value as PayMode)} className={inputCls}>
                {PAY_MODES.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </Field>
            <Field label="Remarks">
              <input value={remarks} onChange={(e) => setRemarks(e.target.value)} className={inputCls} />
            </Field>
            <ModalActions onCancel={() => setAdding(false)} submitLabel="Save Deposit" />
          </form>
        </Modal>
      )}

      {adjusting && (
        <Modal title={`Adjust Deposit - ${adjusting.patientName}`} onClose={() => setAdjustId(null)}>
          <form onSubmit={submitAdjust} noValidate className="space-y-3">
            <p className="text-slate-500">Available deposit: {formatCurrency(adjusting.balanceRemaining)}</p>
            <Field label="Unpaid Invoice">
              <select
                value={invoiceId}
                onChange={(e) => {
                  setInvoiceId(e.target.value);
                  const inv = invoices.find((i) => i.id === e.target.value);
                  if (inv) setAdjustAmount(String(Math.min(adjusting.balanceRemaining, inv.outstandingAmount)));
                }}
                className={inputCls}
              >
                {dues(adjusting.uhid).map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.billNumber} - due {formatCurrency(i.outstandingAmount)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Amount to Adjust (₹)">
              <input type="number" min={0} step="any" value={adjustAmount} onChange={(e) => setAdjustAmount(e.target.value)} className={inputCls} />
            </Field>
            <ModalActions onCancel={() => setAdjustId(null)} submitLabel="Adjust" />
          </form>
        </Modal>
      )}
    </DashboardShell>
  );
}
