"use client";

import React, { useState } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable, Column } from "@/components/common/DataTable";
import { StatusBadge } from "@/components/common/StatusBadge";
import { newId, todayISO } from "@/lib/store";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Plus, Printer, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { printDocument } from "../../billing/_lib/print";
import { btnDanger, btnPrimary, btnSecondary, btnSuccess, Field, inputCls, Modal, ModalActions } from "../../billing/_lib/ui";
import { poTotal, PurchaseOrder, stockStatusOf, usePurchases, useStock, useSuppliers } from "../_lib/data";

interface DraftLine {
  key: string;
  medicineId: string;
  qty: string;
  price: string;
}

interface Row {
  id: string;
  poNumber: string;
  supplier: string;
  orderDate: string;
  deliveryDate: string;
  items: string;
  totalAmount: number;
  status: PurchaseOrder["status"];
}

export default function PurchasesManagementPage() {
  const [purchases, setPurchases] = usePurchases();
  const [suppliers] = useSuppliers();
  const { medicines, setMedicines } = useStock();

  const [supplier, setSupplier] = useState("");
  const [deliveryDate, setDeliveryDate] = useState("");
  const [lines, setLines] = useState<DraftLine[] | null>(null);
  const [receiveId, setReceiveId] = useState<string | null>(null);
  const [batches, setBatches] = useState<Record<string, { batch: string; expiry: string }>>({});
  const receiving = purchases.find((p) => p.id === receiveId);

  const blankLine = (): DraftLine => ({
    key: newId("ln"),
    medicineId: medicines[0]?.id ?? "",
    qty: "",
    price: String(medicines[0]?.purchasePrice ?? ""),
  });
  const patchLine = (key: string, patch: Partial<DraftLine>) =>
    setLines((prev) => prev && prev.map((l) => (l.key === key ? { ...l, ...patch } : l)));

  const openNew = () => {
    setSupplier(suppliers[0]?.name ?? "");
    setDeliveryDate("");
    setLines([blankLine()]);
  };

  const createOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!lines) return;
    if (!supplier) return void toast.error("Select a supplier.");
    if (!deliveryDate || deliveryDate < todayISO()) return void toast.error("Expected delivery date cannot be in the past.");
    if (!lines.length) return void toast.error("Add at least one item.");
    if (lines.some((l) => !Number.isInteger(Number(l.qty)) || Number(l.qty) < 1 || !(Number(l.price) > 0))) {
      return void toast.error("Each item needs a whole quantity and a price above zero.");
    }
    const next = purchases.reduce((m, p) => Math.max(m, Number(p.poNumber.split("-").pop())), 0) + 1;
    const poNumber = `PO-2026-${String(next).padStart(4, "0")}`;
    setPurchases((prev) => [
      {
        id: newId("po"),
        poNumber,
        supplier,
        orderDate: todayISO(),
        deliveryDate,
        lines: lines.map((l) => ({
          medicineId: l.medicineId,
          name: medicines.find((m) => m.id === l.medicineId)?.name ?? "Medicine",
          qty: Number(l.qty),
          price: Number(l.price),
        })),
        status: "Pending Approval",
      },
      ...prev,
    ]);
    setLines(null);
    toast.success(`${poNumber} created and sent for approval.`);
  };

  const setStatus = (id: string, status: PurchaseOrder["status"]) =>
    setPurchases((prev) => prev.map((p) => (p.id === id ? { ...p, status } : p)));

  const openReceive = (po: PurchaseOrder) => {
    setBatches(
      Object.fromEntries(
        po.lines.map((l) => {
          const m = medicines.find((x) => x.id === l.medicineId);
          return [l.medicineId, { batch: m?.batchNumber ?? "", expiry: m && m.expiryDate > todayISO() ? m.expiryDate : "" }];
        })
      )
    );
    setReceiveId(po.id);
  };

  const receive = (e: React.FormEvent) => {
    e.preventDefault();
    if (!receiving) return;
    for (const l of receiving.lines) {
      const info = batches[l.medicineId];
      const med = medicines.find((m) => m.id === l.medicineId);
      if (!info?.batch.trim() || !info.expiry || info.expiry <= todayISO()) {
        return void toast.error(`Enter batch number and a future expiry date for ${l.name}.`);
      }
      if (med && med.stockQty > 0 && med.expiryDate < todayISO()) {
        return void toast.error(`Return the expired stock of ${med.name} (Expiry Tracking) before receiving new stock.`);
      }
    }
    setMedicines((prev) =>
      prev.map((m) => {
        const received = receiving.lines.filter((l) => l.medicineId === m.id).reduce((a, l) => a + l.qty, 0);
        if (!received) return m;
        const info = batches[m.id];
        // With stock still on the shelf, keep the earlier expiry (first expiry, first out).
        const keepOld = m.stockQty > 0 && m.expiryDate < info.expiry;
        const next = {
          ...m,
          stockQty: m.stockQty + received,
          batchNumber: keepOld ? m.batchNumber : info.batch.trim(),
          expiryDate: keepOld ? m.expiryDate : info.expiry,
        };
        return { ...next, stockStatus: stockStatusOf(next) };
      })
    );
    setStatus(receiving.id, "Received & Stocked");
    setReceiveId(null);
    toast.success(`${receiving.poNumber} received and added to stock.`);
  };

  const print = (po: PurchaseOrder) =>
    printDocument({
      title: `Purchase Order ${po.poNumber}`,
      meta: [
        ["Supplier", po.supplier],
        ["Order Date", formatDate(po.orderDate)],
        ["Expected Delivery", formatDate(po.deliveryDate)],
        ["Status", po.status],
      ],
      columns: ["Medicine", "Qty", "Rate", "Amount"],
      rows: po.lines.map((l) => [l.name, l.qty, formatCurrency(l.price), formatCurrency(l.qty * l.price)]),
      totals: [["Total", formatCurrency(poTotal(po))]],
    });

  const rows: Row[] = purchases.map((p) => ({
    id: p.id,
    poNumber: p.poNumber,
    supplier: p.supplier,
    orderDate: p.orderDate,
    deliveryDate: p.deliveryDate,
    items: p.lines.map((l) => `${l.name} x${l.qty}`).join(", "),
    totalAmount: poTotal(p),
    status: p.status,
  }));

  const columns: Column<Row>[] = [
    { header: "PO Number", accessorKey: "poNumber", sortable: true, cell: (p) => <span className="font-mono font-bold text-xs text-blue-600">{p.poNumber}</span> },
    { header: "Pharmaceutical Supplier", accessorKey: "supplier", cell: (p) => <span className="font-semibold text-slate-900 dark:text-slate-100">{p.supplier}</span> },
    { header: "Order Date", accessorKey: "orderDate", sortable: true, cell: (p) => formatDate(p.orderDate) },
    { header: "Delivery Date", accessorKey: "deliveryDate", cell: (p) => formatDate(p.deliveryDate) },
    { header: "Items", accessorKey: "items" },
    { header: "Total Value", accessorKey: "totalAmount", sortable: true, cell: (p) => <span className="font-mono font-bold">{formatCurrency(p.totalAmount)}</span> },
    {
      header: "Status",
      accessorKey: "status",
      cell: (p) => (
        <StatusBadge
          status={p.status}
          variant={p.status === "Received & Stocked" ? "success" : p.status === "Cancelled" ? "danger" : p.status === "In Transit" ? "info" : "warning"}
        />
      ),
    },
    {
      header: "Action",
      cell: (p) => {
        const po = purchases.find((x) => x.id === p.id)!;
        return (
          <div className="flex items-center gap-2">
            {po.status === "Pending Approval" && (
              <>
                <button
                  onClick={() => {
                    setStatus(po.id, "In Transit");
                    toast.success(`${po.poNumber} approved.`);
                  }}
                  className={btnSuccess}
                >
                  Approve
                </button>
                <button
                  onClick={() => {
                    setStatus(po.id, "Cancelled");
                    toast.info(`${po.poNumber} cancelled.`);
                  }}
                  className={btnDanger}
                >
                  Cancel
                </button>
              </>
            )}
            {po.status === "In Transit" && (
              <button onClick={() => openReceive(po)} className={btnSuccess}>
                Receive Stock
              </button>
            )}
            <button onClick={() => print(po)} className={btnSecondary} aria-label={`Print ${po.poNumber}`}>
              <Printer className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      },
    },
  ];

  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[
          { label: "NuvertOS", href: "/dashboard" },
          { label: "Pharmacy", href: "/pharmacy" },
          { label: "Purchase Orders" },
        ]}
        title="Drug Procurement & Goods Receipt Notes (GRN)"
        description="Create purchase orders, approve them and receive stock into the pharmacy."
      >
        <button onClick={openNew} className={btnPrimary}>
          <Plus className="w-4 h-4" /> Create Purchase Order
        </button>
      </PageHeader>

      <DataTable
        data={rows}
        columns={columns}
        searchPlaceholder="Search by PO, supplier or medicine..."
        searchFields={["poNumber", "supplier", "items"]}
        filters={[{ key: "status", label: "Status", options: ["Pending Approval", "In Transit", "Received & Stocked", "Cancelled"].map((s) => ({ label: s, value: s })) }]}
        exportFileName="nuvertos_purchase_orders"
      />

      {lines && (
        <Modal title="Create Purchase Order" wide onClose={() => setLines(null)}>
          <form onSubmit={createOrder} noValidate className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label="Supplier">
                <select value={supplier} onChange={(e) => setSupplier(e.target.value)} className={inputCls}>
                  {suppliers.map((s) => (
                    <option key={s.id}>{s.name}</option>
                  ))}
                </select>
              </Field>
              <Field label="Expected Delivery">
                <input type="date" min={todayISO()} value={deliveryDate} onChange={(e) => setDeliveryDate(e.target.value)} className={inputCls} />
              </Field>
            </div>
            {lines.map((l) => (
              <div key={l.key} className="grid grid-cols-6 gap-2 items-end">
                <Field label="Medicine" className="col-span-6 sm:col-span-3">
                  <select
                    value={l.medicineId}
                    onChange={(e) => patchLine(l.key, { medicineId: e.target.value, price: String(medicines.find((m) => m.id === e.target.value)?.purchasePrice ?? "") })}
                    className={inputCls}
                  >
                    {medicines.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} (stock {m.stockQty})
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Qty" className="col-span-2 sm:col-span-1">
                  <input type="number" min={1} value={l.qty} onChange={(e) => patchLine(l.key, { qty: e.target.value })} className={inputCls} />
                </Field>
                <Field label="Rate ₹" className="col-span-3 sm:col-span-1">
                  <input type="number" min={0} value={l.price} onChange={(e) => patchLine(l.key, { price: e.target.value })} className={inputCls} />
                </Field>
                <button type="button" aria-label="Remove item" onClick={() => setLines(lines.filter((x) => x.key !== l.key))} className="col-span-1 flex justify-center pb-3 text-rose-500">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
            <button type="button" onClick={() => setLines([...lines, blankLine()])} className={btnSecondary}>
              + Add Item
            </button>
            <p className="text-right font-bold">Order Total: {formatCurrency(lines.reduce((a, l) => a + (Number(l.qty) || 0) * (Number(l.price) || 0), 0))}</p>
            <ModalActions onCancel={() => setLines(null)} submitLabel="Create Order" />
          </form>
        </Modal>
      )}

      {receiving && (
        <Modal title={`Receive ${receiving.poNumber}`} onClose={() => setReceiveId(null)}>
          <form onSubmit={receive} noValidate className="space-y-3">
            {receiving.lines.map((l, i) => (
              <div key={`${l.medicineId}-${i}`} className="space-y-2">
                <p className="font-bold">
                  {l.name} - {l.qty} units
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <Field label="Batch Number">
                    <input
                      value={batches[l.medicineId]?.batch ?? ""}
                      onChange={(e) => setBatches((b) => ({ ...b, [l.medicineId]: { ...b[l.medicineId], batch: e.target.value } }))}
                      className={inputCls}
                    />
                  </Field>
                  <Field label="Expiry Date">
                    <input
                      type="date"
                      min={todayISO()}
                      value={batches[l.medicineId]?.expiry ?? ""}
                      onChange={(e) => setBatches((b) => ({ ...b, [l.medicineId]: { ...b[l.medicineId], expiry: e.target.value } }))}
                      className={inputCls}
                    />
                  </Field>
                </div>
              </div>
            ))}
            <ModalActions onCancel={() => setReceiveId(null)} submitLabel="Confirm Receipt" />
          </form>
        </Modal>
      )}
    </DashboardShell>
  );
}
