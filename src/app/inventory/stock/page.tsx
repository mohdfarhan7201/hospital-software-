"use client";

import React, { useState } from "react";
import Link from "next/link";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable, Column } from "@/components/common/DataTable";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Medicine } from "@/types";
import { AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { btnSecondary, Field, inputCls, Modal, ModalActions } from "../../billing/_lib/ui";
import { stockVariant, useStock } from "../../pharmacy/_lib/data";

const RACKS: Record<Medicine["category"], string> = {
  Antibiotics: "Rack A-01",
  Analgesics: "Rack A-02",
  Cardiovascular: "Rack B-01",
  Antidiabetic: "Rack B-02",
  Respiratory: "Rack C-01",
  Supplements: "Rack C-02",
};

export default function StockManagementPage() {
  const { medicines, changeStock } = useStock();
  const [adjustId, setAdjustId] = useState<string | null>(null);
  const [counted, setCounted] = useState("");
  const [reason, setReason] = useState("");
  const adjusting = medicines.find((m) => m.id === adjustId);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjusting) return;
    const value = Number(counted);
    if (counted === "" || !Number.isInteger(value) || value < 0) return void toast.error("Counted quantity must be a whole number, 0 or more.");
    if (value !== adjusting.stockQty && !reason.trim()) return void toast.error("Enter a reason for the adjustment.");
    changeStock({ [adjusting.id]: value - adjusting.stockQty });
    setAdjustId(null);
    toast.success(`${adjusting.name} stock set to ${value}.`);
  };

  const columns: Column<Medicine>[] = [
    {
      header: "Formulation",
      accessorKey: "name",
      sortable: true,
      cell: (m) => (
        <div>
          <p className="font-bold">{m.name}</p>
          <p className="text-[11px] text-slate-400 font-mono">{m.sku}</p>
        </div>
      ),
    },
    { header: "Active Batch", accessorKey: "batchNumber", cell: (m) => <span className="font-mono text-xs">{m.batchNumber}</span> },
    { header: "Shelf Location", cell: (m) => <span className="text-xs font-mono">{RACKS[m.category]}</span> },
    { header: "Current Stock", accessorKey: "stockQty", sortable: true, cell: (m) => <span className="font-mono font-bold text-sm">{m.stockQty} Units</span> },
    { header: "Safety Buffer", accessorKey: "reorderLevel", cell: (m) => <span className="font-mono text-xs">{m.reorderLevel} Units</span> },
    { header: "Status", accessorKey: "stockStatus", cell: (m) => <StatusBadge status={m.stockStatus} variant={stockVariant(m.stockStatus)} /> },
    {
      header: "Action",
      cell: (m) => (
        <button
          onClick={() => {
            setAdjustId(m.id);
            setCounted(String(m.stockQty));
            setReason("");
          }}
          className={btnSecondary}
        >
          Adjust Stock
        </button>
      ),
    },
  ];

  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[
          { label: "NuvertOS", href: "/dashboard" },
          { label: "Pharmacy & Inventory", href: "/pharmacy" },
          { label: "Stock Management" },
        ]}
        title="Hospital Central Warehouse & Stock Inventory"
        description="Batch stock, shelf locations and reorder thresholds."
      >
        <Link href="/pharmacy/purchases" className={btnSecondary}>
          Reorder Stock
        </Link>
        <Link href="/inventory/expiry" className={btnSecondary}>
          <AlertTriangle className="w-3.5 h-3.5 text-amber-500" /> Expiry Tracker
        </Link>
      </PageHeader>

      <DataTable
        data={medicines}
        columns={columns}
        searchPlaceholder="Search inventory by medicine, batch, SKU..."
        searchFields={["name", "sku", "batchNumber"]}
        filters={[{ key: "stockStatus", label: "Stock Status", options: ["In Stock", "Low Stock", "Out of Stock", "Expired"].map((s) => ({ label: s, value: s })) }]}
        exportFileName="nuvertos_stock"
      />

      {adjusting && (
        <Modal title={`Adjust Stock - ${adjusting.name}`} onClose={() => setAdjustId(null)}>
          <form onSubmit={submit} noValidate className="space-y-3">
            <p className="text-slate-500">System quantity: {adjusting.stockQty} units</p>
            <Field label="Physically Counted Quantity">
              <input type="number" min={0} value={counted} onChange={(e) => setCounted(e.target.value)} className={inputCls} />
            </Field>
            <Field label="Reason">
              <input value={reason} onChange={(e) => setReason(e.target.value)} className={inputCls} />
            </Field>
            <ModalActions onCancel={() => setAdjustId(null)} submitLabel="Save Count" />
          </form>
        </Modal>
      )}
    </DashboardShell>
  );
}
