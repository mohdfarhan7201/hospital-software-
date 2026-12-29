"use client";

import React, { useState } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable, Column } from "@/components/common/DataTable";
import { StatusBadge } from "@/components/common/StatusBadge";
import { newId } from "@/lib/store";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { btnPrimary, btnSecondary, Field, inputCls, Modal, ModalActions } from "../../billing/_lib/ui";
import { TPADesk, useTpas } from "../_lib/data";

const FIELDS = [
  ["name", "TPA Name"],
  ["code", "TPA Code"],
  ["portalUrl", "Portal Address"],
  ["contactNumber", "Helpline Number"],
  ["turnaround", "Avg Pre-Auth Turnaround (hours)"],
] as const;

export default function TPAManagementPage() {
  const [tpas, setTpas] = useTpas();
  const [form, setForm] = useState<Record<string, string> | null>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    if (FIELDS.some(([key]) => !form[key]?.trim())) return void toast.error("Fill in all fields.");
    const hours = Number(form.turnaround);
    if (!(hours > 0)) return void toast.error("Turnaround must be a number of hours above 0.");
    const code = form.code.trim().toUpperCase();
    if (tpas.some((t) => t.code === code)) return void toast.error("This TPA code already exists.");
    setTpas((prev) => [
      {
        id: newId("tpa"),
        name: form.name.trim(),
        code,
        portalUrl: form.portalUrl.trim(),
        contactNumber: form.contactNumber.trim(),
        avgTurnaround: `${hours} Hours`,
        status: "Active Connected",
      },
      ...prev,
    ]);
    setForm(null);
    toast.success("TPA added.");
  };

  const toggle = (t: TPADesk) => {
    const status = t.status === "Active Connected" ? "Portal Maintenance" : "Active Connected";
    setTpas((prev) => prev.map((x) => (x.id === t.id ? { ...x, status } : x)));
    toast.success(`${t.code}: ${status}.`);
  };

  const columns: Column<TPADesk>[] = [
    {
      header: "TPA Name",
      accessorKey: "name",
      sortable: true,
      cell: (t) => (
        <div>
          <p className="font-bold text-slate-900 dark:text-slate-100">{t.name}</p>
          <p className="font-mono text-[11px] text-blue-600">{t.code}</p>
        </div>
      ),
    },
    { header: "Portal Desk", accessorKey: "portalUrl", cell: (t) => <span className="font-mono text-xs">{t.portalUrl}</span> },
    { header: "Direct Helpline", accessorKey: "contactNumber" },
    { header: "Avg Pre-Auth TAT", accessorKey: "avgTurnaround", cell: (t) => <span className="font-bold text-emerald-600">{t.avgTurnaround}</span> },
    { header: "Status", accessorKey: "status", cell: (t) => <StatusBadge status={t.status} variant={t.status === "Active Connected" ? "success" : "warning"} /> },
    {
      header: "Action",
      cell: (t) => (
        <button onClick={() => toggle(t)} className={btnSecondary}>
          {t.status === "Active Connected" ? "Mark Maintenance" : "Mark Active"}
        </button>
      ),
    },
  ];

  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[
          { label: "NuvertOS", href: "/dashboard" },
          { label: "Insurance", href: "/insurance" },
          { label: "TPA Desks" },
        ]}
        title="Third Party Administrators (TPA) Management"
        description="TPA desks, portals, helplines and response times."
      >
        <button onClick={() => setForm({})} className={btnPrimary}>
          <Plus className="w-4 h-4" /> Add TPA
        </button>
      </PageHeader>

      <DataTable data={tpas} columns={columns} searchPlaceholder="Search TPAs..." searchFields={["name", "code", "portalUrl"]} exportFileName="nuvertos_tpas" />

      {form && (
        <Modal title="Add TPA" onClose={() => setForm(null)}>
          <form onSubmit={submit} noValidate className="space-y-3">
            {FIELDS.map(([key, label]) => (
              <Field key={key} label={label}>
                <input value={form[key] ?? ""} onChange={(e) => setForm({ ...form, [key]: e.target.value })} className={inputCls} />
              </Field>
            ))}
            <ModalActions onCancel={() => setForm(null)} submitLabel="Add TPA" />
          </form>
        </Modal>
      )}
    </DashboardShell>
  );
}
