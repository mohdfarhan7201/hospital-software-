"use client";

import React from "react";
import { Users, Bed, Calendar, TrendingUp } from "lucide-react";
import { useBeds } from "@/lib/collections";
import { todayISO } from "@/lib/store";
import { formatCurrency, formatDate } from "@/lib/utils";
import { ReportPage, percent, sum } from "../_ui";

export default function IPDReportsPage() {
  const [beds] = useBeds();
  const today = Date.parse(todayISO());
  const rows = beds.flatMap((b) => {
    if (b.status !== "Occupied" || !b.patient) return [];
    const admitted = b.patient.admissionDate.slice(0, 10);
    const days = Math.max(1, Math.round((today - Date.parse(admitted)) / 86400000));
    return [
      {
        id: b.id,
        uhid: b.patient.uhid,
        patient: b.patient.name,
        ward: b.wardName,
        bed: b.bedNumber,
        doctor: b.patient.doctorName,
        diagnosis: b.patient.diagnosis,
        admitted,
        days,
        roomCharges: days * b.ratePerDay,
      },
    ];
  });
  const wards = Array.from(new Set(rows.map((r) => r.ward)));

  return (
    <ReportPage
      title="Inpatient (IPD) Census Report"
      description="Patients currently admitted, length of stay and accrued room charges"
      crumb="IPD Reports"
      filename="ipd-census"
      stats={[
        { title: "Current Inpatients", value: String(rows.length), icon: Users },
        { title: "Bed Occupancy", value: percent(rows.length, beds.length), subtitle: `${rows.length} of ${beds.length} beds`, icon: Bed },
        { title: "Avg Length of Stay", value: rows.length ? `${(sum(rows, (r) => r.days) / rows.length).toFixed(1)} days` : "-", subtitle: "To date", icon: Calendar },
        { title: "Accrued Room Charges", value: formatCurrency(sum(rows, (r) => r.roomCharges)), icon: TrendingUp },
      ]}
      chart={{
        title: "Inpatients by Ward",
        xKey: "ward",
        data: wards.map((ward) => ({ ward, patients: rows.filter((r) => r.ward === ward).length })),
        bars: [{ key: "patients", name: "Patients", color: "#4f46e5" }],
      }}
      tableTitle="Inpatient List"
      searchFields={["uhid", "patient", "ward", "doctor"]}
      rows={rows}
      columns={[
        { key: "uhid", header: "UHID", render: (r) => <span className="font-mono font-bold text-[var(--primary)]">{r.uhid}</span> },
        { key: "patient", header: "Patient", sortable: true },
        { key: "ward", header: "Ward / Bed", sortable: true, render: (r) => `${r.ward} (${r.bed})` },
        { key: "doctor", header: "Consultant" },
        { key: "admitted", header: "Admitted", sortable: true, render: (r) => formatDate(r.admitted) },
        { key: "days", header: "Stay (days)", sortable: true },
        { key: "roomCharges", header: "Room Charges", sortable: true, render: (r) => <span className="font-mono">{formatCurrency(r.roomCharges)}</span> },
      ]}
    />
  );
}
