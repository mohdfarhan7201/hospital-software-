"use client";

import React, { useState } from "react";
import Link from "next/link";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { useAppointments, usePatients } from "@/lib/collections";
import { useStore } from "@/lib/store";
import { Appointment } from "@/types";
import { Clock, ArrowRight, Plus } from "lucide-react";
import { toast } from "sonner";
import { useAccess, btnPrimary, btnSecondary, inputCls, cardCls } from "@/app/ipd/_shared";

const stages = ["Checked-In", "Vitals Taken", "In Consultation", "Investigation", "Completed"] as const;
type Stage = (typeof stages)[number];

/** Finer-grained step than the appointment status records. */
const stageSeed: Record<string, Stage> = { "apt-2": "Vitals Taken" };

const statusFor: Record<Stage, Appointment["status"]> = {
  "Checked-In": "Checked In",
  "Vitals Taken": "Checked In",
  "In Consultation": "In Consultation",
  Investigation: "In Consultation",
  Completed: "Completed",
};

function stageOf(a: Appointment, override?: Stage): Stage | null {
  if (override && statusFor[override] === a.status) return override;
  if (a.status === "Checked In") return "Checked-In";
  if (a.status === "In Consultation") return "In Consultation";
  if (a.status === "Completed") return "Completed";
  return null;
}

export default function OPDFlowboardPage() {
  const [appointments, setAppointments] = useAppointments();
  const [patients] = usePatients();
  const [stageMap, setStageMap] = useStore("opdStages", stageSeed);
  const [doctor, setDoctor] = useState("ALL");
  const { can, crumb } = useAccess();

  const doctors = Array.from(new Set(appointments.map((a) => a.doctorName)));
  const visible = appointments.filter((a) => doctor === "ALL" || a.doctorName === doctor);
  const expected = visible.filter((a) => a.status === "Confirmed");

  const moveTo = (a: Appointment, stage: Stage) => {
    setStageMap((prev) => ({ ...prev, [a.id]: stage }));
    setAppointments((prev) => prev.map((x) => (x.id === a.id ? { ...x, status: statusFor[stage] } : x)));
    toast.success(`${a.patientName} moved to ${stage}`);
  };

  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[
          { label: "NuvertOS", href: "/dashboard" },
          crumb("Clinical Care", "/clinical"),
          { label: "OPD Flowboard" },
        ]}
        title="Outpatient (OPD) Flowboard & Visual Kanban"
        description="Multi-stage patient tracking from arrival check-in to vitals, doctor consultation and completion."
      >
        {can("/queue") && (
          <Link href="/queue" className={btnSecondary}>
            Queue Caller
          </Link>
        )}
        {can("/patients/new") && (
          <Link href="/patients/new" className={btnPrimary}>
            <Plus className="w-4 h-4" /> New Patient
          </Link>
        )}
      </PageHeader>

      <div className="mb-4 flex flex-wrap items-center gap-2 text-xs">
        <label htmlFor="flow-doctor" className="font-semibold text-slate-500">
          Consultant:
        </label>
        <select id="flow-doctor" value={doctor} onChange={(e) => setDoctor(e.target.value)} className={`${inputCls} !w-auto`}>
          <option value="ALL">All Consultants</option>
          {doctors.map((d) => (
            <option key={d}>{d}</option>
          ))}
        </select>
      </div>

      {expected.length > 0 && (
        <div className={`${cardCls} p-4 mb-4 text-xs`}>
          <h2 className="font-bold mb-2">Confirmed, awaiting arrival ({expected.length})</h2>
          <div className="flex flex-wrap gap-2">
            {expected.map((a) => (
              <div key={a.id} className="flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2">
                <span className="font-mono font-bold text-blue-600">{a.tokenNumber}</span>
                <span className="font-semibold">{a.patientName}</span>
                <span className="text-slate-400">{a.appointmentDate}</span>
                <button type="button" onClick={() => moveTo(a, "Checked-In")} className={btnSecondary}>
                  Check In
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 pb-4">
        {stages.map((stage, index) => {
          const list = visible.filter((a) => stageOf(a, stageMap[a.id]) === stage);
          return (
            <div key={stage} className="bg-slate-100/70 dark:bg-slate-900/50 rounded-xl p-3 border border-slate-200/80 dark:border-slate-800 min-w-0">
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-200 dark:border-slate-800">
                <span className="font-bold text-xs text-slate-800 dark:text-slate-200">{stage}</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white dark:bg-slate-800 text-blue-600 border border-slate-200 dark:border-slate-700">
                  {list.length}
                </span>
              </div>

              <div className="space-y-3">
                {list.map((a) => {
                  const photo = patients.find((p) => p.uhid === a.uhid)?.photoUrl;
                  return (
                    <div key={a.id} className="bg-white dark:bg-slate-900 p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 shadow-2xs space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold text-xs text-blue-600">{a.tokenNumber}</span>
                        <span className="text-[10px] text-slate-400 flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {a.queueWaitingMins ?? 0}m
                        </span>
                      </div>

                      <div className="flex items-center gap-2.5">
                        {photo ? (
                          <img src={photo} alt={a.patientName} className="w-7 h-7 rounded-full object-cover shrink-0" />
                        ) : (
                          <span className="w-7 h-7 rounded-full bg-blue-100 text-blue-700 text-[11px] font-bold flex items-center justify-center shrink-0">
                            {a.patientName.charAt(0)}
                          </span>
                        )}
                        <div className="min-w-0">
                          <Link href={`/patients/${a.uhid}`} className="font-bold text-xs hover:text-[var(--primary)] truncate block">
                            {a.patientName}
                          </Link>
                          <p className="text-[10px] text-[var(--muted-foreground)] font-mono">{a.uhid}</p>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500">
                        <p className="truncate">{a.doctorName}</p>
                        {can(`/clinical/${a.uhid}/${a.id}`) && (
                          <Link href={`/clinical/${a.uhid}/${a.id}`} className="text-blue-600 font-semibold hover:underline">
                            Open chart
                          </Link>
                        )}
                      </div>

                      {stage !== "Completed" && (
                        <button
                          type="button"
                          onClick={() => moveTo(a, stages[index + 1])}
                          className="w-full mt-2 py-1 text-[11px] font-semibold rounded bg-slate-50 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-950 text-blue-600 dark:text-blue-400 border border-slate-200 dark:border-slate-700 flex items-center justify-center gap-1"
                        >
                          Move to {stages[index + 1]} <ArrowRight className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {list.length === 0 && <div className="text-center py-8 text-slate-400 text-xs italic">No patients in this stage</div>}
            </div>
          );
        })}
      </div>
    </DashboardShell>
  );
}
