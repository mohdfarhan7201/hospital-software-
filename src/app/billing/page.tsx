"use client";

import React, { useState } from "react";
import Link from "next/link";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable, Column } from "@/components/common/DataTable";
import { StatCard } from "@/components/common/StatCard";
import { StatusBadge } from "@/components/common/StatusBadge";
import { usePatients } from "@/lib/collections";
import { newId, todayISO } from "@/lib/store";
import { BillingInvoice } from "@/types";
import { formatCurrency, formatDate } from "@/lib/utils";
import { IndianRupee, Plus, Printer, Eye, FileCheck2, Trash2, Wallet, Clock } from "lucide-react";
import { toast } from "sonner";
import { invoiceStatus, money, nextNumber, PAY_MODES, PayMode, printInvoice, statusVariant, useBilling } from "./_lib/data";
import { btnPrimary, btnSecondary, btnSuccess, Details, Field, inputCls, Modal } from "./_lib/ui";

type Category = BillingInvoice["items"][number]["category"];

interface BillItemRow {
  id: string;
  description: string;
  category: Category;
  quantity: string;
  unitPrice: string;
  taxPercent: string;
}

const CATEGORIES: Category[] = ["Consultation", "Investigation", "Procedure", "Pharmacy", "Room Rent"];
const DEPARTMENTS = [
  "Cardiology",
  "Orthopaedics",
  "Neurology",
  "Obstetrics & Gynaecology",
  "General Surgery",
  "Pulmonology",
  "Emergency",
  "General Medicine",
];

const blankItem = (): BillItemRow => ({
  id: newId("bi"),
  description: "",
  category: "Consultation",
  quantity: "1",
  unitPrice: "",
  taxPercent: "0",
});

type Row = Omit<BillingInvoice, "items"> & { items: string };

