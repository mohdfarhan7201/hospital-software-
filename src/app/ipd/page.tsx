"use client";

import React, { useState } from "react";
import Link from "next/link";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable, Column } from "@/components/common/DataTable";
import { useBeds } from "@/lib/collections";
import { formatCurrency } from "@/lib/utils";
import { Plus, BedDouble, Eye } from "lucide-react";
import { useAccess, btnPrimary, btnSecondary, inputCls } from "@/app/ipd/_shared";

interface Row {
  id: string;
  bedNumber: string;
  patientName: string;
  uhid: string;
  wardName: string;
  category: string;
  ratePerDay: number;
  consultant: string;
  admissionDate: string;
  diagnosis: string;
}

export default function IPDPatientListPage() {
  const [beds] = useBeds();
  const [category, setCategory] = useState("ALL");
  const { can } = useAccess();

  const all: Row[] = beds.flatMap((b) =>
    b.patient
      ? [
          {
            id: b.id,
            bedNumber: b.bedNumber,
            patientName: b.patient.name,
            uhid: b.patient.uhid,
            wardName: b.wardName,
            category: b.type,
            ratePerDay: b.ratePerDay,
            consultant: b.patient.doctorName,
            admissionDate: b.patient.admissionDate,
            diagnosis: b.patient.diagnosis,
          },
        ]
      : []
  );
  const rows = all.filter((r) => category === "ALL" || r.category === category);

  const columns: Column<Row>[] = [
    {
      header: "Bed No.",
      accessorKey: "bedNumber",
      sortable: true,
      cell: (r) => (
        <span className="font-mono font-bold text-xs bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 px-2 py-0.5 rounded border border-blue-200 dark:border-blue-800">
          {r.bedNumber}
        </span>
      ),
    },
    {
      header: "Inpatient",
      accessorKey: "patientName",
      sortable: true,
      cell: (r) => (
        <div>
          <p className="font-bold">{r.patientName}</p>
          <p className="text-[11px] font-mono text-slate-400">{r.uhid}</p>
        </div>
      ),
    },
    {
      header: "Ward & Category",
      cell: (r) => (
        <div>
          <p className="font-semibold">{r.wardName}</p>
          <p className="text-[11px] text-slate-400">
            {r.category} ({formatCurrency(r.ratePerDay)}/day)
          </p>
        </div>
      ),
    },
    { header: "Admitting Consultant", accessorKey: "consultant" },
    { header: "Admission Date", accessorKey: "admissionDate", sortable: true },
    {
      header: "Clinical Diagnosis",
      cell: (r) => (
        <span title={r.diagnosis} className="text-xs truncate max-w-xs block">
          {r.diagnosis}
        </span>
      ),
    },
    {
      header: "Actions",
      cell: (r) => (
        <div className="flex items-center gap-3 text-xs font-semibold">
          <Link href={`/patients/${r.uhid}`} className="text-blue-600 hover:underline flex items-center gap-1">
            <Eye className="w-3.5 h-3.5" /> 360
          </Link>
          {can("/ipd/transfers") && (
            <Link href={`/ipd/transfers?bed=${r.id}`} className="text-slate-500 hover:underline">
              Transfer
            </Link>
          )}
          {can("/discharge") && (
            <Link href={`/discharge?patient=${r.uhid}`} className="text-emerald-600 hover:underline">
              Discharge
            </Link>
          )}
        </div>
      ),
    },
  ];

  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[{ label: "NuvertOS", href: "/dashboard" }, { label: "Inpatient (IPD) Directory" }]}
        title="Inpatient (IPD) Census & Active Admissions"
        description={`${all.length} active inpatient(s) across critical care and general wards.`}
      >
        {can("/ipd/admission/new") && (
          <Link href="/ipd/admission/new" className={btnPrimary}>
            <Plus className="w-4 h-4" /> New Inpatient Admission
          </Link>
        )}
        {can("/wards/roster") && (
          <Link href="/wards/roster" className={btnSecondary}>
            <BedDouble className="w-3.5 h-3.5 text-blue-600" /> Bed Matrix Roster
          </Link>
        )}
      </PageHeader>

      <div className="mb-3 text-xs">
        <select aria-label="Filter by bed category" value={category} onChange={(e) => setCategory(e.target.value)} className={`${inputCls} !w-auto`}>
          <option value="ALL">All Bed Categories</option>
          {Array.from(new Set(all.map((r) => r.category))).map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </div>

      <DataTable
        data={rows}
        columns={columns}
        searchPlaceholder="Search inpatients by UHID, name, bed, diagnosis..."
        searchFields={["patientName", "uhid", "bedNumber", "wardName", "diagnosis", "consultant"]}
        exportFileName="ipd_census"
      />
    </DashboardShell>
  );
}
