"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { useBeds } from "@/lib/collections";
import { Bed } from "@/types";
import { formatCurrency } from "@/lib/utils";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { useAccess, Modal, inputCls, cardCls, btnPrimary, btnSecondary } from "@/app/ipd/_shared";

const statuses: Bed["status"][] = ["Available", "Occupied", "Reserved", "Cleaning", "Maintenance"];

const styles: Record<Bed["status"], { card: string; dot: string }> = {
  Available: { card: "border-emerald-500 text-emerald-700 dark:text-emerald-300", dot: "bg-emerald-500" },
  Occupied: { card: "border-blue-500 text-blue-800 dark:text-blue-200", dot: "bg-blue-600" },
  Reserved: { card: "border-purple-500 text-purple-700 dark:text-purple-300", dot: "bg-purple-500" },
  Cleaning: { card: "border-amber-500 text-amber-700 dark:text-amber-300", dot: "bg-amber-500" },
  Maintenance: { card: "border-slate-400 text-slate-600 dark:text-slate-400", dot: "bg-slate-400" },
};

const actionLabels: Record<Exclude<Bed["status"], "Occupied">, string> = {
  Available: "Mark Available",
  Cleaning: "Send to Cleaning",
  Maintenance: "Maintenance",
  Reserved: "Reserve Bed",
};