export default function BillingDashboardPage() {
  const { invoices, setInvoices } = useBilling();
  const [patients] = usePatients();
  const [showNewBill, setShowNewBill] = useState(false);
  const [previewId, setPreviewId] = useState<string | null>(null);

  const [patientId, setPatientId] = useState("");
  const [department, setDepartment] = useState(DEPARTMENTS[0]);
  const [paymentMethod, setPaymentMethod] = useState<PayMode>("UPI");
  const [discount, setDiscount] = useState("0");
  const [received, setReceived] = useState("");
  const [items, setItems] = useState<BillItemRow[]>([]);

  const subtotal = money(items.reduce((a, i) => a + (Number(i.quantity) || 0) * (Number(i.unitPrice) || 0), 0));
  const tax = money(
    items.reduce((a, i) => a + ((Number(i.quantity) || 0) * (Number(i.unitPrice) || 0) * (Number(i.taxPercent) || 0)) / 100, 0)
  );
  const discountValue = Number(discount) || 0;
  const total = money(Math.max(0, subtotal + tax - discountValue));
  const paidNow = received.trim() === "" ? total : Number(received);

  const openNewBill = () => {
    setPatientId(patients[0]?.id ?? "");
    setDepartment(DEPARTMENTS[0]);
    setPaymentMethod("UPI");
    setDiscount("0");
    setReceived("");
    setItems([blankItem()]);
    setShowNewBill(true);
  };

  const patchItem = (id: string, patch: Partial<BillItemRow>) =>
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, ...patch } : i)));

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const patient = patients.find((p) => p.id === patientId);
    if (!patient) return void toast.error("Select a patient.");
    if (!items.length) return void toast.error("Add at least one line item.");
    for (const i of items) {
      const qty = Number(i.quantity);
      const price = Number(i.unitPrice);
      const taxPct = Number(i.taxPercent);
      if (!i.description.trim()) return void toast.error("Every line item needs a description.");
      if (!Number.isInteger(qty) || qty < 1) return void toast.error("Quantity must be a whole number of 1 or more.");
      if (!(price > 0)) return void toast.error("Unit price must be greater than zero.");
      if (taxPct < 0 || taxPct > 100) return void toast.error("Tax must be between 0 and 100%.");
    }
    if (discountValue < 0 || discountValue > subtotal + tax) return void toast.error("Discount must be between 0 and the bill amount.");
    if (!(paidNow >= 0) || paidNow > total) return void toast.error("Amount received must be between 0 and the net total.");

    const inv: BillingInvoice = {
      id: newId("inv"),
      billNumber: nextNumber(invoices.map((i) => i.billNumber), "INV"),
      uhid: patient.uhid,
      patientName: patient.fullName,
      patientMobile: patient.mobile,
      billingDate: todayISO(),
      department,
      items: items.map((i) => {
        const base = Number(i.quantity) * Number(i.unitPrice);
        return {
          description: i.description.trim(),
          category: i.category,
          quantity: Number(i.quantity),
          unitPrice: Number(i.unitPrice),
          taxPercent: Number(i.taxPercent) || 0,
          total: money(base * (1 + (Number(i.taxPercent) || 0) / 100)),
        };
      }),
      subtotal,
      tax,
      discount: discountValue,
      totalAmount: total,
      paidAmount: money(paidNow),
      outstandingAmount: money(total - paidNow),
      paymentMethod,
      status: invoiceStatus(total, paidNow),
    };
    setInvoices((prev) => [inv, ...prev]);
    setShowNewBill(false);
    setPreviewId(inv.id);
    toast.success(`Invoice ${inv.billNumber} generated.`);
  };

  const rows: Row[] = invoices.map((i) => ({
    ...i,
    items: i.items.map((it) => `${it.description} x${it.quantity}`).join("; "),
  }));
  const preview = invoices.find((i) => i.id === previewId);
  const active = invoices.filter((i) => i.status !== "Cancelled");

  const columns: Column<Row>[] = [
    {
      header: "Invoice No.",
      accessorKey: "billNumber",
      sortable: true,
      cell: (i) => <span className="font-mono font-bold text-xs text-blue-600 dark:text-blue-400">{i.billNumber}</span>,
    },
    {
      header: "Patient",
      accessorKey: "patientName",
      sortable: true,
      cell: (i) => (
        <div>
          <p className="font-bold text-slate-900 dark:text-slate-100">{i.patientName}</p>
          <p className="text-[11px] font-mono text-slate-400">{i.uhid}</p>
        </div>
      ),
    },
    { header: "Date", accessorKey: "billingDate", sortable: true, cell: (i) => formatDate(i.billingDate) },
    { header: "Department", accessorKey: "department" },
    {
      header: "Total (₹)",
      accessorKey: "totalAmount",
      sortable: true,
      cell: (i) => <span className="font-mono font-bold">{formatCurrency(i.totalAmount)}</span>,
    },
    {
      header: "Paid (₹)",
      accessorKey: "paidAmount",
      cell: (i) => <span className="font-mono font-bold text-emerald-600">{formatCurrency(i.paidAmount)}</span>,
    },
    {
      header: "Due (₹)",
      accessorKey: "outstandingAmount",
      sortable: true,
      cell: (i) => <span className="font-mono font-bold text-rose-600">{formatCurrency(i.outstandingAmount)}</span>,
    },
    { header: "Mode", accessorKey: "paymentMethod" },
    {
      header: "Status",
      accessorKey: "status",
      cell: (i) => <StatusBadge status={i.status} variant={statusVariant(i.status)} />,
    },
    {
      header: "Actions",
      cell: (i) => (
        <button
          onClick={() => setPreviewId(i.id)}
          className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-blue-600"
          title="View & Print Invoice"
          aria-label={`View invoice ${i.billNumber}`}
        >
          <Eye className="w-4 h-4" />
        </button>
      ),
    },
  ];

  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[{ label: "NuvertOS", href: "/dashboard" }, { label: "Billing & Finance" }]}
        title="Patient Billing & Revenue Cashier Console"
        description="OPD & IPD tax invoicing, multi-mode payment collection and receipt generation."
      >
        <Link href="/billing/payments" className={btnSecondary}>
          Collect Payments
        </Link>
        <Link href="/billing/estimates" className={btnSecondary}>
          Bill Estimates
        </Link>
        <button onClick={openNewBill} className={btnPrimary}>
          <Plus className="w-4 h-4" /> Generate New Bill
        </button>
      </PageHeader>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <StatCard title="Total Billed" value={formatCurrency(active.reduce((a, i) => a + i.totalAmount, 0))} subtext={`${active.length} invoices`} icon={IndianRupee} />
        <StatCard title="Collected" value={formatCurrency(active.reduce((a, i) => a + i.paidAmount, 0))} icon={Wallet} iconColor="emerald" />
        <StatCard
          title="Outstanding"
          value={formatCurrency(active.reduce((a, i) => a + i.outstandingAmount, 0))}
          subtext={`${active.filter((i) => i.outstandingAmount > 0).length} bills with dues`}
          icon={Clock}
          iconColor="rose"
        />
      </div>

      <DataTable
        data={rows}
        columns={columns}
        searchPlaceholder="Search by bill number, patient, UHID..."
        searchFields={["billNumber", "patientName", "uhid", "department"]}
        filters={[
          {
            key: "status",
            label: "Status",
            options: ["Paid", "Partially Paid", "Pending", "Refunded", "Cancelled"].map((s) => ({ label: s, value: s })),
          },
        ]}
        exportFileName="nuvertos_invoices"
      />

      {showNewBill && (
        <Modal title="Generate Patient Tax Invoice" wide onClose={() => setShowNewBill(false)}>
          <form onSubmit={handleCreate} noValidate className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Field label="Patient">
                <select value={patientId} onChange={(e) => setPatientId(e.target.value)} className={inputCls}>
                  {patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.fullName} ({p.uhid})
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Department">
                <select value={department} onChange={(e) => setDepartment(e.target.value)} className={inputCls}>
                  {DEPARTMENTS.map((d) => (
                    <option key={d}>{d}</option>
                  ))}
                </select>
              </Field>
              <Field label="Payment Method">
                <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value as PayMode)} className={inputCls}>
                  {PAY_MODES.map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </select>
              </Field>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold">Billed Services & Investigations</span>
                <button type="button" onClick={() => setItems((p) => [...p, blankItem()])} className={btnSecondary}>
                  + Add Line Item
                </button>
              </div>
              {items.map((item) => (
                <div key={item.id} className="grid grid-cols-6 sm:grid-cols-12 gap-2 items-end p-2.5 rounded-lg border border-slate-200 dark:border-slate-700">
                  <Field label="Description" className="col-span-6 sm:col-span-4">
                    <input value={item.description} onChange={(e) => patchItem(item.id, { description: e.target.value })} className={inputCls} />
                  </Field>
                  <Field label="Category" className="col-span-3 sm:col-span-3">
                    <select value={item.category} onChange={(e) => patchItem(item.id, { category: e.target.value as Category })} className={inputCls}>
                      {CATEGORIES.map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Qty" className="col-span-1">
                    <input type="number" min={1} value={item.quantity} onChange={(e) => patchItem(item.id, { quantity: e.target.value })} className={inputCls} />
                  </Field>
                  <Field label="Price ₹" className="col-span-2">
                    <input type="number" min={0} value={item.unitPrice} onChange={(e) => patchItem(item.id, { unitPrice: e.target.value })} className={inputCls} />
                  </Field>
                  <Field label="Tax %" className="col-span-2 sm:col-span-1">
                    <input type="number" min={0} max={100} value={item.taxPercent} onChange={(e) => patchItem(item.id, { taxPercent: e.target.value })} className={inputCls} />
                  </Field>
                  <button
                    type="button"
                    aria-label="Remove line item"
                    onClick={() => setItems((p) => p.filter((i) => i.id !== item.id))}
                    className="col-span-1 flex justify-center pb-2.5 text-rose-500 hover:text-rose-700"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Discount / Concession (₹)">
                <input type="number" min={0} value={discount} onChange={(e) => setDiscount(e.target.value)} className={inputCls} />
              </Field>
              <Field label="Amount Received Now (₹)">
                <input type="number" min={0} placeholder={`Full: ${total}`} value={received} onChange={(e) => setReceived(e.target.value)} className={inputCls} />
              </Field>
            </div>

            <Details
              rows={[
                ["Subtotal", formatCurrency(subtotal)],
                ["Tax", formatCurrency(tax)],
                ["Net Total Payable", formatCurrency(total)],
                ["Balance Due", formatCurrency(Math.max(0, total - (paidNow || 0)))],
              ]}
            />

            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowNewBill(false)} className={btnSecondary}>
                Cancel
              </button>
              <button type="submit" className={btnSuccess}>
                <FileCheck2 className="w-4 h-4" /> Issue Invoice
              </button>
            </div>
          </form>
        </Modal>
      )}

      {preview && (
        <Modal title={`Invoice ${preview.billNumber}`} wide onClose={() => setPreviewId(null)}>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-bold text-sm">{preview.patientName}</p>
              <p className="font-mono text-slate-500">
                {preview.uhid} • {preview.patientMobile}
              </p>
              <p className="text-slate-500">
                {formatDate(preview.billingDate)} • {preview.department} • {preview.paymentMethod}
              </p>
            </div>
            <StatusBadge status={preview.status} variant={statusVariant(preview.status)} />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="border-b text-slate-500">
                <tr>
                  <th className="py-2">Item</th>
                  <th className="py-2 text-center">Qty</th>
                  <th className="py-2 text-right">Unit Price</th>
                  <th className="py-2 text-right">Tax</th>
                  <th className="py-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {preview.items.map((it, i) => (
                  <tr key={`${it.description}-${i}`}>
                    <td className="py-2.5 font-medium">{it.description}</td>
                    <td className="py-2.5 text-center font-mono">{it.quantity}</td>
                    <td className="py-2.5 text-right font-mono">{formatCurrency(it.unitPrice)}</td>
                    <td className="py-2.5 text-right font-mono">{it.taxPercent}%</td>
                    <td className="py-2.5 text-right font-mono font-bold">{formatCurrency(it.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Details
            rows={[
              ["Subtotal", formatCurrency(preview.subtotal)],
              ["Tax", formatCurrency(preview.tax)],
              ["Discount", formatCurrency(preview.discount)],
              ["Grand Total", formatCurrency(preview.totalAmount)],
              ["Paid", formatCurrency(preview.paidAmount)],
              ["Balance Due", formatCurrency(preview.outstandingAmount)],
            ]}
          />
          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <button onClick={() => setPreviewId(null)} className={btnSecondary}>
              Close
            </button>
            {preview.outstandingAmount > 0 && (
              <Link href="/billing/payments" className={btnSuccess}>
                Collect Payment
              </Link>
            )}
            <button onClick={() => printInvoice(preview)} className={btnPrimary}>
              <Printer className="w-4 h-4" /> Print Invoice
            </button>
          </div>
        </Modal>
      )}
    </DashboardShell>
  );
}
