"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { useBeds } from "@/lib/collections";
import { todayISO } from "@/lib/store";
import { Bed } from "@/types";
import { Printer, CheckCircle, ShieldCheck, Save } from "lucide-react";
import { toast } from "sonner";
import {
  useAccess,
  useClearances,
  useDischargeSummaries,
  useDischarges,
  DischargeSummary,
  PrintStyles,
  inputCls,
  cardCls,
  btnPrimary,
  btnSecondary,
} from "@/app/ipd/_shared";

type Occupied = Bed & { patient: NonNullable<Bed["patient"]> };

const sections: { key: "course" | "medications" | "followUp"; label: string; rows: number }[] = [
  { key: "course", label: "Hospital Course & Clinical Summary", rows: 4 },
  { key: "medications", label: "Discharge Medications & Dosage Schedules", rows: 4 },
  { key: "followUp", label: "Follow-up Schedule & Red-Flag Warnings", rows: 2 },
];

function SummaryDocument({ name, uhid, doctor, ward, summary }: { name: string; uhid: string; doctor: string; ward: string; summary: DischargeSummary }) {
  return (
    <div className="hidden print:block text-black text-sm space-y-3">
      <h1 className="text-lg font-bold">NuvertOS — Discharge Summary</h1>
      <p>
        {name} ({uhid}) • {ward}
      </p>
      <p>
        Consultant: {doctor} • Admitted: {summary.admissionDate} • Discharge: {summary.dischargeDate}
      </p>
      <h2 className="font-bold">Final Diagnosis</h2>
      <p>{summary.diagnosis}</p>
      {sections.map((s) => (
        <div key={s.key}>
          <h2 className="font-bold">{s.label}</h2>
          <p className="whitespace-pre-line">{summary[s.key] || "—"}</p>
        </div>
      ))}
      <p className="pt-10 text-right">{summary.finalizedBy ? `Signed: ${summary.finalizedBy}` : "DRAFT — not yet finalized"}</p>
    </div>
  );
}

function SummaryForm({ bed, inpatients, onSelect }: { bed: Occupied; inpatients: Occupied[]; onSelect: (uhid: string) => void }) {
  const [summaries, setSummaries] = useDischargeSummaries();
  const [, setClearances] = useClearances();
  const { user, role, isAdmin } = useAccess();
  const uhid = bed.patient.uhid;
  const saved = summaries[uhid];
  const [form, setForm] = useState<DischargeSummary>(() => {
    const base: DischargeSummary = saved ?? {
      diagnosis: bed.patient.diagnosis,
      course: "",
      medications: "",
      followUp: "",
      admissionDate: bed.patient.admissionDate.slice(0, 10),
      dischargeDate: "",
    };
    return { ...base, dischargeDate: base.dischargeDate || todayISO() };
  });
  const canFinalize = isAdmin || role === "Doctor";
  const finalized = Boolean(saved?.finalizedBy);

  const set = (key: keyof DischargeSummary, value: string) => setForm((f) => ({ ...f, [key]: value }));

  const save = (finalize: boolean) => {
    if (form.dischargeDate && form.admissionDate && form.dischargeDate < form.admissionDate) {
      toast.error("Discharge date cannot be before the admission date.");
      return;
    }
    if (finalize && [form.diagnosis, form.course, form.medications, form.followUp].some((v) => !v.trim())) {
      toast.error("Fill in every summary section before finalizing.");
      return;
    }
    setSummaries((prev) => ({ ...prev, [uhid]: { ...form, finalizedBy: finalize ? user.name : undefined } }));
    setClearances((prev) => ({ ...prev, [uhid]: { ...prev[uhid], doctor: finalize ? true : prev[uhid]?.doctor } }));
    toast.success(finalize ? `Discharge summary finalized for ${bed.patient.name}.` : "Draft saved.");
  };

  return (
    <>
      <SummaryDocument name={bed.patient.name} uhid={uhid} doctor={bed.patient.doctorName} ward={`${bed.wardName} (${bed.bedNumber})`} summary={{ ...form, finalizedBy: saved?.finalizedBy }} />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save(true);
        }}
        className="max-w-4xl mx-auto space-y-6 text-xs print:hidden"
      >
        <div className={`${cardCls} p-6 grid grid-cols-1 sm:grid-cols-2 gap-4`}>
          <label className="block font-semibold">
            Select Inpatient for Discharge
            <select value={uhid} onChange={(e) => onSelect(e.target.value)} className={`${inputCls} mt-1`}>
              {inpatients.map((b) => (
                <option key={b.id} value={b.patient.uhid}>
                  {b.patient.name} ({b.patient.uhid}) — {b.bedNumber}
                </option>
              ))}
            </select>
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <label className="block font-semibold">
              Admission Date
              <input type="date" required value={form.admissionDate} onChange={(e) => set("admissionDate", e.target.value)} className={`${inputCls} mt-1`} />
            </label>
            <label className="block font-semibold">
              Discharge Date
              <input type="date" required min={form.admissionDate} value={form.dischargeDate} onChange={(e) => set("dischargeDate", e.target.value)} className={`${inputCls} mt-1`} />
            </label>
          </div>
        </div>

        <div className={`${cardCls} p-6 space-y-4`}>
          {finalized && <p className="font-semibold text-emerald-600">Finalized by {saved?.finalizedBy}. Saving again will update the record.</p>}
          <label className="block font-bold">
            Final Clinical Discharge Diagnosis
            <input value={form.diagnosis} onChange={(e) => set("diagnosis", e.target.value)} className={`${inputCls} mt-1 font-medium`} />
          </label>
          {sections.map((s) => (
            <label key={s.key} className="block font-bold">
              {s.label}
              <textarea rows={s.rows} value={form[s.key]} onChange={(e) => set(s.key, e.target.value)} className={`${inputCls} mt-1 font-normal`} />
            </label>
          ))}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap justify-end gap-2">
            {(canFinalize || !finalized) && (
              <button type="button" onClick={() => save(false)} className={btnSecondary}>
                <Save className="w-4 h-4" /> Save Draft
              </button>
            )}
            {canFinalize ? (
              <button type="submit" className={btnPrimary}>
                <CheckCircle className="w-4 h-4" /> Finalize Discharge Summary
              </button>
            ) : (
              <span className="self-center text-slate-500">A doctor or admin finalizes the summary.</span>
            )}
          </div>
        </div>
      </form>
    </>
  );
}

