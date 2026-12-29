"use client";

import React, { useState } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { toast } from "sonner";
import { newId, useStore } from "@/lib/store";
import { FormModal, FormValues, btnSecondary, useAudit } from "../_ui";
import { Plus, Save, Trash2 } from "lucide-react";

interface PrescriptionTemplate {
  id: string;
  name: string;
  specialty: string;
  chiefComplaints: string;
  diagnosis: string;
  medicines: { name: string; dosage: string; freq: string; duration: string }[];
  instructions: string;
}

const TEMPLATES: PrescriptionTemplate[] = [
  {
    id: "1",
    name: "Acute Upper Respiratory Tract Infection (URTI)",
    specialty: "General Medicine / ENT",
    chiefComplaints: "Fever, sore throat, nasal congestion, dry cough for 3 days",
    diagnosis: "Acute Viral Pharyngitis / URTI (ICD-10 J06.9)",
    medicines: [
      { name: "Tab Augmentin 625mg", dosage: "1 tab", freq: "Twice daily (BD)", duration: "5 Days" },
      { name: "Tab Dolo 650mg", dosage: "1 tab", freq: "Thrice daily (TDS)", duration: "3 Days" },
      { name: "Syp Ascoril-D", dosage: "10 ml", freq: "Thrice daily (TDS)", duration: "5 Days" },
    ],
    instructions: "Warm saline gargles 3-4 times daily. Steam inhalation twice daily. Adequate oral hydration.",
  },
  {
    id: "2",
    name: "Essential Hypertension Maintenance",
    specialty: "Cardiology",
    chiefComplaints: "Occasional morning headache, routine BP follow-up",
    diagnosis: "Primary Essential Hypertension (ICD-10 I10)",
    medicines: [
      { name: "Tab Telma 40mg (Telmisartan)", dosage: "1 tab", freq: "Once daily morning (OD)", duration: "30 Days" },
      { name: "Tab Amlong 5mg (Amlodipine)", dosage: "1 tab", freq: "Once daily night (HS)", duration: "30 Days" },
    ],
    instructions: "Low salt diet (< 3g/day). Daily 30 min brisk walk. Log daily blood pressure readings.",
  },
  {
    id: "3",
    name: "Type 2 Diabetes Mellitus Protocol",
    specialty: "Endocrinology / Diabetology",
    chiefComplaints: "Fatigue, post-prandial polydipsia, routine HbA1c review",
    diagnosis: "Type 2 Diabetes Mellitus with uncomplicated status (ICD-10 E11.9)",
    medicines: [
      { name: "Tab Glycomet-GP 1 (Metformin + Glimepiride)", dosage: "1 tab", freq: "Before breakfast (OD)", duration: "30 Days" },
      { name: "Tab Januvia 100mg (Sitagliptin)", dosage: "1 tab", freq: "Once daily morning (OD)", duration: "30 Days" },
    ],
    instructions: "Strict diabetic diet plan. Monitor fasting & post-prandial blood sugar weekly. Annual retinal screen.",
  },
];

