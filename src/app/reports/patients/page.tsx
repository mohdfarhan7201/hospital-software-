"use client";

import React, { useState } from "react";
import { Users, ShieldCheck, Bed, UserPlus } from "lucide-react";
import { usePatients } from "@/lib/collections";
import { formatDate } from "@/lib/utils";
import { todayISO } from "@/lib/store";
import { ALL_DATES, ReportPage, inRange, percent } from "../_ui";

export default function PatientReportsPage() {
  const [patients] = usePatients();
  const [range, setRange] = useState(ALL_DATES);
  const rows = patients
    .filter((p) => inRange(p.registrationDate, range))
    .map((p) => ({
      id: p.id,
      uhid: p.uhid,
      name: p.fullName,
      age: p.age,
      gender: p.gender,
      mobile: p.mobile,
      city: p.address.city,
      abha: p.abhaId ? "Linked" : "Not Linked",
      status: p.status,
      registrationDate: p.registrationDate,
    }));
  const linked = rows.filter((r) => r.abha === "Linked").length;
  const ages: [string, number, number][] = [
    ["0-17", 0, 17],
    ["18-35", 18, 35],
    ["36-55", 36, 55],
    ["56+", 56, 200],
  ];

  return (
    <ReportPage
      title="Patient Demographics & Census Report"
      description="Registered patients by age, gender and status"
      crumb="Patient Reports"
      filename="patient-census"
      range={range}
      onRange={setRange}
      stats={[
        { title: "Registrations", value: String(rows.length), icon: Users },
        { title: "Registered This Month", value: String(rows.filter((r) => r.registrationDate.slice(0, 7) === todayISO().slice(0, 7)).length), icon: UserPlus },
        { title: "Currently Admitted", value: String(rows.filter((r) => r.status === "Admitted").length), icon: Bed },
        { title: "ABHA Linkage", value: percent(linked, rows.length), subtitle: `${linked} linked`, icon: ShieldCheck },
      ]}
      chart={{
        title: "Age and Gender Distribution",
        xKey: "group",
        data: ages.map(([group, min, max]) => {
          const inGroup = rows.filter((r) => r.age >= min && r.age <= max);
          return { group, male: inGroup.filter((r) => r.gender === "Male").length, female: inGroup.filter((r) => r.gender === "Female").length, other: inGroup.filter((r) => r.gender === "Other").length };
        }),
        bars: [
          { key: "male", name: "Male", color: "#2563eb" },
          { key: "female", name: "Female", color: "#db2777" },
          { key: "other", name: "Other", color: "#94a3b8" },
        ],
      }}
      tableTitle="Patient Register"
      searchFields={["uhid", "name", "mobile", "city", "status"]}
      rows={rows}
      columns={[
        { key: "uhid", header: "UHID", render: (r) => <span className="font-mono font-bold text-[var(--primary)]">{r.uhid}</span> },
        { key: "name", header: "Patient Name", sortable: true },
        { key: "age", header: "Age", sortable: true },
        { key: "gender", header: "Gender" },
        { key: "mobile", header: "Mobile" },
        { key: "city", header: "City", sortable: true },
        { key: "abha", header: "ABHA" },
        { key: "status", header: "Status" },
        { key: "registrationDate", header: "Registered", sortable: true, render: (r) => formatDate(r.registrationDate) },
      ]}
    />
  );
}
