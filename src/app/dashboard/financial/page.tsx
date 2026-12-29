"use client";

import React from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { StatCard } from "@/components/common/StatCard";
import { RevenueBarChart } from "@/components/dashboard/DashboardCharts";
import { IndianRupee, CreditCard, ShieldCheck, AlertCircle, ArrowUpRight } from "lucide-react";
import { useClaims, useInvoices } from "@/lib/collections";
import { RoleLink } from "@/components/dashboard/shared";
import { formatCurrency } from "@/lib/utils";

export default function FinancialDashboardPage() {
  const [invoices] = useInvoices();
  const [claims] = useClaims();
  const billable = invoices.filter((i) => i.status !== "Cancelled" && i.status !== "Refunded");
  const totalBilled = billable.reduce((acc, inv) => acc + inv.totalAmount, 0);
  const totalPaid = billable.reduce((acc, inv) => acc + inv.paidAmount, 0);
  const totalOutstanding = billable.reduce((acc, inv) => acc + inv.outstandingAmount, 0);
  const totalDiscount = billable.reduce((acc, inv) => acc + inv.discount, 0);
  const approvedClaims = claims.filter((c) => c.status === "Approved" || c.status === "Settled");
  const approvedAmount = approvedClaims.reduce((acc, c) => acc + (c.approvedAmount ?? c.claimAmount), 0);

  const modeStyles = [
    { method: "Insurance TPA", color: "bg-blue-600" },
    { method: "UPI", color: "bg-emerald-500" },
    { method: "Credit Card", color: "bg-purple-500" },
    { method: "Net Banking", color: "bg-cyan-500" },
    { method: "Cash", color: "bg-amber-500" },
  ];
  const paymentModes = modeStyles.map((m) => {
    const value = billable.filter((i) => i.paymentMethod === m.method).reduce((a, i) => a + i.paidAmount, 0);
    return { ...m, amount: formatCurrency(value), pct: `${totalPaid ? Math.round((value / totalPaid) * 100) : 0}%` };
  });

  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[
          { label: "NuvertOS", href: "/dashboard" },
          { label: "Dashboards", href: "/dashboard" },
          { label: "Financial Dashboard" },
        ]}
        title="Hospital Financial Analytics & Billing Revenue"
        description="Daily collections, TPA pre-auth settlements, AR aging, and payment gateway ledger."
      >
        <RoleLink
          href="/billing"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow-xs"
        >
          <IndianRupee className="w-3.5 h-3.5" /> Billing Console
        </RoleLink>
      </PageHeader>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard
          title="Gross Billing"
          value={formatCurrency(totalBilled)}
          subtext={`${billable.length} invoices, ${formatCurrency(totalPaid)} collected`}
          icon={IndianRupee}
          iconColor="blue"
        />
        <StatCard
          title="Claims Approved"
          value={formatCurrency(approvedAmount)}
          subtext={`${approvedClaims.length} of ${claims.length} claims`}
          icon={ShieldCheck}
          iconColor="emerald"
        />
        <StatCard
          title="Outstanding Receivables"
          value={formatCurrency(totalOutstanding)}
          subtext={`${billable.filter((i) => i.outstandingAmount > 0).length} invoices pending`}
          icon={CreditCard}
          iconColor="amber"
        />
        <StatCard
          title="Discounts Given"
          value={formatCurrency(totalDiscount)}
          subtext="Concessions on invoices"
          icon={AlertCircle}
          iconColor="rose"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Revenue by Department
              </h2>
              <p className="text-xs text-slate-500">
                Collected vs outstanding amounts on current invoices
              </p>
            </div>
          </div>
          <RevenueBarChart />
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-1">
              Payment Inflow Breakdown
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              Collected amount by payment mode
            </p>
            <div className="space-y-4">
              {paymentModes.map((pm) => (
                <div key={pm.method} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      {pm.method}
                    </span>
                    <span className="font-mono text-slate-500">
                      {pm.amount} ({pm.pct})
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 overflow-hidden">
                    <div
                      className={`h-2 rounded-full ${pm.color}`}
                      style={{ width: pm.pct }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-800 text-xs">
            <RoleLink
              href="/finance/accounts-closing"
              className="text-blue-600 dark:text-blue-400 font-semibold flex items-center justify-between hover:underline"
            >
              <span>Daily Shift Accounts Closing</span>
              <ArrowUpRight className="w-4 h-4" />
            </RoleLink>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
