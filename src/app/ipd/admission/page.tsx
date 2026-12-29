"use client";

import React from "react";
import Link from "next/link";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable, Column } from "@/components/common/DataTable";
import { useBeds } from "@/lib/collections";
import { formatCurrency } from "@/lib/utils";
import { Plus } from "lucide-react";
import { useAccess, useAdmissions, btnPrimary } from "@/app/ipd/_shared";

interface Row {
  id: string;
  uhid: string;
  patientName: string;
  diagnosis: string;
  wardName: string;
  bedNumber: string;
  consultant: string;
  admissionDate: string;
  admissionType: string;
  mlc: string;
  deposit: number;
}

export default function AdmissionManagementPage() {
  const [beds] = useBeds();
  const [admissions] = useAdmissions();
  const { can, crumb } = useAccess();

  const rows: Row[] = beds.flatMap((b) => {
    if (!b.patient) return [];
    const info = admissions[b.patient.uhid];
    return [
      {
        id: b.id,
        uhid: b.patient.uhid,
        patientName: b.patient.name,
        diagnosis: b.patient.diagnosis,
        wardName: b.wardName,
        bedNumber: b.bedNumber,
        consultant: b.patient.doctorName,
        admissionDate: b.patient.admissionDate,
        admissionType: info?.admissionType ?? "—",
        mlc: info?.mlc ? "Yes" : "No",
        deposit: info?.deposit ?? 0,
      },
    ];
  });

  const columns: Column<Row>[] = [
    { header: "UHID", accessorKey: "uhid", cell: (r) => <span className="font-mono font-bold text-blue-600">{r.uhid}</span> },
    {
      header: "Patient Name",
      accessorKey: "patientName",
      sortable: true,
      cell: (r) => (
        <div>
          <p className="font-bold">{r.patientName}</p>
          <p className="text-[11px] text-slate-400">{r.diagnosis}</p>
        </div>
      ),
    },
    { header: "Ward / Bed", cell: (r) => `${r.wardName} (${r.bedNumber})` },
    { header: "Admitting Consultant", accessorKey: "consultant" },
    { header: "Date of Admission", accessorKey: "admissionDate", sortable: true },
    { header: "Category", accessorKey: "admissionType" },
    { header: "MLC", accessorKey: "mlc" },
    { header: "Deposit", accessorKey: "deposit", cell: (r) => formatCurrency(r.deposit) },
    {
      header: "Actions",
      cell: (r) => (
        <div className="flex gap-3 text-xs font-semibold">
          <Link href={`/patients/${r.uhid}`} className="text-blue-600 hover:underline">
            View Case Sheet
          </Link>
          {can("/ipd/transfers") && (
            <Link href={`/ipd/transfers?bed=${r.id}`} className="text-slate-500 hover:underline">
              Transfer
            </Link>
          )}
        </div>
      ),
    },
  ];

  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[{ label: "NuvertOS", href: "/dashboard" }, crumb("IPD", "/ipd"), { label: "Admission Management" }]}
        title="Inpatient (IPD) Admission Management"
        description="Current admissions with bed assignment, category, MLC flag and deposit."
      >
        <Link href="/ipd/admission/new" className={btnPrimary}>
          <Plus className="w-4 h-4" /> New Admission Form
        </Link>
      </PageHeader>

      <DataTable
        data={rows}
        columns={columns}
        searchPlaceholder="Search admissions by patient, UHID, bed, doctor..."
        searchFields={["patientName", "uhid", "bedNumber", "wardName", "consultant", "diagnosis"]}
        exportFileName="ipd_admissions"
      />
    </DashboardShell>
  );
}
