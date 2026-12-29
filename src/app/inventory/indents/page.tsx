"use client";

import React, { useState } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { useAuth } from "@/contexts/AuthContext";
import { canAccess } from "@/config/navigation";
import { newId, todayISO, useStore } from "@/lib/store";
import { formatDate } from "@/lib/utils";
import { Plus, CheckCircle2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { btnPrimary, btnSecondary, btnSuccess, cardCls, Field, inputCls, Modal, ModalActions } from "../../billing/_lib/ui";
import { isExpired, useStock } from "../../pharmacy/_lib/data";

interface IndentLine {
  /** Set when the item is in the medicine master, so issuing it reduces stock. */
  medicineId?: string;
  name: string;
  qty: number;
}

interface WardIndent {
  id: string;
  indentNumber: string;
  department: string;
  requestedBy: string;
  date: string;
  lines: IndentLine[];
  urgency: "Emergency STAT" | "Routine Ward Refill";
  status: "Dispensed & Dispatched" | "Pending Pharmacy Issue";
}

const DEPARTMENTS = ["Coronary ICU (CCU)", "Medical ICU", "Operation Theatre Suite 02", "Emergency", "Male Medical Ward", "Female Medical Ward", "Maternity Ward"];

const seedIndents: WardIndent[] = [
  {
    id: "ind-1",
    indentNumber: "IND-CCU-2026-081",
    department: "Coronary ICU (CCU)",
    requestedBy: "Sr. Marykutty Thomas",
    date: "2026-11-17",
    lines: [
      { name: "Noradrenaline Infusion (Vial)", qty: 10 },
      { name: "Heparin 25000 IU (Vial)", qty: 4 },
      { medicineId: "med-4", name: "Pantocid 40 IV", qty: 20 },
    ],
    urgency: "Emergency STAT",
    status: "Pending Pharmacy Issue",
  },
  {
    id: "ind-2",
    indentNumber: "IND-OT-2026-042",
    department: "Operation Theatre Suite 02",
    requestedBy: "OT In-Charge Sister",
    date: "2026-11-17",
    lines: [
      { name: "Propofol 1% 20ml (Ampoule)", qty: 12 },
      { name: "Atracurium (Ampoule)", qty: 15 },
      { name: "Normal Saline 500ml (Bottle)", qty: 24 },
    ],
    urgency: "Routine Ward Refill",
    status: "Dispensed & Dispatched",
  },
];

export default function DepartmentIndentsPage() {
  const { user } = useAuth();
  const { medicines, changeStock } = useStock();
  const [indents, setIndents] = useStore("inventory:indents", seedIndents);
  const [filter, setFilter] = useState("All");
  const [department, setDepartment] = useState(DEPARTMENTS[0]);
  const [urgency, setUrgency] = useState<WardIndent["urgency"]>("Routine Ward Refill");
  const [lines, setLines] = useState<{ key: string; medicineId: string; qty: string }[] | null>(null);

  const canIssue = user.role !== "Nurse";
  const blankLine = () => ({ key: newId("ln"), medicineId: medicines[0]?.id ?? "", qty: "" });

  const create = (e: React.FormEvent) => {
    e.preventDefault();
    if (!lines?.length) return void toast.error("Add at least one item.");
    if (lines.some((l) => !Number.isInteger(Number(l.qty)) || Number(l.qty) < 1)) return void toast.error("Enter a whole quantity for each item.");
    const next = indents.reduce((m, i) => Math.max(m, Number(i.indentNumber.split("-").pop())), 0) + 1;
    const indentNumber = `IND-2026-${String(next).padStart(3, "0")}`;
    setIndents((prev) => [
      {
        id: newId("ind"),
        indentNumber,
        department,
        requestedBy: user.name,
        date: todayISO(),
        lines: lines.map((l) => ({ medicineId: l.medicineId, name: medicines.find((m) => m.id === l.medicineId)?.name ?? "Medicine", qty: Number(l.qty) })),
        urgency,
        status: "Pending Pharmacy Issue",
      },
      ...prev,
    ]);
    setLines(null);
    toast.success(`Indent ${indentNumber} sent to pharmacy.`);
  };

  const issue = (indent: WardIndent) => {
    const need: Record<string, number> = {};
    for (const l of indent.lines) if (l.medicineId) need[l.medicineId] = (need[l.medicineId] ?? 0) + l.qty;
    for (const [id, qty] of Object.entries(need)) {
      const med = medicines.find((m) => m.id === id);
      if (!med || med.stockQty < qty) return void toast.error(`Not enough stock of ${med?.name ?? "an item"} (available ${med?.stockQty ?? 0}).`);
      if (isExpired(med)) return void toast.error(`${med.name} stock has expired and cannot be issued.`);
    }
    changeStock(Object.fromEntries(Object.entries(need).map(([id, qty]) => [id, -qty])));
    setIndents((prev) => prev.map((i) => (i.id === indent.id ? { ...i, status: "Dispensed & Dispatched" } : i)));
    toast.success(`Indent ${indent.indentNumber} issued and dispatched.`);
  };

  const visible = indents.filter((i) => filter === "All" || i.status === filter);

  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[
          { label: "NuvertOS", href: "/dashboard" },
          { label: "Inventory", href: canAccess(user.role, "/inventory/stock") ? "/inventory/stock" : undefined },
          { label: "Department Indents" },
        ]}
        title="Inpatient Ward & OT Medication Indents"
        description="Raise department drug requisitions and issue them from central pharmacy."
      >
        <select aria-label="Filter indents" value={filter} onChange={(e) => setFilter(e.target.value)} className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
          {["All", "Pending Pharmacy Issue", "Dispensed & Dispatched"].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <button
          onClick={() => {
            setDepartment(DEPARTMENTS[0]);
            setUrgency("Routine Ward Refill");
            setLines([blankLine()]);
          }}
          className={btnPrimary}
        >
          <Plus className="w-4 h-4" /> New Indent
        </button>
      </PageHeader>

      <div className={cardCls}>
        {visible.length === 0 && <p className="py-8 text-center text-slate-400">No indents to show.</p>}
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {visible.map((item) => (
            <div key={item.id} className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-bold text-blue-600">{item.indentNumber}</span>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">{item.department}</h3>
                  <StatusBadge status={item.status} variant={item.status === "Pending Pharmacy Issue" ? "warning" : "success"} />
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      item.urgency.includes("STAT")
                        ? "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-400"
                        : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                    }`}
                  >
                    {item.urgency}
                  </span>
                </div>
                <p className="text-slate-500 mt-1">
                  Raised By: <strong>{item.requestedBy}</strong> • Date: {formatDate(item.date)}
                </p>
                <p className="text-slate-700 dark:text-slate-300 mt-1 font-mono bg-slate-50 dark:bg-slate-800/40 p-2.5 rounded-lg border border-slate-100 dark:border-slate-800">
                  {item.lines.map((l) => `${l.name} x ${l.qty}`).join(", ")}
                </p>
              </div>
              <div className="self-end md:self-center shrink-0">
                {item.status === "Dispensed & Dispatched" ? (
                  <span className="text-emerald-600 font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-4 h-4" /> Stock Transferred
                  </span>
                ) : canIssue ? (
                  <button onClick={() => issue(item)} className={btnSuccess}>
                    <CheckCircle2 className="w-4 h-4" /> Issue & Dispatch Drugs
                  </button>
                ) : (
                  <span className="text-amber-600 font-semibold">Awaiting pharmacy</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {lines && (
        <Modal title="New Department Indent" onClose={() => setLines(null)}>
          <form onSubmit={create} noValidate className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label="Department">
                <select value={department} onChange={(e) => setDepartment(e.target.value)} className={inputCls}>
                  {DEPARTMENTS.map((d) => (
                    <option key={d}>{d}</option>
                  ))}
                </select>
              </Field>
              <Field label="Urgency">
                <select value={urgency} onChange={(e) => setUrgency(e.target.value as WardIndent["urgency"])} className={inputCls}>
                  <option>Routine Ward Refill</option>
                  <option>Emergency STAT</option>
                </select>
              </Field>
            </div>
            {lines.map((l) => (
              <div key={l.key} className="grid grid-cols-6 gap-2 items-end">
                <Field label="Medicine" className="col-span-3">
                  <select value={l.medicineId} onChange={(e) => setLines(lines.map((x) => (x.key === l.key ? { ...x, medicineId: e.target.value } : x)))} className={inputCls}>
                    {medicines.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} (stock {m.stockQty})
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Qty" className="col-span-2">
                  <input type="number" min={1} value={l.qty} onChange={(e) => setLines(lines.map((x) => (x.key === l.key ? { ...x, qty: e.target.value } : x)))} className={inputCls} />
                </Field>
                <button type="button" aria-label="Remove item" onClick={() => setLines(lines.filter((x) => x.key !== l.key))} className="flex justify-center pb-3 text-rose-500">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
            <button type="button" onClick={() => setLines([...lines, blankLine()])} className={btnSecondary}>
              + Add Item
            </button>
            <ModalActions onCancel={() => setLines(null)} submitLabel="Send Indent" />
          </form>
        </Modal>
      )}
    </DashboardShell>
  );
}
