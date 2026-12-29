"use client";

import React, { useState } from "react";
import Link from "next/link";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable, Column } from "@/components/common/DataTable";
import { StatusBadge } from "@/components/common/StatusBadge";
import { useClaims } from "@/lib/collections";
import { InsuranceClaim } from "@/types";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Eye, Plus } from "lucide-react";
import { btnPrimary, btnSecondary } from "../../billing/_lib/ui";
import { ClaimDialog } from "../_lib/ClaimDialog";
import { claimVariant } from "../_lib/data";

const STATUSES: InsuranceClaim["status"][] = ["Pre-Auth Submitted", "Query Raised", "Approved", "Settled", "Rejected"];

export default function ClaimManagementPage() {
  const [claims] = useClaims();
  const [viewId, setViewId] = useState<string | null>(null);

  const columns: Column<InsuranceClaim>[] = [
    { header: "Claim ID", accessorKey: "claimId", sortable: true, cell: (c) => <span className="font-mono font-bold text-xs text-blue-600">{c.claimId}</span> },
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
    {
      header: "Insurance / TPA",
      cell: (c) => (
        <div>
          <p className="font-semibold">{c.insuranceCompany}</p>
          <p className="text-[11px] text-slate-400">{c.tpaName}</p>
        </div>
      ),
    },
    { header: "Claimed (₹)", accessorKey: "claimAmount", sortable: true, cell: (c) => <span className="font-mono font-semibold">{formatCurrency(c.claimAmount)}</span> },
    {
      header: "Approved (₹)",
      accessorKey: "approvedAmount",
      cell: (c) =>
        c.approvedAmount ? (
          <span className="font-mono font-bold text-emerald-600">{formatCurrency(c.approvedAmount)}</span>
        ) : (
          <span className="text-slate-400 italic">{c.status === "Rejected" ? "Nil" : "Pending"}</span>
        ),
    },
    { header: "Submission Date", accessorKey: "submissionDate", sortable: true, cell: (c) => formatDate(c.submissionDate) },
    { header: "Status", accessorKey: "status", cell: (c) => <StatusBadge status={c.status} variant={claimVariant(c.status)} /> },
    {
      header: "Action",
      cell: (c) => (
        <button onClick={() => setViewId(c.id)} className={btnSecondary}>
          <Eye className="w-3.5 h-3.5" /> Open File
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
          { label: "Claims Directory" },
        ]}
        title="Inpatient Cashless Claims Tracking & Query Desk"
        description="Track claims, answer TPA queries, record approvals and settlements."
      >
        <Link href="/insurance/pre-authorization" className={btnPrimary}>
          <Plus className="w-4 h-4" /> New Pre-Auth Claim
        </Link>
      </PageHeader>

      <DataTable
        data={claims}
        columns={columns}
        searchPlaceholder="Search by claim ID, patient, insurer, TPA..."
        searchFields={["claimId", "patientName", "uhid", "insuranceCompany", "tpaName"]}
        filters={[{ key: "status", label: "Status", options: STATUSES.map((s) => ({ label: s, value: s })) }]}
        exportFileName="nuvertos_claims"
      />

      {viewId && <ClaimDialog claimId={viewId} onClose={() => setViewId(null)} />}
    </DashboardShell>
  );
}
