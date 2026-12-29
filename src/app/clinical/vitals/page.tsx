"use client";

import React, { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { usePatients } from "@/lib/collections";
import { useStore, newId } from "@/lib/store";
import { Save } from "lucide-react";
import { toast } from "sonner";
import { useAccess, nowStamp, inputCls, cardCls, btnPrimary } from "@/app/ipd/_shared";

interface VitalsEntry {
  id: string;
  uhid: string;
  recordedAt: string;
  recordedBy: string;
  bloodPressure: string;
  pulseRate: number;
  temperature: number;
  spO2: number;
  respiration: number;
  bmi: string;
}

const historySeed: VitalsEntry[] = [];
const blank = { systolic: "", diastolic: "", pulse: "", temperature: "", spO2: "", respiration: "", heightCm: "", weightKg: "" };

const fields: { key: keyof typeof blank; label: string; min: number; max: number; step?: string; required: boolean }[] = [
  { key: "systolic", label: "Systolic BP (mmHg)", min: 50, max: 260, required: true },
  { key: "diastolic", label: "Diastolic BP (mmHg)", min: 30, max: 160, required: true },
  { key: "pulse", label: "Pulse Rate (bpm)", min: 20, max: 250, required: true },
  { key: "spO2", label: "Oxygen Saturation SpO2 (%)", min: 50, max: 100, required: true },
  { key: "temperature", label: "Temperature (°F)", min: 90, max: 110, step: "0.1", required: true },
  { key: "respiration", label: "Respiration Rate (/min)", min: 5, max: 60, required: true },
  { key: "heightCm", label: "Height (cm)", min: 30, max: 250, required: false },
  { key: "weightKg", label: "Weight (kg)", min: 1, max: 300, step: "0.1", required: false },
];

function VitalsForm() {
  const [patients, setPatients] = usePatients();
  const [history, setHistory] = useStore("vitalsHistory", historySeed);
  const { user } = useAccess();
  const requested = useSearchParams().get("patient");
  const [selected, setSelected] = useState(requested ?? "");
  const [form, setForm] = useState(blank);

  const patient = patients.find((p) => p.uhid === selected) ?? patients[0];
  if (!patient) return <p className="text-sm text-slate-500">No registered patients yet.</p>;

  const heightM = Number(form.heightCm) / 100;
  const bmi = heightM > 0 && Number(form.weightKg) > 0 ? (Number(form.weightKg) / (heightM * heightM)).toFixed(1) : "—";
  const last = patient.medicalSummary?.recentVitals;
  const entries = history.filter((h) => h.uhid === patient.uhid);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (Number(form.systolic) <= Number(form.diastolic)) {
      toast.error("Systolic pressure must be higher than diastolic pressure.");
      return;
    }
    const reading = {
      bloodPressure: `${form.systolic}/${form.diastolic} mmHg`,
      pulseRate: Number(form.pulse),
      temperature: Number(form.temperature),
      spO2: Number(form.spO2),
      recordedAt: nowStamp(),
    };
    setPatients((prev) =>
      prev.map((p) =>
        p.id === patient.id
          ? {
              ...p,
              medicalSummary: {
                allergies: p.medicalSummary?.allergies ?? [],
                chronicConditions: p.medicalSummary?.chronicConditions ?? [],
                recentVitals: reading,
              },
            }
          : p
      )
    );
    setHistory((prev) => [
      { id: newId("vit"), uhid: patient.uhid, recordedBy: user.name, respiration: Number(form.respiration), bmi, ...reading },
      ...prev,
    ]);
    setForm(blank);
    toast.success(`Vitals recorded for ${patient.fullName}.`);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <div className={`${cardCls} p-6`}>
        <form onSubmit={handleSave} className="space-y-5 text-xs">
          <div>
            <label htmlFor="v-patient" className="block font-semibold mb-1">
              Select Patient
            </label>
            <select
              id="v-patient"
              value={patient.uhid}
              onChange={(e) => {
                setSelected(e.target.value);
                setForm(blank);
              }}
              className={`${inputCls} font-medium`}
            >
              {patients.map((p) => (
                <option key={p.id} value={p.uhid}>
                  {p.fullName} ({p.uhid}) — {p.age}Y/{p.gender} — {p.status}
                </option>
              ))}
            </select>
            <p className="mt-1 text-slate-500">
              {last
                ? `Last recorded (${last.recordedAt}): BP ${last.bloodPressure}, Pulse ${last.pulseRate} bpm, Temp ${last.temperature}°F, SpO2 ${last.spO2}%`
                : "No vitals recorded for this patient yet."}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {fields.map((f) => (
              <label key={f.key} className="block font-semibold">
                {f.label}
                <input
                  type="number"
                  min={f.min}
                  max={f.max}
                  step={f.step ?? "1"}
                  required={f.required}
                  value={form[f.key]}
                  onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                  className={`${inputCls} mt-1 font-mono text-center`}
                />
              </label>
            ))}
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <span>
              Calculated BMI: <strong className="font-mono text-blue-600">{bmi === "—" ? bmi : `${bmi} kg/m²`}</strong>
            </span>
            <button type="submit" className={`${btnPrimary} px-6 py-2.5`}>
              <Save className="w-4 h-4" /> Save Vitals to EMR
            </button>
          </div>
        </form>
      </div>

      {entries.length > 0 && (
        <div className={`${cardCls} p-5 text-xs overflow-x-auto`}>
          <h2 className="font-bold text-sm mb-3">Recorded History — {patient.fullName}</h2>
          <table className="w-full text-left min-w-[560px]">
            <thead className="text-slate-500">
              <tr>
                {["Recorded", "BP", "Pulse", "Temp", "SpO2", "Resp", "BMI", "By"].map((h) => (
                  <th key={h} className="py-2 pr-3">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {entries.map((h) => (
                <tr key={h.id}>
                  <td className="py-2 pr-3">{h.recordedAt}</td>
                  <td className="pr-3">{h.bloodPressure}</td>
                  <td className="pr-3">{h.pulseRate}</td>
                  <td className="pr-3">{h.temperature}°F</td>
                  <td className="pr-3">{h.spO2}%</td>
                  <td className="pr-3">{h.respiration}</td>
                  <td className="pr-3">{h.bmi}</td>
                  <td>{h.recordedBy}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default function VitalsRecordingPage() {
  const { crumb } = useAccess();
  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[{ label: "NuvertOS", href: "/dashboard" }, crumb("Clinical Care", "/clinical"), { label: "Vitals Recording" }]}
        title="Nursing Vitals & Triage Station"
        description="Record blood pressure, pulse, temperature, oxygen saturation, respiration and body mass index."
      />
      <Suspense fallback={null}>
        <VitalsForm />
      </Suspense>
    </DashboardShell>
  );
}
