"use client";

import React from "react";
import Link from "next/link";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { useBeds } from "@/lib/collections";
import { BedDouble } from "lucide-react";
import { useAccess, cardCls, btnPrimary } from "@/app/ipd/_shared";

const wardInfo: Record<string, { floor: string; headNurse: string; type: string }> = {
  "Coronary Intensive Care Unit (CCU)": { floor: "Floor 3, Wing A", headNurse: "Sr. Marykutty Thomas", type: "Critical Care" },
  "Male Medical Ward": { floor: "Floor 2, Wing A", headNurse: "Sr. Anita Deshmukh", type: "General Inpatient" },
  "Maternity & OBG Special Care": { floor: "Floor 4, Wing A", headNurse: "Sr. Kavita Salunke", type: "Maternity Care" },
  "High Dependency Unit": { floor: "Floor 3, Wing B", headNurse: "Sr. Preeti Joseph", type: "Step-Down ICU" },
  "Deluxe Surgical Ward": { floor: "Floor 4", headNurse: "Sr. Shweta Patil", type: "Private" },
  "Neonatal ICU": { floor: "Floor 4, Wing C", headNurse: "Sr. Deepa Nair", type: "Critical Care" },
  "Semi-Private Ortho Ward": { floor: "Floor 2, Wing D", headNurse: "Sr. Deepa Nair", type: "Post-Surgical" },
};

export default function WardManagementPage() {
  const [beds] = useBeds();
  const { crumb } = useAccess();
  const wards = Array.from(new Set(beds.map((b) => b.wardName))).map((name) => {
    const list = beds.filter((b) => b.wardName === name);
    return {
      name,
      total: list.length,
      occupied: list.filter((b) => b.status === "Occupied").length,
      available: list.filter((b) => b.status === "Available").length,
      floor: wardInfo[name]?.floor ?? list[0].roomNumber,
      headNurse: wardInfo[name]?.headNurse ?? "Not assigned",
      type: wardInfo[name]?.type ?? list[0].type,
    };
  });

  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[{ label: "NuvertOS", href: "/dashboard" }, crumb("IPD", "/ipd"), { label: "Wards Directory" }]}
        title="Hospital Inpatient Wards Directory"
        description={`${wards.length} wards • ${beds.length} beds • ${beds.filter((b) => b.status === "Available").length} available`}
      >
        <Link href="/wards/roster" className={btnPrimary}>
          <BedDouble className="w-4 h-4" /> Visual Bed Matrix
        </Link>
      </PageHeader>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {wards.map((ward) => (
          <div key={ward.name} className={`${cardCls} p-5 flex flex-col justify-between`}>
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300">{ward.type}</span>
                <span className="font-mono text-xs font-bold">{ward.total} Bed(s)</span>
              </div>
              <h3 className="font-bold text-sm">{ward.name}</h3>
              <p className="text-xs text-slate-500 mt-1">{ward.floor}</p>
              <p className="text-xs mt-2">
                <span className="text-blue-600 font-semibold">{ward.occupied} occupied</span> •{" "}
                <span className="text-emerald-600 font-semibold">{ward.available} available</span>
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Nursing In-charge: <strong>{ward.headNurse}</strong>
              </p>
            </div>
            <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
              <Link href={`/wards/beds?ward=${encodeURIComponent(ward.name)}`} className="text-blue-600 font-semibold hover:underline">
                View Assigned Beds
              </Link>
              <Link href={`/wards/roster?ward=${encodeURIComponent(ward.name)}`} className="text-slate-500 hover:underline">
                Live Roster
              </Link>
            </div>
          </div>
        ))}
      </div>
    </DashboardShell>
  );
}
