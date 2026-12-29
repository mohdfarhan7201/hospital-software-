"use client";

import React, { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable, Column } from "@/components/common/DataTable";
import { StatusBadge } from "@/components/common/StatusBadge";
import { todayISO } from "@/lib/store";
import { formatDate } from "@/lib/utils";
import { FormModal, btnPrimary } from "../../settings/_ui";
import { BloodBag, COMPONENTS, ComponentKey, GROUPS, isExpired, makeBag, nextBagSeq, useBloodBags } from "../_data";

type Row = BloodBag & { componentName: string; state: "In Stock" | "Expired" };

const COMPONENT_KEYS = Object.keys(COMPONENTS) as ComponentKey[];

export default function BloodInventoryPage() {
  const [bags, setBags] = useBloodBags();
  const [adding, setAdding] = useState(false);
  const rows: Row[] = bags.map((b) => ({ ...b, componentName: COMPONENTS[b.component].name, state: isExpired(b) ? "Expired" : "In Stock" }));

  const discard = (row: Row) => {
    if (!window.confirm(`Discard bag ${row.bagNumber}? It will be removed from stock.`)) return;
    setBags((prev) => prev.filter((b) => b.id !== row.id));
    toast.success(`Bag ${row.bagNumber} discarded`);
  };

  const columns: Column<Row>[] = [
    { header: "Bag No.", key: "bagNumber", sortable: true, render: (b) => <span className="font-mono font-bold text-xs text-rose-600">{b.bagNumber}</span> },
    { header: "Group", key: "bloodGroup", sortable: true, render: (b) => <span className="font-mono font-bold">{b.bloodGroup}</span> },
    { header: "Component", key: "componentName" },
    { header: "Volume", render: (b) => `${COMPONENTS[b.component].volume} mL` },
    { header: "Collected", key: "collectionDate", sortable: true, render: (b) => formatDate(b.collectionDate) },
    { header: "Expiry", key: "expiryDate", sortable: true, render: (b) => formatDate(b.expiryDate) },
    { header: "Storage", render: (b) => <span className="text-[11px] text-slate-500">{COMPONENTS[b.component].storage}</span> },
    { header: "State", key: "state", render: (b) => <StatusBadge status={b.state} variant={b.state === "Expired" ? "danger" : "success"} /> },
    {
      header: "Actions",
      render: (b) => (
        <button type="button" aria-label={`Discard ${b.bagNumber}`} title="Discard unit" onClick={() => discard(b)} className="p-1.5 rounded hover:bg-[var(--muted)] text-rose-600">
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      ),
    },
  ];

  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[{ label: "NuvertOS", href: "/dashboard" }, { label: "Blood Bank", href: "/blood-bank" }, { label: "Blood Inventory" }]}
        title="Component Blood Inventory"
        description="Every screened blood bag with its expiry date and storage location."
        actions={
          <button type="button" onClick={() => setAdding(true)} className={btnPrimary}>
            <Plus className="w-4 h-4" /> Add Blood Unit
          </button>
        }
      />

      <DataTable
        data={rows}
        columns={columns}
        searchPlaceholder="Search by bag number, group or component..."
        searchFields={["bagNumber", "bloodGroup", "componentName"]}
        filters={[
          { key: "bloodGroup", label: "Groups", options: GROUPS.map((g) => ({ label: g, value: g })) },
          { key: "component", label: "Components", options: COMPONENT_KEYS.map((k) => ({ label: COMPONENTS[k].name, value: k })) },
        ]}
        exportFileName="blood-inventory"
        pageSize={10}
      />

      {adding && (
        <FormModal
          title="Add Blood Unit"
          subtitle="Only units that have passed HIV / HCV / HBsAg screening"
          fields={[
            { name: "bloodGroup", label: "Blood Group", type: "select", options: GROUPS },
            { name: "component", label: "Component", type: "select", options: COMPONENT_KEYS },
            { name: "collectionDate", label: "Collection Date", type: "date", required: true },
            { name: "units", label: "Number of Units", type: "number", required: true, min: 1, max: 20 },
          ]}
          initial={{ collectionDate: todayISO(), units: "1" }}
          onSubmit={(v) => {
            if (v.collectionDate > todayISO()) return "Collection date cannot be in the future";
            const units = Math.floor(Number(v.units));
            setBags((prev) => {
              const start = nextBagSeq(prev);
              const added = Array.from({ length: units }, (_, i) => makeBag(start + i, v.bloodGroup, v.component as ComponentKey, v.collectionDate));
              return [...added, ...prev];
            });
            toast.success(`${units} unit(s) added to stock`);
          }}
          onClose={() => setAdding(false)}
        />
      )}
    </DashboardShell>
  );
}
