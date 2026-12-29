"use client";

import React, { useState } from "react";
import Link from "next/link";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { useSurgeries } from "@/lib/collections";
import { todayISO } from "@/lib/store";
import { formatDate } from "@/lib/utils";
import { SurgeryRecord } from "@/types";
import { Scissors, Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import { useAccess, inputCls, cardCls, btnPrimary, btnSecondary } from "@/app/ipd/_shared";
import { otRooms, parseSlot, bySchedule } from "../_ot";

function shift(date: string, days: number) {
  const [y, m, d] = date.split("-").map(Number);
  const next = new Date(y, m - 1, d + days);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${next.getFullYear()}-${pad(next.getMonth() + 1)}-${pad(next.getDate())}`;
}

/** Today if it has surgeries, otherwise the next (or latest) day that does. */
function defaultDate(surgeries: SurgeryRecord[]) {
  const today = todayISO();
  const dates = surgeries.flatMap((s) => parseSlot(s.scheduledTime)?.date ?? []).sort();
  return dates.find((d) => d >= today) ?? dates[dates.length - 1] ?? today;
}

export default function OTCalendarPage() {
  const [surgeries] = useSurgeries();
  const [picked, setPicked] = useState("");
  const { can, crumb } = useAccess();
  const date = picked || defaultDate(surgeries);
  const day = surgeries.filter((s) => parseSlot(s.scheduledTime)?.date === date).sort(bySchedule);

  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[{ label: "NuvertOS", href: "/dashboard" }, crumb("Operation Theatre", "/operation-theatre"), { label: "OT Calendar" }]}
        title="Operation Theatre (OT) Surgical Calendar"
        description="Day-wise theatre allocation and surgeon bookings."
      >
        {can("/operation-theatre/surgeries") && (
          <Link href="/operation-theatre/surgeries?book=1" className={btnPrimary}>
            <Scissors className="w-3.5 h-3.5" /> Book Surgery
          </Link>
        )}
      </PageHeader>

      <div className={`${cardCls} p-4 mb-4 flex flex-wrap items-center justify-between gap-3 text-xs`}>
        <h2 className="text-sm font-bold flex items-center gap-2">
          <Calendar className="w-4 h-4 text-rose-600" /> Theatre Schedule — {formatDate(date)}
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" aria-label="Previous day" onClick={() => setPicked(shift(date, -1))} className={btnSecondary}>
            <ChevronLeft className="w-4 h-4" />
          </button>
          <input type="date" aria-label="Schedule date" value={date} onChange={(e) => setPicked(e.target.value)} className={`${inputCls} !w-auto`} />
          <button type="button" aria-label="Next day" onClick={() => setPicked(shift(date, 1))} className={btnSecondary}>
            <ChevronRight className="w-4 h-4" />
          </button>
          <button type="button" onClick={() => setPicked(todayISO())} className={btnSecondary}>
            Today
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {otRooms.map((room) => {
          const list = day.filter((s) => s.otRoom === room.name);
          return (
            <div key={room.name} className={`${cardCls} p-3 space-y-2 text-xs`}>
              <h3 className="font-bold pb-2 border-b border-slate-100 dark:border-slate-800">{room.name}</h3>
              {list.length === 0 && <p className="text-slate-400 italic py-6 text-center">Theatre available</p>}
              {list.map((s) => (
                <div key={s.id} className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 space-y-1">
                  <p className="font-mono font-semibold">
                    {s.scheduledTime.slice(11)} • {s.durationMins}m
                  </p>
                  <p className="font-bold">{s.surgeryName}</p>
                  <p>Patient: {s.patientName}</p>
                  <p>Surgeon: {s.leadSurgeon}</p>
                  <StatusBadge status={s.status} />
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </DashboardShell>
  );
}
