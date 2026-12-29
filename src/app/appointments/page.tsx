"use client";

import React, { useState } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable, Column } from "@/components/common/DataTable";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Appointment } from "@/types";
import { useAppointments, useDoctors, usePatients } from "@/lib/collections";
import { BookAppointmentModal } from "@/components/dashboard/BookAppointmentModal";
import { Avatar, RoleLink, useCan } from "@/components/dashboard/shared";
import { formatDate } from "@/lib/utils";
import { Calendar, Plus, XCircle, MapPin } from "lucide-react";
import { toast } from "sonner";

export default function AppointmentsListPage() {
  const [appointments, setAppointments] = useAppointments();
  const [patients] = usePatients();
  const [doctors] = useDoctors();
  const can = useCan();
  const [showAddModal, setShowAddModal] = useState(false);

  const handleUpdateStatus = (id: string, newStatus: Appointment["status"]) => {
    if (newStatus === "Cancelled" && !window.confirm("Cancel this appointment?")) return;
    setAppointments((prev) =>
      prev.map((a) => (a.id === id ? { ...a, status: newStatus } : a))
    );
    toast.success(`Appointment updated to ${newStatus}`);
  };

  // Flat rows so search, sort and CSV export work on every visible value.
  const rows = appointments.map((a) => {
    const addr = typeof a.patientAddress === "object" ? a.patientAddress : undefined;
    return {
      id: a.id,
      tokenNumber: a.tokenNumber,
      patientName: a.patientName,
      uhid: a.uhid,
      location: addr
        ? [addr.city, addr.state].filter(Boolean).join(", ")
        : typeof a.patientAddress === "string"
          ? a.patientAddress
          : "",
      street: addr?.street ?? "",
      doctorName: a.doctorName,
      department: a.department,
      appointmentDate: a.appointmentDate,
      timeSlot: a.timeSlot,
      visitType: a.visitType,
      reason: a.reason,
      status: a.status,
    };
  });
  type Row = (typeof rows)[number];

  const columns: Column<Row>[] = [
    {
      header: "Token",
      accessorKey: "tokenNumber",
      cell: (a) => (
        <span className="font-mono font-bold text-xs bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded text-blue-600 dark:text-blue-400">
          {a.tokenNumber}
        </span>
      ),
    },
    {
      header: "Patient",
      accessorKey: "patientName",
      sortable: true,
      cell: (a) => (
        <div className="flex items-center gap-2.5">
          <Avatar
            name={a.patientName}
            src={patients.find((p) => p.uhid === a.uhid)?.photoUrl}
            className="w-8 h-8 rounded-full text-[10px]"
          />
          <div>
            <p className="font-bold text-[var(--foreground)]">{a.patientName}</p>
            <p className="text-[11px] font-mono text-[var(--muted-foreground)]">{a.uhid}</p>
          </div>
        </div>
      ),
    },
    {
      header: "Patient Location",
      accessorKey: "location",
      cell: (a) => (
        <div className="text-xs">
          <p className="font-medium text-slate-800 dark:text-slate-200 flex items-center gap-1">
            <MapPin className="w-3 h-3 text-blue-500 shrink-0" />
            {a.location || "-"}
          </p>
          <p className="text-[11px] text-slate-400 truncate max-w-[150px]">{a.street}</p>
        </div>
      ),
    },
    {
      header: "Doctor / Speciality",
      accessorKey: "doctorName",
      sortable: true,
      cell: (a) => (
        <div className="flex items-center gap-2.5">
          <Avatar
            name={a.doctorName.replace("Dr. ", "")}
            src={doctors.find((d) => d.name === a.doctorName)?.photoUrl}
            className="w-8 h-8 rounded-full text-[10px]"
          />
          <div>
            <p className="font-semibold text-[var(--foreground)]">{a.doctorName}</p>
            <p className="text-[11px] text-[var(--muted-foreground)]">{a.department}</p>
          </div>
        </div>
      ),
    },
    {
      header: "Date & Time",
      accessorKey: "appointmentDate",
      sortable: true,
      cell: (a) => (
        <div>
          <p className="font-medium text-slate-800 dark:text-slate-200">{formatDate(a.appointmentDate)}</p>
          <p className="text-[11px] text-slate-500">{a.timeSlot}</p>
        </div>
      ),
    },
    {
      header: "Type",
      accessorKey: "visitType",
      cell: (a) => (
        <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
          {a.visitType}
        </span>
      ),
    },
    {
      header: "Status",
      accessorKey: "status",
      cell: (a) => <StatusBadge status={a.status} />,
    },
    {
      header: "Actions",
      cell: (a) => (
        <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
          {a.status === "Unconfirmed" && (
            <button
              onClick={() => handleUpdateStatus(a.id, "Confirmed")}
              className="px-2 py-1 text-xs font-semibold rounded bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
            >
              Confirm
            </button>
          )}
          {a.status === "Confirmed" && (
            <button
              onClick={() => handleUpdateStatus(a.id, "Checked In")}
              className="px-2 py-1 text-xs font-semibold rounded bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300 hover:bg-blue-100"
            >
              Check-In
            </button>
          )}
          {a.status === "Checked In" && (
            <button
              onClick={() => handleUpdateStatus(a.id, "In Consultation")}
              className="px-2 py-1 text-xs font-semibold rounded bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300 hover:bg-amber-100"
            >
              Call In
            </button>
          )}
          {a.status === "In Consultation" && (
            <button
              onClick={() => handleUpdateStatus(a.id, "Completed")}
              className="px-2 py-1 text-xs font-semibold rounded bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 hover:bg-emerald-100"
            >
              Complete
            </button>
          )}
          {a.status !== "Cancelled" && a.status !== "Completed" && (
            <button
              onClick={() => handleUpdateStatus(a.id, "Cancelled")}
              className="p-1 rounded text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950"
              title="Cancel appointment"
            >
              <XCircle className="w-4 h-4" />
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
          { label: "Front Desk", href: can("/patients") ? "/patients" : undefined },
          { label: "Appointments" },
        ]}
        title="Appointment Scheduling & Rosters"
        description="Doctor slot allocation, queue check-ins, unconfirmed reservations, and OPD visits."
      >
        <RoleLink
          href="/appointments/calendar"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 transition-colors"
        >
          <Calendar className="w-3.5 h-3.5 text-blue-600" />
          <span>Calendar Grid</span>
        </RoleLink>
        <button
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Book Appointment</span>
        </button>
      </PageHeader>

      <DataTable
        data={rows}
        columns={columns}
        searchPlaceholder="Search by token, patient name, doctor, or department..."
        searchFields={["patientName", "uhid", "doctorName", "department", "tokenNumber"]}
        filters={[
          {
            key: "department",
            label: "Department",
            options: [...new Set(doctors.map((d) => d.department))].map((d) => ({ label: d, value: d })),
          },
          {
            key: "status",
            label: "Status",
            options: [
              { label: "Unconfirmed", value: "Unconfirmed" },
              { label: "Confirmed", value: "Confirmed" },
              { label: "Checked In", value: "Checked In" },
              { label: "In Consultation", value: "In Consultation" },
              { label: "Completed", value: "Completed" },
              { label: "Cancelled", value: "Cancelled" },
            ],
          },
        ]}
        exportFileName="nuvertos_appointments"
      />

      {showAddModal && <BookAppointmentModal onClose={() => setShowAddModal(false)} />}
    </DashboardShell>
  );
}
