"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable, Column } from "@/components/common/DataTable";
import { StatusBadge } from "@/components/common/StatusBadge";
import { useBeds } from "@/lib/collections";
import { formatCurrency } from "@/lib/utils";
import { BedDouble } from "lucide-react";
import { useAccess, btnPrimary } from "@/app/ipd/_shared";

interface Row {
  id: string;
  bedNumber: string;
  wardName: string;
  type: string;
  ratePerDay: number;
  patientName: string;
  uhid: string;
  status: string;
}

function BedTable() {
  const [beds] = useBeds();
  const ward = useSearchParams().get("ward");
  const rows: Row[] = beds
    .filter((b) => !ward || b.wardName === ward)
    .map((b) => ({
      id: b.id,
      bedNumber: b.bedNumber,
      wardName: b.wardName,
      type: b.type,
      ratePerDay: b.ratePerDay,
      patientName: b.patient?.name ?? "",
      uhid: b.patient?.uhid ?? "",
      status: b.status,
    }));

  const columns: Column<Row>[] = [
    { header: "Bed Number", accessorKey: "bedNumber", sortable: true, cell: (b) => <span className="font-mono font-bold text-blue-600">{b.bedNumber}</span> },
    { header: "Ward", accessorKey: "wardName", sortable: true },
    { header: "Category", accessorKey: "type", sortable: true },
    { header: "Rate / Day", accessorKey: "ratePerDay", sortable: true, cell: (b) => <span className="font-mono font-bold">{formatCurrency(b.ratePerDay)}</span> },
    {
      header: "Occupying Patient",
      cell: (b) =>
        b.patientName ? (
          <div>
            <p className="font-semibold">{b.patientName}</p>
            <p className="text-[10px] text-slate-400 font-mono">{b.uhid}</p>
          </div>
        ) : (
          <span className="text-slate-400 text-xs italic">{b.status === "Occupied" ? "Details not recorded" : "Unoccupied"}</span>
        ),
    },
    { header: "Status", accessorKey: "status", cell: (b) => <StatusBadge status={b.status} /> },
    {
      header: "Actions",
      cell: (b) => (
        <Link href={`/wards/roster?bed=${b.id}`} className="text-xs font-semibold text-blue-600 hover:underline">
          Manage Status
        </Link>
      ),
    },
  ];

  return (
    <>
      {ward && (
        <p className="mb-3 text-xs">
          Showing ward: <strong>{ward}</strong>{" "}
          <Link href="/wards/beds" className="text-blue-600 font-semibold hover:underline">
            Show all beds
          </Link>
        </p>
      )}
      <DataTable
        data={rows}
        columns={columns}
        searchPlaceholder="Search beds by number, ward, category, patient..."
        searchFields={["bedNumber", "wardName", "type", "status", "patientName", "uhid"]}
        exportFileName="beds"
        filters={[
          {
            key: "status",
            label: "Statuses",
            options: ["Available", "Occupied", "Reserved", "Cleaning", "Maintenance"].map((s) => ({ label: s, value: s })),
          },
        ]}
      />
    </>
  );
}

export default function BedManagementPage() {
  const { crumb } = useAccess();
  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[{ label: "NuvertOS", href: "/dashboard" }, crumb("Wards", "/wards"), { label: "Beds" }]}
        title="Hospital Bed Master & Allocation Directory"
        description="All inpatient beds with daily billing rates and live occupancy status."
      >
        <Link href="/wards/roster" className={btnPrimary}>
          <BedDouble className="w-3.5 h-3.5" /> Bed Matrix Roster
        </Link>
      </PageHeader>
      <Suspense fallback={null}>
        <BedTable />
      </Suspense>
    </DashboardShell>
  );
}
