"use client";

import React, { useState } from "react";
import Link from "next/link";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { StatCard } from "@/components/common/StatCard";
import { StatusBadge } from "@/components/common/StatusBadge";
import { useSurgeries } from "@/lib/collections";
import { Scissors, Calendar, Clock, UserCheck, CheckCircle, Plus } from "lucide-react";
import { useAccess, inputCls, cardCls, btnPrimary, btnSecondary } from "@/app/ipd/_shared";
import { otRooms, useRoomCleaning, roomStatus, bySchedule } from "./_ot";
import { SurgeryStep } from "./_actions";

export default function OTDashboardPage() {
  const [surgeries] = useSurgeries();
  const [cleaning] = useRoomCleaning();
  const [status, setStatus] = useState("ALL");
  const { can } = useAccess();

  const count = (s: string) => surgeries.filter((x) => x.status === s).length;
  const rooms = otRooms.map((r) => ({ ...r, status: roomStatus(r.name, surgeries, cleaning) }));
  const ready = rooms.filter((r) => r.status === "Ready").length;
  const list = [...surgeries].sort(bySchedule).filter((s) => status === "ALL" || s.status === status);

  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[{ label: "NuvertOS", href: "/dashboard" }, { label: "Operation Theatre (OT)" }]}
        title="Operation Theatre (OT) Surgical Command Centre"
        description="Live surgical suite tracking and surgery scheduling."
      >
        <Link href="/operation-theatre/calendar" className={btnSecondary}>
          <Calendar className="w-3.5 h-3.5 text-blue-600" /> OT Schedule Grid
        </Link>
        {can("/operation-theatre/surgeries") && (
          <Link href="/operation-theatre/surgeries?book=1" className={btnPrimary}>
            <Plus className="w-4 h-4" /> Book Surgery Slot
          </Link>
        )}
      </PageHeader>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard title="Total Procedures" value={surgeries.length} subtext={`${count("Completed")} completed • ${count("Scheduled")} scheduled`} icon={Scissors} iconColor="rose" />
        <StatCard title="In Progress" value={count("In Progress")} subtext={`${ready} of ${rooms.length} suites ready`} icon={Clock} iconColor="blue" />
        <StatCard title="Pre-Op Ready" value={count("Pre-Op Ready")} subtext="Awaiting theatre" icon={UserCheck} iconColor="emerald" />
        <StatCard title="In Recovery (PACU)" value={count("Post-Op Recovery")} subtext="Post-operative observation" icon={CheckCircle} iconColor="purple" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {rooms.map((room) => {
          const active = surgeries.find((s) => s.otRoom === room.name && s.status === "In Progress");
          const next = [...surgeries].sort(bySchedule).find((s) => s.otRoom === room.name && (s.status === "Scheduled" || s.status === "Pre-Op Ready"));
          const shown = active ?? next;
          return (
            <div key={room.name} className={`${cardCls} p-4 text-xs space-y-2 ${active ? "!border-rose-500 !border-2" : ""}`}>
              <div className="flex items-start justify-between gap-2">
                <span className="font-bold">{room.name}</span>
                <StatusBadge status={room.status} />
              </div>
              {shown ? (
                <>
                  <p className="text-slate-500">
                    {active ? "Now" : "Next"}: {shown.surgeryName}
                  </p>
                  <p className="font-semibold">Surgeon: {shown.leadSurgeon}</p>
                  <p className="text-slate-500">{shown.scheduledTime}</p>
                </>
              ) : (
                <p className="text-slate-500">No upcoming procedure</p>
              )}
            </div>
          );
        })}
      </div>

      <div className={`${cardCls} p-5`}>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h2 className="text-sm font-bold">Operating Theatre Schedule</h2>
          <select aria-label="Filter by surgery status" value={status} onChange={(e) => setStatus(e.target.value)} className={`${inputCls} !w-auto text-xs`}>
            <option value="ALL">All Statuses</option>
            {["Scheduled", "Pre-Op Ready", "In Progress", "Post-Op Recovery", "Completed"].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {list.length === 0 && <p className="py-8 text-center text-xs text-slate-400">No surgeries match.</p>}
          {list.map((s) => (
            <div key={s.id} className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-bold text-rose-600">{s.surgeryNumber}</span>
                  <h3 className="font-bold text-sm">{s.surgeryName}</h3>
                  <StatusBadge status={s.status} />
                </div>
                <p className="text-slate-500 mt-1">
                  Patient: <strong>{s.patientName}</strong> ({s.uhid}) • {s.otRoom}
                </p>
                <p className="text-slate-500 mt-0.5">
                  Surgeon: {s.leadSurgeon} • Anesthetist: {s.anesthetist} • Scheduled: {s.scheduledTime} ({s.durationMins} mins)
                </p>
              </div>
              <div className="self-end md:self-center">
                <SurgeryStep surgery={s} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </DashboardShell>
  );
}
