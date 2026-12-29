"use client";

import React, { useState } from "react";
import Link from "next/link";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { usePatients } from "@/lib/collections";
import { Activity, FileText, Pill, Heart, ArrowRight, Search } from "lucide-react";
import { useAccess, btnPrimary, btnSecondary, inputCls, cardCls } from "@/app/ipd/_shared";

const tiles = [
  { href: "/clinical/vitals", tag: "Nursing Station", title: "Vitals & Triage", text: "BP, Pulse, SpO2, Temp, BMI", icon: Activity, color: "text-blue-600" },
  { href: "/clinical/notes", tag: "Physician Notes", title: "SOAP Clinical Notes", text: "Diagnosis, assessment & plans", icon: FileText, color: "text-purple-600" },
  { href: "/clinical/icu", tag: "Critical Care", title: "ICU / CCU Charting", text: "Ventilator, telemetry & infusion", icon: Heart, color: "text-rose-600" },
  { href: "/prescriptions", tag: "Pharmacy EMR", title: "E-Prescribing Console", text: "Drug database & dosage schedules", icon: Pill, color: "text-emerald-600" },
];

export default function ClinicalPortalPage() {
  const [patients] = usePatients();
  const [query, setQuery] = useState("");
  const { can } = useAccess();
  const q = query.trim().toLowerCase();
  const list = patients.filter((p) => !q || `${p.fullName} ${p.uhid} ${p.mobile}`.toLowerCase().includes(q));

  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[{ label: "NuvertOS", href: "/dashboard" }, { label: "Clinical & Patient Care" }]}
        title="Clinical EMR & Physician Workstation"
        description="Electronic medical record (EMR) charting, vitals monitoring, clinical notes, and prescription management."
      >
        <Link href="/clinical/vitals" className={btnPrimary}>
          <Activity className="w-3.5 h-3.5" /> Record Vitals
        </Link>
        {can("/prescriptions") && (
          <Link href="/prescriptions" className={btnSecondary}>
            <Pill className="w-3.5 h-3.5 text-purple-600" /> E-Prescriptions
          </Link>
        )}
      </PageHeader>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {tiles
          .filter((t) => can(t.href))
          .map(({ href, tag, title, text, icon: Icon, color }) => (
            <Link key={href} href={href} className={`${cardCls} p-5 hover:border-blue-500 transition-all`}>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-slate-500">{tag}</span>
                <Icon className={`w-5 h-5 ${color}`} />
              </div>
              <h3 className="font-bold text-base text-slate-900 dark:text-slate-100">{title}</h3>
              <p className="text-xs text-slate-500 mt-1">{text}</p>
            </Link>
          ))}
      </div>

      <div className={`${cardCls} p-5`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Inpatient & Outpatient EMR Profiles ({list.length})
          </h2>
          <div className="relative sm:w-72 text-xs">
            <Search className="absolute left-3 top-3 w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              aria-label="Search patients"
              placeholder="Search by name, UHID or mobile..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className={`${inputCls} pl-9`}
            />
          </div>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {list.length === 0 && <p className="py-8 text-center text-xs text-slate-400">No patients match your search.</p>}
          {list.map((p) => (
            <div key={p.id} className="py-3 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-sm text-slate-900 dark:text-slate-100">{p.fullName}</span>
                  <span className="font-mono text-blue-600 font-semibold">{p.uhid}</span>
                  <span className="px-2 py-0.5 rounded text-[10px] bg-slate-100 dark:bg-slate-800 font-bold">{p.bloodGroup}</span>
                </div>
                <p className="text-slate-500 mt-0.5">
                  Age: {p.age} Y / {p.gender} • Primary Allergy: {p.medicalSummary?.allergies?.[0] || "None"} • Chronic:{" "}
                  {p.medicalSummary?.chronicConditions?.[0] || "None"}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Link href={`/clinical/vitals?patient=${p.uhid}`} className={btnSecondary}>
                  Vitals
                </Link>
                <Link href={`/clinical/notes?patient=${p.uhid}`} className={btnSecondary}>
                  Notes
                </Link>
                <Link href={`/patients/${p.uhid}`} className={btnSecondary}>
                  Open Patient 360 <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </DashboardShell>
  );
}
