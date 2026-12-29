"use client";

import React from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable, Column } from "@/components/common/DataTable";
import { useAuth } from "@/contexts/AuthContext";
import { canAccess } from "@/config/navigation";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Printer } from "lucide-react";
import { printReceipt, Receipt, useBilling } from "../_lib/data";

export default function ReceiptsPage() {
  const { user } = useAuth();
  const { receipts } = useBilling();

  const columns: Column<Receipt>[] = [
    {
      header: "Receipt No.",
      accessorKey: "receiptNo",
      sortable: true,
      cell: (r) => <span className="font-mono font-bold text-xs text-blue-600">{r.receiptNo}</span>,
    },
    {
      header: "Patient",
      accessorKey: "patientName",
      cell: (r) => (
        <div>
          <p className="font-bold">{r.patientName}</p>
          <p className="text-[11px] font-mono text-slate-400">{r.uhid}</p>
        </div>
      ),
    },
    { header: "Invoice", accessorKey: "billNumber", cell: (r) => <span className="font-mono text-xs">{r.billNumber}</span> },
    { header: "Receipt Date", accessorKey: "date", sortable: true, cell: (r) => formatDate(r.date) },
    {
      header: "Amount Paid",
      accessorKey: "amount",
      sortable: true,
      cell: (r) => <span className="font-mono font-bold text-emerald-600">{formatCurrency(r.amount)}</span>,
    },
    { header: "Mode", accessorKey: "mode" },
    {
      header: "Action",
      cell: (r) => (
        <button
          onClick={() => printReceipt(r)}
          className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-blue-600 flex items-center gap-1 font-semibold text-xs"
        >
          <Printer className="w-3.5 h-3.5" /> Print Receipt
        </button>
      ),
    },
  ];

  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[
          { label: "NuvertOS", href: "/dashboard" },
          { label: "Billing", href: canAccess(user.role, "/billing") ? "/billing" : undefined },
          { label: "Receipts" },
        ]}
        title="Official Money Receipts & Payment Slips"
        description="Search and reprint collection receipts issued across all counters."
      />

      <DataTable
        data={receipts}
        columns={columns}
        searchPlaceholder="Search by receipt no., invoice, patient, UHID..."
        searchFields={["receiptNo", "billNumber", "patientName", "uhid"]}
        filters={[
          { key: "mode", label: "Modes", options: ["Cash", "UPI", "Credit Card", "Net Banking", "Insurance TPA"].map((m) => ({ label: m, value: m })) },
        ]}
        exportFileName="nuvertos_receipts"
      />
    </DashboardShell>
  );
}
