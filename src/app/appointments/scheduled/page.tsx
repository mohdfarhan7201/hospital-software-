"use client";

import React, { useState } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable, Column } from "@/components/common/DataTable";
import { StatusBadge } from "@/components/common/StatusBadge";
import { useAppointments } from "@/lib/collections";
import { BookAppointmentModal } from "@/components/dashboard/BookAppointmentModal";
import { RoleLink } from "@/components/dashboard/shared";
import { formatDate } from "@/lib/utils";
import { Appointment } from "@/types";
import { Plus } from "lucide-react";

export default function ScheduledVisitsPage() {
  const [appointments] = useAppointments();
  const [booking, setBooking] = useState(false);
  const visits = appointments.filter((a) => a.status !== "Cancelled" && a.status !== "Unconfirmed");

  const columns: Column<Appointment>[] = [
    {
      header: "Token",
      accessorKey: "tokenNumber",
      cell: (a) => <span className="font-mono font-bold text-blue-600">{a.tokenNumber}</span>,
    },
    {
      header: "Patient",
      accessorKey: "patientName",
      cell: (a) => (
        <div>
          <RoleLink href={`/patients/${a.uhid}`} className="font-bold hover:text-blue-600">
            {a.patientName}
          </RoleLink>
          <p className="text-[11px] text-slate-400">{a.uhid}</p>
        </div>
      ),
    },
    {
      header: "Consultant",
      accessorKey: "doctorName",
      cell: (a) => (
        <div>
          <p className="font-semibold">{a.doctorName}</p>
          <p className="text-[11px] text-slate-400">{a.department}</p>
        </div>
      ),
    },
    {
      header: "Schedule Date & Time",
      accessorKey: "appointmentDate",
      sortable: true,
      cell: (a) => `${formatDate(a.appointmentDate)} • ${a.timeSlot}`,
    },
    {
      header: "Status",
      accessorKey: "status",
      cell: (a) => <StatusBadge status={a.status} />,
    },
  ];

  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[
          { label: "NuvertOS", href: "/dashboard" },
          { label: "Appointments", href: "/appointments" },
          { label: "Scheduled Visits" },
        ]}
        title="Scheduled Hospital Visits & Encounters"
        description="Comprehensive forward schedule of verified patient clinical visits across all departments."
      >
        <button
          onClick={() => setBooking(true)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 text-white"
        >
          <Plus className="w-4 h-4" /> Book Visit
        </button>
      </PageHeader>

      <DataTable
        data={visits}
        columns={columns}
        searchPlaceholder="Search scheduled visits..."
        searchFields={["patientName", "uhid", "doctorName"]}
        filters={[
          {
            key: "status",
            label: "Status",
            options: ["Confirmed", "Checked In", "In Consultation", "Completed"].map((v) => ({ label: v, value: v })),
          },
        ]}
        exportFileName="nuvertos_scheduled_visits"
      />

      {booking && <BookAppointmentModal onClose={() => setBooking(false)} />}
    </DashboardShell>
  );
}