function Roster() {
  const [beds, setBeds] = useBeds();
  const params = useSearchParams();
  const { role, isAdmin, can } = useAccess();
  const [status, setStatus] = useState("ALL");
  const [ward, setWard] = useState(params.get("ward") ?? "ALL");
  const [selectedId, setSelectedId] = useState(params.get("bed") ?? "");

  const canEdit = isAdmin || role === "Nurse";
  const inWard = beds.filter((b) => ward === "ALL" || b.wardName === ward);
  const filtered = inWard.filter((b) => status === "ALL" || b.status === status);
  const selected = beds.find((b) => b.id === selectedId);

  const update = (bed: Bed, next: Bed["status"]) => {
    setBeds((prev) => prev.map((b) => (b.id === bed.id ? { ...b, status: next } : b)));
    setSelectedId("");
    toast.success(`Bed ${bed.bedNumber} updated to ${next}.`);
  };

  return (
    <>
      <div className={`${cardCls} p-4 mb-6 flex flex-wrap items-center justify-between gap-4 text-xs`}>
        <div className="flex flex-wrap items-center gap-4">
          {statuses.map((s) => (
            <div key={s} className="flex items-center gap-1.5">
              <span className={`w-3 h-3 rounded-full ${styles[s].dot}`} />
              <span>
                {s} ({inWard.filter((b) => b.status === s).length})
              </span>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <select aria-label="Filter by ward" value={ward} onChange={(e) => setWard(e.target.value)} className={`${inputCls} !w-auto`}>
            <option value="ALL">All Wards</option>
            {Array.from(new Set(beds.map((b) => b.wardName))).map((w) => (
              <option key={w}>{w}</option>
            ))}
          </select>
          <select aria-label="Filter by bed status" value={status} onChange={(e) => setStatus(e.target.value)} className={`${inputCls} !w-auto`}>
            <option value="ALL">All Statuses</option>
            {statuses.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      {filtered.length === 0 && <p className="text-center text-sm text-slate-400 py-10">No beds match these filters.</p>}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filtered.map((bed) => (
          <button
            key={bed.id}
            type="button"
            onClick={() => setSelectedId(bed.id)}
            className={`bg-white dark:bg-slate-900 rounded-xl border-2 shadow-xs ${styles[bed.status].card} p-4 text-left flex flex-col justify-between min-h-44 gap-2`}
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="font-mono font-extrabold text-sm">{bed.bedNumber}</span>
                <StatusBadge status={bed.status} />
              </div>
              <p className="font-semibold text-xs line-clamp-1">{bed.wardName}</p>
              <p className="text-[11px] opacity-75">
                {bed.type} • {formatCurrency(bed.ratePerDay)}/d
              </p>
            </div>
            {bed.patient ? (
              <div className="pt-2 border-t border-blue-200/50 dark:border-blue-900/50 w-full min-w-0">
                <p className="font-bold text-xs truncate">{bed.patient.name}</p>
                <p className="text-[10px] font-mono opacity-80">{bed.patient.uhid}</p>
                <p className="text-[10px] truncate opacity-85">{bed.patient.doctorName}</p>
              </div>
            ) : (
              <div className="pt-2 text-[11px] font-medium opacity-75">
                {bed.status === "Available" ? "Ready for admission" : bed.status === "Occupied" ? "Patient details not recorded" : `Status: ${bed.status}`}
              </div>
            )}
          </button>
        ))}
      </div>

      {selected && (
        <Modal title={`Bed ${selected.bedNumber}`} onClose={() => setSelectedId("")}>
          <div className="flex items-center justify-between gap-2">
            <p className="text-slate-500">
              {selected.wardName} ({selected.type}) • {formatCurrency(selected.ratePerDay)} / Day
            </p>
            <StatusBadge status={selected.status} />
          </div>

          {selected.patient && (
            <div className="p-3 rounded-xl border border-blue-200 dark:border-blue-900 space-y-1.5">
              <p className="font-bold">{selected.patient.name}</p>
              <p className="font-mono text-slate-500">UHID: {selected.patient.uhid}</p>
              <p>Consultant: {selected.patient.doctorName}</p>
              <p>Admitted: {selected.patient.admissionDate}</p>
              <p>Diagnosis: {selected.patient.diagnosis}</p>
              <div className="flex flex-wrap gap-2 pt-2">
                <Link href={`/patients/${selected.patient.uhid}`} className={btnSecondary}>
                  Patient 360
                </Link>
                {can("/ipd/transfers") && (
                  <Link href={`/ipd/transfers?bed=${selected.id}`} className={btnSecondary}>
                    Transfer
                  </Link>
                )}
                {can("/discharge/approvals") && (
                  <Link href="/discharge/approvals" className={btnSecondary}>
                    Discharge Clearance
                  </Link>
                )}
              </div>
            </div>
          )}

          {selected.status === "Available" && can("/ipd/admission/new") && (
            <Link href={`/ipd/admission/new?bed=${selected.id}`} className={btnPrimary}>
              Admit patient to this bed
            </Link>
          )}

          {!canEdit ? (
            <p className="text-slate-500">Bed status can be changed by nursing or administration.</p>
          ) : selected.patient ? (
            <p className="text-slate-500">Transfer or discharge the patient to free this bed.</p>
          ) : (
            <div className="space-y-2">
              <p className="font-bold">Change Bed State:</p>
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(actionLabels) as (keyof typeof actionLabels)[])
                  .filter((s) => s !== selected.status)
                  .map((s) => (
                    <button key={s} type="button" onClick={() => update(selected, s)} className={btnSecondary}>
                      {actionLabels[s]}
                    </button>
                  ))}
              </div>
            </div>
          )}

          <div className="flex justify-end">
            <button type="button" onClick={() => setSelectedId("")} className={btnSecondary}>
              Close
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}

export default function BedRosterPage() {
  const { can, crumb } = useAccess();
  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[{ label: "NuvertOS", href: "/dashboard" }, crumb("IPD & Wards", "/ipd"), { label: "Bed Roster" }]}
        title="Visual Bed Roster & Occupancy Matrix"
        description="Ward layout showing bed vacancies, occupied beds, cleaning and maintenance status."
      >
        {can("/ipd/admission/new") && (
          <Link href="/ipd/admission/new" className={btnPrimary}>
            <Plus className="w-4 h-4" /> Admit Patient
          </Link>
        )}
      </PageHeader>
      <Suspense fallback={null}>
        <Roster />
      </Suspense>
    </DashboardShell>
  );
}
