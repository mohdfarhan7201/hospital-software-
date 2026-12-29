"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable, Column } from "@/components/common/DataTable";
import { StatusBadge } from "@/components/common/StatusBadge";
import { useAppointments } from "@/lib/collections";
import { RoleLink } from "@/components/dashboard/shared";
import { Appointment } from "@/types";
import { Plus } from "lucide-react";

export default function BookingsListPage() {
  const router = useRouter();
  const [appointments] = useAppointments();

  const columns: Column<Appointment>[] = [
    {
      header: "Booking Token",
      accessorKey: "tokenNumber",
      cell: (a) => <span className="font-mono font-bold text-blue-600">{a.tokenNumber}</span>,
    },
    {
      header: "Patient",
      accessorKey: "patientName",
      cell: (a) => (
        <div>
          <p className="font-bold">{a.patientName}</p>
          <p className="text-[11px] text-slate-500 font-mono">{a.uhid}</p>
        </div>
      ),
    },
    {
      header: "Specialist",
      accessorKey: "doctorName",
      cell: (a) => `${a.doctorName} (${a.department})`,
    },
    {
      header: "Encounter Slot",
      accessorKey: "appointmentDate",
      cell: (a) => `${a.appointmentDate} • ${a.timeSlot}`,
    },
    {
      header: "Mode",
      accessorKey: "visitType",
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
          { label: "Front Desk", href: "/patients" },
          { label: "Bookings" },
        ]}
        title="Patient Consultation Bookings & Tokens"
        description="Daily master log of outpatient consultation appointments and front-desk walk-in tokens."
      >
        <RoleLink
          href="/advance-booking"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 text-white"
        >
          <Plus className="w-4 h-4" /> Advance Booking
        </RoleLink>
      </PageHeader>

      <DataTable
        data={appointments}
        columns={columns}
        searchPlaceholder="Search bookings..."
        searchFields={["patientName", "uhid", "doctorName", "tokenNumber"]}
        filters={[
          {
            key: "status",
            label: "Status",
            options: ["Unconfirmed", "Confirmed", "Checked In", "In Consultation", "Completed", "Cancelled"].map(
              (v) => ({ label: v, value: v })
            ),
          },
          {
            key: "visitType",
            label: "Mode",
            options: ["New Visit", "Follow-up", "Emergency", "Virtual Consultation"].map((v) => ({ label: v, value: v })),
          },
        ]}
        exportFileName="nuvertos_bookings"
        onRowClick={(a) => router.push(`/patients/${a.uhid}/visits/${a.id}`)}
      />
    </DashboardShell>
  );
}