function DischargeDesk() {
  const [beds] = useBeds();
  const [records] = useDischarges();
  const requested = useSearchParams().get("patient");
  const [selected, setSelected] = useState(requested ?? "");
  const [printId, setPrintId] = useState("");

  const inpatients = beds.filter((b): b is Occupied => Boolean(b.patient));
  const bed = inpatients.find((b) => b.patient.uhid === selected) ?? inpatients[0];
  const printing = records.find((r) => r.id === printId);

  return (
    <>
      {printing ? (
        <SummaryDocument name={printing.patientName} uhid={printing.uhid} doctor={printing.doctorName} ward={`${printing.wardName} (${printing.bedNumber})`} summary={printing.summary} />
      ) : null}
      <div className={printing ? "print:hidden" : ""}>
        {bed ? (
          <SummaryForm
            key={bed.patient.uhid}
            bed={bed}
            inpatients={inpatients}
            onSelect={(uhid) => {
              setSelected(uhid);
              setPrintId("");
            }}
          />
        ) : (
          <p className={`${cardCls} p-8 text-center text-sm text-slate-500`}>No patients are currently admitted.</p>
        )}
      </div>

      {records.length > 0 && (
        <div className={`${cardCls} max-w-4xl mx-auto mt-6 p-5 text-xs space-y-2 print:hidden`}>
          <h2 className="font-bold text-sm">Archived Discharges ({records.length})</h2>
          {records.map((r) => (
            <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 dark:border-slate-800 pt-2">
              <span>
                <strong>{r.patientName}</strong> ({r.uhid}) • {r.bedNumber} • {r.at}
              </span>
              <button
                type="button"
                className={btnSecondary}
                onClick={() => {
                  setPrintId(r.id);
                  setTimeout(() => {
                    window.print();
                    setPrintId("");
                  }, 100);
                }}
              >
                <Printer className="w-3.5 h-3.5" /> Print Summary
              </button>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

export default function DischargeManagementPage() {
  const { can, crumb } = useAccess();
  return (
    <DashboardShell>
      <PrintStyles />
      <div className="print:hidden">
        <PageHeader
          breadcrumbs={[{ label: "NuvertOS", href: "/dashboard" }, crumb("IPD & Clinical", "/ipd"), { label: "Discharge Summary" }]}
          title="Inpatient Discharge Management & Clinical Summary"
          description="Hospital discharge summary with discharge medications, follow-up advice and clearances."
        >
          {can("/discharge/approvals") && (
            <Link href="/discharge/approvals" className={btnSecondary}>
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> Discharge Clearances
            </Link>
          )}
          <button type="button" onClick={() => window.print()} className={btnPrimary}>
            <Printer className="w-3.5 h-3.5" /> Print Discharge Card
          </button>
        </PageHeader>
      </div>
      <Suspense fallback={null}>
        <DischargeDesk />
      </Suspense>
    </DashboardShell>
  );
}
