"use client";

import { useMedicines } from "@/lib/collections";
import { todayISO, useStore } from "@/lib/store";
import { Medicine } from "@/types";

export const isExpired = (m: Medicine) => m.expiryDate < todayISO();

export const daysLeft = (expiryDate: string) =>
  Math.round((Date.parse(expiryDate) - Date.parse(todayISO())) / 86_400_000);

export function stockStatusOf(m: Medicine): Medicine["stockStatus"] {
  if (m.stockQty <= 0) return "Out of Stock";
  if (isExpired(m)) return "Expired";
  return m.stockQty <= m.reorderLevel ? "Low Stock" : "In Stock";
}

export function stockVariant(status: Medicine["stockStatus"]) {
  if (status === "In Stock") return "success" as const;
  if (status === "Low Stock") return "warning" as const;
  return "danger" as const;
}

/** Shared medicine stock, with the status always matching quantity and expiry. */
export function useStock() {
  const [stored, setMedicines] = useMedicines();
  const medicines = stored.map((m) => ({ ...m, stockStatus: stockStatusOf(m) }));

  /** Adds (or with a negative number removes) units per medicine id. */
  const changeStock = (deltas: Record<string, number>) =>
    setMedicines((prev) =>
      prev.map((m) => {
        if (!deltas[m.id]) return m;
        const next = { ...m, stockQty: Math.max(0, m.stockQty + deltas[m.id]) };
        return { ...next, stockStatus: stockStatusOf(next) };
      })
    );

  return { medicines, setMedicines, changeStock };
}

/* ---------- suppliers ---------- */

export interface Supplier {
  id: string;
  name: string;
  dlNumber: string;
  gstin: string;
  contactPerson: string;
  phone: string;
  email: string;
  city: string;
  status: "Active Verified" | "Under Audit";
}

const seedSuppliers: Supplier[] = [
  { id: "sup-1", name: "GlaxoSmithKline Pharmaceuticals India Ltd", dlNumber: "DL-MH-20B-9812", gstin: "27AAACG1234F1Z8", contactPerson: "Rajeev Nambiar", phone: "+91 22 2495 9000", email: "india.orders@gsk.com", city: "Mumbai", status: "Active Verified" },
  { id: "sup-2", name: "Sun Pharmaceutical Industries Ltd", dlNumber: "DL-MH-21B-4412", gstin: "27AAACS8912P1ZA", contactPerson: "Amitesh Shah", phone: "+91 22 4324 4324", email: "supply.chain@sunpharma.com", city: "Mumbai", status: "Active Verified" },
  { id: "sup-3", name: "Glenmark Pharmaceuticals", dlNumber: "DL-MH-20B-1102", gstin: "27AAACG9912K1Z3", contactPerson: "Kavita Rane", phone: "+91 22 4018 9999", email: "hospital.supplies@glenmark.com", city: "Mumbai", status: "Active Verified" },
];

export const useSuppliers = () => useStore("pharmacy:suppliers", seedSuppliers);

/* ---------- purchase orders ---------- */

export interface PurchaseLine {
  medicineId: string;
  name: string;
  qty: number;
  price: number;
}

export interface PurchaseOrder {
  id: string;
  poNumber: string;
  supplier: string;
  orderDate: string;
  deliveryDate: string;
  lines: PurchaseLine[];
  status: "Pending Approval" | "In Transit" | "Received & Stocked" | "Cancelled";
}

export const poTotal = (p: PurchaseOrder) => p.lines.reduce((a, l) => a + l.qty * l.price, 0);

const seedPurchases: PurchaseOrder[] = [
  {
    id: "po-2",
    poNumber: "PO-2026-0892",
    supplier: "Sun Pharmaceutical Industries Ltd",
    orderDate: "2026-11-14",
    deliveryDate: "2026-11-18",
    lines: [{ medicineId: "med-4", name: "Pantocid 40 IV", qty: 500, price: 42 }],
    status: "In Transit",
  },
  {
    id: "po-1",
    poNumber: "PO-2026-0891",
    supplier: "GlaxoSmithKline Pharmaceuticals India Ltd",
    orderDate: "2026-11-10",
    deliveryDate: "2026-11-15",
    lines: [{ medicineId: "med-1", name: "Augmentin 625 Duo", qty: 400, price: 145 }],
    status: "Received & Stocked",
  },
];

export const usePurchases = () => useStore("pharmacy:purchases", seedPurchases);

/* ---------- counter sales ---------- */

export interface PharmacySale {
  id: string;
  billNumber: string;
  date: string;
  patientName: string;
  mode: string;
  lines: { name: string; qty: number; price: number }[];
  subtotal: number;
  discount: number;
  total: number;
}

const noSales: PharmacySale[] = [];

export const useSales = () => useStore("pharmacy:sales", noSales);
