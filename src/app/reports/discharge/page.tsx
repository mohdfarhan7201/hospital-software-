"use client";

import React, { useState } from "react";
import { Calendar, Clock, CheckCircle2, AlertCircle } from "lucide-react";
import { useClearances, useDischargeSummaries, useDischarges } from "@/app/ipd/_shared";
import { useBeds } from "@/lib/collections";
import { formatDate } from "@/lib/utils";
import { ALL_DATES, ReportPage, inRange, sum } from "../_ui";

export default function DischargeReportsPage() {
  const [discharges] = useDischarges();
  const [summaries] = useDischargeSummaries();
  const [clearances] = useClearances();
  const [beds] = useBeds();
  const [range, setRange] = useState(ALL_DATES);

  const rows = discharges
    .filter((d) => inRange(d.at, range))
    .map((d) => {
      const admitted = d.summary.admissionDate.slice(0, 10);
      const discharged = d.at.slice(0, 10);
      const stay = Math.round((Date.parse(discharged) - Date.parse(admitted)) / 86400000);
      return {
        id: d.id,
        uhid: d.uhid,
        patient: d.patientName,
        ward: `${d.wardName} (${d.bedNumber})`,
        doctor: d.doctorName,
        diagnosis: d.summary.diagnosis,
        admitted,
        discharged,
        days: Number.isFinite(stay) ? Math.max(1, stay) : 1,
      };
    });

  const inpatients = beds.flatMap((b) => (b.status === "Occupied" && b.patient ? [b.patient] : []));
  const summaryReady = inpatients.filter((p) => summaries[p.uhid]?.finalizedBy).length;
  const cleared = inpatients.filter((p) => {
    const c = clearances[p.uhid];
    return c?.doctor && c.nurse && c.pharmacy && c.billing;
  }).length;

  return (
    <ReportPage
      title="Discharge & Length of Stay Report"
      description="Completed discharges and the current discharge pipeline. Discharges done on the Discharge page appear here."
      crumb="Discharge Reports"
      filename="discharge-report"
      range={range}
      onRange={setRange}
      stats={[
        { title: "Discharges", value: String(rows.length), icon: Calendar },
        { title: "Avg Length of Stay", value: rows.length ? `${(sum(rows, (r) => r.days) / rows.length).toFixed(1)} days` : "-", icon: Clock },
        { title: "Summaries Finalized", value: `${summaryReady} / ${inpatients.length}`, subtitle: "Current inpatients", icon: AlertCircle },
        { title: "All Clearances Done", value: `${cleared} / ${inpatients.length}`, subtitle: "Current inpatients", icon: CheckCircle2 },
      ]}
      tableTitle="Discharged Inpatients"
      searchFields={["uhid", "patient", "doctor", "ward"]}
      rows={rows}
      columns={[
        { key: "uhid", header: "UHID", render: (r) => <span className="font-mono font-bold text-[var(--primary)]">{r.uhid}</span> },
        { key: "patient", header: "Patient", sortable: true },
        { key: "ward", header: "Ward / Bed" },
        { key: "doctor", header: "Consultant" },
        { key: "diagnosis", header: "Diagnosis" },
        { key: "admitted", header: "Admitted", render: (r) => formatDate(r.admitted) },
        { key: "discharged", header: "Discharged", sortable: true, render: (r) => formatDate(r.discharged) },
        { key: "days", header: "Stay (days)", sortable: true },
      ]}
    />
  );
}
