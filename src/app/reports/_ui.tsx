"use client";

/** Shared layout for the detail reports: date range, export, print, stats, chart and table. */
import React from "react";
import { Download, Printer } from "lucide-react";
import { toast } from "sonner";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from "recharts";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable, Column } from "@/components/common/DataTable";
import { StatCard } from "@/components/common/StatCard";
import { exportToCSV, formatCurrency } from "@/lib/utils";
import { PrintStyles, Stat, btnPrimary, btnSecondary, cardCls, inputCls } from "../settings/_ui";

export const sum = <T,>(rows: T[], pick: (row: T) => number) => rows.reduce((a, r) => a + pick(r), 0);
export const percent = (part: number, whole: number) => (whole ? `${((part / whole) * 100).toFixed(1)}%` : "0%");

export interface DateRange {
  from: string;
  to: string;
}
export const ALL_DATES: DateRange = { from: "", to: "" };
/** Dates may carry a time ("2026-11-17 09:30 AM"); only the day is compared. */
export const inRange = (date: string, range: DateRange) =>
  (!range.from || date.slice(0, 10) >= range.from) && (!range.to || date.slice(0, 10) <= range.to);

export function exportRows(rows: object[], filename: string) {
  if (!rows.length) return void toast.error("There is nothing to export");
  exportToCSV(rows as Record<string, unknown>[], filename);
  toast.success("CSV downloaded");
}

export interface ChartSpec {
  title: string;
  data: Record<string, string | number>[];
  xKey: string;
  bars: { key: string; name: string; color: string }[];
  money?: boolean;
}

export function ReportChart({ title, data, xKey, bars, money }: ChartSpec) {
  return (
    <div className={`${cardCls} mb-6`}>
      <h3 className="text-sm font-bold mb-3">{title}</h3>
      {data.length === 0 ? (
        <p className="py-10 text-center text-xs text-[var(--muted-foreground)]">No data for this selection.</p>
      ) : (
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
              <XAxis dataKey={xKey} stroke="#94a3b8" fontSize={11} />
              <YAxis stroke="#94a3b8" fontSize={11} allowDecimals={false} tickFormatter={(v: number) => (money ? `₹${v / 1000}k` : String(v))} />
              <Tooltip formatter={(v) => (money ? formatCurrency(Number(v)) : String(v))} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              {bars.map((b) => (
                <Bar key={b.key} dataKey={b.key} name={b.name} fill={b.color} radius={[4, 4, 0, 0]} />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

export function ReportPage<T extends { id: string }>({
  title,
  description,
  crumb,
  stats,
  chart,
  tableTitle,
  columns,
  rows,
  searchFields,
  filename,
  range,
  onRange,
  children,
}: {
  title: string;
  description: string;
  crumb: string;
  stats: Stat[];
  chart?: ChartSpec;
  tableTitle: string;
  columns: Column<T>[];
  /** Flat rows: they are also what gets exported to CSV. */
  rows: T[];
  searchFields: (keyof T)[];
  filename: string;
  range?: DateRange;
  onRange?: (range: DateRange) => void;
  children?: React.ReactNode;
}) {
  return (
    <DashboardShell>
      <PrintStyles />
      <PageHeader
        title={title}
        description={description}
        breadcrumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: "Reports", href: "/reports" }, { label: crumb }]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => window.print()} className={btnSecondary}>
              <Printer className="w-3.5 h-3.5" /> Print
            </button>
            <button type="button" onClick={() => exportRows(rows, `${filename}.csv`)} className={btnPrimary}>
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
          </div>
        }
      />

      {range && onRange && (
        <div className="flex flex-wrap items-center gap-2 mb-4 text-xs">
          <label className="flex items-center gap-1.5">
            From
            <input type="date" value={range.from} onChange={(e) => onRange({ ...range, from: e.target.value })} className={`${inputCls} !w-auto`} />
          </label>
          <label className="flex items-center gap-1.5">
            To
            <input type="date" value={range.to} onChange={(e) => onRange({ ...range, to: e.target.value })} className={`${inputCls} !w-auto`} />
          </label>
          {(range.from || range.to) && (
            <button type="button" onClick={() => onRange(ALL_DATES)} className={btnSecondary}>
              All dates
            </button>
          )}
        </div>
      )}

      <div className="print-area">
        <h2 className="hidden print:block text-lg font-bold mb-3">{title}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {stats.map((s) => (
            <StatCard key={s.title} {...s} />
          ))}
        </div>
        {chart && <ReportChart {...chart} />}
        {children}
        <div className={cardCls}>
          <h3 className="text-sm font-bold mb-3">{tableTitle}</h3>
          <DataTable columns={columns} data={rows} searchFields={searchFields} searchPlaceholder="Search..." exportFileName={filename} pageSize={10} />
        </div>
      </div>
    </DashboardShell>
  );
}
