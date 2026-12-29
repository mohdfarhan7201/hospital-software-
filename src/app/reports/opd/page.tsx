"use client";

import React, { useState } from "react";
import { Activity, Clock, Calendar, UserCheck } from "lucide-react";
import { useAppointments, useDoctors } from "@/lib/collections";
import { formatCurrency } from "@/lib/utils";
import { ALL_DATES, ReportPage, inRange, percent, sum } from "../_ui";

export default function OPDReportsPage() {
  const [appointments] = useAppointments();
  const [doctors] = useDoctors();
  const [range, setRange] = useState(ALL_DATES);
  const list = appointments.filter((a) => inRange(a.appointmentDate, range));
  const waits = list.filter((a) => a.queueWaitingMins !== undefined);

  const rows = doctors
    .map((d) => {
      const mine = list.filter((a) => a.doctorId === d.id);
      const cancelled = mine.filter((a) => a.status === "Cancelled").length;
      return {
        id: d.id,
        doctor: d.name,
        department: d.department,
        booked: mine.length,
        completed: mine.filter((a) => a.status === "Completed").length,
        cancelled,
        fees: (mine.length - cancelled) * d.consultationFee,
      };
    })
    .filter((r) => r.booked > 0);
  const cancelled = list.filter((a) => a.status === "Cancelled").length;

  return (
    <ReportPage
      title="Outpatient (OPD) Volume Report"
      description="Appointments and consultation fees by doctor"
      crumb="OPD Reports"
      filename="opd-doctor-report"
      range={range}
      onRange={setRange}
      stats={[
        { title: "Appointments", value: String(list.length), subtitle: `${list.filter((a) => a.status === "Completed").length} completed`, icon: Activity },
        { title: "Avg Queue Wait", value: waits.length ? `${Math.round(sum(waits, (a) => a.queueWaitingMins ?? 0) / waits.length)} min` : "-", icon: Clock },
        { title: "Booked Consultation Fees", value: formatCurrency(sum(rows, (r) => r.fees)), subtitle: "Excluding cancellations", icon: Calendar },
        { title: "Cancellation Rate", value: percent(cancelled, list.length), subtitle: `${cancelled} cancelled`, icon: UserCheck },
      ]}
      chart={{
        title: "Appointments by Department",
        xKey: "department",
        data: Array.from(new Set(list.map((a) => a.department))).map((department) => ({ department, appointments: list.filter((a) => a.department === department).length })),
        bars: [{ key: "appointments", name: "Appointments", color: "#16a34a" }],
      }}
      tableTitle="Doctor-wise Throughput"
      searchFields={["doctor", "department"]}
      rows={rows}
      columns={[
        { key: "doctor", header: "Consultant", sortable: true, render: (r) => <span className="font-bold">{r.doctor}</span> },
        { key: "department", header: "Department", sortable: true },
        { key: "booked", header: "Booked", sortable: true },
        { key: "completed", header: "Completed", sortable: true },
        { key: "cancelled", header: "Cancelled", sortable: true },
        { key: "fees", header: "Consultation Fees", sortable: true, render: (r) => <span className="font-mono">{formatCurrency(r.fees)}</span> },
      ]}
    />
  );
}
