"use client";

import React, { useState } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { useAuth } from "@/contexts/AuthContext";
import { newId, todayISO, useStore } from "@/lib/store";
import { formatCurrency, formatDate } from "@/lib/utils";
import { CheckCircle2, Printer } from "lucide-react";
import { toast } from "sonner";
import { PAY_MODES, useBilling, useRefunds } from "../../billing/_lib/data";
import { printDocument } from "../../billing/_lib/print";
import { btnPrimary, btnSecondary, cardCls, Field, inputCls } from "../../billing/_lib/ui";

const OPENING_FLOAT = 5000;

interface ShiftClosing {
  id: string;
  date: string;
  cashier: string;
  total: number;
  expectedCash: number;
  countedCash: number;
  remarks: string;
  receiptIds: string[];
  refundIds: string[];
}

const noClosings: ShiftClosing[] = [];

export default function AccountsClosingPage() {
  const { user } = useAuth();
  const { receipts } = useBilling();
  const [refunds] = useRefunds();
  const [closings, setClosings] = useStore("finance:shiftClosings", noClosings);
  const [counted, setCounted] = useState("");
  const [remarks, setRemarks] = useState("");

  const closedReceipts = new Set(closings.flatMap((c) => c.receiptIds));
  const closedRefunds = new Set(closings.flatMap((c) => c.refundIds));
  const open = receipts.filter((r) => !closedReceipts.has(r.id));
  const openRefunds = refunds.filter((r) => r.status === "Processed" && !closedRefunds.has(r.id));

  const collections = PAY_MODES.map((mode) => {
    const list = open.filter((r) => r.mode === mode);
    return { mode, count: list.length, total: list.reduce((a, r) => a + r.amount, 0) };
  });
  const totalInflow = collections.reduce((a, c) => a + c.total, 0);
  const cashIn = collections.find((c) => c.mode === "Cash")?.total ?? 0;
  const cashOut = openRefunds.filter((r) => r.mode === "Cash").reduce((a, r) => a + r.amount, 0);
  const expectedCash = OPENING_FLOAT + cashIn - cashOut;
  const variance = counted.trim() === "" ? null : Number(counted) - expectedCash;
  const nothingToClose = open.length === 0 && openRefunds.length === 0;

  const handleClose = (e: React.FormEvent) => {
    e.preventDefault();
    const value = Number(counted);
    if (counted.trim() === "" || !(value >= 0)) return void toast.error("Enter the physical cash counted (0 or more).");
    if (value !== expectedCash && !remarks.trim()) return void toast.error("Cash does not match. Add a remark explaining the difference.");
    setClosings((prev) => [
      {
        id: newId("shift"),
        date: todayISO(),
        cashier: user.name,
        total: totalInflow,
        expectedCash,
        countedCash: value,
        remarks: remarks.trim(),
        receiptIds: open.map((r) => r.id),
        refundIds: openRefunds.map((r) => r.id),
      },
      ...prev,
    ]);
    setCounted("");
    setRemarks("");
    toast.success("Shift closed and cash handover recorded.");
  };

  const printSheet = () =>
    printDocument({
      title: "Shift Audit Sheet",
      meta: [
        ["Date", formatDate(todayISO())],
        ["Cashier", user.name],
      ],
      columns: ["Mode", "Transactions", "Amount"],
      rows: collections.map((c) => [c.mode, c.count, formatCurrency(c.total)]),
      totals: [
        ["Total Inflow", formatCurrency(totalInflow)],
        ["Opening Cash Float", formatCurrency(OPENING_FLOAT)],
        ["Cash Refunds", formatCurrency(cashOut)],
        ["Expected Cash in Safe", formatCurrency(expectedCash)],
      ],
    });

  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[
          { label: "NuvertOS", href: "/dashboard" },
          { label: "Finance", href: "/billing" },
          { label: "Shift Accounts Closing" },
        ]}
        title="Daily Shift Cashier Accounts Closing & Handover"
        description="Reconcile counter cash, card, UPI and bank collections and hand over the shift."
      >
        <button onClick={printSheet} className={btnSecondary}>
          <Printer className="w-3.5 h-3.5" /> Print Shift Audit Sheet
        </button>
      </PageHeader>

      <div className="max-w-3xl mx-auto space-y-6 text-xs">
        <div className={`${cardCls} flex items-center justify-between gap-3`}>
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400">Current Cashier Shift</span>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-0.5">{formatDate(todayISO())}</h3>
            <p className="text-slate-500">
              Cashier: <strong>{user.name}</strong> • Counter #02 (Main Lobby)
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
            {nothingToClose ? "No Open Transactions" : "Shift Active"}
          </span>
        </div>

        <div className={`${cardCls} space-y-4`}>
          <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">Collections Since Last Closing</h3>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {collections.map((c) => (
              <div key={c.mode} className="py-2.5 flex justify-between items-center">
                <div>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">{c.mode}</span>
                  <span className="text-[11px] text-slate-400 ml-2">({c.count} transactions)</span>
                </div>
                <span className="font-mono font-bold text-sm">{formatCurrency(c.total)}</span>
              </div>
            ))}
          </div>
          <div className="pt-3 border-t border-slate-200 dark:border-slate-700 flex justify-between items-center font-bold text-sm">
            <span>Total Shift Gross Inflow:</span>
            <span className="font-mono text-emerald-600 text-base">{formatCurrency(totalInflow)}</span>
          </div>
          <p className="text-slate-500">
            Expected cash in safe: {formatCurrency(OPENING_FLOAT)} opening float + {formatCurrency(cashIn)} cash received -{" "}
            {formatCurrency(cashOut)} cash refunds = <strong>{formatCurrency(expectedCash)}</strong>
          </p>
        </div>

        <form onSubmit={handleClose} noValidate className={`${cardCls} space-y-4`}>
          <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">Physical Cash Verification & Handover</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Physical Cash Counted (₹)">
              <input type="number" min={0} value={counted} onChange={(e) => setCounted(e.target.value)} className={inputCls} />
            </Field>
            <Field label="Remarks">
              <input value={remarks} onChange={(e) => setRemarks(e.target.value)} className={inputCls} />
            </Field>
          </div>
          {variance !== null && (
            <p className={variance === 0 ? "text-emerald-600 font-semibold" : "text-rose-600 font-semibold"}>
              {variance === 0 ? "Cash matches." : `Difference: ${variance > 0 ? "+" : ""}${formatCurrency(variance)}`}
            </p>
          )}
          <div className="flex justify-end">
            <button type="submit" disabled={nothingToClose} className={btnPrimary}>
              <CheckCircle2 className="w-4 h-4" /> Reconcile & Close Shift
            </button>
          </div>
        </form>

        {closings.length > 0 && (
          <div className={`${cardCls} space-y-2`}>
            <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">Closed Shifts</h3>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {closings.map((c) => (
                <div key={c.id} className="py-2.5 flex justify-between gap-3">
                  <div>
                    <p className="font-semibold">
                      {formatDate(c.date)} • {c.cashier}
                    </p>
                    <p className="text-slate-500">
                      Cash expected {formatCurrency(c.expectedCash)}, counted {formatCurrency(c.countedCash)}
                      {c.remarks && ` • ${c.remarks}`}
                    </p>
                  </div>
                  <span className="font-mono font-bold text-emerald-600">{formatCurrency(c.total)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
