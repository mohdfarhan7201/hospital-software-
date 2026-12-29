"use client";

import React, { useState } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable, Column } from "@/components/common/DataTable";
import { StatusBadge } from "@/components/common/StatusBadge";
import { newId, todayISO } from "@/lib/store";
import { Medicine } from "@/types";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Pencil, Plus } from "lucide-react";
import { toast } from "sonner";
import { btnPrimary, btnSecondary, Field, inputCls, Modal, ModalActions } from "../../billing/_lib/ui";
import { stockStatusOf, stockVariant, useStock } from "../_lib/data";

const CATEGORIES: Medicine["category"][] = ["Antibiotics", "Analgesics", "Cardiovascular", "Antidiabetic", "Respiratory", "Supplements"];
const FORMS: Medicine["dosageForm"][] = ["Tablet", "Capsule", "Syrup", "Injection", "Ointment"];
const TEXT_FIELDS = [
  ["name", "Brand Name"],
  ["genericName", "Generic Salt"],
  ["batchNumber", "Batch Number"],
  ["manufacturer", "Manufacturer"],
] as const;
const NUMBER_FIELDS = [
  ["purchasePrice", "Purchase Price (₹)"],
  ["sellingPrice", "Selling Price (₹)"],
  ["stockQty", "Stock Quantity"],
  ["reorderLevel", "Reorder Level"],
] as const;

type Form = Record<string, string>;

