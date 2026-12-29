"use client";

import React, { useState } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { newId, todayISO, useStore } from "@/lib/store";
import { exportToCSV, formatCurrency, formatDate } from "@/lib/utils";
import { Download, Plus } from "lucide-react";
import { toast } from "sonner";
import { btnPrimary, btnSecondary, cardCls, Field, inputCls, Modal, ModalActions } from "../../billing/_lib/ui";

const SAFE_LIMIT = 25000;

interface PettyCashEntry {
  id: string;
  voucherNo: string;
  date: string;
  type: "Debit (Expense)" | "Credit (Top-up)";
  description: string;
  amount: number;
  handedTo: string;
}

/** Oldest first; balances are derived from this order. */
const seedEntries: PettyCashEntry[] = [
  {
    id: "pc-3",
    voucherNo: "PCV-2026-100",
    date: "2026-11-14",
    type: "Credit (Top-up)",
    description: "Imprest fund monthly replenishment from Main Bank Account",
    amount: 25000,
    handedTo: "Accounts Cashier",
  },
  {
    id: "pc-2",
    voucherNo: "PCV-2026-101",
    date: "2026-11-15",
    type: "Debit (Expense)",
    description: "OPD Reception patient drinking water cans & paper cups refill",
    amount: 1450,
    handedTo: "Housekeeping Supervisor",
  },
  {
    id: "pc-1",
    voucherNo: "PCV-2026-102",
    date: "2026-11-16",
    type: "Debit (Expense)",
    description: "Emergency local medicine purchase (Rare antidote ampoules)",
    amount: 3200,
    handedTo: "Chief Pharmacist",
  },
];

const signed = (e: PettyCashEntry) => (e.type === "Credit (Top-up)" ? e.amount : -e.amount);

export default function PettyCashPage() {
  const [entries, setEntries] = useStore("finance:pettyCash", seedEntries);
  const [adding, setAdding] = useState(false);
  const [type, setType] = useState<PettyCashEntry["type"]>("Debit (Expense)");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [handedTo, setHandedTo] = useState("");

  const balances = entries.reduce<number[]>((acc, e, i) => [...acc, (acc[i - 1] ?? 0) + signed(e)], []);
  const balance = balances[balances.length - 1] ?? 0;
  const ledger = entries.map((e, i) => ({ ...e, balance: balances[i] })).reverse();

  const open = () => {
    setType("Debit (Expense)");
    setDescription("");
    setAmount("");
    setHandedTo("");
    setAdding(true);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const value = Number(amount);
    if (!description.trim() || !handedTo.trim()) return void toast.error("Enter the description and the person.");
    if (!(value > 0)) return void toast.error("Amount must be greater than zero.");
    if (type === "Debit (Expense)" && value > balance) return void toast.error(`Only ${formatCurrency(balance)} is available in petty cash.`);
    if (type === "Credit (Top-up)" && balance + value > SAFE_LIMIT) {
      return void toast.error(`Top-up would exceed the safe limit. Maximum: ${formatCurrency(SAFE_LIMIT - balance)}.`);
    }
    const next = entries.reduce((m, x) => Math.max(m, Number(x.voucherNo.split("-").pop())), 0) + 1;
    setEntries((prev) => [
      ...prev,
      {
        id: newId("pc"),
        voucherNo: `PCV-2026-${next}`,
        date: todayISO(),
        type,
        description: description.trim(),
        amount: value,
        handedTo: handedTo.trim(),
      },
    ]);
    setAdding(false);
    toast.success("Petty cash voucher recorded.");
  };

  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[
          { label: "NuvertOS", href: "/dashboard" },
          { label: "Finance", href: "/billing" },
          { label: "Petty Cash" },
        ]}
        title="Hospital Petty Cash & Imprest Book"
        description="Daily minor cash outflows, emergency local supplies and voucher records."
      >
        <button
          onClick={() => exportToCSV("petty_cash", ledger.map(({ voucherNo, date, type, description, handedTo, amount, balance }) => ({ voucherNo, date, type, description, handedTo, amount, balance })))}
          className={btnSecondary}
        >
          <Download className="w-3.5 h-3.5" /> Export CSV
        </button>
        <button onClick={open} className={btnPrimary}>
          <Plus className="w-4 h-4" /> Issue Petty Cash Voucher
        </button>
      </PageHeader>

      <div className={`${cardCls} space-y-4`}>
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400">Current Imprest Balance</span>
            <p className="text-2xl font-bold font-mono text-emerald-600 mt-0.5">{formatCurrency(balance)}</p>
          </div>
          <span className="text-slate-400 text-xs">Safe Limit: {formatCurrency(SAFE_LIMIT)}</span>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {ledger.map((item) => {
            const credit = item.type === "Credit (Top-up)";
            return (
              <div key={item.id} className="py-3 flex items-center justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-blue-600">{item.voucherNo}</span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        credit
                          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                          : "bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-300"
                      }`}
                    >
                      {item.type}
                    </span>
                    <span className="text-slate-400">{formatDate(item.date)}</span>
                  </div>
                  <p className="font-medium text-slate-800 dark:text-slate-200 mt-1">{item.description}</p>
                  <p className="text-slate-500 mt-0.5">Authorized to: {item.handedTo}</p>
                </div>
                <div className="text-right font-mono shrink-0">
                  <span className={`text-sm font-bold ${credit ? "text-emerald-600" : "text-rose-600"}`}>
                    {credit ? "+" : "-"}
                    {formatCurrency(item.amount)}
                  </span>
                  <p className="text-[10px] text-slate-400 font-sans">Balance: {formatCurrency(item.balance)}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {adding && (
        <Modal title="Issue Petty Cash Voucher" onClose={() => setAdding(false)}>
          <form onSubmit={submit} noValidate className="space-y-3">
            <Field label="Voucher Type">
              <select value={type} onChange={(e) => setType(e.target.value as PettyCashEntry["type"])} className={inputCls}>
                <option>Debit (Expense)</option>
                <option>Credit (Top-up)</option>
              </select>
            </Field>
            <Field label="Description">
              <input value={description} onChange={(e) => setDescription(e.target.value)} className={inputCls} />
            </Field>
            <Field label="Amount (₹)">
              <input type="number" min={0} value={amount} onChange={(e) => setAmount(e.target.value)} className={inputCls} />
            </Field>
            <Field label="Authorized To">
              <input value={handedTo} onChange={(e) => setHandedTo(e.target.value)} className={inputCls} />
            </Field>
            <ModalActions onCancel={() => setAdding(false)} submitLabel="Save Voucher" />
          </form>
        </Modal>
      )}
    </DashboardShell>
  );
}
