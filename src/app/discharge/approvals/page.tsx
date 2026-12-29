"use client";

import React from "react";
import Link from "next/link";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { useBeds, usePatients, useInvoices } from "@/lib/collections";
import { newId, todayISO } from "@/lib/store";
import { formatCurrency } from "@/lib/utils";
import { Bed } from "@/types";
import { CheckCircle2, LogOut } from "lucide-react";
import { toast } from "sonner";
import {
  useAccess,
  useClearances,
  useDischargeSummaries,
  useDischarges,
  useAdmissions,
  Clearance,
  nowStamp,
  cardCls,
  btnPrimary,
  btnSecondary,
} from "@/app/ipd/_shared";

type Occupied = Bed & { patient: NonNullable<Bed["patient"]> };

const departments: { key: keyof Clearance; label: string }[] = [
  { key: "doctor", label: "Doctor Summary" },
  { key: "nurse", label: "Nursing Handover" },
  { key: "pharmacy", label: "Pharmacy Returns" },
  { key: "billing", label: "Accounts / Zero Due" },
];

export default function DischargeApprovalsPage() {
  const [beds, setBeds] = useBeds();
  const [, setPatients] = usePatients();
  const [invoices] = useInvoices();
  const [clearances, setClearances] = useClearances();
  const [summaries, setSummaries] = useDischargeSummaries();
  const [records, setRecords] = useDischarges();
  const [, setAdmissions] = useAdmissions();
  const { role, isAdmin, can, crumb } = useAccess();

  const inpatients = beds.filter((b): b is Occupied => Boolean(b.patient));

  const mayToggle = (key: keyof Clearance) =>
    isAdmin || (role === "Doctor" && key === "doctor") || (role === "Nurse" && (key === "nurse" || key === "pharmacy")) ||
    (role === "Accountant" && key === "billing");

  const dueFor = (uhid: string) =>
    invoices
      .filter((i) => i.uhid === uhid && i.status !== "Cancelled" && i.status !== "Refunded")
      .reduce((sum, i) => sum + i.outstandingAmount, 0);

  const toggle = (uhid: string, key: keyof Clearance) => {
    const current = Boolean(clearances[uhid]?.[key]);
    if (!current && key === "billing" && dueFor(uhid) > 0) {
      toast.error(`Outstanding ${formatCurrency(dueFor(uhid))}. Collect the payment before clearing accounts.`);
      return;
    }
    setClearances((prev) => ({ ...prev, [uhid]: { ...prev[uhid], [key]: !current } }));
    toast.success(current ? "Clearance withdrawn." : "Clearance recorded.");
  };

  const discharge = (bed: Occupied) => {
    const { uhid, name, doctorName, diagnosis, admissionDate } = bed.patient;
    if (!window.confirm(`Discharge ${name} and release bed ${bed.bedNumber}?`)) return;
    const summary = summaries[uhid] ?? {
      diagnosis,
      course: "",
      medications: "",
      followUp: "",
      admissionDate: admissionDate.slice(0, 10),
      dischargeDate: "",
    };
    const today = todayISO();
    setRecords((prev) => [
      { id: newId("dis"), at: nowStamp(), uhid, patientName: name, bedNumber: bed.bedNumber, wardName: bed.wardName, doctorName, summary: { ...summary, dischargeDate: summary.dischargeDate || today } },
      ...prev,
    ]);
    setBeds((prev) => prev.map((b) => (b.id === bed.id ? { ...b, status: "Cleaning", patient: undefined } : b)));
    setPatients((prev) =>
      prev.map((p) =>
        p.uhid === uhid
          ? {
              ...p,
              status: "Discharged",
              lastVisitDate: today,
              clinicalEncounterHistory: [
                { id: newId("enc"), date: today, title: "Inpatient Discharge", doctorName, department: "IPD", notes: summary.diagnosis, type: "IPD" },
                ...(p.clinicalEncounterHistory ?? []),
              ],
            }
          : p
      )
    );
    const drop = <T,>(map: Record<string, T>) => {
      const next = { ...map };
      delete next[uhid];
      return next;
    };
    setClearances(drop);
    setSummaries(drop);
    setAdmissions(drop);
    toast.success(`${name} discharged. Bed ${bed.bedNumber} sent for cleaning.`);
  };

  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[{ label: "NuvertOS", href: "/dashboard" }, crumb("IPD & Clinical", "/ipd"), { label: "Discharge Approvals" }]}
        title="Multi-Department Discharge Clearance Matrix"
        description="Verify clearances across physician, nursing, pharmacy and billing before discharging a patient."
      />

      <div className={`${cardCls} p-5 text-xs`}>
        {!isAdmin && (
          <p className="text-slate-500 mb-2">You can update only your own department&apos;s clearances. Billing is cleared by an administrator.</p>
        )}
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {inpatients.length === 0 && <p className="py-8 text-center text-slate-400">No patients are currently admitted.</p>}
          {inpatients.map((bed) => {
            const uhid = bed.patient.uhid;
            const c = clearances[uhid] ?? {};
            const allApproved = departments.every((d) => c[d.key]);
            const due = dueFor(uhid);
            return (
              <div key={bed.id} className="py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold text-sm">{bed.patient.name}</h3>
                    <span className="font-mono text-slate-400">({uhid})</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 dark:bg-slate-800">
                      {bed.wardName} ({bed.bedNumber})
                    </span>
                  </div>
                  <p className="text-slate-500 mt-1">
                    Gate Pass Status:{" "}
                    {allApproved ? (
                      <strong className="text-emerald-600">Cleared for Discharge</strong>
                    ) : (
                      <strong className="text-amber-600">Clearances in Progress</strong>
                    )}
                    {due > 0 && <span className="text-rose-600 font-semibold"> • Due {formatCurrency(due)}</span>}
                  </p>
                  <div className="flex gap-3 mt-1">
                    {can("/discharge") && (
                      <Link href={`/discharge?patient=${uhid}`} className="text-blue-600 font-semibold hover:underline">
                        Discharge summary
                      </Link>
                    )}
                    {due > 0 && can("/billing/payments") && (
                      <Link href="/billing/payments" className="text-blue-600 font-semibold hover:underline">
                        Collect payment
                      </Link>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {departments.map((d) => (
                    <button
                      key={d.key}
                      type="button"
                      disabled={!mayToggle(d.key)}
                      title={mayToggle(d.key) ? "Click to toggle" : "Updated by another department"}
                      aria-pressed={Boolean(c[d.key])}
                      onClick={() => toggle(uhid, d.key)}
                      className={`${btnSecondary} ${c[d.key] ? "!bg-emerald-50 !text-emerald-700 !border-emerald-300 dark:!bg-emerald-950 dark:!text-emerald-300" : "!text-slate-500"}`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> {d.label}
                    </button>
                  ))}
                  {role !== "Accountant" && (
                    <button type="button" disabled={!allApproved} onClick={() => discharge(bed)} className={btnPrimary}>
                      <LogOut className="w-3.5 h-3.5" /> Discharge
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {records.length > 0 && (
        <p className="mt-4 text-xs text-slate-500">
          {records.length} patient(s) discharged. Recent: {records.slice(0, 3).map((r) => r.patientName).join(", ")}.{" "}
          {can("/discharge") && (
            <Link href="/discharge" className="text-blue-600 font-semibold hover:underline">
              View archived summaries
            </Link>
          )}
        </p>
      )}
    </DashboardShell>
  );
}
