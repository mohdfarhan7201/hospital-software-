"use client";

import React from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable, Column } from "@/components/common/DataTable";
import { StatusBadge } from "@/components/common/StatusBadge";
import { useBeds } from "@/lib/collections";
import { formatCurrency } from "@/lib/utils";
import { useAccess } from "@/app/ipd/_shared";

interface RoomItem {
  id: string;
  roomNumber: string;
  wardName: string;
  roomCategory: string;
  bedsCount: number;
  occupiedCount: number;
  tariffPerDay: number;
  status: string;
}

export default function RoomManagementPage() {
  const [beds] = useBeds();
  const { crumb } = useAccess();

  const keys = Array.from(new Set(beds.map((b) => `${b.roomNumber}|${b.wardName}`)));
  const rooms: RoomItem[] = keys.map((key) => {
    const list = beds.filter((b) => `${b.roomNumber}|${b.wardName}` === key);
    const occupied = list.filter((b) => b.status === "Occupied").length;
    const status =
      occupied === list.length
        ? "Fully Occupied"
        : occupied > 0
          ? "Partially Occupied"
          : list.every((b) => b.status === "Maintenance")
            ? "Maintenance"
            : "Vacant";
    return {
      id: key,
      roomNumber: list[0].roomNumber,
      wardName: list[0].wardName,
      roomCategory: list[0].type,
      bedsCount: list.length,
      occupiedCount: occupied,
      tariffPerDay: list[0].ratePerDay,
      status,
    };
  });

  const columns: Column<RoomItem>[] = [
    { header: "Room Identifier", accessorKey: "roomNumber", sortable: true, cell: (r) => <span className="font-bold">{r.roomNumber}</span> },
    { header: "Ward", accessorKey: "wardName", sortable: true },
    { header: "Category", accessorKey: "roomCategory" },
    { header: "Beds (Occupied)", accessorKey: "bedsCount", cell: (r) => `${r.bedsCount} (${r.occupiedCount})` },
    { header: "Tariff / Day", accessorKey: "tariffPerDay", sortable: true, cell: (r) => <span className="font-mono font-semibold">{formatCurrency(r.tariffPerDay)}</span> },
    { header: "Status", accessorKey: "status", cell: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[{ label: "NuvertOS", href: "/dashboard" }, crumb("Wards", "/wards"), { label: "Room Directory" }]}
        title="Inpatient Rooms & Suite Directory"
        description="Rooms, suites and ICU cubicles with daily tariffs, bed capacity and live occupancy."
      />
      <DataTable
        data={rooms}
        columns={columns}
        searchPlaceholder="Search rooms by number, ward, category..."
        searchFields={["roomNumber", "wardName", "roomCategory"]}
        exportFileName="rooms"
        filters={[
          {
            key: "status",
            label: "Statuses",
            options: ["Fully Occupied", "Partially Occupied", "Vacant", "Maintenance"].map((s) => ({ label: s, value: s })),
          },
        ]}
      />
    </DashboardShell>
  );
}