export default function MedicineMasterPage() {
  const { medicines, setMedicines } = useStock();
  const [form, setForm] = useState<Form | null>(null);

  const set = (key: string, value: string) => setForm((f) => ({ ...f, [key]: value }));

  const openAdd = () => setForm({ id: "", category: CATEGORIES[0], dosageForm: FORMS[0], reorderLevel: "50" });
  const openEdit = (m: Medicine) =>
    setForm(Object.fromEntries(Object.entries(m).map(([k, v]) => [k, String(v)])) as Form);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    for (const [key, label] of TEXT_FIELDS) if (!form[key]?.trim()) return void toast.error(`Enter the ${label.toLowerCase()}.`);
    const purchasePrice = Number(form.purchasePrice);
    const sellingPrice = Number(form.sellingPrice);
    const stockQty = Number(form.stockQty);
    const reorderLevel = Number(form.reorderLevel);
    if (!(purchasePrice > 0) || !(sellingPrice > 0)) return void toast.error("Prices must be greater than zero.");
    if (sellingPrice < purchasePrice) return void toast.error("Selling price cannot be below purchase price.");
    if (!Number.isInteger(stockQty) || stockQty < 0 || form.stockQty === "") return void toast.error("Stock quantity must be a whole number, 0 or more.");
    if (!Number.isInteger(reorderLevel) || reorderLevel < 0) return void toast.error("Reorder level must be a whole number, 0 or more.");
    if (!form.expiryDate) return void toast.error("Enter the expiry date.");
    if (!form.id && form.expiryDate <= todayISO()) return void toast.error("A new medicine must have a future expiry date.");
    const name = form.name.trim();
    const batchNumber = form.batchNumber.trim();
    if (medicines.some((m) => m.id !== form.id && m.name.toLowerCase() === name.toLowerCase() && m.batchNumber === batchNumber)) {
      return void toast.error("This medicine and batch already exists.");
    }
    const med: Medicine = {
      id: form.id || newId("med"),
      sku: form.sku || `MED-${name.slice(0, 3).toUpperCase()}-${101 + medicines.length}`,
      name,
      genericName: form.genericName.trim(),
      category: form.category as Medicine["category"],
      dosageForm: form.dosageForm as Medicine["dosageForm"],
      batchNumber,
      manufacturer: form.manufacturer.trim(),
      expiryDate: form.expiryDate,
      purchasePrice,
      sellingPrice,
      stockQty,
      reorderLevel,
      stockStatus: "In Stock",
    };
    med.stockStatus = stockStatusOf(med);
    setMedicines((prev) => (form.id ? prev.map((m) => (m.id === med.id ? med : m)) : [med, ...prev]));
    setForm(null);
    toast.success(form.id ? `${name} updated.` : `${name} registered in pharmacy inventory.`);
  };

  const columns: Column<Medicine>[] = [
    {
      header: "Medicine Formulation",
      accessorKey: "name",
      sortable: true,
      cell: (m) => (
        <div>
          <p className="font-bold text-slate-900 dark:text-slate-100">{m.name}</p>
          <p className="text-[11px] text-slate-500">{m.genericName}</p>
        </div>
      ),
    },
    {
      header: "SKU / Batch",
      cell: (m) => (
        <div>
          <span className="font-mono text-xs font-semibold text-blue-600 dark:text-blue-400">{m.sku}</span>
          <p className="text-[10px] text-slate-400 font-mono">B/N: {m.batchNumber}</p>
        </div>
      ),
    },
    { header: "Category", accessorKey: "category" },
    { header: "Form", accessorKey: "dosageForm" },
    { header: "MRP (₹)", accessorKey: "sellingPrice", sortable: true, cell: (m) => <span className="font-mono font-bold">{formatCurrency(m.sellingPrice)}</span> },
    { header: "Stock Qty", accessorKey: "stockQty", sortable: true, cell: (m) => <span className="font-mono font-bold text-sm">{m.stockQty}</span> },
    { header: "Expiry Date", accessorKey: "expiryDate", sortable: true, cell: (m) => formatDate(m.expiryDate) },
    { header: "Status", accessorKey: "stockStatus", cell: (m) => <StatusBadge status={m.stockStatus} variant={stockVariant(m.stockStatus)} /> },
    {
      header: "Action",
      cell: (m) => (
        <button onClick={() => openEdit(m)} className={btnSecondary}>
          <Pencil className="w-3.5 h-3.5" /> Edit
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
          { label: "Medicines Master" },
        ]}
        title="Pharmaceutical Master Formulary & Drug Directory"
        description="Drug formulations, batches, prices, stock and reorder thresholds."
      >
        <button onClick={openAdd} className={btnPrimary}>
          <Plus className="w-4 h-4" /> Add Formulation
        </button>
      </PageHeader>

      <DataTable
        data={medicines}
        columns={columns}
        searchPlaceholder="Search by brand, generic, SKU, batch, manufacturer..."
        searchFields={["name", "genericName", "sku", "batchNumber", "manufacturer"]}
        filters={[
          { key: "category", label: "Categories", options: CATEGORIES.map((c) => ({ label: c, value: c })) },
          { key: "stockStatus", label: "Stock Status", options: ["In Stock", "Low Stock", "Out of Stock", "Expired"].map((s) => ({ label: s, value: s })) },
        ]}
        exportFileName="nuvertos_pharmacy_master"
      />

      {form && (
        <Modal title={form.id ? "Edit Drug Formulation" : "Register New Drug Formulation"} onClose={() => setForm(null)}>
          <form onSubmit={submit} noValidate className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {TEXT_FIELDS.map(([key, label]) => (
                <Field key={key} label={label}>
                  <input value={form[key] ?? ""} onChange={(e) => set(key, e.target.value)} className={inputCls} />
                </Field>
              ))}
              <Field label="Category">
                <select value={form.category} onChange={(e) => set("category", e.target.value)} className={inputCls}>
                  {CATEGORIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </Field>
              <Field label="Dosage Form">
                <select value={form.dosageForm} onChange={(e) => set("dosageForm", e.target.value)} className={inputCls}>
                  {FORMS.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </Field>
              {NUMBER_FIELDS.map(([key, label]) => (
                <Field key={key} label={label}>
                  <input type="number" min={0} value={form[key] ?? ""} onChange={(e) => set(key, e.target.value)} className={inputCls} />
                </Field>
              ))}
              <Field label="Expiry Date">
                <input type="date" value={form.expiryDate ?? ""} onChange={(e) => set("expiryDate", e.target.value)} className={inputCls} />
              </Field>
            </div>
            <ModalActions onCancel={() => setForm(null)} submitLabel="Save Formulation" />
          </form>
        </Modal>
      )}
    </DashboardShell>
  );
}
