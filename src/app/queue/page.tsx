"use client";

import React, { useState } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { useAppointments, useDoctors } from "@/lib/collections";
import { useStore } from "@/lib/store";
import { RoleLink, isInQueue, isWaiting, useCan } from "@/components/dashboard/shared";
import { Appointment } from "@/types";
import {
  Clock,
  Play,
  CheckCircle,
  SkipForward,
  Volume2,
} from "lucide-react";
import { toast } from "sonner";

const NONE_SKIPPED: string[] = [];

export default function QueueManagementPage() {
  const [appointments, setAppointments] = useAppointments();
  const [doctors] = useDoctors();
  const [skipped, setSkipped] = useStore("queueSkipped", NONE_SKIPPED);
  const [departmentFilter, setDepartmentFilter] = useState("ALL");
  const can = useCan();

  // Skipped tokens drop to the end of the list.
  const filteredQueue = appointments
    .filter(isInQueue)
    .filter((item) => departmentFilter === "ALL" || item.department === departmentFilter)
    .sort(
      (a, b) =>
        Number(skipped.includes(a.id)) - Number(skipped.includes(b.id)) ||
        a.tokenNumber.localeCompare(b.tokenNumber, undefined, { numeric: true })
    );

  const setStatus = (id: string, status: Appointment["status"]) =>
    setAppointments((prev) => prev.map((q) => (q.id === id ? { ...q, status } : q)));

  const handleCallNext = (item: Appointment) => {
    const busy = appointments.find((q) => q.doctorId === item.doctorId && q.status === "In Consultation");
    if (busy) {
      toast.error(`${item.doctorName} is still with token ${busy.tokenNumber}. Finish it first.`);
      return;
    }
    setStatus(item.id, "In Consultation");
    setSkipped((prev) => prev.filter((id) => id !== item.id));
    toast.success(`Calling Token ${item.tokenNumber}: ${item.patientName} to consultation room!`, {
      icon: <Volume2 className="w-4 h-4 text-blue-500" />,
    });
  };

  const handleCheckIn = (item: Appointment) => {
    setStatus(item.id, "Checked In");
    toast.success(`${item.patientName} checked in`);
  };

  const handleComplete = (id: string, name: string) => {
    setStatus(id, "Completed");
    toast.success(`Consultation completed for ${name}`);
  };

  const handleSkip = (id: string, token: string) => {
    setSkipped((prev) => [...prev.filter((x) => x !== id), id]);
    toast.warning(`Token ${token} skipped and moved to the end of the queue.`);
  };

  const activeConsultations = filteredQueue.filter((q) => q.status === "In Consultation");
  const waitingPatients = filteredQueue.filter(isWaiting);

  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[
          { label: "NuvertOS", href: "/dashboard" },
          { label: "Front Desk", href: can("/patients") ? "/patients" : undefined },
          { label: "Queue Management" },
        ]}
        title="Real-Time OPD Token & Queue Console"
        description="Doctor consultation token caller, patient wait-time monitoring, and OPD flow dispatch."
      >
        <div className="flex items-center gap-2">
          <select
            aria-label="Filter Queue by Department"
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
          >
            <option value="ALL">All Clinical OPDs</option>
            {[...new Set(doctors.map((d) => d.department))].map((d) => (
              <option key={d} value={d}>
                {d} OPD
              </option>
            ))}
          </select>
        </div>
      </PageHeader>

      {/* Live Now Banner */}
      {activeConsultations.map((activeConsultation) => (
        <div key={activeConsultation.id} className="mb-6 p-5 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-700 text-white shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center font-mono font-extrabold text-2xl border border-white/30">
              {activeConsultation.tokenNumber}
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider bg-white/20 px-2 py-0.5 rounded text-blue-100">
                Currently In Consultation Room
              </span>
              <h2 className="text-xl font-bold mt-1">{activeConsultation.patientName}</h2>
              <p className="text-xs text-blue-100">
                Consultant: {activeConsultation.doctorName} • {activeConsultation.department}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end md:self-center">
            <button
              onClick={() =>
                handleComplete(activeConsultation.id, activeConsultation.patientName)
              }
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold shadow-md transition-all flex items-center gap-1.5"
            >
              <CheckCircle className="w-4 h-4" /> Mark Consultation Done
            </button>
          </div>
        </div>
      ))}

      {/* Queue List Table */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Clock className="w-4 h-4 text-blue-600" />
            Active Tokens in Waiting Room ({waitingPatients.length} Waiting)
          </h2>
          <RoleLink href="/appointments" className="text-xs font-semibold text-blue-600 hover:underline">
            + Add Token
          </RoleLink>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 font-semibold uppercase">
              <tr>
                <th className="p-3">Token No.</th>
                <th className="p-3">Patient Name</th>
                <th className="p-3">Doctor</th>
                <th className="p-3">Department</th>
                <th className="p-3">Wait Time</th>
                <th className="p-3">Priority</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Queue Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredQueue.length === 0 && (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-slate-400">
                    No tokens in this queue.
                  </td>
                </tr>
              )}
              {filteredQueue.map((item) => (
                <tr
                  key={item.id}
                  className={`hover:bg-blue-50/30 dark:hover:bg-blue-950/20 transition-colors ${
                    item.status === "In Consultation" ? "bg-blue-50/50 dark:bg-blue-950/30" : ""
                  }`}
                >
                  <td className="p-3 font-mono font-bold text-sm text-blue-600">
                    {item.tokenNumber}
                  </td>
                  <td className="p-3">
                    <p className="font-bold text-slate-900 dark:text-slate-100">
                      {item.patientName}
                    </p>
                    <p className="text-[11px] text-slate-400">{item.uhid}</p>
                  </td>
                  <td className="p-3 font-semibold text-slate-800 dark:text-slate-200">
                    {item.doctorName}
                  </td>
                  <td className="p-3">{item.department}</td>
                  <td className="p-3 font-mono text-slate-600 dark:text-slate-400">
                    {isWaiting(item) ? `${item.queueWaitingMins ?? 0} mins` : "-"}
                  </td>
                  <td className="p-3">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        item.priority === "Urgent"
                          ? "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-400"
                          : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                      }`}
                    >
                      {item.priority}
                    </span>
                  </td>
                  <td className="p-3">
                    <StatusBadge status={item.status} />
                    {skipped.includes(item.id) && isWaiting(item) && (
                      <span className="ml-1 text-[10px] font-bold text-amber-600">Skipped</span>
                    )}
                  </td>
                  <td className="p-3 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {item.status === "Confirmed" && (
                        <button
                          onClick={() => handleCheckIn(item)}
                          className="px-2.5 py-1 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700"
                        >
                          Check-In
                        </button>
                      )}
                      {isWaiting(item) && (
                        <button
                          onClick={() => handleCallNext(item)}
                          className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-1 shadow-2xs"
                        >
                          <Play className="w-3 h-3" /> Call Token
                        </button>
                      )}
                      {item.status === "In Consultation" && (
                        <button
                          onClick={() => handleComplete(item.id, item.patientName)}
                          className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white"
                        >
                          Finish
                        </button>
                      )}
                      {isWaiting(item) && (
                      <button
                        onClick={() => handleSkip(item.id, item.tokenNumber)}
                        className="p-1 rounded text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800"
                        title="Skip Token"
                      >
                        <SkipForward className="w-4 h-4" />
                      </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardShell>
  );
}
