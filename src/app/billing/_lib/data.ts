"use client";

import { BillingInvoice } from "@/types";
import { useInvoices } from "@/lib/collections";
import { newId, todayISO, useStore } from "@/lib/store";
import { formatCurrency, formatDate } from "@/lib/utils";
import { printDocument } from "./print";

export type PayMode = BillingInvoice["paymentMethod"];

export const PAY_MODES: PayMode[] = ["Cash", "UPI", "Credit Card", "Net Banking", "Insurance TPA"];

export const money = (n: number) => Math.round(n * 100) / 100;

export function invoiceStatus(total: number, paid: number): BillingInvoice["status"] {
  if (total - paid <= 0) return "Paid";
  return paid > 0 ? "Partially Paid" : "Pending";
}

export function statusVariant(status: BillingInvoice["status"]) {
  if (status === "Paid") return "success" as const;
  if (status === "Partially Paid") return "warning" as const;
  if (status === "Pending") return "danger" as const;
  return "neutral" as const;
}

export const isCollectable = (i: BillingInvoice) =>
  i.outstandingAmount > 0 && i.status !== "Cancelled" && i.status !== "Refunded";

/** Next running document number, e.g. INV-2026-00896. */
export function nextNumber(existing: string[], prefix: string, start = 1) {
  const max = existing.reduce((m, n) => Math.max(m, Number(/(\d+)(?!.*\d)/.exec(n)?.[1] ?? 0)), start - 1);
  return `${prefix}-${todayISO().slice(0, 4)}-${String(max + 1).padStart(5, "0")}`;
}

/* ---------- receipts ---------- */

export interface Receipt {
  id: string;
  receiptNo: string;
  invoiceId: string;
  billNumber: string;
  uhid: string;
  patientName: string;
  date: string;
  amount: number;
  mode: PayMode;
}

const noReceipts: Receipt[] = [];

function makeReceipt(inv: BillingInvoice, amount: number, mode: PayMode, date: string, index: number): Receipt {
  const base = `RCP-${inv.billNumber.replace("INV-", "")}`;
  return {
    id: `rcp-${inv.id}-${index}`,
    receiptNo: index > 1 ? `${base}-${index}` : base,
    invoiceId: inv.id,
    billNumber: inv.billNumber,
    uhid: inv.uhid,
    patientName: inv.patientName,
    date,
    amount: money(amount),
    mode,
  };
}

/** Money already paid on a bill that has no receipt entry yet (e.g. paid at billing time). */
function unreceipted(inv: BillingInvoice, ledger: Receipt[]): Receipt | null {
  const own = ledger.filter((r) => r.invoiceId === inv.id);
  const rest = money(inv.paidAmount - own.reduce((a, r) => a + r.amount, 0));
  return rest > 0 ? makeReceipt(inv, rest, inv.paymentMethod, inv.billingDate, own.length + 1) : null;
}

/** Invoices plus the receipts that belong to them. Collect money only through `collect`. */
export function useBilling() {
  const [invoices, setInvoices] = useInvoices();
  const [ledger, setLedger] = useStore("billing:receipts", noReceipts);

  const receipts = [...ledger, ...invoices.map((i) => unreceipted(i, ledger)).filter((r): r is Receipt => !!r)].sort(
    (a, b) => b.date.localeCompare(a.date) || b.receiptNo.localeCompare(a.receiptNo)
  );

  const collect = (invoiceId: string, amount: number, mode: PayMode): Receipt | null => {
    const inv = invoices.find((i) => i.id === invoiceId);
    if (!inv || !(amount > 0) || amount > inv.outstandingAmount + 0.001) return null;
    const earlier = unreceipted(inv, ledger);
    const count = ledger.filter((r) => r.invoiceId === inv.id).length + (earlier ? 1 : 0);
    const receipt = makeReceipt(inv, amount, mode, todayISO(), count + 1);
    setLedger((prev) => [receipt, ...(earlier ? [earlier] : []), ...prev]);
    setInvoices((prev) =>
      prev.map((i) => {
        if (i.id !== invoiceId) return i;
        const paid = money(i.paidAmount + amount);
        return {
          ...i,
          paidAmount: paid,
          outstandingAmount: money(Math.max(0, i.totalAmount - paid)),
          paymentMethod: mode,
          status: invoiceStatus(i.totalAmount, paid),
        };
      })
    );
    return receipt;
  };

  return { invoices, setInvoices, receipts, collect };
}

