"use client";

import React, { useState } from "react";
import Link from "next/link";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { StatCard } from "@/components/common/StatCard";
import { StatusBadge } from "@/components/common/StatusBadge";
import { useClaims } from "@/lib/collections";
import { ShieldCheck, Building2, CheckCircle2, Clock, Plus } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { btnPrimary, btnSecondary, cardCls, Empty } from "../billing/_lib/ui";
import { ClaimDialog } from "./_lib/ClaimDialog";
import { claimVariant, useCompanies, useTpas } from "./_lib/data";

export default function InsuranceDashboardPage() {
  const [claims] = useClaims();
  const [companies] = useCompanies();
  const [tpas] = useTpas();
  const [viewId, setViewId] = useState<string | null>(null);

  const claimed = claims.reduce((a, c) => a + c.claimAmount, 0);
  const approved = claims.filter((c) => c.status === "Approved" || c.status === "Settled").length;
  const decided = approved + claims.filter((c) => c.status === "Rejected").length;
  const turnaround = tpas.reduce((a, t) => a + (parseFloat(t.avgTurnaround) || 0), 0) / (tpas.length || 1);
  const activeClaims = claims.filter((c) => c.status !== "Settled" && c.status !== "Rejected");

  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[{ label: "NuvertOS", href: "/dashboard" }, { label: "Insurance & TPA" }]}
        title="Insurance & TPA Cashless Command Desk"
        description="Cashless pre-authorization, TPA query resolution and settlement tracking."
      >
        <Link href="/insurance/pre-authorization" className={btnPrimary}>
          <Plus className="w-4 h-4" /> Submit Pre-Auth
        </Link>
        <Link href="/insurance/claims" className={btnSecondary}>
          Track Claims
        </Link>
      </PageHeader>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard title="Total Claimed" value={formatCurrency(claimed)} subtext={`${claims.length} cashless files`} icon={ShieldCheck} iconColor="blue" />
        <StatCard
          title="Approval Rate"
          value={decided ? `${Math.round((approved / decided) * 100)}%` : "-"}
          subtext={`${approved} of ${decided} decided claims`}
          icon={CheckCircle2}
          iconColor="emerald"
        />
        <StatCard title="Pre-Auth Avg Turnaround" value={`${turnaround.toFixed(1)} Hours`} subtext="Average across TPA desks" icon={Clock} iconColor="purple" />
        <StatCard title="Empanelled Partners" value={companies.length + tpas.length} subtext={`${companies.length} insurers, ${tpas.length} TPAs`} icon={Building2} iconColor="amber" />
      </div>

      <div className={`${cardCls} space-y-4`}>
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <h2 className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-blue-600" />
            Active Cashless Pre-Auth & Claims
          </h2>
          <Link href="/insurance/claims" className="text-blue-600 font-semibold hover:underline">
            View All Claims
          </Link>
        </div>
        {activeClaims.length === 0 && <Empty text="No active claims." />}
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {activeClaims.map((claim) => (
            <div key={claim.id} className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-bold text-blue-600">{claim.claimId}</span>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">{claim.patientName}</h3>
                  <span className="font-mono text-slate-400">({claim.uhid})</span>
                  <StatusBadge status={claim.status} variant={claimVariant(claim.status)} />
                </div>
                <p className="text-slate-500 mt-1">
                  Insurer: <strong>{claim.insuranceCompany}</strong> • TPA: <strong>{claim.tpaName}</strong>
                </p>
                <p className="text-slate-500 font-mono mt-0.5">Policy: {claim.policyNumber}</p>
              </div>
              <div className="flex flex-wrap items-center gap-4 self-end md:self-center">
                <div>
                  <p className="text-[10px] text-slate-400 uppercase">Claimed</p>
                  <p className="font-mono font-bold text-slate-800 dark:text-slate-200">{formatCurrency(claim.claimAmount)}</p>
                </div>
                {!!claim.approvedAmount && (
                  <div>
                    <p className="text-[10px] text-slate-400 uppercase">Approved</p>
                    <p className="font-mono font-bold text-emerald-600">{formatCurrency(claim.approvedAmount)}</p>
                  </div>
                )}
                <button onClick={() => setViewId(claim.id)} className={btnSecondary}>
                  View File
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {viewId && <ClaimDialog claimId={viewId} onClose={() => setViewId(null)} />}
    </DashboardShell>
  );
}
