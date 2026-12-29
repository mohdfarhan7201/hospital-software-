"use client";

import { Bed as BedIcon, CheckCircle2, Clock, Wrench } from "lucide-react";
import { StatusBadge } from "@/components/common/StatusBadge";
import { formatCurrency } from "@/lib/utils";
import { useBeds } from "@/lib/collections";
import { Bed } from "@/types";
import { MasterPage } from "../_ui";

export default function BedsMasterPage() {
  const [beds, setBeds] = useBeds();
  const count = (status: Bed["status"]) => String(beds.filter((b) => b.status === status).length);
  const wardNames = Array.from(new Set(beds.map((b) => b.wardName)));

  return (
    <MasterPage<Bed>
      title="Physical Beds Master"
      description="Bed inventory shared with the ward, admission and roster pages"
      crumb="Beds Master"
      noun="Bed"
      rows={beds}
      setRows={setBeds}
      exportName="beds"
      searchFields={["bedNumber", "wardName", "type", "status"]}
      label={(b) => b.bedNumber}
      removeBlocked={(b) => (b.status === "Occupied" ? `${b.bedNumber} has an admitted patient and cannot be deleted` : null)}
      columns={[
        { header: "Bed", key: "bedNumber", sortable: true, render: (b) => <span className="font-mono font-bold text-[var(--primary)]">{b.bedNumber}</span> },
        { header: "Ward", key: "wardName", sortable: true },
        { header: "Room", key: "roomNumber" },
        { header: "Class", key: "type" },
        { header: "Rate / Day", key: "ratePerDay", sortable: true, render: (b) => formatCurrency(b.ratePerDay) },
        { header: "Patient", render: (b) => b.patient?.name ?? "-" },
        { header: "Status", key: "status", render: (b) => <StatusBadge status={b.status} /> },
      ]}
      fields={[
        { name: "bedNumber", label: "Bed Number", required: true, placeholder: "e.g. GW-103" },
        { name: "type", label: "Class", type: "select", options: ["General", "Semi-Private", "Private Suite", "ICU", "HDU", "NICU"] },
        { name: "wardName", label: "Ward", type: "select", options: wardNames, full: true },
        { name: "roomNumber", label: "Room / Location", required: true },
        { name: "ratePerDay", label: "Rate per Day (₹)", type: "number", required: true },
        // Occupancy is set by admission and discharge, not from this master.
        { name: "status", label: "Status", type: "select", options: ["Available", "Reserved", "Cleaning", "Maintenance", "Occupied"] },
      ]}
      toForm={(b) => ({ bedNumber: b.bedNumber, type: b.type, wardName: b.wardName, roomNumber: b.roomNumber, ratePerDay: String(b.ratePerDay), status: b.status })}
      fromForm={(v, id, existing, rows) => {
        const bedNumber = v.bedNumber.toUpperCase();
        if (rows.some((r) => r.id !== id && r.bedNumber === bedNumber)) return `Bed ${bedNumber} already exists`;
        const status = v.status as Bed["status"];
        if (status === "Occupied" && !existing?.patient) return "Use IPD Admission to occupy a bed";
        if (existing?.patient && status !== "Occupied") return "This bed has a patient. Discharge or transfer them first.";
        return { ...existing, id, bedNumber, wardName: v.wardName, roomNumber: v.roomNumber, type: v.type as Bed["type"], ratePerDay: Number(v.ratePerDay), status };
      }}
      stats={[
        { title: "Registered Beds", value: String(beds.length), icon: BedIcon },
        { title: "Occupied", value: count("Occupied"), icon: CheckCircle2 },
        { title: "Ready / Vacant", value: count("Available"), icon: Clock },
        { title: "Under Maintenance", value: count("Maintenance"), icon: Wrench },
      ]}
    />
  );
}
