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
import { InsuranceCompany, useCompanies } from "../_lib/data";

const CATEGORIES: InsuranceCompany["category"][] = ["Private Health Insurer", "Public Sector (GIPSA PSU)", "Standalone Health"];

export default function InsuranceCompaniesPage() {
  const [companies, setCompanies] = useCompanies();
  const [form, setForm] = useState<{ name: string; category: InsuranceCompany["category"]; tollFree: string; email: string } | null>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    const name = form.name.trim();
    if (!name || !form.tollFree.trim()) return void toast.error("Enter the name and helpline number.");
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) return void toast.error("Enter a valid email address.");
    if (companies.some((c) => c.name.toLowerCase() === name.toLowerCase())) return void toast.error("This insurer is already listed.");
    setCompanies((prev) => [
      { id: newId("ic"), name, category: form.category, tollFree: form.tollFree.trim(), email: form.email.trim(), cashlessNetworkStatus: "Empanelled Active" },
      ...prev,
    ]);
    setForm(null);
    toast.success(`${name} added.`);
  };

  const toggle = (c: InsuranceCompany) => {
    const status = c.cashlessNetworkStatus === "Empanelled Active" ? "Under Renewal" : "Empanelled Active";
    setCompanies((prev) => prev.map((x) => (x.id === c.id ? { ...x, cashlessNetworkStatus: status } : x)));
    toast.success(`${c.name}: ${status}.`);
  };

  const columns: Column<InsuranceCompany>[] = [
    { header: "Insurance Organization", accessorKey: "name", sortable: true, cell: (c) => <span className="font-bold text-slate-900 dark:text-slate-100">{c.name}</span> },
    { header: "Underwriter Category", accessorKey: "category" },
    {
      header: "Cashless Authorization Desk",
      cell: (c) => (
        <div>
          <a href={`tel:${c.tollFree.replace(/\s/g, "")}`} className="font-semibold hover:underline">
            {c.tollFree}
          </a>
          <p>
            <a href={`mailto:${c.email}`} className="text-[11px] text-slate-400 hover:underline">
              {c.email}
            </a>
          </p>
        </div>
      ),
    },
    {
      header: "Empanelment Status",
      accessorKey: "cashlessNetworkStatus",
      cell: (c) => <StatusBadge status={c.cashlessNetworkStatus} variant={c.cashlessNetworkStatus === "Empanelled Active" ? "success" : "warning"} />,
    },
    {
      header: "Action",
      cell: (c) => (
        <button onClick={() => toggle(c)} className={btnSecondary}>
          {c.cashlessNetworkStatus === "Empanelled Active" ? "Mark Under Renewal" : "Mark Active"}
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
          { label: "Empanelled Insurers" },
        ]}
        title="Empanelled Health Insurance Companies"
        description="Private underwriters, GIPSA public sector insurers and cashless agreements."
      >
        <button onClick={() => setForm({ name: "", category: CATEGORIES[0], tollFree: "", email: "" })} className={btnPrimary}>
          <Plus className="w-4 h-4" /> Add Insurer
        </button>
      </PageHeader>

      <DataTable data={companies} columns={columns} searchPlaceholder="Search insurance companies..." searchFields={["name", "category", "tollFree"]} exportFileName="nuvertos_insurers" />

      {form && (
        <Modal title="Add Insurance Company" onClose={() => setForm(null)}>
          <form onSubmit={submit} noValidate className="space-y-3">
            <Field label="Company Name">
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputCls} />
            </Field>
            <Field label="Category">
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as InsuranceCompany["category"] })} className={inputCls}>
                {CATEGORIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </Field>
            <Field label="Toll Free / Helpline">
              <input value={form.tollFree} onChange={(e) => setForm({ ...form, tollFree: e.target.value })} className={inputCls} />
            </Field>
            <Field label="Cashless Desk Email">
              <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={inputCls} />
            </Field>
            <ModalActions onCancel={() => setForm(null)} submitLabel="Add Insurer" />
          </form>
        </Modal>
      )}
    </DashboardShell>
  );
}
