"use client";

import React from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { useSurgeries } from "@/lib/collections";
import { toast } from "sonner";
import { useAccess, cardCls, btnSecondary } from "@/app/ipd/_shared";
import { otRooms, useRoomCleaning, roomStatus } from "../_ot";

export default function OTRoomsPage() {
  const [surgeries] = useSurgeries();
  const [cleaning, setCleaning] = useRoomCleaning();
  const { crumb } = useAccess();

  const setRoomCleaning = (name: string, value: boolean) => {
    setCleaning((prev) => ({ ...prev, [name]: value }));
    toast.success(value ? `${name} sent for cleaning.` : `${name} is cleaned and ready.`);
  };

  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[{ label: "NuvertOS", href: "/dashboard" }, crumb("Operation Theatre", "/operation-theatre"), { label: "Surgical Suites" }]}
        title="Operation Theatre (OT) Suites & Infrastructure"
        description="Airflow ratings, biomedical equipment and cleanroom readiness."
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {otRooms.map((ot) => {
          const status = roomStatus(ot.name, surgeries, cleaning);
          const active = surgeries.find((s) => s.otRoom === ot.name && s.status === "In Progress");
          return (
            <div key={ot.name} className={`${cardCls} p-5 space-y-3 text-xs`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-bold text-sm">{ot.name}</h3>
                  <p className="text-blue-600 font-semibold">{ot.speciality}</p>
                </div>
                <StatusBadge status={status} />
              </div>
              {active && (
                <p className="font-semibold text-rose-600">
                  In surgery: {active.surgeryName} — {active.patientName}
                </p>
              )}
              <p className="text-slate-500">
                <strong>HVAC:</strong> {ot.hvac}
              </p>
              <div>
                <span className="font-bold">Biomedical Equipment:</span>
                <ul className="list-disc list-inside text-slate-500">
                  {ot.equipment.map((eq) => (
                    <li key={eq}>{eq}</li>
                  ))}
                </ul>
              </div>
              {status !== "Active" && (
                <button type="button" onClick={() => setRoomCleaning(ot.name, status === "Ready")} className={btnSecondary}>
                  {status === "Ready" ? "Send to Cleaning" : "Mark Cleaned & Ready"}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </DashboardShell>
  );
}
