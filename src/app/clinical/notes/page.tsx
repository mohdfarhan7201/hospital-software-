"use client";

import React, { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { usePatients } from "@/lib/collections";
import { newId, todayISO } from "@/lib/store";
import { Save, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { useAccess, inputCls, cardCls, btnPrimary, btnSecondary } from "@/app/ipd/_shared";

const blank = { subjective: "", objective: "", assessment: "", icd10: "", plan: "" };

const templates: Record<string, typeof blank> = {
  "Hypertension Review": {
    subjective: "Follow-up for essential hypertension. Denies headache, visual disturbances, or chest discomfort.",
    objective: "Vitals: Sitting BP 130/82 mmHg, Pulse 74 bpm regular.",
    assessment: "Essential Hypertension - Controlled.",
    icd10: "I10",
    plan: "Continue Telmisartan 40mg once daily in the morning. Low sodium DASH diet.",
  },
  "Type 2 Diabetes": {
    subjective: "Routine 3-month review for Type 2 Diabetes. Reports occasional polyuria. Compliance with oral hypoglycemics good.",
    objective: "Vitals: BP 126/80 mmHg. BMI: 26.2 kg/m². Feet: peripheral pulses palpable, sensation intact.",
    assessment: "Type 2 Diabetes Mellitus - Moderate glycemic control. Overweight.",
    icd10: "E11.9",
    plan: "1. Continue Metformin 500mg BD.\n2. 30 minutes daily brisk walking.\n3. Check HbA1c, fasting and post-prandial blood sugar.",
  },
};

const sections: { key: "subjective" | "objective" | "assessment" | "plan"; label: string; rows: number; color: string }[] = [
  { key: "subjective", label: "[S] Subjective — Chief Complaints & History", rows: 3, color: "text-blue-600" },
  { key: "objective", label: "[O] Objective — Exam Findings, Vitals & Diagnostics", rows: 3, color: "text-emerald-600" },
  { key: "assessment", label: "[A] Assessment — Working Diagnosis", rows: 2, color: "text-amber-600" },
  { key: "plan", label: "[P] Plan — Medications, Lab Orders & Next Review", rows: 4, color: "text-purple-600" },
];

function NotesForm() {
  const [patients, setPatients] = usePatients();
  const { user } = useAccess();
  const requested = useSearchParams().get("patient");
  const [selected, setSelected] = useState(requested ?? "");
  const [form, setForm] = useState(blank);

  const patient = patients.find((p) => p.uhid === selected) ?? patients[0];
  if (!patient) return <p className="text-sm text-slate-500">No registered patients yet.</p>;
  const notes = patient.clinicalNotesList ?? [];

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.assessment.trim() || !form.plan.trim()) {
      toast.error("Assessment and Plan are required to sign a note.");
      return;
    }
    const soap = [
      form.subjective.trim() && `S: ${form.subjective.trim()}`,
      form.objective.trim() && `O: ${form.objective.trim()}`,
      `P: ${form.plan.trim()}`,
    ]
      .filter(Boolean)
      .join("\n");
    const note = {
      id: newId("cn"),
      date: todayISO(),
      doctorName: user.name,
      department: user.department ?? "",
      diagnosis: form.assessment.trim(),
      icd10: form.icd10.trim() || "—",
      treatmentPlan: soap,
    };
    setPatients((prev) => prev.map((p) => (p.id === patient.id ? { ...p, clinicalNotesList: [note, ...(p.clinicalNotesList ?? [])] } : p)));
    setForm(blank);
    toast.success(`Clinical note saved to ${patient.fullName}'s record.`);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      <div className={`${cardCls} p-4 flex flex-wrap items-center justify-between gap-3 text-xs`}>
        <span className="font-semibold flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-amber-500" /> Quick Clinical Templates:
        </span>
        <div className="flex flex-wrap items-center gap-2">
          {Object.keys(templates).map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => {
                setForm(templates[name]);
                toast.info(`Applied ${name} template.`);
              }}
              className={btnSecondary}
            >
              {name}
            </button>
          ))}
          <button type="button" onClick={() => setForm(blank)} className={btnSecondary}>
            Clear
          </button>
        </div>
      </div>

      <form onSubmit={handleSave} className={`${cardCls} p-6 space-y-5 text-xs`}>
        <label className="block font-semibold">
          Select Encounter Patient
          <select
            value={patient.uhid}
            onChange={(e) => {
              setSelected(e.target.value);
              setForm(blank);
            }}
            className={`${inputCls} mt-1`}
          >
            {patients.map((p) => (
              <option key={p.id} value={p.uhid}>
                {p.fullName} ({p.uhid}) — {p.age}Y/{p.gender}
              </option>
            ))}
          </select>
        </label>

        {sections.map((s) => (
          <label key={s.key} className={`block font-bold ${s.color}`}>
            {s.label}
            <textarea
              rows={s.rows}
              required={s.key === "assessment" || s.key === "plan"}
              value={form[s.key]}
              onChange={(e) => setForm({ ...form, [s.key]: e.target.value })}
              className={`${inputCls} mt-1 font-normal text-[var(--foreground)]`}
            />
          </label>
        ))}

        <label className="block font-semibold sm:max-w-xs">
          ICD-10 Code (optional)
          <input type="text" value={form.icd10} onChange={(e) => setForm({ ...form, icd10: e.target.value })} className={`${inputCls} mt-1 font-mono`} />
        </label>

        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end">
          <button type="submit" className={`${btnPrimary} px-6 py-2.5`}>
            <Save className="w-4 h-4" /> Sign & Save Clinical Note
          </button>
        </div>
      </form>

      <div className={`${cardCls} p-5 text-xs space-y-3`}>
        <h2 className="font-bold text-sm">
          Previous Notes — {patient.fullName} ({notes.length})
        </h2>
        {notes.length === 0 && <p className="text-slate-400">No clinical notes recorded yet.</p>}
        {notes.map((n) => (
          <div key={n.id} className="rounded-lg border border-slate-200 dark:border-slate-800 p-3">
            <p className="text-slate-500">
              {n.date} • {n.doctorName} • ICD-10: {n.icd10}
            </p>
            <p className="font-semibold mt-1">{n.diagnosis}</p>
            <p className="mt-1 whitespace-pre-line text-slate-600 dark:text-slate-300">{n.treatmentPlan}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ClinicalNotesPage() {
  const { crumb } = useAccess();
  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[{ label: "NuvertOS", href: "/dashboard" }, crumb("Clinical Care", "/clinical"), { label: "Clinical Notes" }]}
        title="Physician SOAP Clinical Notes"
        description="Structured Subjective, Objective, Assessment, and Plan (SOAP) clinical documentation with instant templates."
      />
      <Suspense fallback={null}>
        <NotesForm />
      </Suspense>
    </DashboardShell>
  );
}
