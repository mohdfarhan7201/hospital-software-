"use client";

import React, { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { useBeds } from "@/lib/collections";
import { newId } from "@/lib/store";
import { formatCurrency } from "@/lib/utils";
import { ArrowLeftRight, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { useAccess, useTransfers, nowStamp, inputCls, cardCls, btnPrimary } from "@/app/ipd/_shared";

function TransferDesk() {
  const [beds, setBeds] = useBeds();
  const [transfers, setTransfers] = useTransfers();
  const { user } = useAccess();
  const occupied = beds.filter((b) => b.patient);
  const available = beds.filter((b) => b.status === "Available");

  const [fromId, setFromId] = useState(useSearchParams().get("bed") ?? "");
  const [toId, setToId] = useState("");
  const [reason, setReason] = useState("");

  const from = occupied.find((b) => b.id === fromId);
  const to = available.find((b) => b.id === toId);

  const handleTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!from?.patient || !to) {
      toast.error("Select the patient and a destination bed.");
      return;
    }
    if (!reason.trim()) {
      toast.error("Enter the transfer indication.");
      return;
    }
    const patient = from.patient;
    setBeds((prev) =>
      prev.map((b) => {
        if (b.id === to.id) return { ...b, status: "Occupied", patient };
        if (b.id === from.id) return { ...b, status: "Cleaning", patient: undefined };
        return b;
      })
    );
    setTransfers((prev) => [
      { id: newId("trf"), at: nowStamp(), uhid: patient.uhid, patientName: patient.name, fromBed: from.bedNumber, toBed: to.bedNumber, reason: reason.trim(), by: user.name },
      ...prev,
    ]);
    setFromId("");
    setToId("");
    setReason("");
    toast.success(`${patient.name} transferred to ${to.bedNumber}. Bed ${from.bedNumber} sent for cleaning.`);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <div className={`${cardCls} p-6`}>
        <form onSubmit={handleTransfer} className="space-y-5 text-xs">
          <label className="block font-semibold">
            Current Inpatient (Source Bed)
            <select required value={from?.id ?? ""} onChange={(e) => setFromId(e.target.value)} className={`${inputCls} mt-1`}>
              <option value="">{occupied.length ? "Select inpatient..." : "No admitted patients"}</option>
              {occupied.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.patient?.name} ({b.patient?.uhid}) — {b.bedNumber} ({b.wardName})
                </option>
              ))}
            </select>
          </label>

          <div className="flex justify-center">
            <div className="p-2.5 rounded-full bg-blue-50 dark:bg-blue-950 text-blue-600 border border-blue-200 dark:border-blue-800">
              <ArrowLeftRight className="w-5 h-5" />
            </div>
          </div>

          <label className="block font-semibold">
            Destination Bed
            <select required value={to?.id ?? ""} onChange={(e) => setToId(e.target.value)} className={`${inputCls} mt-1`}>
              <option value="">{available.length ? "Select destination bed..." : "No beds available"}</option>
              {available.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.bedNumber} — {b.wardName} ({b.type} • {formatCurrency(b.ratePerDay)}/d)
                </option>
              ))}
            </select>
          </label>

          <label className="block font-semibold">
            Clinical Transfer Indication / Doctor&apos;s Order
            <textarea rows={3} required value={reason} onChange={(e) => setReason(e.target.value)} className={`${inputCls} mt-1`} />
          </label>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end">
            <button type="submit" disabled={!occupied.length || !available.length} className={`${btnPrimary} px-6 py-2.5`}>
              <CheckCircle2 className="w-4 h-4" /> Execute Transfer
            </button>
          </div>
        </form>
      </div>

      <div className={`${cardCls} p-5 text-xs space-y-2`}>
        <h2 className="font-bold text-sm">Transfer History ({transfers.length})</h2>
        {transfers.length === 0 && <p className="text-slate-400">No transfers recorded yet.</p>}
        {transfers.map((t) => (
          <div key={t.id} className="border-t border-slate-100 dark:border-slate-800 pt-2">
            <p>
              <strong>{t.patientName}</strong> ({t.uhid}): {t.fromBed} → {t.toBed}
            </p>
            <p className="text-slate-500">
              {t.at} • {t.by} • {t.reason}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function PatientTransfersPage() {
  const { crumb } = useAccess();
  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[{ label: "NuvertOS", href: "/dashboard" }, crumb("IPD", "/ipd"), { label: "Patient Transfers" }]}
        title="Inter-Ward & Bed Transfer Protocol"
        description="Transfer admitted inpatients between critical care units, step-down units and private suites."
      />
      <Suspense fallback={null}>
        <TransferDesk />
      </Suspense>
    </DashboardShell>
  );
}
