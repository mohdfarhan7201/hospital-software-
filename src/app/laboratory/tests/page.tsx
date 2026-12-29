"use client";

import React, { useState } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable, Column } from "@/components/common/DataTable";
import { useLabTests } from "@/lib/collections";
import { useAuth } from "@/contexts/AuthContext";
import { newId } from "@/lib/store";
import { LabTest } from "@/types";
import { formatCurrency } from "@/lib/utils";
import { FormModal, FormValues, btnPrimary } from "../../settings/_ui";

const CATEGORIES: LabTest["category"][] = ["Biochemistry", "Hematology", "Microbiology", "Pathology", "Serology"];
const SAMPLES: LabTest["sampleType"][] = ["Blood", "Serum", "Urine", "Swab", "Tissue"];

export default function LabTestDirectoryPage() {
  const [tests, setTests] = useLabTests();
  const { user } = useAuth();
  const [editing, setEditing] = useState<LabTest | "new" | null>(null);
  const canManage = ["Super Admin", "Hospital Admin", "Lab Technician"].includes(user.role);

  const save = (v: FormValues) => {
    const id = editing && editing !== "new" ? editing.id : newId("test");
    const code = v.code.toUpperCase();
    if (tests.some((t) => t.id !== id && t.code === code)) return `Code ${code} is already used`;
    if (tests.some((t) => t.id !== id && t.name.toLowerCase() === v.name.toLowerCase())) return "A test with this name already exists";
    const record: LabTest = {
      id,
      code,
      name: v.name,
      category: v.category as LabTest["category"],
      sampleType: v.sampleType as LabTest["sampleType"],
      price: Number(v.price),
      tatHours: Number(v.tatHours),
      normalRange: v.normalRange,
      units: v.units,
    };
    setTests((prev) => (editing === "new" ? [record, ...prev] : prev.map((t) => (t.id === id ? record : t))));
    toast.success(`${record.name} saved`);
  };

  const remove = (t: LabTest) => {
    if (!window.confirm(`Delete test "${t.name}" from the directory?`)) return;
    setTests((prev) => prev.filter((x) => x.id !== t.id));
    toast.success(`${t.name} deleted`);
  };

  const columns: Column<LabTest>[] = [
    { header: "Test Code", key: "code", sortable: true, render: (t) => <span className="font-mono font-bold text-xs text-blue-600">{t.code}</span> },
    { header: "Investigation", key: "name", sortable: true, render: (t) => <span className="font-bold">{t.name}</span> },
    { header: "Department", key: "category", sortable: true },
    { header: "Sample", key: "sampleType" },
    { header: "TAT", key: "tatHours", sortable: true, render: (t) => `${t.tatHours} Hours` },
    { header: "Reference Range", key: "normalRange", render: (t) => <span className="text-xs font-mono">{t.normalRange}</span> },
    { header: "Tariff (₹)", key: "price", sortable: true, render: (t) => <span className="font-mono font-bold">{formatCurrency(t.price)}</span> },
  ];
  if (canManage) {
    columns.push({
      header: "Actions",
      render: (t) => (
        <div className="flex gap-1">
          <button type="button" aria-label={`Edit ${t.name}`} onClick={() => setEditing(t)} className="p-1.5 rounded hover:bg-[var(--muted)] text-[var(--primary)]">
            <Pencil className="w-3.5 h-3.5" />
          </button>
          <button type="button" aria-label={`Delete ${t.name}`} onClick={() => remove(t)} className="p-1.5 rounded hover:bg-[var(--muted)] text-rose-600">
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    });
  }

  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[{ label: "NuvertOS", href: "/dashboard" }, { label: "Laboratory" }, { label: "Test Directory" }]}
        title="Pathology & Laboratory Test Directory"
        description="Investigations with reference ranges, specimen types and tariffs."
        actions={
          canManage ? (
            <button type="button" onClick={() => setEditing("new")} className={btnPrimary}>
              <Plus className="w-4 h-4" /> Add Test Master
            </button>
          ) : undefined
        }
      />

      <DataTable
        data={tests}
        columns={columns}
        searchPlaceholder="Search tests by name, code, category..."
        searchFields={["name", "code", "category", "sampleType"]}
        filters={[{ key: "category", label: "Departments", options: CATEGORIES.map((c) => ({ label: c, value: c })) }]}
        exportFileName="lab-test-directory"
      />

      {editing && (
        <FormModal
          title={editing === "new" ? "Add Lab Test" : "Edit Lab Test"}
          fields={[
            { name: "name", label: "Investigation Name", required: true, full: true },
            { name: "code", label: "Test Code", required: true },
            { name: "category", label: "Department", type: "select", options: CATEGORIES },
            { name: "sampleType", label: "Sample Type", type: "select", options: SAMPLES },
            { name: "tatHours", label: "Turn-Around (hours)", type: "number", required: true, min: 1 },
            { name: "price", label: "Tariff (₹)", type: "number", required: true },
            { name: "units", label: "Units", required: true },
            { name: "normalRange", label: "Reference Range", required: true, full: true },
          ]}
          initial={editing === "new" ? undefined : { ...editing, tatHours: String(editing.tatHours), price: String(editing.price) }}
          onSubmit={save}
          onClose={() => setEditing(null)}
        />
      )}
    </DashboardShell>
  );
}
