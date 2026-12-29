"use client";

import React, { useState } from "react";
import Link from "next/link";
import { TrendingUp, Users, Calendar, Bed, Percent, Download, Printer, ArrowRight, DollarSign, Activity, FileText } from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { StatCard } from "@/components/common/StatCard";
import { canAccess } from "@/config/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { useAppointments, useBeds, useInvoices, usePatients } from "@/lib/collections";
import { todayISO } from "@/lib/store";
import { formatCurrency } from "@/lib/utils";
import { PrintStyles, btnPrimary, btnSecondary, inputCls } from "../settings/_ui";
import { ReportChart, exportRows, percent, sum } from "./_ui";

const MODULES = [
  { title: "Patient Census", desc: "Registrations by age, gender and status.", href: "/reports/patients", icon: Users },
  { title: "OPD Volume", desc: "Appointments and fees by doctor.", href: "/reports/opd", icon: Activity },
  { title: "IPD Census", desc: "Current inpatients and length of stay.", href: "/reports/ipd", icon: Bed },
  { title: "Revenue & Collections", desc: "Invoices, collections and outstanding.", href: "/reports/revenue", icon: TrendingUp },
  { title: "Bed Occupancy", desc: "Ward and ICU utilisation.", href: "/reports/occupancy", icon: Bed },
  { title: "Discharges", desc: "Completed discharges and clearances.", href: "/reports/discharge", icon: Calendar },
  { title: "GST Summary", desc: "Taxable value, CGST and SGST.", href: "/reports/gst", icon: Percent },
  { title: "Doctor Payouts", desc: "Fee shares, TDS and disbursement.", href: "/reports/payouts", icon: DollarSign },
  { title: "Executive MIS", desc: "Hospital-wide key indicators.", href: "/reports/mis", icon: FileText },
];

const CATEGORIES = [
  { key: "Consultation", color: "#16a34a" },
  { key: "Investigation", color: "#7c3aed" },
  { key: "Pharmacy", color: "#d97706" },
  { key: "Room Rent", color: "#2563eb" },
  { key: "Procedure", color: "#db2777" },
];

/** The `count` calendar months (YYYY-MM) ending with `last`. */
function monthsEnding(last: string, count: number) {
  const [y, m] = last.split("-").map(Number);
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(y, m - count + i, 1);
    return {
      key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
      label: d.toLocaleDateString("en-IN", { month: "short", year: "2-digit" }),
    };
  });
}

export default function ReportsHubPage() {
  const { user } = useAuth();
  const [invoices] = useInvoices();
  const [patients] = usePatients();
  const [appointments] = useAppointments();
  const [beds] = useBeds();
  const [period, setPeriod] = useState(6);

  const current = todayISO().slice(0, 7);
  const latest = invoices.reduce((a, i) => (i.billingDate.slice(0, 7) > a ? i.billingDate.slice(0, 7) : a), current);
  const trend = monthsEnding(latest, period).map(({ key, label }) => {
    const items = invoices.filter((i) => i.billingDate.startsWith(key)).flatMap((i) => i.items);
    return {
      month: label,
      ...Object.fromEntries(CATEGORIES.map((c) => [c.key, sum(items.filter((x) => x.category === c.key), (x) => x.total)])),
    };
  });
  const occupied = beds.filter((b) => b.status === "Occupied").length;
  const billed = sum(invoices, (i) => i.totalAmount);
  const modules = MODULES.filter((m) => canAccess(user.role, m.href));
  const showMoney = canAccess(user.role, "/reports/revenue");

  return (
    <DashboardShell>
      <PrintStyles />
      <PageHeader
        title="Hospital Analytics & Reports"
        description="Live summaries from hospital records"
        breadcrumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: "Reports & Analytics" }]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => window.print()} className={btnSecondary}>
              <Printer className="w-3.5 h-3.5" /> Print Overview
            </button>
            {showMoney && (
              <button type="button" onClick={() => exportRows(trend, "revenue-trend.csv")} className={btnPrimary}>
                <Download className="w-3.5 h-3.5" /> Export Data (CSV)
              </button>
            )}
          </div>
        }
      />

      <div className="print-area">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {showMoney && <StatCard title="Total Billed" value={formatCurrency(billed)} subtitle={`${invoices.length} invoices`} icon={TrendingUp} />}
          <StatCard title="Bed Occupancy" value={percent(occupied, beds.length)} subtitle={`${occupied} of ${beds.length} beds`} icon={Bed} />
          <StatCard title="Registered Patients" value={String(patients.length)} icon={Users} />
          <StatCard title="Appointments" value={String(appointments.length)} subtitle={`${appointments.filter((a) => a.status === "Completed").length} completed`} icon={Activity} />
        </div>

        {showMoney && (
          <>
            <div className="flex items-center justify-end gap-2 mb-2 text-xs print:hidden">
              <label htmlFor="period">Period</label>
              <select id="period" value={period} onChange={(e) => setPeriod(Number(e.target.value))} className={`${inputCls} !w-auto`}>
                <option value={3}>Last 3 months</option>
                <option value={6}>Last 6 months</option>
                <option value={12}>Last 12 months</option>
              </select>
            </div>
            <ReportChart title={`Billing by Revenue Stream (last ${period} months)`} data={trend} xKey="month" bars={CATEGORIES.map((c) => ({ ...c, name: c.key }))} money />
          </>
        )}
      </div>

      <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--muted-foreground)] mb-4">Detailed Reports</h3>
      {modules.length === 0 && (
        <p className="text-sm text-[var(--muted-foreground)]">Your role has access to the overview above. Detailed reports are limited to administrators and accounts.</p>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {modules.map((mod) => {
          const Icon = mod.icon;
          return (
            <Link key={mod.href} href={mod.href} className="group p-5 bg-[var(--card)] border border-[var(--border)] rounded-xl hover:border-[var(--primary)] hover:shadow-md transition-all flex flex-col justify-between">
              <div>
                <Icon className="w-5 h-5 text-[var(--primary)] mb-3" />
                <h4 className="text-sm font-bold mb-1 group-hover:text-[var(--primary)]">{mod.title}</h4>
                <p className="text-xs text-[var(--muted-foreground)]">{mod.desc}</p>
              </div>
              <div className="mt-4 pt-3 border-t border-[var(--border)] flex items-center justify-between text-xs font-semibold text-[var(--primary)]">
                <span>Open Report</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </div>
            </Link>
          );
        })}
      </div>
    </DashboardShell>
  );
}
