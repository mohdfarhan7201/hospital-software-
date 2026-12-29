"use client";

import React, { useState } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { usePatients } from "@/lib/collections";
import { newId, todayISO } from "@/lib/store";
import { BillingInvoice } from "@/types";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Trash2, CheckCircle, Search, Printer, Minus, Plus } from "lucide-react";
import { toast } from "sonner";
import { nextNumber, PayMode, useBilling } from "../../billing/_lib/data";
import { printDocument } from "../../billing/_lib/print";
import { btnSecondary, cardCls, Empty, Field, inputCls } from "../../billing/_lib/ui";
import { isExpired, PharmacySale, useSales, useStock } from "../_lib/data";

const IPD = "Add to Inpatient (IPD) Running Bill";
const MODES: Record<string, PayMode> = { "UPI (BharatQR / GPay)": "UPI", "Cash Counter": "Cash", "Credit / Debit Card": "Credit Card", [IPD]: "Cash" };

export default function PharmacySalesPOSPage() {
  const { medicines, changeStock } = useStock();
  const [patients] = usePatients();
  const { invoices, setInvoices } = useBilling();
  const [sales, setSales] = useSales();

  const [patientId, setPatientId] = useState("walk-in");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [paymentMode, setPaymentMode] = useState("UPI (BharatQR / GPay)");
  const [discountInput, setDiscountInput] = useState("0");
  const [search, setSearch] = useState("");

  const items = medicines.filter((m) => cart[m.id] !== undefined).map((m) => ({ med: m, qty: cart[m.id] }));
  const subtotal = items.reduce((a, i) => a + i.med.sellingPrice * i.qty, 0);
  const discountPercent = Math.min(100, Math.max(0, Number(discountInput) || 0));
  const discount = Math.round((subtotal * discountPercent) / 100);
  const total = subtotal - discount;

  const q = search.trim().toLowerCase();
  const catalog = medicines.filter((m) => `${m.name} ${m.genericName} ${m.batchNumber} ${m.sku}`.toLowerCase().includes(q));

  const setQty = (id: string, qty: number) => {
    const med = medicines.find((m) => m.id === id);
    if (!med) return;
    if (qty > med.stockQty) toast.error(`Only ${med.stockQty} units of ${med.name} in stock.`);
    setCart((c) => ({ ...c, [id]: Math.max(1, Math.min(med.stockQty, Math.floor(qty) || 1)) }));
  };

  const addToCart = (id: string) => {
    const med = medicines.find((m) => m.id === id);
    if (!med) return;
    if (med.stockQty <= 0) return void toast.error(`${med.name} is out of stock.`);
    if (isExpired(med)) return void toast.error(`${med.name} batch has expired and cannot be sold.`);
    setQty(id, (cart[id] ?? 0) + 1);
  };

  const remove = (id: string) =>
    setCart((c) => {
      const next = { ...c };
      delete next[id];
      return next;
    });

  const printSale = (s: PharmacySale) =>
    printDocument({
      title: `Pharmacy Bill ${s.billNumber}`,
      meta: [
        ["Date", formatDate(s.date)],
        ["Customer", s.patientName],
        ["Payment", s.mode],
      ],
      columns: ["Medicine", "Qty", "Price", "Amount"],
      rows: s.lines.map((l) => [l.name, l.qty, formatCurrency(l.price), formatCurrency(l.qty * l.price)]),
      totals: [
        ["Gross", formatCurrency(s.subtotal)],
        ["Concession", formatCurrency(s.discount)],
        ["Payable", formatCurrency(s.total)],
      ],
    });

  const completeSale = (e: React.FormEvent) => {
    e.preventDefault();
    if (!items.length) return void toast.error("The dispensing tray is empty.");
    const bad = items.find((i) => i.qty > i.med.stockQty || isExpired(i.med));
    if (bad) return void toast.error(`${bad.med.name} is not available in that quantity.`);
    const patient = patients.find((p) => p.id === patientId);
    const onAccount = paymentMode === IPD;
    if (onAccount && !patient) return void toast.error("Select an inpatient to add this to a running bill.");

    const billNumber = nextNumber(invoices.map((i) => i.billNumber), "INV");
    const invoice: BillingInvoice = {
      id: newId("inv"),
      billNumber,
      uhid: patient?.uhid ?? "WALK-IN",
      patientName: patient?.fullName ?? "Walk-In Customer",
      patientMobile: patient?.mobile ?? "-",
      billingDate: todayISO(),
      department: "Pharmacy",
      items: items.map((i) => ({
        description: i.med.name,
        category: "Pharmacy",
        quantity: i.qty,
        unitPrice: i.med.sellingPrice,
        taxPercent: 0,
        total: i.med.sellingPrice * i.qty,
      })),
      subtotal,
      tax: 0,
      discount,
      totalAmount: total,
      paidAmount: onAccount ? 0 : total,
      outstandingAmount: onAccount ? total : 0,
      paymentMethod: MODES[paymentMode],
      status: onAccount && total > 0 ? "Pending" : "Paid",
    };
    const sale: PharmacySale = {
      id: newId("sale"),
      billNumber,
      date: todayISO(),
      patientName: invoice.patientName,
      mode: onAccount ? "IPD Running Bill" : MODES[paymentMode],
      lines: items.map((i) => ({ name: i.med.name, qty: i.qty, price: i.med.sellingPrice })),
      subtotal,
      discount,
      total,
    };
    setInvoices((prev) => [invoice, ...prev]);
    setSales((prev) => [sale, ...prev]);
    changeStock(Object.fromEntries(items.map((i) => [i.med.id, -i.qty])));
    setCart({});
    setDiscountInput("0");
    setPatientId("walk-in");
    toast.success(`Dispensed. Bill ${billNumber}: ${formatCurrency(total)}.`);
    printSale(sale);
  };

  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[
          { label: "NuvertOS", href: "/dashboard" },
          { label: "Pharmacy", href: "/pharmacy" },
          { label: "Dispensing POS" },
        ]}
        title="Pharmacy Point-of-Sale (POS) & Drug Dispense"
        description="Counter drug dispensing, billing and slip printing."
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className={`${cardCls} lg:col-span-7 space-y-3`}>
          <h2 className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Search className="w-4 h-4 text-blue-600" />
            Medicine Catalog
          </h2>
          <input aria-label="Search medicines" placeholder="Search by brand, salt, batch or SKU..." value={search} onChange={(e) => setSearch(e.target.value)} className={inputCls} />
          {catalog.length === 0 && <Empty text="No medicine matches your search." />}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[500px] overflow-y-auto">
            {catalog.map((med) => {
              const blocked = med.stockQty <= 0 || isExpired(med);
              return (
                <button
                  type="button"
                  key={med.id}
                  disabled={blocked}
                  onClick={() => addToCart(med.id)}
                  className="text-left p-3 rounded-xl border border-slate-200 dark:border-slate-800 enabled:hover:border-blue-500 bg-slate-50/50 dark:bg-slate-800/40 transition-all space-y-1 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <span className="flex justify-between items-start gap-2">
                    <span className="font-bold text-slate-900 dark:text-slate-100">{med.name}</span>
                    <span className="font-mono font-bold text-blue-600">{formatCurrency(med.sellingPrice)}</span>
                  </span>
                  <span className="block text-[11px] text-slate-500">{med.genericName}</span>
                  <span className="flex justify-between text-[10px] text-slate-400 pt-1 font-mono">
                    <span>Batch: {med.batchNumber}</span>
                    <span className={blocked ? "text-rose-600" : med.stockQty > med.reorderLevel ? "text-emerald-600" : "text-amber-600"}>
                      {isExpired(med) && med.stockQty > 0 ? "Expired" : `${med.stockQty} in stock`}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className={`${cardCls} lg:col-span-5`}>
          <form onSubmit={completeSale} noValidate className="space-y-4">
            <Field label="Dispensing Patient">
              <select value={patientId} onChange={(e) => setPatientId(e.target.value)} className={inputCls}>
                <option value="walk-in">Direct Walk-In Retail Customer</option>
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.fullName} ({p.uhid})
                  </option>
                ))}
              </select>
            </Field>

            <div className="space-y-2 border-y border-slate-100 dark:border-slate-800 py-3 max-h-60 overflow-y-auto">
              {items.length === 0 ? (
                <p className="text-center text-slate-400 py-6">Dispensing tray is empty. Click a medicine to add it.</p>
              ) : (
                items.map(({ med, qty }) => (
                  <div key={med.id} className="flex items-center justify-between gap-2 p-2 rounded-lg bg-slate-50 dark:bg-slate-800/40">
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 dark:text-slate-100 truncate">{med.name}</p>
                      <p className="text-[10px] font-mono text-slate-400">@ {formatCurrency(med.sellingPrice)}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button type="button" aria-label="Decrease quantity" onClick={() => (qty > 1 ? setQty(med.id, qty - 1) : remove(med.id))} className="p-1 rounded border">
                        <Minus className="w-3 h-3" />
                      </button>
                      <input
                        type="number"
                        aria-label={`Quantity of ${med.name}`}
                        min={1}
                        max={med.stockQty}
                        value={qty}
                        onChange={(e) => setQty(med.id, Number(e.target.value))}
                        className="w-14 p-1 rounded border text-center font-mono bg-white dark:bg-slate-900"
                      />
                      <button type="button" aria-label="Increase quantity" onClick={() => setQty(med.id, qty + 1)} className="p-1 rounded border">
                        <Plus className="w-3 h-3" />
                      </button>
                      <span className="font-mono font-bold w-16 text-right">{formatCurrency(med.sellingPrice * qty)}</span>
                      <button type="button" aria-label={`Remove ${med.name}`} onClick={() => remove(med.id)} className="text-rose-500 hover:text-rose-700">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <Field label="Concession (%)">
              <input type="number" min={0} max={100} value={discountInput} onChange={(e) => setDiscountInput(e.target.value === "" ? "" : String(Math.min(100, Math.max(0, Number(e.target.value)))))} className={inputCls} />
            </Field>

            <div className="space-y-1.5 text-right">
              <div className="flex justify-between">
                <span className="text-slate-500">Gross Total:</span>
                <span className="font-mono">{formatCurrency(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Concession ({discountPercent}%):</span>
                <span className="font-mono text-emerald-600">-{formatCurrency(discount)}</span>
              </div>
              <div className="flex justify-between text-base font-bold text-slate-900 dark:text-slate-100 pt-1 border-t">
                <span>Payable:</span>
                <span className="font-mono text-blue-600">{formatCurrency(total)}</span>
              </div>
            </div>

            <Field label="Payment Mode">
              <select value={paymentMode} onChange={(e) => setPaymentMode(e.target.value)} className={inputCls}>
                {Object.keys(MODES).map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </Field>

            <button
              type="submit"
              disabled={items.length === 0}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold flex items-center justify-center gap-2 shadow-xs disabled:opacity-50"
            >
              <CheckCircle className="w-4 h-4" /> {paymentMode === IPD ? "Dispense & Add to Bill" : "Collect & Print Pharmacy Bill"}
            </button>
          </form>
        </div>
      </div>

      {sales.length > 0 && (
        <div className={`${cardCls} mt-6 space-y-2`}>
          <h2 className="font-bold text-sm text-slate-900 dark:text-slate-100">Recent Pharmacy Bills</h2>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {sales.slice(0, 10).map((s) => (
              <div key={s.id} className="py-2.5 flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold">
                    <span className="font-mono text-blue-600">{s.billNumber}</span> • {s.patientName}
                  </p>
                  <p className="text-slate-500">
                    {formatDate(s.date)} • {s.mode} • {s.lines.map((l) => `${l.name} x${l.qty}`).join(", ")}
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-mono font-bold">{formatCurrency(s.total)}</span>
                  <button onClick={() => printSale(s)} className={btnSecondary}>
                    <Printer className="w-3.5 h-3.5" /> Print
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
