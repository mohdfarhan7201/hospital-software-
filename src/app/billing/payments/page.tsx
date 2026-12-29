"use client";

import React, { useState } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable, Column } from "@/components/common/DataTable";
import { StatusBadge } from "@/components/common/StatusBadge";
import { useAuth } from "@/contexts/AuthContext";
import { canAccess } from "@/config/navigation";
import { BillingInvoice } from "@/types";
import { formatCurrency } from "@/lib/utils";
import { CheckCircle, IndianRupee, Printer } from "lucide-react";
import { toast } from "sonner";
import { isCollectable, PAY_MODES, PayMode, printReceipt, Receipt, statusVariant, useBilling } from "../_lib/data";
import { btnPrimary, btnSecondary, btnSuccess, Details, Field, inputCls, Modal, ModalActions } from "../_lib/ui";

type Row = Omit<BillingInvoice, "items">;

export default function PaymentCollectionPage() {
  const { user } = useAuth();
  const { invoices, collect } = useBilling();
  const [payingId, setPayingId] = useState<string | null>(null);
  const [amount, setAmount] = useState("");
  const [mode, setMode] = useState<PayMode>("Cash");
  const [done, setDone] = useState<Receipt | null>(null);

  const paying = invoices.find((i) => i.id === payingId);
  const rows: Row[] = [...invoices]
    .sort((a, b) => b.outstandingAmount - a.outstandingAmount)
    .map((inv) => {
      const row: Partial<BillingInvoice> = { ...inv };
      delete row.items;
      return row as Row;
    });

  const open = (inv: Row) => {
    setPayingId(inv.id);
    setAmount(String(inv.outstandingAmount));
    setMode("Cash");
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!paying) return;
    const value = Number(amount);
    if (!(value > 0)) return void toast.error("Enter an amount greater than zero.");
    if (value > paying.outstandingAmount) {
      return void toast.error(`Amount cannot exceed the outstanding ${formatCurrency(paying.outstandingAmount)}.`);
    }
    const receipt = collect(paying.id, value, mode);
    if (!receipt) return void toast.error("Payment could not be recorded.");
    setPayingId(null);
    setDone(receipt);
    toast.success(`${formatCurrency(value)} collected from ${receipt.patientName}.`);
  };

  const columns: Column<Row>[] = [
    {
      header: "Invoice No.",
      accessorKey: "billNumber",
      sortable: true,
      cell: (i) => <span className="font-mono font-bold text-blue-600">{i.billNumber}</span>,
    },
    {
      header: "Patient",
      accessorKey: "patientName",
      cell: (i) => (
        <div>
          <p className="font-bold">{i.patientName}</p>
          <p className="text-[11px] text-slate-400 font-mono">{i.uhid}</p>
        </div>
      ),
    },
    {
      header: "Total Bill",
      accessorKey: "totalAmount",
      sortable: true,
      cell: (i) => <span className="font-mono font-semibold">{formatCurrency(i.totalAmount)}</span>,
    },
    {
      header: "Outstanding Due",
      accessorKey: "outstandingAmount",
      sortable: true,
      cell: (i) => <span className="font-mono font-bold text-rose-600">{formatCurrency(i.outstandingAmount)}</span>,
    },
    { header: "Status", accessorKey: "status", cell: (i) => <StatusBadge status={i.status} variant={statusVariant(i.status)} /> },
    {
      header: "Action",
      cell: (i) => {
        if (isCollectable(i as BillingInvoice)) {
          return (
            <button onClick={() => open(i)} className={btnSuccess}>
              <IndianRupee className="w-3.5 h-3.5" /> Collect
            </button>
          );
        }
        return (
          <span className="text-emerald-600 font-bold text-xs flex items-center gap-1">
            <CheckCircle className="w-3.5 h-3.5" /> {i.status === "Paid" ? "Settled" : "Closed"}
          </span>
        );
      },
    },
  ];

  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[
          { label: "NuvertOS", href: "/dashboard" },
          { label: "Billing", href: canAccess(user.role, "/billing") ? "/billing" : undefined },
          { label: "Payments" },
        ]}
        title="Payment Collection & Cashier Settlement Console"
        description="Receive counter payments (full or part) by Cash, UPI, Card, Net Banking or TPA."
      />

      <DataTable
        data={rows}
        columns={columns}
        searchPlaceholder="Search by invoice number, patient or UHID..."
        searchFields={["billNumber", "patientName", "uhid"]}
        filters={[
          { key: "status", label: "Status", options: ["Pending", "Partially Paid", "Paid"].map((s) => ({ label: s, value: s })) },
        ]}
        exportFileName="nuvertos_dues"
      />

      {paying && (
        <Modal title={`Collect Payment - ${paying.billNumber}`} onClose={() => setPayingId(null)}>
          <form onSubmit={submit} noValidate className="space-y-3">
            <Details
              rows={[
                ["Patient", paying.patientName],
                ["Bill Total", formatCurrency(paying.totalAmount)],
                ["Already Paid", formatCurrency(paying.paidAmount)],
                ["Outstanding", formatCurrency(paying.outstandingAmount)],
              ]}
            />
            <Field label="Amount (₹)">
              <input type="number" min={0} step="any" value={amount} onChange={(e) => setAmount(e.target.value)} className={inputCls} />
            </Field>
            <Field label="Payment Mode">
              <select value={mode} onChange={(e) => setMode(e.target.value as PayMode)} className={inputCls}>
                {PAY_MODES.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </Field>
            <ModalActions onCancel={() => setPayingId(null)} submitLabel="Record Payment" />
          </form>
        </Modal>
      )}

      {done && (
        <Modal title="Payment Received" onClose={() => setDone(null)}>
          <Details
            rows={[
              ["Receipt No.", done.receiptNo],
              ["Patient", done.patientName],
              ["Invoice", done.billNumber],
              ["Mode", done.mode],
              ["Amount", formatCurrency(done.amount)],
            ]}
          />
          <div className="flex justify-end gap-2">
            <button onClick={() => setDone(null)} className={btnSecondary}>
              Close
            </button>
            <button onClick={() => printReceipt(done)} className={btnPrimary}>
              <Printer className="w-3.5 h-3.5" /> Print Receipt
            </button>
          </div>
        </Modal>
      )}
    </DashboardShell>
  );
}
