"use client";

import React, { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Printer } from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { useLabRequests, usePatients } from "@/lib/collections";
import { PrintStyles, btnPrimary, cardCls, inputCls } from "../../settings/_ui";
import { useHospitalProfile } from "../../settings/_data";
import { flagClass, flagFor, useLabResults } from "../_data";

function Report() {
  const [requests] = useLabRequests();
  const [results] = useLabResults();
  const [patients] = usePatients();
  const [profile] = useHospitalProfile();
  const requested = useSearchParams().get("req");
  const [picked, setPicked] = useState<string | null>(null);
  const released = requests.filter((r) => (r.status === "Completed" || r.status === "Critical Alert") && results[r.requestNumber]?.authorizedBy);
  const request = released.find((r) => r.requestNumber === (picked ?? requested)) ?? released[0];

  if (!request) return <p className={`${cardCls} text-center text-[var(--muted-foreground)]`}>No lab reports have been released yet.</p>;

  const result = results[request.requestNumber];
  const patient = patients.find((p) => p.uhid === request.uhid);
  const missing = requested && !picked && requested !== request.requestNumber;

  return (
    <>
      <div className="max-w-3xl mx-auto flex flex-wrap items-center gap-2 mb-4 text-xs">
        <select aria-label="Select report" value={request.requestNumber} onChange={(e) => setPicked(e.target.value)} className={`${inputCls} !w-full sm:!w-auto max-w-full`}>
          {released.map((r) => (
            <option key={r.id} value={r.requestNumber}>
              {r.requestNumber} — {r.patientName}
            </option>
          ))}
        </select>
        <button type="button" onClick={() => window.print()} className={btnPrimary}>
          <Printer className="w-3.5 h-3.5" /> Print / Save as PDF
        </button>
        {missing && <span className="text-amber-600">The report for {requested} is not released yet.</span>}
      </div>

      <div className="print-area max-w-3xl mx-auto bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-8 shadow-xl text-xs space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b pb-4 border-slate-200 dark:border-slate-800">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-blue-600">{profile.name}</h1>
            <p className="text-slate-500 font-medium">Department of Clinical Biochemistry & Hematology</p>
            <p className="text-slate-400 text-[10px]">
              {profile.addressLine1}, {profile.city} - {profile.pincode} • {profile.phone}
            </p>
          </div>
          <div className="text-right font-mono">
            <p className="font-bold text-sm">{request.requestNumber}</p>
            <p className="text-slate-400 text-[10px]">Ordered: {request.requestDate}</p>
            <p className="text-slate-400 text-[10px]">Reported: {result.reportedAt}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 dark:bg-slate-800/40 p-4 rounded-xl border border-slate-100 dark:border-slate-800">
          {(
            [
              ["Patient Name", request.patientName],
              ["UHID", request.uhid],
              ["Age / Gender", patient ? `${patient.age} Y / ${patient.gender}` : "-"],
              ["Referred By", request.doctorName],
            ] as const
          ).map(([label, value]) => (
            <div key={label}>
              <span className="text-slate-400 text-[10px] uppercase font-bold">{label}</span>
              <p className="font-bold">{value}</p>
            </div>
          ))}
        </div>

        <div className="space-y-4">
          <h2 className="font-bold text-xs uppercase tracking-wider border-b pb-1">{request.tests.join(" • ")}</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="border-b text-slate-500 font-semibold text-[11px]">
                <tr>
                  <th className="py-2">Investigation</th>
                  <th className="py-2 text-center">Result</th>
                  <th className="py-2">Units</th>
                  <th className="py-2">Reference Interval</th>
                  <th className="py-2 text-right">Flag</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {result.params.map((param, i) => {
                  const flag = flagFor(param);
                  return (
                    <tr key={i}>
                      <td className="py-2.5 font-bold">{param.parameter}</td>
                      <td className="py-2.5 text-center font-mono font-bold">{param.value}</td>
                      <td className="py-2.5 font-mono text-slate-500">{param.unit}</td>
                      <td className="py-2.5 font-mono">{param.reference}</td>
                      <td className="py-2.5 text-right">{flag !== "-" && <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${flagClass(flag)}`}>{flag}</span>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="pt-8 border-t border-slate-200 dark:border-slate-800 flex items-end justify-between gap-3">
          <p className="text-[10px] text-slate-400">*** End of Laboratory Report ***</p>
          <div className="text-right">
            <p className="font-bold text-xs">{result.authorizedBy}</p>
            <p className="text-[10px] text-slate-500">Authorized Signatory</p>
          </div>
        </div>
      </div>
    </>
  );
}

export default function LabReportsViewPage() {
  return (
    <DashboardShell>
      <PrintStyles />
      <PageHeader
        breadcrumbs={[{ label: "NuvertOS", href: "/dashboard" }, { label: "Laboratory" }, { label: "Diagnostic Report" }]}
        title="Laboratory Investigation Reports"
        description="Released reports, ready to print or save as PDF."
      />
      <Suspense fallback={null}>
        <Report />
      </Suspense>
    </DashboardShell>
  );
}
