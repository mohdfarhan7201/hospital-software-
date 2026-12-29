"use client";

import React, { useState } from "react";
import { TrendingUp, DollarSign, CreditCard, Percent } from "lucide-react";
import { useInvoices } from "@/lib/collections";
import { formatCurrency, formatDate } from "@/lib/utils";
import { ALL_DATES, ReportPage, inRange, percent, sum } from "../_ui";

export default function RevenueReportsPage() {
  const [invoices] = useInvoices();
  const [range, setRange] = useState(ALL_DATES);
  const list = invoices.filter((i) => inRange(i.billingDate, range));
  const items = list.flatMap((i) => i.items);
  const rows = list.map((i) => ({
    id: i.id,
    billNumber: i.billNumber,
    date: i.billingDate,
    patient: i.patientName,
    department: i.department,
    paymentMethod: i.paymentMethod,
    billed: i.totalAmount,
    discount: i.discount,
    collected: i.paidAmount,
    outstanding: i.outstandingAmount,
    status: i.status,
  }));
  const billed = sum(rows, (r) => r.billed);
  const collected = sum(rows, (r) => r.collected);
  const money = (n: number) => <span className="font-mono">{formatCurrency(n)}</span>;

  return (
    <ReportPage
      title="Revenue & Collections Report"
      description="Built from the invoices raised in Billing and Pharmacy"
      crumb="Revenue Reports"
      filename="revenue-collections"
      range={range}
      onRange={setRange}
      stats={[
        { title: "Billed", value: formatCurrency(billed), subtitle: `${rows.length} invoices`, icon: TrendingUp },
        { title: "Collected", value: formatCurrency(collected), subtitle: `${percent(collected, billed)} of billed`, icon: DollarSign },
        { title: "Discounts", value: formatCurrency(sum(rows, (r) => r.discount)), icon: Percent },
        { title: "Outstanding", value: formatCurrency(sum(rows, (r) => r.outstanding)), icon: CreditCard },
      ]}
      chart={{
        title: "Billing by Revenue Stream (before invoice discounts)",
        xKey: "category",
        money: true,
        data: Array.from(new Set(items.map((i) => i.category))).map((category) => ({ category, amount: sum(items.filter((i) => i.category === category), (i) => i.total) })),
        bars: [{ key: "amount", name: "Billed", color: "#d97706" }],
      }}
      tableTitle="Invoice Journal"
      searchFields={["billNumber", "patient", "department", "paymentMethod", "status"]}
      rows={rows}
      columns={[
        { key: "billNumber", header: "Invoice", render: (r) => <span className="font-mono font-bold text-[var(--primary)]">{r.billNumber}</span> },
        { key: "date", header: "Date", sortable: true, render: (r) => formatDate(r.date) },
        { key: "patient", header: "Patient", sortable: true },
        { key: "department", header: "Department", sortable: true },
        { key: "paymentMethod", header: "Mode" },
        { key: "billed", header: "Billed", sortable: true, render: (r) => money(r.billed) },
        { key: "discount", header: "Discount", render: (r) => money(r.discount) },
        { key: "collected", header: "Collected", sortable: true, render: (r) => money(r.collected) },
        { key: "outstanding", header: "Outstanding", sortable: true, render: (r) => money(r.outstanding) },
        { key: "status", header: "Status" },
      ]}
    />
  );
}
