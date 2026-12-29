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
import { Supplier, useSuppliers } from "../_lib/data";

const FIELDS = [
  ["name", "Supplier Name"],
  ["dlNumber", "Drug License No."],
  ["gstin", "GSTIN (15 characters)"],
  ["contactPerson", "Contact Person"],
  ["phone", "Phone"],
  ["email", "Email"],
  ["city", "City"],
] as const;

export default function SuppliersPage() {
  const [suppliers, setSuppliers] = useSuppliers();
  const [form, setForm] = useState<Record<string, string> | null>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    if (FIELDS.some(([key]) => !form[key]?.trim())) return void toast.error("Fill in all fields.");
    const gstin = form.gstin.trim().toUpperCase();
    if (!/^[0-9A-Z]{15}$/.test(gstin)) return void toast.error("GSTIN must be 15 letters or digits.");
    if (!/^\+?[\d\s-]{8,16}$/.test(form.phone.trim())) return void toast.error("Enter a valid phone number.");
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) return void toast.error("Enter a valid email address.");
    if (suppliers.some((s) => s.gstin === gstin)) return void toast.error("A supplier with this GSTIN already exists.");
    setSuppliers((prev) => [
      {
        id: newId("sup"),
        name: form.name.trim(),
        dlNumber: form.dlNumber.trim(),
        gstin,
        contactPerson: form.contactPerson.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        city: form.city.trim(),
        status: "Under Audit",
      },
      ...prev,
    ]);
    setForm(null);
    toast.success("Supplier added. Verify it once the licence is checked.");
  };

  const toggle = (s: Supplier) => {
    const status = s.status === "Active Verified" ? "Under Audit" : "Active Verified";
    setSuppliers((prev) => prev.map((x) => (x.id === s.id ? { ...x, status } : x)));
    toast.success(`${s.name}: ${status}.`);
  };

  const columns: Column<Supplier>[] = [
    {
      header: "Supplier Organization",
      accessorKey: "name",
      sortable: true,
      cell: (s) => (
        <div>
          <p className="font-bold text-slate-900 dark:text-slate-100">{s.name}</p>
          <p className="text-[11px] font-mono text-slate-400">Drug License: {s.dlNumber}</p>
        </div>
      ),
    },
    { header: "GSTIN", accessorKey: "gstin", cell: (s) => <span className="font-mono text-xs">{s.gstin}</span> },
    {
      header: "Key Contact",
      accessorKey: "contactPerson",
      cell: (s) => (
        <div>
          <p className="font-semibold">{s.contactPerson}</p>
          <p>
            <a href={`tel:${s.phone.replace(/\s/g, "")}`} className="text-[11px] text-slate-500 hover:underline">
              {s.phone}
            </a>
          </p>
          <p>
            <a href={`mailto:${s.email}`} className="text-[11px] text-slate-500 hover:underline">
              {s.email}
            </a>
          </p>
        </div>
      ),
    },
    { header: "Location", accessorKey: "city" },
    { header: "Status", accessorKey: "status", cell: (s) => <StatusBadge status={s.status} variant={s.status === "Active Verified" ? "success" : "warning"} /> },
    {
      header: "Action",
      cell: (s) => (
        <button onClick={() => toggle(s)} className={btnSecondary}>
          {s.status === "Active Verified" ? "Put Under Audit" : "Mark Verified"}
        </button>
      ),
    },
  ];

  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[
          { label: "NuvertOS", href: "/dashboard" },
          { label: "Pharmacy", href: "/pharmacy" },
          { label: "Suppliers" },
        ]}
        title="Approved Pharmaceutical Suppliers & Distributors"
        description="Drug wholesale licences, GST details and contact desks."
      >
        <button onClick={() => setForm({})} className={btnPrimary}>
          <Plus className="w-4 h-4" /> Add Supplier
        </button>
      </PageHeader>

      <DataTable data={suppliers} columns={columns} searchPlaceholder="Search by name, DL number, contact..." searchFields={["name", "dlNumber", "contactPerson", "gstin"]} exportFileName="nuvertos_suppliers" />

      {form && (
        <Modal title="Add Supplier" onClose={() => setForm(null)}>
          <form onSubmit={submit} noValidate className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {FIELDS.map(([key, label]) => (
                <Field key={key} label={label}>
                  <input value={form[key] ?? ""} onChange={(e) => setForm({ ...form, [key]: e.target.value })} className={inputCls} />
                </Field>
              ))}
            </div>
            <ModalActions onCancel={() => setForm(null)} submitLabel="Add Supplier" />
          </form>
        </Modal>
      )}
    </DashboardShell>
  );
}