export default function PrescriptionTemplatesPage() {
  const [stored, setStored] = useStore("rxTemplates", TEMPLATES);
  const [draft, setDraft] = useState<PrescriptionTemplate | null>(null);
  const [selectedId, setSelectedId] = useState<string>("1");
  const [modal, setModal] = useState<"template" | "medicine" | null>(null);
  const audit = useAudit();

  const current = stored.find((t) => t.id === selectedId) ?? stored[0];
  const activeTemplate = draft && draft.id === current?.id ? draft : current;
  const patch = (changes: Partial<PrescriptionTemplate>) => setDraft({ ...activeTemplate, ...changes });
  const dirty = activeTemplate !== current;

  const select = (id: string) => {
    if (dirty && !window.confirm("Discard unsaved changes to this protocol?")) return;
    setDraft(null);
    setSelectedId(id);
  };

  const handleSave = () => {
    if (!dirty) return void toast.info("No changes to save");
    setStored((prev) => prev.map((t) => (t.id === activeTemplate.id ? activeTemplate : t)));
    setDraft(null);
    audit("RX_TEMPLATE_UPDATED", activeTemplate.name, "Prescription protocol saved");
    toast.success(`Rx template "${activeTemplate.name}" saved`);
  };

  const handleDelete = () => {
    if (!window.confirm(`Delete protocol "${activeTemplate.name}"?`)) return;
    setStored((prev) => prev.filter((t) => t.id !== activeTemplate.id));
    setDraft(null);
    audit("RX_TEMPLATE_DELETED", activeTemplate.name, "Prescription protocol deleted", "WARNING");
    toast.success("Protocol deleted");
  };

  const createTemplate = (v: FormValues) => {
    if (stored.some((t) => t.name.toLowerCase() === v.name.toLowerCase())) return "A protocol with this name already exists";
    const created: PrescriptionTemplate = {
      id: newId("rxt"),
      name: v.name,
      specialty: v.specialty,
      chiefComplaints: v.chiefComplaints,
      diagnosis: v.diagnosis,
      medicines: [],
      instructions: v.instructions,
    };
    setStored((prev) => [...prev, created]);
    setDraft(null);
    setSelectedId(created.id);
    audit("RX_TEMPLATE_CREATED", created.name, "Prescription protocol created");
    toast.success("Protocol created. Add its medicines and save.");
  };

  return (
    <DashboardShell>
      <PageHeader
        title="Physician Prescription (Rx) Templates"
        description="Preconfigured clinical disease protocols, standardized pharmacotherapy regimens, dosage instructions, and patient dietary guidelines"
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Settings", href: "/settings" },
          { label: "Prescription Formats" },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setModal("template")}
              className="px-3 py-2 text-xs font-semibold rounded-lg bg-[var(--primary)] text-white hover:opacity-90 flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" /> Create Rx Protocol
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Template List */}
        <div className="lg:col-span-1 space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--muted-foreground)] mb-2">
            Clinical Disease Protocols
          </h3>
          {stored.map((tpl) => (
            <button
              key={tpl.id}
              onClick={() => select(tpl.id)}
              className={`w-full text-left p-3.5 rounded-xl border transition-all ${
                activeTemplate?.id === tpl.id
                  ? "bg-[var(--card)] border-[var(--primary)] shadow-sm ring-1 ring-[var(--primary)]"
                  : "bg-[var(--card)] border-[var(--border)] hover:border-[var(--primary)] text-[var(--foreground)]"
              }`}
            >
              <div className="font-bold text-xs text-[var(--foreground)]">{tpl.name}</div>
              <div className="text-[11px] text-[var(--muted-foreground)] mt-0.5">{tpl.specialty}</div>
              <div className="text-[10px] text-emerald-600 font-medium mt-1">{tpl.medicines.length} Preconfigured Drugs</div>
            </button>
          ))}
        </div>

        {/* Template Detail Form */}
        {!activeTemplate ? (
          <div className="lg:col-span-2 p-10 text-center text-xs text-[var(--muted-foreground)]">No protocols yet. Create one to get started.</div>
        ) : (
        <div className="lg:col-span-2 bg-[var(--card)] border border-[var(--border)] rounded-xl p-6 shadow-sm space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border)]">
            <div>
              <h3 className="text-base font-bold text-[var(--foreground)]">{activeTemplate.name}</h3>
              <p className="text-xs text-[var(--muted-foreground)]">{activeTemplate.specialty}</p>
            </div>
            <div className="flex gap-2">
            <button type="button" onClick={handleDelete} className={btnSecondary}>
              <Trash2 className="w-3.5 h-3.5 text-rose-600" /> Delete
            </button>
            <button
              onClick={handleSave}
              className="px-3 py-1.5 rounded-lg bg-[var(--primary)] text-white font-semibold flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" /> Save Changes
            </button>
            </div>
          </div>

          <div>
            <label className="block font-semibold mb-1">Standard Chief Complaints</label>
            <textarea
              rows={2}
              value={activeTemplate.chiefComplaints}
              onChange={(e) => patch({ chiefComplaints: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--background)] focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-semibold mb-1">Provisional Diagnosis (ICD-10)</label>
            <input
              type="text"
              value={activeTemplate.diagnosis}
              onChange={(e) => patch({ diagnosis: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--background)] font-medium focus:outline-none"
            />
          </div>

          {/* Preconfigured Drugs */}
          <div>
            <label className="block font-semibold mb-2">Standard Pharmacotherapy Schedule</label>
            <div className="space-y-2">
              {activeTemplate.medicines.map((med, idx) => (
                <div key={idx} className="p-2.5 rounded-lg border border-[var(--border)] bg-[var(--background)] flex items-center justify-between gap-3">
                  <div>
                    <span className="font-bold text-[var(--foreground)]">{med.name}</span>
                    <span className="text-[var(--muted-foreground)] ml-2">• {med.dosage} • {med.freq}</span>
                  </div>
                  <span className="flex items-center gap-2 shrink-0">
                    <span className="font-mono font-medium px-2 py-0.5 rounded bg-[var(--card)] border border-[var(--border)]">{med.duration}</span>
                    <button type="button" aria-label={`Remove ${med.name}`} onClick={() => patch({ medicines: activeTemplate.medicines.filter((_, i) => i !== idx) })} className="p-1 text-rose-600">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </span>
                </div>
              ))}
              <button type="button" onClick={() => setModal("medicine")} className={btnSecondary}>
                <Plus className="w-3.5 h-3.5" /> Add Medicine
              </button>
            </div>
          </div>

          <div>
            <label className="block font-semibold mb-1">Dietary & Lifestyle Advice</label>
            <textarea
              rows={2}
              value={activeTemplate.instructions}
              onChange={(e) => patch({ instructions: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--background)] focus:outline-none"
            />
          </div>
        </div>
        )}
      </div>

      {modal === "template" && (
        <FormModal
          title="Create Rx Protocol"
          fields={[
            { name: "name", label: "Protocol Name", required: true, full: true },
            { name: "specialty", label: "Specialty", required: true },
            { name: "diagnosis", label: "Provisional Diagnosis", required: true },
            { name: "chiefComplaints", label: "Chief Complaints", type: "textarea" },
            { name: "instructions", label: "Dietary & Lifestyle Advice", type: "textarea" },
          ]}
          onSubmit={createTemplate}
          onClose={() => setModal(null)}
        />
      )}
      {modal === "medicine" && (
        <FormModal
          title="Add Medicine"
          submitLabel="Add"
          fields={[
            { name: "name", label: "Medicine Name", required: true, full: true },
            { name: "dosage", label: "Dosage", required: true, placeholder: "1 tab" },
            { name: "freq", label: "Frequency", required: true, placeholder: "Twice daily (BD)" },
            { name: "duration", label: "Duration", required: true, placeholder: "5 Days" },
          ]}
          onSubmit={(v) => patch({ medicines: [...activeTemplate.medicines, { name: v.name, dosage: v.dosage, freq: v.freq, duration: v.duration }] })}
          onClose={() => setModal(null)}
        />
      )}
    </DashboardShell>
  );
}
