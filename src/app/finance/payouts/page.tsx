"use client";

import React from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { todayISO, useStore } from "@/lib/store";
import { exportToCSV, formatCurrency, formatDate } from "@/lib/utils";
import { CheckCircle2, Download, Printer } from "lucide-react";
import { toast } from "sonner";
import { printDocument } from "../../billing/_lib/print";
import { btnPrimary, btnSecondary, cardCls } from "../../billing/_lib/ui";
import { seedPayouts, type DoctorPayout } from "../../billing/_lib/payouts";

const TDS_RATE = 0.1;



const amounts = (p: DoctorPayout) => {
  const gross = p.opdShare + p.surgeryShare;
  const tds = Math.round(gross * TDS_RATE);
  return { gross, tds, net: gross - tds };
};

export default function DoctorPayoutsPage() {
  const [payouts, setPayouts] = useStore("finance:payouts", seedPayouts);
  const pending = payouts.filter((p) => p.status === "Pending Approval").reduce((a, p) => a + amounts(p).net, 0);
  const paid = payouts.filter((p) => p.status === "Disbursed").reduce((a, p) => a + amounts(p).net, 0);

  const disburse = (p: DoctorPayout) => {
    if (!window.confirm(`Disburse ${formatCurrency(amounts(p).net)} to ${p.doctorName}?`)) return;
    setPayouts((prev) => prev.map((x) => (x.id === p.id ? { ...x, status: "Disbursed", paidOn: todayISO() } : x)));
    toast.success(`Payout to ${p.doctorName} disbursed.`);
  };

  const print = (p: DoctorPayout) =>
    printDocument({
      title: "Professional Fee Payout Voucher",
      meta: [
        ["Consultant", p.doctorName],
        ["Department", p.department],
        ["Status", p.status],
        ["Paid On", p.paidOn ? formatDate(p.paidOn) : "-"],
      ],
      totals: [
        ["OPD Share", formatCurrency(p.opdShare)],
        ["Surgery Share", formatCurrency(p.surgeryShare)],
        ["Gross", formatCurrency(amounts(p).gross)],
        ["TDS (10% u/s 194J)", formatCurrency(amounts(p).tds)],
        ["Net Disbursable", formatCurrency(amounts(p).net)],
      ],
    });

  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[
          { label: "NuvertOS", href: "/dashboard" },
          { label: "Finance", href: "/billing" },
          { label: "Doctor Payouts" },
        ]}
        title="Consultant Professional Fee Payouts & Commission Shares"
        description="Surgery professional share, OPD consultation split and TDS calculation."
      >
        <button
          onClick={() =>
            exportToCSV(
              "doctor_payouts",
              payouts.map((p) => ({ doctor: p.doctorName, department: p.department, opdShare: p.opdShare, surgeryShare: p.surgeryShare, ...amounts(p), status: p.status }))
            )
          }
          className={btnSecondary}
        >
          <Download className="w-3.5 h-3.5" /> Export CSV
        </button>
      </PageHeader>

      <div className={`${cardCls} space-y-4`}>
        <p className="font-bold pb-3 border-b border-slate-100 dark:border-slate-800">
          Pending: <span className="text-amber-600">{formatCurrency(pending)}</span> • Disbursed:{" "}
          <span className="text-emerald-600">{formatCurrency(paid)}</span>
        </p>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {payouts.map((p) => {
            const a = amounts(p);
            const done = p.status === "Disbursed";
            return (
              <div key={p.id} className="py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">{p.doctorName}</h3>
                    <span className="text-slate-400">({p.department})</span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        done
                          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                          : "bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300"
                      }`}
                    >
                      {p.status}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-slate-500 mt-1 font-mono">
                    <span>OPD Share: {formatCurrency(p.opdShare)}</span>
                    <span>Surgery Share: {formatCurrency(p.surgeryShare)}</span>
                    <span>TDS (10% u/s 194J): -{formatCurrency(a.tds)}</span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3 self-end lg:self-center">
                  <div className="text-right">
                    <p className="text-[10px] text-slate-400 uppercase">Net Disbursable</p>
                    <p className="text-base font-mono font-bold text-emerald-600">{formatCurrency(a.net)}</p>
                  </div>
                  {done ? (
                    <span className="text-emerald-600 font-bold text-xs flex items-center gap-1">
                      <CheckCircle2 className="w-4 h-4" /> Paid via Bank RTGS
                    </span>
                  ) : (
                    <button onClick={() => disburse(p)} className={btnPrimary}>
                      Approve & Disburse
                    </button>
                  )}
                  <button onClick={() => print(p)} className={btnSecondary}>
                    <Printer className="w-3.5 h-3.5" /> Voucher
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </DashboardShell>
  );
}
