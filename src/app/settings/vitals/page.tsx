"use client";

import { Activity, AlertTriangle, CheckCircle2, Gauge } from "lucide-react";
import { useStore } from "@/lib/store";
import { MasterPage } from "../_ui";

interface VitalParam {
  id: string;
  code: string;
  name: string;
  unit: string;
  normalMin: number;
  normalMax: number;
  criticalLow: number;
  criticalHigh: number;
  triage: string;
}

const v = (id: number, code: string, name: string, unit: string, normalMin: number, normalMax: number, criticalLow: number, criticalHigh: number, mandatory: boolean): VitalParam => ({
  id: `vit-${id}`,
  code,
  name,
  unit,
  normalMin,
  normalMax,
  criticalLow,
  criticalHigh,
  triage: mandatory ? "Mandatory" : "Optional",
});

const VITALS: VitalParam[] = [
  v(1, "SBP", "Systolic Blood Pressure", "mmHg", 100, 130, 85, 180, true),
  v(2, "DBP", "Diastolic Blood Pressure", "mmHg", 60, 85, 50, 110, true),
  v(3, "PR", "Pulse Heart Rate", "bpm", 60, 100, 45, 130, true),
  v(4, "SPO2", "Oxygen Saturation (SpO2)", "%", 95, 100, 90, 100, true),
  v(5, "TEMP", "Body Temperature", "°F", 97.5, 99, 95, 103, true),
  v(6, "RR", "Respiratory Rate", "breaths/min", 12, 20, 8, 30, false),
  v(7, "RBS", "Random Blood Sugar", "mg/dL", 70, 140, 55, 300, false),
];

export default function VitalsMasterPage() {
  const [vitals, setVitals] = useStore("vitalsMaster", VITALS);
  const mandatory = vitals.filter((x) => x.triage === "Mandatory");

  return (
    <MasterPage<VitalParam>
      title="Vitals Master & Panic Triggers"
      description="Physiological ranges, critical thresholds and triage requirements"
      crumb="Vitals Master"
      noun="Vital Sign"
      rows={vitals}
      setRows={setVitals}
      exportName="vitals-master"
      searchFields={["name", "code", "unit"]}
      label={(x) => x.name}
      columns={[
        { header: "Code", key: "code", sortable: true },
        { header: "Vital Sign", key: "name", sortable: true, render: (x) => <span className="font-semibold">{x.name}</span> },
        { header: "Unit", key: "unit" },
        { header: "Normal Range", render: (x) => <span className="text-emerald-600">{x.normalMin} — {x.normalMax}</span> },
        { header: "Critical Thresholds", render: (x) => <span className="text-rose-500">&lt; {x.criticalLow} or &gt; {x.criticalHigh}</span> },
        { header: "Triage", key: "triage" },
      ]}
      fields={[
        { name: "code", label: "Code", required: true },
        { name: "unit", label: "Unit", required: true },
        { name: "name", label: "Vital Sign Name", required: true, full: true },
        { name: "normalMin", label: "Normal Minimum", type: "number", required: true },
        { name: "normalMax", label: "Normal Maximum", type: "number", required: true },
        { name: "criticalLow", label: "Critical Below", type: "number", required: true },
        { name: "criticalHigh", label: "Critical Above", type: "number", required: true },
        { name: "triage", label: "Triage Protocol", type: "select", options: ["Mandatory", "Optional"] },
      ]}
      toForm={(x) => ({ code: x.code, unit: x.unit, name: x.name, normalMin: String(x.normalMin), normalMax: String(x.normalMax), criticalLow: String(x.criticalLow), criticalHigh: String(x.criticalHigh), triage: x.triage })}
      fromForm={(f, id, _existing, rows) => {
        const code = f.code.toUpperCase();
        if (rows.some((r) => r.id !== id && r.code === code)) return `Code ${code} is already used`;
        const [normalMin, normalMax, criticalLow, criticalHigh] = [f.normalMin, f.normalMax, f.criticalLow, f.criticalHigh].map(Number);
        if (normalMin >= normalMax) return "Normal minimum must be below the normal maximum";
        if (criticalLow > normalMin || criticalHigh < normalMax) return "Critical thresholds must lie outside the normal range";
        return { id, code, name: f.name, unit: f.unit, normalMin, normalMax, criticalLow, criticalHigh, triage: f.triage };
      }}
      stats={[
        { title: "Tracked Vital Signs", value: String(vitals.length), icon: Activity },
        { title: "Mandatory at Triage", value: String(mandatory.length), subtitle: mandatory.map((x) => x.code).join(", "), icon: CheckCircle2 },
        { title: "Optional / Bedside", value: String(vitals.length - mandatory.length), icon: Gauge },
        { title: "Panic Thresholds", value: String(vitals.length), subtitle: "One pair per vital", icon: AlertTriangle },
      ]}
    />
  );
}
