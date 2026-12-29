"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable, Column } from "@/components/common/DataTable";
import { StatusBadge } from "@/components/common/StatusBadge";
import { usePatients } from "@/lib/collections";
import { BookAppointmentModal } from "@/components/dashboard/BookAppointmentModal";
import { Avatar, RoleLink, useCan } from "@/components/dashboard/shared";
import { formatDate } from "@/lib/utils";
import { Plus, Eye, Calendar } from "lucide-react";

export default function PatientsListPage() {
  const router = useRouter();
  const [patients] = usePatients();
  const can = useCan();
  const [bookFor, setBookFor] = useState<string | null>(null);

  // Flat rows so search, sort and CSV export work on every visible value.
  const rows = patients.map((p) => ({
    id: p.id,
    uhid: p.uhid,
    fullName: p.fullName,
    age: p.age,
    gender: p.gender,
    mobile: p.mobile,
    bloodGroup: p.bloodGroup,
    city: p.address.city,
    state: p.address.state,
    registrationDate: p.registrationDate,
    status: p.status,
  }));
  type Row = (typeof rows)[number];

  const columns: Column<Row>[] = [
    {
      header: "UHID",
      accessorKey: "uhid",
      sortable: true,
      cell: (p) => (
        <span className="font-mono font-bold text-xs text-blue-600 dark:text-blue-400">
          {p.uhid}
        </span>
      ),
    },
    {
      header: "Patient Name",
      accessorKey: "fullName",
      sortable: true,
      cell: (p) => (
        <div className="flex items-center gap-3">
          <Avatar name={p.fullName} src={patients.find((x) => x.id === p.id)?.photoUrl} />
          <div>
            <p className="font-bold text-[var(--foreground)]">{p.fullName}</p>
            <p className="text-[11px] text-[var(--muted-foreground)]">{[p.city, p.state].filter(Boolean).join(", ") || "-"}</p>
          </div>
        </div>
      ),
    },
    {
      header: "Age / Sex",
      cell: (p) => (
        <span className="text-xs">
          {p.age} Y / {p.gender[0]}
        </span>
      ),
    },
    {
      header: "Mobile",
      accessorKey: "mobile",
      cell: (p) => (
        <span className="text-xs font-mono text-slate-600 dark:text-slate-400">
          {p.mobile}
        </span>
      ),
    },
    {
      header: "Blood Group",
      accessorKey: "bloodGroup",
      cell: (p) => (
        <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
          {p.bloodGroup}
        </span>
      ),
    },
    {
      header: "Registered",
      accessorKey: "registrationDate",
      sortable: true,
      cell: (p) => (
        <span className="text-xs">{formatDate(p.registrationDate)}</span>
      ),
    },
    {
      header: "Status",
      accessorKey: "status",
      cell: (p) => <StatusBadge status={p.status} />,
    },
    {
      header: "Actions",
      cell: (p) => (
        <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
          <Link
            href={`/patients/${p.uhid}`}
            className="p-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 text-blue-600"
            title="Open Patient 360"
          >
            <Eye className="w-4 h-4" />
          </Link>
          {can("/appointments") && (
            <button
              onClick={() => setBookFor(p.id)}
              className="p-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 text-emerald-600"
              title="Schedule Appointment"
            >
              <Calendar className="w-4 h-4" />
            </button>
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
          { label: "Front Desk", href: "/patients" },
          { label: "Patient Directory" },
        ]}
        title="Patient Management & Directory"
        description="Comprehensive master patient index (MPI) with unique health identifier (UHID), registration records, and clinical histories."
      >
        <RoleLink
          href="/patients/new"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Register New Patient</span>
        </RoleLink>
      </PageHeader>

      <DataTable
        data={rows}
        columns={columns}
        searchPlaceholder="Search by UHID, patient name, phone, or city..."
        searchFields={["uhid", "fullName", "mobile", "city"]}
        filters={[
          {
            key: "status",
            label: "Status",
            options: [
              { label: "Active", value: "Active" },
              { label: "Admitted", value: "Admitted" },
              { label: "Discharged", value: "Discharged" },
              { label: "Emergency", value: "Emergency" },
            ],
          },
          {
            key: "gender",
            label: "Gender",
            options: [
              { label: "Male", value: "Male" },
              { label: "Female", value: "Female" },
              { label: "Other", value: "Other" },
            ],
          },
        ]}
        exportFileName="nuvertos_patients_master"
        onRowClick={(patient) => router.push(`/patients/${patient.uhid}`)}
      />

      {bookFor && <BookAppointmentModal initialPatientId={bookFor} onClose={() => setBookFor(null)} />}
    </DashboardShell>
  );
}
