"use client";

import React from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { StatCard } from "@/components/common/StatCard";
import { StatusBadge } from "@/components/common/StatusBadge";
import {
  BedDouble,
  Clock,
  Activity,
  UserCheck,
} from "lucide-react";
import { useBeds, useDoctors, useSurgeries } from "@/lib/collections";

export default function OperationalDashboardPage() {
  const [beds] = useBeds();
  const [doctors] = useDoctors();
  const [surgeries] = useSurgeries();

  const wards = [...new Set(beds.map((b) => b.wardName))].map((name) => {
    const list = beds.filter((b) => b.wardName === name);
    return { name, total: list.length, occupied: list.filter((b) => b.status === "Occupied").length };
  });
  const occupied = beds.filter((b) => b.status === "Occupied").length;
  const onDuty = doctors.filter((d) => d.status !== "On Leave").length;
  const openSurgeries = surgeries.filter((s) => s.status !== "Completed");

  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[
          { label: "NuvertOS", href: "/dashboard" },
          { label: "Dashboards", href: "/dashboard" },
          { label: "Operational Dashboard" },
        ]}
        title="Hospital Operational Intelligence"
        description="Live bed capacity, consultant availability, and theatre workload."
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard
          title="Bed Occupancy"
          value={`${beds.length ? Math.round((occupied / beds.length) * 100) : 0}%`}
          subtext={`${occupied} of ${beds.length} beds occupied`}
          icon={Clock}
          iconColor="blue"
        />
        <StatCard
          title="Available Beds"
          value={beds.filter((b) => b.status === "Available").length}
          subtext={`${beds.filter((b) => b.status === "Cleaning").length} cleaning, ${beds.filter((b) => b.status === "Maintenance").length} maintenance`}
          icon={BedDouble}
          iconColor="emerald"
        />
        <StatCard
          title="Consultants On Duty"
          value={onDuty}
          subtext={`${doctors.length - onDuty} on leave`}
          icon={UserCheck}
          iconColor="purple"
        />
        <StatCard
          title="Open Surgeries"
          value={openSurgeries.length}
          subtext={`${surgeries.filter((s) => s.status === "In Progress").length} in progress now`}
          icon={Activity}
          iconColor="amber"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Ward Bed Matrix */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-4">
            Ward Occupancy & Live Capacity
          </h2>
          <div className="space-y-4">
            {wards.map((ward) => {
              const pct = Math.round((ward.occupied / ward.total) * 100);
              return (
                <div key={ward.name} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {ward.name}
                    </span>
                    <span className="text-slate-500 font-mono">
                      {ward.occupied}/{ward.total} ({pct}%)
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2.5 overflow-hidden">
                    <div
                      className={`h-2.5 rounded-full transition-all ${
                        pct > 85 ? "bg-rose-500" : pct > 70 ? "bg-amber-500" : "bg-blue-600"
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* On-Duty Medical Specialists */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-4">
            On-Duty Consultants & OPD Presence
          </h2>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {doctors.map((doc) => (
              <div key={doc.id} className="py-3 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                    {doc.name}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {doc.specialization} • {doc.opdRoom}
                  </p>
                </div>
                <StatusBadge status={doc.status} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
