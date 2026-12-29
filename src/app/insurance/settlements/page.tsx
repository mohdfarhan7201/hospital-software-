"use client";

import React, { useState } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable, Column } from "@/components/common/DataTable";
import { StatusBadge } from "@/components/common/StatusBadge";
import { useClaims } from "@/lib/collections";
import { InsuranceClaim } from "@/types";
import { formatCurrency } from "@/lib/utils";
import { btnSecondary } from "../../billing/_lib/ui";
import { ClaimDialog } from "../_lib/ClaimDialog";
import { claimVariant } from "../_lib/data";

export default function InsuranceSettlementsPage() {
  const [claims] = useClaims();
  const [viewId, setViewId] = useState<string | null>(null);
  const rows = claims.filter((c) => c.status === "Approved" || c.status === "Settled");

  const columns: Column<InsuranceClaim>[] = [
    { header: "Claim Docket", accessorKey: "claimId", sortable: true, cell: (c) => <span className="font-mono font-bold text-xs text-blue-600">{c.claimId}</span> },
    {
      header: "Patient",
      accessorKey: "patientName",
      cell: (c) => (
        <div>
          <p className="font-bold">{c.patientName}</p>
          <p className="text-[11px] font-mono text-slate-400">{c.uhid}</p>
        </div>
      ),
    },
    { header: "TPA Desk", accessorKey: "tpaName" },
    { header: "Claimed Amount", accessorKey: "claimAmount", sortable: true, cell: (c) => <span className="font-mono">{formatCurrency(c.claimAmount)}</span> },
    {
      header: "Approved Amount",
      accessorKey: "approvedAmount",
      cell: (c) => <span className="font-mono font-bold text-emerald-600">{formatCurrency(c.approvedAmount ?? c.claimAmount)}</span>,
    },
    { header: "Status", accessorKey: "status", cell: (c) => <StatusBadge status={c.status} variant={claimVariant(c.status)} /> },
    {
      header: "Action",
      cell: (c) => (
        <button onClick={() => setViewId(c.id)} className={btnSecondary}>
          {c.status === "Approved" ? "Settle" : "View"}
        </button>
      ),
    },
  ];

  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[
          { label: "NuvertOS", href: "/dashboard" },
          { label: "Insurance", href: "/insurance" },
          { label: "Settlements" },
        ]}
        title="Insurance Claim Settlements & Bank Remittance"
        description="Settle approved claims; the amount is posted to the patient's open bills."
      />

      <DataTable
        data={rows}
        columns={columns}
        searchPlaceholder="Search approved and settled claims..."
        searchFields={["claimId", "patientName", "tpaName"]}
        filters={[{ key: "status", label: "Status", options: ["Approved", "Settled"].map((s) => ({ label: s, value: s })) }]}
        exportFileName="nuvertos_settlements"
      />

      {viewId && <ClaimDialog claimId={viewId} onClose={() => setViewId(null)} />}
    </DashboardShell>
  );
}
