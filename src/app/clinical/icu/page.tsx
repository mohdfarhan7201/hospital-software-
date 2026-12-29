"use client";

import React, { useState } from "react";
import Link from "next/link";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { useBeds } from "@/lib/collections";
import { useStore, newId } from "@/lib/store";
import { Wind, Zap, Save, Trash2, Plus } from "lucide-react";
import { toast } from "sonner";
import { useAccess, nowStamp, inputCls, cardCls, btnPrimary, btnSecondary } from "@/app/ipd/_shared";

interface Observation {
  at: string;
  by: string;
  hr: string;
  bp: string;
  spo2: string;
  etco2: string;
  rr: string;
  mode: string;
  fio2: string;
  peep: string;
  tidal: string;
  rate: string;
}
interface Infusion {
  id: string;
  drug: string;
  note: string;
  rate: string;
}
interface Chart {
  observations: Observation[];
  infusions: Infusion[];
}

const chartSeed: Record<string, Chart> = {
  "NU-2026-890234": {
    observations: [
      { at: "2026-11-17 09:00 AM", by: "Sister Marykutty Thomas", hr: "102", bp: "118/74", spo2: "98", etco2: "38", rr: "18", mode: "SIMV-PC", fio2: "40", peep: "6", tidal: "440", rate: "14" },
    ],
    infusions: [
      { id: "inf-1", drug: "Noradrenaline (4mg in 50ml NS)", note: "Vasopressor support • Titrated to MAP > 65", rate: "4.5" },
      { id: "inf-2", drug: "Fentanyl Infusion (1000mcg in 50ml)", note: "Analgesia & sedation", rate: "2.0" },
    ],
  },
};
const emptyChart: Chart = { observations: [], infusions: [] };
const blankObs = { hr: "", bp: "", spo2: "", etco2: "", rr: "", mode: "", fio2: "", peep: "", tidal: "", rate: "" };

const obsFields: { key: keyof typeof blankObs; label: string; required?: boolean; placeholder?: string }[] = [
  { key: "hr", label: "Heart Rate (bpm)", required: true },
  { key: "bp", label: "Arterial BP (mmHg)", required: true, placeholder: "120/80" },
  { key: "spo2", label: "SpO2 (%)", required: true },
  { key: "etco2", label: "EtCO2 (mmHg)" },
  { key: "rr", label: "Resp. Rate (/min)" },
  { key: "mode", label: "Ventilator Mode", placeholder: "SIMV-PC" },
  { key: "fio2", label: "FiO2 (%)" },
  { key: "peep", label: "PEEP (cmH2O)" },
  { key: "tidal", label: "Tidal Volume (mL)" },
  { key: "rate", label: "Set Rate (bpm)" },
];

function meanPressure(bp: string) {
  const [s, d] = bp.split("/").map(Number);
  return s && d ? Math.round((s + 2 * d) / 3) : null;
}

