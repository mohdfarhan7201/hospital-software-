"use client";

import React from "react";
import { TrendingUp, Users, Bed, DollarSign } from "lucide-react";
import { useAppointments, useBeds, useClaims, useInvoices, useLabRequests, usePatients, useSurgeries } from "@/lib/collections";
import { formatCurrency } from "@/lib/utils";
import { ReportPage, percent, sum } from "../_ui";

export default function MISReportsPage() {
  const [patients] = usePatients();
  const [appointments] = useAppointments();
  const [beds] = useBeds();
  const [invoices] = useInvoices();
  const [labRequests] = useLabRequests();
  const [surgeries] = useSurgeries();
  const [claims] = useClaims();

  const occupied = beds.filter((b) => b.status === "Occupied").length;
  const billed = sum(invoices, (i) => i.totalAmount);
  const collected = sum(invoices, (i) => i.paidAmount);
  const released = labRequests.filter((r) => r.status === "Completed" || r.status === "Critical Alert").length;

  const rows = (
    [
      ["Patients", "Registered patients", String(patients.length)],
      ["Outpatient", "Appointments booked", String(appointments.length)],
      ["Outpatient", "Consultations completed", String(appointments.filter((a) => a.status === "Completed").length)],
      ["Inpatient", "Occupied beds", `${occupied} of ${beds.length}`],
      ["Inpatient", "Bed occupancy", percent(occupied, beds.length)],
      ["Diagnostics", "Lab requests", String(labRequests.length)],
      ["Diagnostics", "Lab reports released", String(released)],
      ["Surgery", "Surgeries on record", String(surgeries.length)],
      ["Finance", "Total billed", formatCurrency(billed)],
      ["Finance", "Total collected", formatCurrency(collected)],
      ["Finance", "Outstanding", formatCurrency(sum(invoices, (i) => i.outstandingAmount))],
      ["Finance", "Collection efficiency", percent(collected, billed)],
      ["Insurance", "Claims filed", String(claims.length)],
      ["Insurance", "Claimed amount", formatCurrency(sum(claims, (c) => c.claimAmount))],
    ] as const
  ).map(([area, metric, value]) => ({ id: metric, area, metric, value }));

  return (
    <ReportPage
      title="Management Information (MIS) Summary"
      description="Current hospital-wide indicators, calculated from live records"
      crumb="Executive MIS"
      filename="mis-summary"
      stats={[
        { title: "Total Billed", value: formatCurrency(billed), icon: TrendingUp },
        { title: "Collected", value: formatCurrency(collected), icon: DollarSign },
        { title: "Patients", value: String(patients.length), icon: Users },
        { title: "Bed Occupancy", value: percent(occupied, beds.length), icon: Bed },
      ]}
      tableTitle="Key Performance Indicators"
      searchFields={["area", "metric"]}
      rows={rows}
      columns={[
        { key: "area", header: "Area", sortable: true },
        { key: "metric", header: "Indicator", sortable: true, render: (r) => <span className="font-bold">{r.metric}</span> },
        { key: "value", header: "Current Value", render: (r) => <span className="font-mono">{r.value}</span> },
      ]}
    />
  );
}
