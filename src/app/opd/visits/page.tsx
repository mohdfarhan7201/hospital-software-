"use client";

import React from "react";
import Link from "next/link";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable, Column } from "@/components/common/DataTable";
import { StatusBadge } from "@/components/common/StatusBadge";
import { useAppointments } from "@/lib/collections";
import { Appointment } from "@/types";
import { Eye, Stethoscope } from "lucide-react";
import { useAccess } from "@/app/ipd/_shared";

type VisitRow = Omit<Appointment, "patientAddress">;

export default function OPDVisitsPage() {
  const [appointments] = useAppointments();
  const { can, crumb } = useAccess();
  // Flat rows keep search and CSV export readable.
  const rows: VisitRow[] = appointments.map((a) => {
    const row = { ...a };
    delete row.patientAddress;
    return row;
  });

  const columns: Column<VisitRow>[] = [
    {
      header: "Visit Token",
      accessorKey: "tokenNumber",
      sortable: true,
      cell: (a) => <span className="font-mono font-bold text-blue-600">{a.tokenNumber}</span>,
    },
    {
      header: "Patient",
      accessorKey: "patientName",
      sortable: true,
      cell: (a) => (
        <div>
          <p className="font-bold">{a.patientName}</p>
          <p className="text-[11px] text-slate-400 font-mono">{a.uhid}</p>
        </div>
      ),
    },
    {
      header: "Attending Consultant",
      accessorKey: "doctorName",
      cell: (a) => (
        <div>
          <p className="font-semibold">{a.doctorName}</p>
          <p className="text-[11px] text-slate-400">{a.department}</p>
        </div>
      ),
    },
    { header: "Encounter Date", accessorKey: "appointmentDate", sortable: true },
    {
      header: "Visit Reason",
      accessorKey: "reason",
      cell: (a) => (
        <span title={a.reason} className="text-xs text-slate-600 dark:text-slate-300 truncate max-w-xs block">
          {a.reason}
        </span>
      ),
    },
    { header: "Status", accessorKey: "status", cell: (a) => <StatusBadge status={a.status} /> },
    {
      header: "Actions",
      cell: (a) => (
        <div className="flex items-center gap-3">
          <Link href={`/patients/${a.uhid}`} className="text-xs font-semibold text-blue-600 hover:underline flex items-center gap-1">
            <Eye className="w-3.5 h-3.5" /> View EMR
          </Link>
          {can(`/clinical/${a.uhid}/${a.id}`) && (
            <Link href={`/clinical/${a.uhid}/${a.id}`} className="text-xs font-semibold text-purple-600 hover:underline flex items-center gap-1">
              <Stethoscope className="w-3.5 h-3.5" /> Consult
            </Link>
          )}
        </div>
      ),
    },
  ];

  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[
          { label: "NuvertOS", href: "/dashboard" },
          crumb("Clinical Care", "/clinical"),
          { label: "OPD Visits" },
        ]}
        title="Outpatient (OPD) Visits & Consultations"
        description="Clinical log of OPD encounters with status, consultant and visit reason."
      />

      <DataTable
        data={rows}
        columns={columns}
        searchPlaceholder="Search OPD encounters by patient, doctor, reason..."
        searchFields={["patientName", "uhid", "doctorName", "department", "reason", "tokenNumber"]}
        exportFileName="opd_visits"
        filters={[
          {
            key: "status",
            label: "Statuses",
            options: ["Unconfirmed", "Confirmed", "Checked In", "In Consultation", "Completed", "Cancelled"].map((s) => ({
              label: s,
              value: s,
            })),
          },
        ]}
      />
    </DashboardShell>
  );
}
