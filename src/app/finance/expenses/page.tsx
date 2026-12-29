"use client";

import React, { useState } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable, Column } from "@/components/common/DataTable";
import { StatCard } from "@/components/common/StatCard";
import { StatusBadge } from "@/components/common/StatusBadge";
import { newId, todayISO, useStore } from "@/lib/store";
import { formatCurrency, formatDate } from "@/lib/utils";
import { CheckCircle2, Clock, IndianRupee, Plus } from "lucide-react";
import { toast } from "sonner";
import { btnPrimary, btnSuccess, Field, inputCls, Modal, ModalActions } from "../../billing/_lib/ui";

interface ExpenseItem {
  id: string;
  voucherNo: string;
  category: string;
  vendorName: string;
  date: string;
  amount: number;
  paymentMode: string;
  status: "Approved" | "Paid" | "Pending Approval";
}

const seedExpenses: ExpenseItem[] = [
  {
    id: "exp-1",
    voucherNo: "EXP-2026-041",
    category: "Medical Liquid Oxygen (Cryogenic Cylinder Refill)",
    vendorName: "Inox Air Products Pvt Ltd",
    date: "2026-11-14",
    amount: 145000,
    paymentMode: "NEFT / RTGS",
    status: "Paid",
  },
  {
    id: "exp-2",
    voucherNo: "EXP-2026-042",
    category: "Biomedical Waste Disposal & Incineration Services",
    vendorName: "Medicare Environmental Management Pvt Ltd",
    date: "2026-11-12",
    amount: 38500,
    paymentMode: "Net Banking",
    status: "Paid",
  },
  {
    id: "exp-3",
    voucherNo: "EXP-2026-043",
    category: "Hospital Linen & Sterilized OT Drapes Laundry",
    vendorName: "Apollo Steam Cleaners & Laundry",
    date: "2026-11-16",
    amount: 24000,
    paymentMode: "Cheque",
    status: "Approved",
  },
];

const MODES = ["NEFT / RTGS", "Net Banking", "Cheque", "Cash", "UPI"];

export default function ExpensesManagementPage() {
  const [expenses, setExpenses] = useStore("finance:expenses", seedExpenses);
  const [adding, setAdding] = useState(false);
  const [category, setCategory] = useState("");
  const [vendor, setVendor] = useState("");
  const [date, setDate] = useState("");
  const [amount, setAmount] = useState("");
  const [mode, setMode] = useState(MODES[0]);

  const sum = (status: ExpenseItem["status"]) => expenses.filter((e) => e.status === status).reduce((a, e) => a + e.amount, 0);

  const open = () => {
    setCategory("");
    setVendor("");
    setDate(todayISO());
    setAmount("");
    setMode(MODES[0]);
    setAdding(true);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const value = Number(amount);
    if (!category.trim() || !vendor.trim()) return void toast.error("Enter the category and vendor.");
    if (!date || date > todayISO()) return void toast.error("Enter a voucher date that is not in the future.");
    if (!(value > 0)) return void toast.error("Amount must be greater than zero.");
    const next = expenses.reduce((m, x) => Math.max(m, Number(x.voucherNo.split("-").pop())), 0) + 1;
    setExpenses((prev) => [
      {
        id: newId("exp"),
        voucherNo: `EXP-2026-${String(next).padStart(3, "0")}`,
        category: category.trim(),
        vendorName: vendor.trim(),
        date,
        amount: value,
        paymentMode: mode,
        status: "Pending Approval",
      },
      ...prev,
    ]);
    setAdding(false);
    toast.success("Expense voucher added for approval.");
  };

  const advance = (x: ExpenseItem) => {
    const status = x.status === "Pending Approval" ? "Approved" : "Paid";
    setExpenses((prev) => prev.map((e) => (e.id === x.id ? { ...e, status } : e)));
    toast.success(`${x.voucherNo} marked ${status}.`);
  };

  const columns: Column<ExpenseItem>[] = [
    { header: "Voucher No.", accessorKey: "voucherNo", sortable: true, cell: (e) => <span className="font-mono font-bold text-xs text-blue-600">{e.voucherNo}</span> },
    { header: "Expense Category", accessorKey: "category", cell: (e) => <span className="font-semibold text-slate-800 dark:text-slate-200">{e.category}</span> },
    { header: "Vendor / Supplier", accessorKey: "vendorName" },
    { header: "Date", accessorKey: "date", sortable: true, cell: (e) => formatDate(e.date) },
    { header: "Amount (₹)", accessorKey: "amount", sortable: true, cell: (e) => <span className="font-mono font-bold text-rose-600">{formatCurrency(e.amount)}</span> },
    { header: "Mode", accessorKey: "paymentMode" },
    {
      header: "Status",
      accessorKey: "status",
      cell: (e) => <StatusBadge status={e.status} variant={e.status === "Paid" ? "success" : e.status === "Approved" ? "info" : "warning"} />,
    },
    {
      header: "Action",
      cell: (e) =>
        e.status === "Paid" ? (
          <span className="text-slate-400">-</span>
        ) : (
          <button onClick={() => advance(e)} className={btnSuccess}>
            {e.status === "Pending Approval" ? "Approve" : "Mark Paid"}
          </button>
        ),
    },
  ];

  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[
          { label: "NuvertOS", href: "/dashboard" },
          { label: "Finance", href: "/billing" },
          { label: "Expenses" },
        ]}
        title="Hospital Operational Expenditure (OPEX) Management"
        description="Record vendor bills, waste contracts, utilities, oxygen refills and maintenance."
      >
        <button onClick={open} className={btnPrimary}>
          <Plus className="w-4 h-4" /> Add Expense Voucher
        </button>
      </PageHeader>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <StatCard title="Paid" value={formatCurrency(sum("Paid"))} icon={CheckCircle2} iconColor="emerald" />
        <StatCard title="Approved, Unpaid" value={formatCurrency(sum("Approved"))} icon={IndianRupee} />
        <StatCard title="Pending Approval" value={formatCurrency(sum("Pending Approval"))} icon={Clock} iconColor="amber" />
      </div>

      <DataTable
        data={expenses}
        columns={columns}
        searchPlaceholder="Search expenses..."
        searchFields={["voucherNo", "category", "vendorName"]}
        filters={[{ key: "status", label: "Status", options: ["Pending Approval", "Approved", "Paid"].map((s) => ({ label: s, value: s })) }]}
        exportFileName="nuvertos_expenses"
      />

      {adding && (
        <Modal title="Add Expense Voucher" onClose={() => setAdding(false)}>
          <form onSubmit={submit} noValidate className="space-y-3">
            <Field label="Expense Category">
              <input value={category} onChange={(e) => setCategory(e.target.value)} className={inputCls} />
            </Field>
            <Field label="Vendor / Supplier">
              <input value={vendor} onChange={(e) => setVendor(e.target.value)} className={inputCls} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Date">
                <input type="date" max={todayISO()} value={date} onChange={(e) => setDate(e.target.value)} className={inputCls} />
              </Field>
              <Field label="Amount (₹)">
                <input type="number" min={0} value={amount} onChange={(e) => setAmount(e.target.value)} className={inputCls} />
              </Field>
            </div>
            <Field label="Payment Mode">
              <select value={mode} onChange={(e) => setMode(e.target.value)} className={inputCls}>
                {MODES.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </Field>
            <ModalActions onCancel={() => setAdding(false)} submitLabel="Save Voucher" />
          </form>
        </Modal>
      )}
    </DashboardShell>
  );
}
