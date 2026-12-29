"use client";

import React from "react";
import Link from "next/link";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { StatCard } from "@/components/common/StatCard";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Pill, AlertTriangle, ShoppingCart, Truck } from "lucide-react";
import { todayISO } from "@/lib/store";
import { formatCurrency, formatDate } from "@/lib/utils";
import { btnPrimary, btnSecondary, cardCls, Empty } from "../billing/_lib/ui";
import { daysLeft, stockVariant, usePurchases, useSales, useStock } from "./_lib/data";

const ACTIONS = [
  { href: "/pharmacy/sales", icon: ShoppingCart, title: "New Patient Sale", sub: "Dispense & bill", cls: "text-blue-600" },
  { href: "/inventory/expiry", icon: AlertTriangle, title: "Expiry Tracker", sub: "Next 30/60/90 days", cls: "text-amber-500" },
  { href: "/inventory/indents", icon: Pill, title: "Ward Drug Indents", sub: "CCU / ICU stock issue", cls: "text-emerald-600" },
  { href: "/pharmacy/purchases", icon: Truck, title: "Purchase Orders", sub: "Order & receive stock", cls: "text-purple-600" },
];

export default function PharmacyDashboardPage() {
  const { medicines } = useStock();
  const [sales] = useSales();
  const [purchases] = usePurchases();

  const alerts = medicines.filter((m) => m.stockStatus !== "In Stock");
  const todaySales = sales.filter((s) => s.date === todayISO());
  const openOrders = purchases.filter((p) => p.status === "Pending Approval" || p.status === "In Transit");
  const expiring = medicines.filter((m) => m.stockQty > 0 && daysLeft(m.expiryDate) <= 90);

  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[{ label: "NuvertOS", href: "/dashboard" }, { label: "Pharmacy & Inventory" }]}
        title="Hospital Central Pharmacy & Drug Store Command"
        description="Dispensing POS, stock levels, expiry alerts and purchase orders."
      >
        <Link href="/pharmacy/sales" className={btnPrimary}>
          <ShoppingCart className="w-4 h-4" /> Pharmacy Dispense POS
        </Link>
        <Link href="/pharmacy/medicines" className={btnSecondary}>
          <Pill className="w-3.5 h-3.5 text-emerald-600" /> Drug Directory
        </Link>
      </PageHeader>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard title="Today's Counter Sales" value={formatCurrency(todaySales.reduce((a, s) => a + s.total, 0))} subtext={`${todaySales.length} bills today`} icon={ShoppingCart} iconColor="emerald" />
        <StatCard title="Formulations" value={`${medicines.length} SKUs`} subtext={`${expiring.length} expired or expiring in 90 days`} icon={Pill} iconColor="blue" />
        <StatCard title="Stock Alerts" value={`${alerts.length} Items`} subtext="Low, out of stock or expired" icon={AlertTriangle} iconColor="rose" />
        <StatCard title="Open Purchase Orders" value={openOrders.length} subtext="Pending approval or in transit" icon={Truck} iconColor="purple" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className={cardCls}>
          <div className="flex items-center justify-between gap-3 mb-4">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600" />
              Stock Alerts
            </h2>
            <Link href="/inventory/stock" className="text-xs text-blue-600 font-semibold hover:underline">
              Inventory Matrix
            </Link>
          </div>
          {alerts.length === 0 && <Empty text="All stock levels are healthy." />}
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {alerts.map((m) => (
              <div key={m.id} className="py-3 flex items-center justify-between gap-3">
                <div>
                  <p className="font-bold text-slate-900 dark:text-slate-100">{m.name}</p>
                  <p className="text-[11px] text-slate-500">{m.genericName}</p>
                  <span className="text-[10px] text-slate-400 font-mono">
                    Batch: {m.batchNumber} • Exp: {formatDate(m.expiryDate)}
                  </span>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-mono font-bold text-rose-600 text-sm">{m.stockQty} Units Left</p>
                  <StatusBadge status={m.stockStatus} variant={stockVariant(m.stockStatus)} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className={cardCls}>
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-3">Pharmacy Operations Quick Actions</h2>
          <div className="grid grid-cols-2 gap-3">
            {ACTIONS.map((a) => (
              <Link
                key={a.href}
                href={a.href}
                className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-blue-500 bg-slate-50 dark:bg-slate-800/40 transition-all flex flex-col gap-1"
              >
                <a.icon className={`w-5 h-5 ${a.cls}`} />
                <span className="font-bold text-slate-800 dark:text-slate-200">{a.title}</span>
                <span className="text-[11px] text-slate-400">{a.sub}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
