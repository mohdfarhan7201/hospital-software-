"use client";

import React, { useState } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { useAuth } from "@/contexts/AuthContext";
import { formatCurrency } from "@/lib/utils";
import { Plus, CheckCircle, Printer } from "lucide-react";
import { toast } from "sonner";
import { newRecordId, PAY_MODES, PayMode, RefundRecord, useBilling, useRefunds } from "../_lib/data";
import { printDocument } from "../_lib/print";
import { btnDanger, btnPrimary, btnSecondary, btnSuccess, cardCls, Empty, Field, inputCls, Modal, ModalActions } from "../_lib/ui";

export default function RefundsPage() {
  const { user } = useAuth();
  const { invoices, setInvoices } = useBilling();
  const [refunds, setRefunds] = useRefunds();
  const [showForm, setShowForm] = useState(false);
  const [billNo, setBillNo] = useState("");
  const [amount, setAmount] = useState("");
  const [mode, setMode] = useState<PayMode>("Cash");
  const [reason, setReason] = useState("");
  const [filter, setFilter] = useState("All");

  /** Money paid on a bill that is not already refunded or waiting for approval. */
  const refundable = (number: string) => {
    const inv = invoices.find((i) => i.billNumber === number);
    if (!inv) return 0;
    const used = refunds
      .filter((r) => r.originalBill === number && r.status !== "Rejected")
      .reduce((a, r) => a + r.amount, 0);
    return Math.max(0, inv.paidAmount - used);
  };
  const eligible = invoices.filter((i) => refundable(i.billNumber) > 0);

  const openForm = () => {
    if (!eligible.length) return void toast.error("There is no paid invoice with a refundable balance.");
    setBillNo(eligible[0].billNumber);
    setAmount("");
    setReason("");
    setMode("Cash");
    setShowForm(true);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const inv = invoices.find((i) => i.billNumber === billNo);
    const value = Number(amount);
    const max = refundable(billNo);
    if (!inv) return void toast.error("Select an invoice.");
    if (!(value > 0) || value > max) return void toast.error(`Refund amount must be between 1 and ${formatCurrency(max)}.`);
    if (!reason.trim()) return void toast.error("Enter the reason for the refund.");
    const nextNo = refunds.reduce((m, r) => Math.max(m, Number(r.refundNumber.split("-").pop())), 0) + 1;
    setRefunds((prev) => [
      {
        id: newRecordId("ref"),
        refundNumber: `RF-2026-${String(nextNo).padStart(4, "0")}`,
        patientName: inv.patientName,
        uhid: inv.uhid,
        originalBill: inv.billNumber,
        amount: value,
        reason: reason.trim(),
        approvedBy: "Awaiting approval",
        mode,
        status: "Pending Approval",
      },
      ...prev,
    ]);
    setShowForm(false);
    toast.success("Refund request raised for approval.");
  };

  const decide = (ref: RefundRecord, status: "Processed" | "Rejected") => {
    setRefunds((prev) => prev.map((r) => (r.id === ref.id ? { ...r, status, approvedBy: user.name } : r)));
    if (status === "Processed") {
      const processed = refunds
        .filter((r) => r.originalBill === ref.originalBill && r.status === "Processed")
        .reduce((a, r) => a + r.amount, ref.amount);
      setInvoices((prev) =>
        prev.map((i) =>
          i.billNumber === ref.originalBill && processed >= i.paidAmount && i.outstandingAmount === 0
            ? { ...i, status: "Refunded" }
            : i
        )
      );
      toast.success(`Refund ${ref.refundNumber} approved and paid out.`);
    } else {
      toast.info(`Refund ${ref.refundNumber} rejected.`);
    }
  };

  const print = (r: RefundRecord) =>
    printDocument({
      title: `Refund Voucher ${r.refundNumber}`,
      meta: [
        ["Patient", `${r.patientName} (${r.uhid})`],
        ["Original Invoice", r.originalBill],
        ["Reason", r.reason],
        ["Mode", r.mode],
        ["Status", r.status],
        ["Approved By", r.approvedBy],
      ],
      totals: [["Refund Amount", formatCurrency(r.amount)]],
    });

  const visible = refunds.filter((r) => filter === "All" || r.status === filter);

  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[
          { label: "NuvertOS", href: "/dashboard" },
          { label: "Billing", href: "/billing" },
          { label: "Refunds" },
        ]}
        title="Refund Management & Deposit Reversals"
        description="Raise, approve and reject billing refund requests."
      >
        <select aria-label="Filter refunds" value={filter} onChange={(e) => setFilter(e.target.value)} className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
          {["All", "Pending Approval", "Processed", "Rejected"].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <button onClick={openForm} className={btnPrimary}>
          <Plus className="w-4 h-4" /> New Refund Request
        </button>
      </PageHeader>

      <div className={cardCls}>
        {visible.length === 0 && <Empty text="No refunds to show." />}
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {visible.map((r) => (
            <div key={r.id} className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-bold text-rose-600">{r.refundNumber}</span>
                  <h3 className="font-bold text-slate-900 dark:text-slate-100">{r.patientName}</h3>
                  <span className="font-mono text-slate-400">({r.uhid})</span>
                  <StatusBadge
                    status={r.status}
                    variant={r.status === "Processed" ? "success" : r.status === "Rejected" ? "danger" : "warning"}
                  />
                </div>
                <p className="text-slate-500 mt-1">
                  Original Invoice: <strong>{r.originalBill}</strong> • Mode: {r.mode} • Approved By: {r.approvedBy}
                </p>
                <p className="text-slate-600 dark:text-slate-300 italic mt-0.5">Reason: {r.reason}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2 self-end md:self-center">
                <span className="font-mono font-bold text-sm text-rose-600 mr-2">{formatCurrency(r.amount)}</span>
                {r.status === "Pending Approval" && (
                  <>
                    <button onClick={() => decide(r, "Processed")} className={btnSuccess}>
                      <CheckCircle className="w-3.5 h-3.5" /> Approve Refund
                    </button>
                    <button onClick={() => decide(r, "Rejected")} className={btnDanger}>
                      Reject
                    </button>
                  </>
                )}
                <button onClick={() => print(r)} className={btnSecondary}>
                  <Printer className="w-3.5 h-3.5" /> Print
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {showForm && (
        <Modal title="New Refund Request" onClose={() => setShowForm(false)}>
          <form onSubmit={submit} noValidate className="space-y-3">
            <Field label="Paid Invoice">
              <select value={billNo} onChange={(e) => setBillNo(e.target.value)} className={inputCls}>
                {eligible.map((i) => (
                  <option key={i.id} value={i.billNumber}>
                    {i.billNumber} - {i.patientName}
                  </option>
                ))}
              </select>
            </Field>
            <p className="text-slate-500">Refundable balance: {formatCurrency(refundable(billNo))}</p>
            <Field label="Refund Amount (₹)">
              <input type="number" min={0} step="any" value={amount} onChange={(e) => setAmount(e.target.value)} className={inputCls} />
            </Field>
            <Field label="Refund Mode">
              <select value={mode} onChange={(e) => setMode(e.target.value as PayMode)} className={inputCls}>
                {PAY_MODES.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </Field>
            <Field label="Reason">
              <input value={reason} onChange={(e) => setReason(e.target.value)} className={inputCls} />
            </Field>
            <ModalActions onCancel={() => setShowForm(false)} submitLabel="Submit Request" />
          </form>
        </Modal>
      )}
    </DashboardShell>
  );
}
