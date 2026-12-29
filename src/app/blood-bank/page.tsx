"use client";

import React from "react";
import Link from "next/link";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { StatCard } from "@/components/common/StatCard";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Droplet, Heart, ClipboardList } from "lucide-react";
import { btnSecondary } from "../settings/_ui";
import { ComponentKey, GROUPS, isExpired, useBloodBags, useBloodRequests, useDonors } from "./_data";

export default function BloodBankDashboardPage() {
  const [bags] = useBloodBags();
  const [donors] = useDonors();
  const [requests] = useBloodRequests();
  const usable = bags.filter((b) => !isExpired(b));
  const count = (component: ComponentKey, group?: string) =>
    usable.filter((b) => b.component === component && (!group || b.bloodGroup === group)).length;
  const open = requests.filter((r) => r.status === "Sample Received for Grouping" || r.status === "Cross-Matched Compatible");

  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[{ label: "NuvertOS", href: "/dashboard" }, { label: "Blood Bank" }]}
        title="Blood Centre & Transfusion Medicine"
        description="Live component stock, donor registry and transfusion requests."
      >
        <Link href="/blood-bank/requests" className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-rose-600 text-white">
          <Droplet className="w-4 h-4" /> Issue Blood Units
        </Link>
        <Link href="/blood-bank/donors" className={btnSecondary}>
          <Heart className="w-3.5 h-3.5 text-rose-500" /> Donor Registry
        </Link>
        <Link href="/blood-bank/inventory" className={btnSecondary}>
          Inventory
        </Link>
      </PageHeader>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard title="Red Cell Units" value={`${count("PRBC")} Units`} subtitle="Packed RBCs in date" icon={Droplet} iconColor="rose" />
        <StatCard title="Fresh Frozen Plasma" value={`${count("FFP")} Units`} subtitle="Stored at -30°C" icon={Droplet} iconColor="amber" />
        <StatCard title="Platelets" value={`${count("PLT")} Units`} subtitle="5-day shelf life" icon={Droplet} iconColor="purple" />
        <StatCard title="Open Requests" value={String(open.length)} subtitle={`${donors.length} registered donors`} icon={ClipboardList} iconColor="emerald" />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        {GROUPS.map((group) => {
          const prbc = count("PRBC", group);
          const ffp = count("FFP", group);
          const plt = count("PLT", group);
          const status = prbc <= 1 ? "Critical Shortage" : prbc <= 3 ? "Low Stock" : "Normal";
          return (
            <Link
              key={group}
              href="/blood-bank/inventory"
              className={`p-4 rounded-xl border-2 flex flex-col justify-between hover:shadow-md ${
                status === "Critical Shortage"
                  ? "border-rose-500 bg-rose-50/50 dark:bg-rose-950/30"
                  : status === "Low Stock"
                  ? "border-amber-400 bg-amber-50/40 dark:bg-amber-950/20"
                  : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
              }`}
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-1 mb-2">
                  <span className="font-mono font-extrabold text-2xl text-rose-600">{group}</span>
                  <StatusBadge status={status} />
                </div>
                <div className="space-y-1 text-xs">
                  {(
                    [
                      ["PRBC Units", prbc],
                      ["FFP Plasma", ffp],
                      ["Platelets", plt],
                    ] as const
                  ).map(([label, n]) => (
                    <div key={label} className="flex justify-between">
                      <span className="text-slate-500">{label}:</span>
                      <span className="font-mono font-bold">{n}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="pt-2 mt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-center text-slate-400">
                Total: {prbc + ffp + plt} Units
              </div>
            </Link>
          );
        })}
      </div>
    </DashboardShell>
  );
}
