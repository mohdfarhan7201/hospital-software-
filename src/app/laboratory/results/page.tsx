"use client";

import React, { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ShieldCheck, Save } from "lucide-react";
import { toast } from "sonner";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { useLabRequests, useLabTests } from "@/lib/collections";
import { useAuth } from "@/contexts/AuthContext";
import { LabRequest } from "@/types";
import { btnSecondary, cardCls, inputCls } from "../../settings/_ui";
import { ResultParam, flagClass, flagFor, paramsFor, timestampNow, useLabResults } from "../_data";

function Entry({ request }: { request: LabRequest }) {
  const router = useRouter();
  const [tests] = useLabTests();
  const [, setRequests] = useLabRequests();
  const [results, setResults] = useLabResults();
  const { user } = useAuth();
  const [parameters, setParameters] = useState<ResultParam[]>(
    () => results[request.requestNumber]?.params ?? request.tests.flatMap((t) => paramsFor(t, tests).map((d) => ({ ...d, value: "" })))
  );
  const panic = parameters.some((p) => flagFor(p) === "Panic");

  const save = () => {
    setResults((prev) => ({ ...prev, [request.requestNumber]: { params: parameters, authorizedBy: "", reportedAt: "" } }));
    setRequests((prev) => prev.map((r) => (r.id === request.id ? { ...r, status: "Processing" } : r)));
    toast.success("Draft saved. The report is released after authorization.");
  };

  const authorize = (e: React.FormEvent) => {
    e.preventDefault();
    if (parameters.some((p) => !p.value.trim())) return void toast.error("Enter a value for every parameter");
    if (parameters.some((p) => (p.low !== undefined || p.high !== undefined) && !Number.isFinite(Number(p.value))))
      return void toast.error("Numeric parameters need numeric values");
    setResults((prev) => ({ ...prev, [request.requestNumber]: { params: parameters, authorizedBy: user.name, reportedAt: timestampNow() } }));
    setRequests((prev) => prev.map((r) => (r.id === request.id ? { ...r, status: panic ? "Critical Alert" : "Completed" } : r)));
    toast.success(panic ? "Report released with a critical value alert" : "Report authorized and released");
    router.push(`/laboratory/reports?req=${request.requestNumber}`);
  };

  return (
    <form onSubmit={authorize} className="space-y-6">
      <div className={`${cardCls} flex flex-col sm:flex-row sm:items-center justify-between gap-3`}>
        <div>
          <span className="text-[10px] text-slate-400 font-bold uppercase">Accession ID</span>
          <p className="font-mono font-bold text-base text-blue-600 mt-0.5">{request.requestNumber}</p>
          <p className="font-semibold mt-1">
            Patient: {request.patientName} ({request.uhid}) • {request.doctorName}
          </p>
          <p className="text-slate-500">{request.tests.join(", ")}</p>
        </div>
        {panic && (
          <span className="px-3 py-1 rounded-md text-xs font-bold bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-300 border border-rose-200 dark:border-rose-900 self-start sm:self-center">
            Critical Value Detected
          </span>
        )}
      </div>

      <div className={`${cardCls} space-y-4`}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left">
            <thead className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 text-slate-500 font-semibold uppercase">
              <tr>
                <th className="p-3">Parameter</th>
                <th className="p-3 w-36">Observed Value</th>
                <th className="p-3">Units</th>
                <th className="p-3">Reference</th>
                <th className="p-3 text-right">Flag</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {parameters.map((param, idx) => {
                const flag = flagFor(param);
                return (
                  <tr key={idx} className={flag === "Panic" ? "bg-rose-50/40 dark:bg-rose-950/20" : ""}>
                    <td className="p-3 font-semibold">{param.parameter}</td>
                    <td className="p-3">
                      <input
                        type="text"
                        aria-label={param.parameter}
                        inputMode={param.low !== undefined || param.high !== undefined ? "decimal" : "text"}
                        value={param.value}
                        onChange={(e) => setParameters((prev) => prev.map((x, i) => (i === idx ? { ...x, value: e.target.value } : x)))}
                        className={`${inputCls} font-mono font-bold text-center`}
                      />
                    </td>
                    <td className="p-3 font-mono text-slate-500">{param.unit}</td>
                    <td className="p-3 font-mono">{param.reference}</td>
                    <td className="p-3 text-right">
                      {flag !== "-" && <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${flagClass(flag)}`}>{flag}</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <span className="text-slate-500">
            Verified by: <strong>{user.name}</strong>
          </span>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={save} className={btnSecondary}>
              <Save className="w-4 h-4" /> Save Draft
            </button>
            <button type="submit" className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold flex items-center gap-2">
              <ShieldCheck className="w-4 h-4" /> Authorize & Release Report
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}

function Workspace() {
  const [requests] = useLabRequests();
  const requested = useSearchParams().get("req");
  const [picked, setPicked] = useState<string | null>(null);
  const open = requests.filter((r) => r.status === "Sample Collected" || r.status === "Processing");
  // A request opened by link may already be released: allow it to be amended.
  const wanted = requests.find((r) => r.requestNumber === (picked ?? requested) && r.status !== "Sample Pending");
  const request = wanted ?? open[0];
  const options = request && !open.includes(request) ? [request, ...open] : open;

  if (!request) {
    return (
      <p className={`${cardCls} text-center text-[var(--muted-foreground)]`}>
        No samples are waiting for results. Collect a sample first on the Sample Collection page.
      </p>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-4 text-xs">
      <label className="block">
        <span className="block font-semibold mb-1">Requisition</span>
        <select value={request.requestNumber} onChange={(e) => setPicked(e.target.value)} className={inputCls}>
          {options.map((r) => (
            <option key={r.id} value={r.requestNumber}>
              {r.requestNumber} — {r.patientName} ({r.status})
            </option>
          ))}
        </select>
      </label>
      <Entry key={request.id} request={request} />
    </div>
  );
}

export default function LabResultEntryPage() {
  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[{ label: "NuvertOS", href: "/dashboard" }, { label: "Laboratory", href: "/laboratory" }, { label: "Result Entry" }]}
        title="Result Entry & Verification"
        description="Enter observed values. High, low and critical flags are calculated automatically."
      />
      <Suspense fallback={null}>
        <Workspace />
      </Suspense>
    </DashboardShell>
  );
}
