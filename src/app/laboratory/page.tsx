"use client";

import React from "react";
import Link from "next/link";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { StatCard } from "@/components/common/StatCard";
import { StatusBadge } from "@/components/common/StatusBadge";
import { useBeds, useLabRequests } from "@/lib/collections";
import { FlaskConical, AlertTriangle, Clock, CheckCircle2, Activity } from "lucide-react";
import { btnSecondary } from "../settings/_ui";
import { flagFor, useLabResults } from "./_data";

export default function LaboratoryDashboardPage() {
  const [requests] = useLabRequests();
  const [beds] = useBeds();
  const [results] = useLabResults();
  const critical = requests.filter((r) => r.status === "Critical Alert");
  const count = (status: string) => requests.filter((r) => r.status === status).length;
  const tests = requests.reduce((a, r) => a + r.tests.length, 0);

  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[{ label: "NuvertOS", href: "/dashboard" }, { label: "Diagnostic Services" }, { label: "Laboratory" }]}
        title="Clinical Pathology & Biochemistry Command Centre"
        description="Requisitions, sample collection, result entry and critical value alerts."
      >
        <Link href="/laboratory/results" className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-blue-600 text-white shadow-xs">
          <Activity className="w-4 h-4" /> Enter Lab Results
        </Link>
        <Link href="/laboratory/samples" className={btnSecondary}>
          Phlebotomy Samples
        </Link>
      </PageHeader>

      {critical.map((r) => {
        const bed = beds.find((b) => b.patient?.uhid === r.uhid);
        const panic = results[r.requestNumber]?.params.filter((x) => flagFor(x) === "Panic") ?? [];
        return (
          <div key={r.id} className="mb-4 p-4 rounded-xl border border-rose-300 dark:border-rose-900 bg-rose-50/70 dark:bg-rose-950/40 text-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-lg bg-rose-600 text-white">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <p className="font-bold text-rose-800 dark:text-rose-200 text-sm">Critical Value Alert — Notify the Attending Doctor</p>
                <p className="text-slate-600 dark:text-slate-400 mt-0.5">
                  Patient: <strong>{r.patientName} ({r.uhid})</strong>
                  {bed && ` • Bed ${bed.bedNumber}`} • {r.doctorName}
                  {panic.length > 0 && (
                    <>
                      {" "}• <strong>{panic.map((x) => `${x.parameter} ${x.value} ${x.unit}`).join(", ")}</strong>
                    </>
                  )}
                </p>
              </div>
            </div>
            <Link href={`/laboratory/reports?req=${r.requestNumber}`} className="px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold whitespace-nowrap self-end md:self-center">
              View Panic Report
            </Link>
          </div>
        );
      })}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard title="Requisitions" value={String(requests.length)} subtitle={`${tests} tests ordered`} icon={FlaskConical} iconColor="blue" />
        <StatCard title="Awaiting Collection" value={String(count("Sample Pending"))} subtitle={`${count("Sample Collected") + count("Processing")} in the lab`} icon={Clock} iconColor="amber" />
        <StatCard title="Completed Reports" value={String(count("Completed"))} icon={CheckCircle2} iconColor="emerald" />
        <StatCard title="Critical Alerts" value={String(critical.length)} icon={AlertTriangle} iconColor="rose" />
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
          <h2 className="font-bold text-sm flex items-center gap-2">
            <FlaskConical className="w-4 h-4 text-blue-600" /> Recent Lab Requests
          </h2>
          <Link href="/laboratory/requests" className="text-blue-600 font-semibold hover:underline">
            View All Requisitions
          </Link>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {requests.length === 0 && <p className="py-6 text-center text-slate-500">No lab requests yet.</p>}
          {requests.slice(0, 8).map((req) => {
            const done = req.status === "Completed" || req.status === "Critical Alert";
            return (
              <div key={req.id} className="py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-blue-600">{req.requestNumber}</span>
                    <h3 className="font-bold">{req.patientName}</h3>
                    <span className="font-mono text-slate-400">({req.uhid})</span>
                    <StatusBadge status={req.status} />
                    {req.urgent && <span className="px-1.5 rounded text-[10px] font-bold bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-400">STAT Urgent</span>}
                  </div>
                  <p className="text-slate-500 mt-1">
                    Ordering Doctor: {req.doctorName} • Date: {req.requestDate}
                  </p>
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {req.tests.map((t, idx) => (
                      <span key={idx} className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[11px] font-medium">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end md:self-center shrink-0">
                  {req.status === "Sample Pending" ? (
                    <Link href="/laboratory/samples" className="px-3 py-1.5 rounded-lg bg-blue-600 text-white font-semibold">
                      Collect Sample
                    </Link>
                  ) : done ? (
                    <Link href={`/laboratory/reports?req=${req.requestNumber}`} className={btnSecondary}>
                      Report
                    </Link>
                  ) : (
                    <Link href={`/laboratory/results?req=${req.requestNumber}`} className="px-3 py-1.5 rounded-lg bg-blue-600 text-white font-semibold flex items-center gap-1">
                      <Activity className="w-3.5 h-3.5" /> Enter Results
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </DashboardShell>
  );
}
