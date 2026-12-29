"use client";

import React, { useState } from "react";
import { Receipt, Percent, FileText, Building } from "lucide-react";
import { useInvoices } from "@/lib/collections";
import { formatCurrency, formatDate } from "@/lib/utils";
import { ALL_DATES, ReportPage, inRange, sum } from "../_ui";

const round = (n: number) => Math.round(n * 100) / 100;

export default function GSTReportsPage() {
  const [invoices] = useInvoices();
  const [range, setRange] = useState(ALL_DATES);
  // Line totals include tax.
  const rows = invoices
    .filter((i) => inRange(i.billingDate, range))
    .flatMap((invoice) =>
      invoice.items.map((item, index) => {
        const rate = item.taxPercent ?? 0;
        const taxable = round(item.total / (1 + rate / 100));
        const tax = round(item.total - taxable);
        return {
          id: `${invoice.id}-${index}`,
          invoiceNo: invoice.billNumber,
          date: invoice.billingDate,
          description: item.description,
          category: item.category,
          rate,
          taxable,
          cgst: round(tax / 2),
          sgst: round(tax - round(tax / 2)),
          total: item.total,
        };
      })
    );
  const taxableRows = rows.filter((r) => r.rate > 0);
  const tax = sum(rows, (r) => r.cgst + r.sgst);
  const money = (n: number) => <span className="font-mono">{formatCurrency(n)}</span>;

  return (
    <ReportPage
      title="GST Summary Report"
      description="Output tax from invoice lines, split equally into CGST and SGST"
      crumb="GST Reports"
      filename="gst-summary"
      range={range}
      onRange={setRange}
      stats={[
        { title: "Taxable Turnover", value: formatCurrency(sum(taxableRows, (r) => r.taxable)), subtitle: `${taxableRows.length} taxable lines`, icon: Receipt },
        { title: "Exempt Turnover", value: formatCurrency(sum(rows.filter((r) => r.rate === 0), (r) => r.total)), subtitle: "0% healthcare services", icon: FileText },
        { title: "Output GST", value: formatCurrency(tax), icon: Percent },
        { title: "CGST / SGST", value: `${formatCurrency(sum(rows, (r) => r.cgst))} / ${formatCurrency(sum(rows, (r) => r.sgst))}`, icon: Building },
      ]}
      chart={{
        title: "Tax by GST Slab",
        xKey: "slab",
        money: true,
        data: Array.from(new Set(rows.map((r) => r.rate)))
          .sort((a, b) => a - b)
          .map((rate) => {
            const slab = rows.filter((r) => r.rate === rate);
            return { slab: `${rate}%`, taxable: sum(slab, (r) => r.taxable), tax: sum(slab, (r) => r.cgst + r.sgst) };
          }),
        bars: [
          { key: "taxable", name: "Taxable value", color: "#7c3aed" },
          { key: "tax", name: "Tax", color: "#16a34a" },
        ],
      }}
      tableTitle="Invoice Line Register"
      searchFields={["invoiceNo", "description", "category"]}
      rows={rows}
      columns={[
        { key: "invoiceNo", header: "Invoice", render: (r) => <span className="font-mono font-bold text-[var(--primary)]">{r.invoiceNo}</span> },
        { key: "date", header: "Date", sortable: true, render: (r) => formatDate(r.date) },
        { key: "description", header: "Description" },
        { key: "rate", header: "Slab", sortable: true, render: (r) => `${r.rate}%` },
        { key: "taxable", header: "Taxable", sortable: true, render: (r) => money(r.taxable) },
        { key: "cgst", header: "CGST", render: (r) => money(r.cgst) },
        { key: "sgst", header: "SGST", render: (r) => money(r.sgst) },
        { key: "total", header: "Line Total", sortable: true, render: (r) => money(r.total) },
      ]}
    />
  );
}
