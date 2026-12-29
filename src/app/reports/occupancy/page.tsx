"use client";

import React from "react";
import { Bed, CheckCircle2, Clock, DoorOpen } from "lucide-react";
import { useBeds } from "@/lib/collections";
import { ReportPage, percent } from "../_ui";

export default function OccupancyReportsPage() {
  const [beds] = useBeds();
  const status = (list: typeof beds, s: string) => list.filter((b) => b.status === s).length;
  const rows = Array.from(new Set(beds.map((b) => b.wardName))).map((ward) => {
    const list = beds.filter((b) => b.wardName === ward);
    return {
      id: ward,
      ward,
      capacity: list.length,
      occupied: status(list, "Occupied"),
      available: status(list, "Available"),
      reserved: status(list, "Reserved"),
      cleaning: status(list, "Cleaning"),
      maintenance: status(list, "Maintenance"),
      occupancy: percent(status(list, "Occupied"), list.length),
    };
  });

  return (
    <ReportPage
      title="Bed Occupancy Report"
      description="Current ward and ICU utilisation"
      crumb="Occupancy Reports"
      filename="bed-occupancy"
      stats={[
        { title: "Total Beds", value: String(beds.length), subtitle: `${rows.length} wards`, icon: Bed },
        { title: "Occupied", value: String(status(beds, "Occupied")), subtitle: percent(status(beds, "Occupied"), beds.length), icon: CheckCircle2 },
        { title: "Cleaning / Maintenance", value: String(status(beds, "Cleaning") + status(beds, "Maintenance")), icon: Clock },
        { title: "Available", value: String(status(beds, "Available")), subtitle: `${status(beds, "Reserved")} reserved`, icon: DoorOpen },
      ]}
      chart={{
        title: "Occupied vs Available by Ward",
        xKey: "ward",
        data: rows.map((r) => ({ ward: r.ward, occupied: r.occupied, available: r.available })),
        bars: [
          { key: "occupied", name: "Occupied", color: "#2563eb" },
          { key: "available", name: "Available", color: "#16a34a" },
        ],
      }}
      tableTitle="Ward Summary"
      searchFields={["ward"]}
      rows={rows}
      columns={[
        { key: "ward", header: "Ward", sortable: true, render: (r) => <span className="font-bold">{r.ward}</span> },
        { key: "capacity", header: "Capacity", sortable: true },
        { key: "occupied", header: "Occupied", sortable: true },
        { key: "available", header: "Available", sortable: true },
        { key: "reserved", header: "Reserved" },
        { key: "cleaning", header: "Cleaning" },
        { key: "maintenance", header: "Maintenance" },
        { key: "occupancy", header: "Occupancy" },
      ]}
    />
  );
}