export function printReceipt(r: Receipt) {
  printDocument({
    title: `Money Receipt ${r.receiptNo}`,
    meta: [
      ["Date", formatDate(r.date)],
      ["Patient", `${r.patientName} (${r.uhid})`],
      ["Against Invoice", r.billNumber],
      ["Payment Mode", r.mode],
    ],
    totals: [["Amount Received", formatCurrency(r.amount)]],
    note: "This is a computer generated receipt.",
  });
}

export function printInvoice(inv: BillingInvoice) {
  printDocument({
    title: `Tax Invoice ${inv.billNumber}`,
    meta: [
      ["Date", formatDate(inv.billingDate)],
      ["Patient", `${inv.patientName} (${inv.uhid})`],
      ["Mobile", inv.patientMobile],
      ["Department", inv.department],
      ["Status", inv.status],
    ],
    columns: ["Description", "Qty", "Unit Price", "Tax %", "Amount"],
    rows: inv.items.map((i) => [i.description, i.quantity, formatCurrency(i.unitPrice), i.taxPercent, formatCurrency(i.total)]),
    totals: [
      ["Subtotal", formatCurrency(inv.subtotal)],
      ["Tax", formatCurrency(inv.tax)],
      ["Discount", formatCurrency(inv.discount)],
      ["Grand Total", formatCurrency(inv.totalAmount)],
      ["Paid", formatCurrency(inv.paidAmount)],
      ["Balance Due", formatCurrency(inv.outstandingAmount)],
    ],
  });
}

/* ---------- refunds ---------- */

export interface RefundRecord {
  id: string;
  refundNumber: string;
  patientName: string;
  uhid: string;
  originalBill: string;
  amount: number;
  reason: string;
  approvedBy: string;
  mode: PayMode;
  status: "Processed" | "Pending Approval" | "Rejected";
}

const seedRefunds: RefundRecord[] = [
  {
    id: "ref-1",
    refundNumber: "RF-2026-0012",
    patientName: "Vikramaditya Patel",
    uhid: "NU-2026-621874",
    originalBill: "INV-2026-00893",
    amount: 1600,
    reason: "Diagnostic investigation cancelled prior to sample collection",
    approvedBy: "Medical Superintendent",
    mode: "Credit Card",
    status: "Processed",
  },
  {
    id: "ref-2",
    refundNumber: "RF-2026-0013",
    patientName: "Priya S. Iyer",
    uhid: "NU-2026-789012",
    originalBill: "INV-2026-00894",
    amount: 2200,
    reason: "Spirometry test cancelled after billing",
    approvedBy: "Awaiting approval",
    mode: "UPI",
    status: "Pending Approval",
  },
];

export const useRefunds = () => useStore("billing:refunds", seedRefunds);

/* ---------- concessions ---------- */

export interface Concession {
  id: string;
  patientName: string;
  uhid: string;
  billNo: string;
  category: string;
  amount: number;
  approvedBy: string;
}

const seedConcessions: Concession[] = [
  {
    id: "dsc-1",
    patientName: "Rajesh V. Sharma",
    uhid: "NU-2026-401928",
    billNo: "INV-2026-00891",
    category: "Senior Citizen Concession (Cardiology OPD)",
    amount: 500,
    approvedBy: "Medical Superintendent",
  },
  {
    id: "dsc-2",
    patientName: "Sunita Verma",
    uhid: "NU-2026-302198",
    billNo: "INV-2026-00885",
    category: "Staff Welfare Courtesy Concession",
    amount: 2200,
    approvedBy: "Hospital Managing Director",
  },
];

export const useConcessions = () => useStore("billing:concessions", seedConcessions);

export const newRecordId = newId;
