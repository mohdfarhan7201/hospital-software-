"use client";

import React from "react";
import Link from "next/link";
import { DollarSign, Calendar, CheckCircle2, Clock } from "lucide-react";
import { canAccess } from "@/config/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { useStore } from "@/lib/store";
import { formatCurrency, formatDate } from "@/lib/utils";
import { ReportPage, sum } from "../_ui";
import { seedPayouts } from "../../billing/_lib/payouts";

const TDS_RATE = 0.1;


// Same key and sample rows as Finance > Doctor Payouts, so both pages always agree.

export default function DoctorPayoutReportsPage() {
  const [payouts] = useStore("finance:payouts", seedPayouts);
  const { user } = useAuth();
  const rows = payouts.map((p) => {
    const gross = p.opdShare + p.surgeryShare;
    const tds = Math.round(gross * TDS_RATE);
    return { id: p.id, doctor: p.doctorName, department: p.department, opdShare: p.opdShare, surgeryShare: p.surgeryShare, gross, tds, net: gross - tds, status: p.status, paidOn: p.paidOn ?? "" };
  });
  const money = (n: number) => <span className="font-mono">{formatCurrency(n)}</span>;

  return (
    <ReportPage
      title="Doctor Payouts Report"
      description="Professional fee shares with 10% TDS (u/s 194J)"
      crumb="Doctor Payouts"
      filename="doctor-payouts"
      stats={[
        { title: "Gross Earnings", value: formatCurrency(sum(rows, (r) => r.gross)), icon: DollarSign },
        { title: "TDS Deducted", value: formatCurrency(sum(rows, (r) => r.tds)), icon: Calendar },
        { title: "Disbursed (net)", value: formatCurrency(sum(rows.filter((r) => r.status === "Disbursed"), (r) => r.net)), icon: CheckCircle2 },
        { title: "Pending (net)", value: formatCurrency(sum(rows.filter((r) => r.status !== "Disbursed"), (r) => r.net)), icon: Clock },
      ]}
      tableTitle="Payout Ledger"
      searchFields={["doctor", "department", "status"]}
      rows={rows}
      columns={[
        { key: "doctor", header: "Consultant", sortable: true, render: (r) => <span className="font-bold">{r.doctor}</span> },
        { key: "department", header: "Department" },
        { key: "opdShare", header: "OPD Share", render: (r) => money(r.opdShare) },
        { key: "surgeryShare", header: "Surgery Share", render: (r) => money(r.surgeryShare) },
        { key: "tds", header: "TDS", render: (r) => money(r.tds) },
        { key: "net", header: "Net Payout", sortable: true, render: (r) => money(r.net) },
        { key: "status", header: "Status" },
        { key: "paidOn", header: "Paid On", render: (r) => formatDate(r.paidOn) },
      ]}
    >
      {canAccess(user.role, "/finance/payouts") && (
        <p className="mb-4 text-xs print:hidden">
          <Link href="/finance/payouts" className="font-semibold text-[var(--primary)] hover:underline">
            Approve and disburse payouts in Finance →
          </Link>
        </p>
      )}
    </ReportPage>
  );
}
