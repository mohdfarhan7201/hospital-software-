"use client";

import { Building2, MapPin, CheckCircle2, ShieldCheck } from "lucide-react";
import { StatusBadge } from "@/components/common/StatusBadge";
import { MasterPage } from "../_ui";
import { BranchRecord, useBranchRecords } from "../_data";

export default function BranchesSettingsPage() {
  const [branches, setBranches] = useBranchRecords();
  const active = branches.filter((b) => b.status !== "Maintenance");

  return (
    <MasterPage<BranchRecord>
      title="Multi-Branch & Unit Configuration"
      description="Hospital campuses and satellite clinics"
      crumb="Branches"
      noun="Branch"
      rows={branches}
      setRows={setBranches}
      exportName="branches"
      searchFields={["name", "code", "city"]}
      label={(b) => b.name}
      toggle={["Active", "Maintenance"]}
      removeBlocked={(b) => (b.isMain ? "The main campus cannot be deleted" : null)}
      columns={[
        { header: "Code", key: "code", sortable: true },
        {
          header: "Facility",
          key: "name",
          sortable: true,
          render: (b) => (
            <div>
              <div className="font-bold">
                {b.name}
                {b.isMain && <span className="ml-2 px-2 rounded text-[10px] bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">HQ</span>}
              </div>
              <div className="text-xs text-[var(--muted-foreground)] flex items-center gap-1">
                <MapPin className="w-3 h-3" /> {b.address}
              </div>
            </div>
          ),
        },
        { header: "City", key: "city" },
        { header: "Helpdesk", key: "contact" },
        { header: "Beds", key: "bedCount", sortable: true },
        { header: "Status", key: "status", render: (b) => <StatusBadge status={b.status ?? "Active"} variant={b.status === "Maintenance" ? "warning" : "success"} /> },
      ]}
      fields={[
        { name: "code", label: "Branch Code", required: true, placeholder: "e.g. NAG-04" },
        { name: "bedCount", label: "Sanctioned Beds", type: "number", required: true },
        { name: "name", label: "Facility Name", required: true, full: true },
        { name: "city", label: "City / Area", required: true },
        { name: "contact", label: "Helpdesk Phone", type: "tel", required: true },
        { name: "address", label: "Address", required: true, full: true },
      ]}
      toForm={(b) => ({ code: b.code, bedCount: String(b.bedCount ?? 0), name: b.name, city: b.city, contact: b.contact, address: b.address })}
      fromForm={(v, id, existing, rows) => {
        const code = v.code.toUpperCase();
        if (rows.some((r) => r.id !== id && r.code === code)) return `Code ${code} is already used`;
        return { id, code, name: v.name, city: v.city, address: v.address, contact: v.contact, bedCount: Number(v.bedCount), isMain: existing?.isMain ?? false, status: existing?.status ?? "Active" };
      }}
      stats={[
        { title: "Facilities", value: String(branches.length), icon: Building2 },
        { title: "Active", value: String(active.length), icon: CheckCircle2 },
        { title: "Total Beds", value: String(branches.reduce((a, b) => a + (b.bedCount ?? 0), 0)), subtitle: "Across all facilities", icon: ShieldCheck },
        { title: "Cities", value: String(new Set(branches.map((b) => b.city.split(",")[0])).size), icon: MapPin },
      ]}
    />
  );
}