export default function ICUChartingPage() {
  const [beds] = useBeds();
  const [charts, setCharts] = useStore("icuCharts", chartSeed);
  const { user, can, crumb } = useAccess();
  const criticalBeds = beds.filter((b) => b.type === "ICU" || b.type === "HDU" || b.type === "NICU");

  const [bedId, setBedId] = useState("");
  const [obs, setObs] = useState(blankObs);
  const [pump, setPump] = useState({ drug: "", rate: "", note: "" });

  const bed = criticalBeds.find((b) => b.id === bedId) ?? criticalBeds.find((b) => b.patient) ?? criticalBeds[0];
  const uhid = bed?.patient?.uhid;
  const chart = (uhid && charts[uhid]) || emptyChart;
  const latest = chart.observations[0];

  const updateChart = (change: (c: Chart) => Chart) => {
    if (!uhid) return;
    setCharts((prev) => ({ ...prev, [uhid]: change(prev[uhid] ?? emptyChart) }));
  };

  const saveObservation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{2,3}\/\d{2,3}$/.test(obs.bp.trim())) {
      toast.error("Enter blood pressure as systolic/diastolic, e.g. 120/80.");
      return;
    }
    updateChart((c) => ({ ...c, observations: [{ ...obs, bp: obs.bp.trim(), at: nowStamp(), by: user.name }, ...c.observations] }));
    setObs(blankObs);
    toast.success(`Observation charted for bed ${bed?.bedNumber}.`);
  };

  const addInfusion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pump.drug.trim() || !(Number(pump.rate) > 0)) {
      toast.error("Enter the drug and a rate greater than zero.");
      return;
    }
    updateChart((c) => ({ ...c, infusions: [...c.infusions, { id: newId("inf"), ...pump, drug: pump.drug.trim() }] }));
    setPump({ drug: "", rate: "", note: "" });
    toast.success("Infusion started.");
  };

  const monitor = [
    { label: "ECG / HR (BPM)", value: latest?.hr, color: "text-emerald-400", sub: "" },
    { label: "ART BP (mmHg)", value: latest?.bp, color: "text-rose-400", sub: latest && meanPressure(latest.bp) ? `MAP: ${meanPressure(latest.bp)} mmHg` : "" },
    { label: "SpO2", value: latest?.spo2 && `${latest.spo2}%`, color: "text-cyan-400", sub: "" },
    { label: "EtCO2 (mmHg)", value: latest?.etco2, color: "text-amber-400", sub: latest?.rr ? `RR: ${latest.rr} /min` : "" },
  ];

  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[{ label: "NuvertOS", href: "/dashboard" }, crumb("Clinical Care", "/clinical"), { label: "ICU Charting" }]}
        title="Intensive Care Unit (ICU) Telemetry & Flowsheet"
        description="Hemodynamic observations, ventilator parameters and infusion pumps for critical care beds."
      >
        {bed && (
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            Critical Bed:
            <select
              value={bed.id}
              onChange={(e) => {
                setBedId(e.target.value);
                setObs(blankObs);
                setPump({ drug: "", rate: "", note: "" });
              }}
              className={`${inputCls} !w-auto max-w-[240px] font-bold`}
            >
              {criticalBeds.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.bedNumber} — {b.patient?.name ?? b.status}
                </option>
              ))}
            </select>
          </label>
        )}
      </PageHeader>

      {!bed || !uhid ? (
        <div className={`${cardCls} p-10 text-center text-sm text-slate-500`}>
          {bed ? `No patient is charted on bed ${bed.bedNumber} (${bed.status}).` : "No critical care beds are configured."}
          {can("/ipd/admission/new") && bed?.status === "Available" && (
            <div className="mt-3">
              <Link href={`/ipd/admission/new?bed=${bed.id}`} className={btnPrimary}>
                Admit a patient to this bed
              </Link>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          <div className="bg-slate-950 text-white rounded-2xl p-4 sm:p-6 border border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-800 mb-4">
              <h2 className="font-mono text-sm font-bold text-emerald-400">
                {bed.bedNumber} • {bed.patient?.name} ({uhid})
              </h2>
              <span className="font-mono text-xs text-slate-400">{latest ? `Charted ${latest.at} by ${latest.by}` : "No observations yet"}</span>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-center">
              {monitor.map((m) => (
                <div key={m.label} className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                  <span className={`text-[10px] font-mono font-bold uppercase ${m.color}`}>{m.label}</span>
                  <p className={`text-2xl sm:text-4xl font-mono font-extrabold ${m.color}`}>{m.value || "—"}</p>
                  <span className="block text-[10px] text-slate-500 min-h-[14px]">{m.sub}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className={`${cardCls} p-5 space-y-4`}>
              <h3 className="text-sm font-bold flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                <Wind className="w-4 h-4 text-blue-600" /> Ventilator Settings {latest?.mode ? `— ${latest.mode}` : ""}
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center text-xs">
                {[
                  ["FiO2", latest?.fio2 && `${latest.fio2}%`],
                  ["PEEP", latest?.peep && `${latest.peep} cmH2O`],
                  ["Tidal Volume", latest?.tidal && `${latest.tidal} mL`],
                  ["Set Rate", latest?.rate && `${latest.rate} bpm`],
                ].map(([label, value]) => (
                  <div key={label} className="p-3 rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
                    <p className="text-slate-400">{label}</p>
                    <p className="font-mono font-bold text-base mt-1">{value || "—"}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className={`${cardCls} p-5 space-y-3 text-xs`}>
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <h3 className="text-sm font-bold flex items-center gap-2">
                  <Zap className="w-4 h-4 text-amber-500" /> Syringe Infusion Pumps
                </h3>
                <span className="text-slate-400">{chart.infusions.length} running</span>
              </div>
              {chart.infusions.map((i) => (
                <div key={i.id} className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-bold">{i.drug}</p>
                    <p className="text-slate-500">{i.note}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono font-bold text-blue-600">{i.rate} mL/hr</span>
                    <button
                      type="button"
                      title="Stop infusion"
                      aria-label={`Stop ${i.drug}`}
                      onClick={() => {
                        updateChart((c) => ({ ...c, infusions: c.infusions.filter((x) => x.id !== i.id) }));
                        toast.success("Infusion stopped.");
                      }}
                      className="p-1.5 text-rose-500"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
              <form onSubmit={addInfusion} className="grid grid-cols-1 sm:grid-cols-[2fr_1fr_auto] gap-2">
                <input aria-label="Drug and dilution" placeholder="Drug & dilution" value={pump.drug} onChange={(e) => setPump({ ...pump, drug: e.target.value })} className={inputCls} />
                <input aria-label="Rate in mL per hour" type="number" step="0.1" min="0.1" placeholder="mL/hr" value={pump.rate} onChange={(e) => setPump({ ...pump, rate: e.target.value })} className={inputCls} />
                <button type="submit" className={btnSecondary}>
                  <Plus className="w-3.5 h-3.5" /> Start
                </button>
              </form>
            </div>
          </div>

          <form onSubmit={saveObservation} className={`${cardCls} p-5 text-xs space-y-4`}>
            <h3 className="text-sm font-bold">Chart New Observation</h3>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {obsFields.map((f) => (
                <label key={f.key} className="block font-semibold">
                  {f.label}
                  <input
                    type={f.key === "bp" || f.key === "mode" ? "text" : "number"}
                    min={0}
                    required={f.required}
                    placeholder={f.placeholder}
                    value={obs[f.key]}
                    onChange={(e) => setObs({ ...obs, [f.key]: e.target.value })}
                    className={`${inputCls} mt-1 font-mono`}
                  />
                </label>
              ))}
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              {latest && (
                <button type="button" className={btnSecondary} onClick={() => setObs({ ...blankObs, mode: latest.mode, fio2: latest.fio2, peep: latest.peep, tidal: latest.tidal, rate: latest.rate })}>
                  Copy last ventilator settings
                </button>
              )}
              <button type="submit" className={btnPrimary}>
                <Save className="w-4 h-4" /> Save Observation
              </button>
            </div>
          </form>

          {chart.observations.length > 0 && (
            <div className={`${cardCls} p-5 text-xs overflow-x-auto`}>
              <h3 className="text-sm font-bold mb-3">Flowsheet</h3>
              <table className="w-full text-left min-w-[600px]">
                <thead className="text-slate-500">
                  <tr>
                    {["Time", "HR", "BP", "SpO2", "EtCO2", "RR", "FiO2", "By"].map((h) => (
                      <th key={h} className="py-2 pr-3">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {chart.observations.map((o, i) => (
                    <tr key={`${o.at}-${i}`}>
                      <td className="py-2 pr-3">{o.at}</td>
                      <td className="pr-3">{o.hr}</td>
                      <td className="pr-3">{o.bp}</td>
                      <td className="pr-3">{o.spo2}%</td>
                      <td className="pr-3">{o.etco2 || "—"}</td>
                      <td className="pr-3">{o.rr || "—"}</td>
                      <td className="pr-3">{o.fio2 ? `${o.fio2}%` : "—"}</td>
                      <td>{o.by}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </DashboardShell>
  );
}
