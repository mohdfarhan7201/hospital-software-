"use client";

import React, { useState } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { useAuth } from "@/contexts/AuthContext";
import { canAccess } from "@/config/navigation";
import { newId, useStore } from "@/lib/store";
import { formatCurrency } from "@/lib/utils";
import { Calculator, Printer, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { printDocument } from "../_lib/print";
import { btnDanger, btnPrimary, btnSecondary, cardCls, Empty, Field, inputCls, Modal, ModalActions } from "../_lib/ui";

const FIELDS = [
  ["roomDays", "Stay (days)"],
  ["roomRate", "Room Rate per Day (₹)"],
  ["otCharges", "Operation Theatre & Consumables (₹)"],
  ["surgeonFee", "Surgeon Fee (₹)"],
  ["anesthesiaFee", "Anesthetist Charges (₹)"],
  ["pharmacyEstimate", "Pharmacy & Implants (₹)"],
  ["investigationsEstimate", "Diagnostics & Blood Work (₹)"],
] as const;

type NumKey = (typeof FIELDS)[number][0];
type EstimatePlan = { id: string; name: string; patientName: string } & Record<NumKey, number>;

const seedPlans: EstimatePlan[] = [
  {
    id: "est-1",
    name: "Total Knee Replacement (Arthroplasty) - Unilateral",
    patientName: "",
    roomDays: 4,
    roomRate: 7500,
    otCharges: 45000,
    surgeonFee: 65000,
    anesthesiaFee: 18000,
    pharmacyEstimate: 35000,
    investigationsEstimate: 12000,
  },
  {
    id: "est-2",
    name: "Laparoscopic Cholecystectomy (Gallbladder Removal)",
    patientName: "",
    roomDays: 2,
    roomRate: 4200,
    otCharges: 28000,
    surgeonFee: 40000,
    anesthesiaFee: 12000,
    pharmacyEstimate: 15000,
    investigationsEstimate: 8500,
  },
];

const lines = (p: EstimatePlan): [string, number][] => [
  [`Room Rent (${p.roomDays}d x ${formatCurrency(p.roomRate)})`, p.roomDays * p.roomRate],
  ["Operation Theatre & Consumables", p.otCharges],
  ["Lead Surgeon & Assistant Fee", p.surgeonFee],
  ["Anesthetist Charges", p.anesthesiaFee],
  ["Pharmacy & Implant Estimate", p.pharmacyEstimate],
  ["Diagnostics & Blood Work", p.investigationsEstimate],
];
const totalOf = (p: EstimatePlan) => lines(p).reduce((a, [, v]) => a + v, 0);

export default function BillEstimatesPage() {
  const { user } = useAuth();
  const [plans, setPlans] = useStore("billing:estimates", seedPlans);
  const [form, setForm] = useState<Record<string, string> | null>(null);

  const set = (key: string, value: string) => setForm((f) => ({ ...f, [key]: value }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form?.name?.trim()) return void toast.error("Enter the procedure name.");
    const nums = {} as Record<NumKey, number>;
    for (const [key, label] of FIELDS) {
      const v = Number(form[key] || 0);
      if (!(v >= 0)) return void toast.error(`${label} cannot be negative.`);
      nums[key] = v;
    }
    const plan: EstimatePlan = { id: newId("est"), name: form.name.trim(), patientName: form.patientName?.trim() ?? "", ...nums };
    if (totalOf(plan) <= 0) return void toast.error("Enter at least one charge.");
    setPlans((prev) => [plan, ...prev]);
    setForm(null);
    toast.success("Estimate saved.");
  };

  const print = (p: EstimatePlan) =>
    printDocument({
      title: "Patient Cost Estimate",
      meta: [
        ["Procedure", p.name],
        ...(p.patientName ? ([["Patient", p.patientName]] as [string, string][]) : []),
        ["Estimated Stay", `${p.roomDays} days`],
      ],
      columns: ["Component", "Amount"],
      rows: lines(p).map(([k, v]) => [k, formatCurrency(v)]),
      totals: [["Total Estimated Cost", formatCurrency(totalOf(p))]],
      note: "This is an estimate. Actual charges depend on the clinical course.",
    });

  const remove = (p: EstimatePlan) => {
    if (!window.confirm(`Delete the estimate "${p.name}"?`)) return;
    setPlans((prev) => prev.filter((x) => x.id !== p.id));
    toast.success("Estimate deleted.");
  };

  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[
          { label: "NuvertOS", href: "/dashboard" },
          { label: "Billing", href: canAccess(user.role, "/billing") ? "/billing" : undefined },
          { label: "Bill Estimates" },
        ]}
        title="Surgical & Inpatient Bill Cost Estimation"
        description="Pre-admission financial estimates for planned surgeries, insurance pre-auth and packages."
      >
        <button onClick={() => setForm({ roomDays: "1" })} className={btnPrimary}>
          <Plus className="w-4 h-4" /> New Procedure Estimate
        </button>
      </PageHeader>

      {plans.length === 0 && (
        <div className={cardCls}>
          <Empty text="No estimates yet. Create one with New Procedure Estimate." />
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {plans.map((p) => (
          <div key={p.id} className={`${cardCls} space-y-4`}>
            <div className="flex items-start justify-between gap-3 border-b pb-3 border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">{p.name}</h3>
                <p className="text-slate-400 mt-0.5">
                  Estimated Inpatient Stay: {p.roomDays} Days{p.patientName && ` • ${p.patientName}`}
                </p>
              </div>
              <Calculator className="w-5 h-5 text-blue-600 shrink-0" />
            </div>
            <div className="space-y-2">
              {lines(p).map(([label, value]) => (
                <div key={label} className="flex justify-between gap-3">
                  <span className="text-slate-500">{label}:</span>
                  <span className="font-mono">{formatCurrency(value)}</span>
                </div>
              ))}
            </div>
            <div className="pt-3 border-t border-slate-200 dark:border-slate-700 flex justify-between items-center text-sm font-bold">
              <span>Total Estimated Cost:</span>
              <span className="text-emerald-600 font-mono text-base">{formatCurrency(totalOf(p))}</span>
            </div>
            <div className="flex justify-end gap-2">
              <button onClick={() => remove(p)} className={btnDanger}>
                <Trash2 className="w-3.5 h-3.5" /> Delete
              </button>
              <button onClick={() => print(p)} className={btnSecondary}>
                <Printer className="w-3.5 h-3.5" /> Print Estimate
              </button>
            </div>
          </div>
        ))}
      </div>

      {form && (
        <Modal title="New Procedure Estimate" wide onClose={() => setForm(null)}>
          <form onSubmit={submit} noValidate className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label="Procedure Name">
                <input value={form.name ?? ""} onChange={(e) => set("name", e.target.value)} className={inputCls} />
              </Field>
              <Field label="Patient Name (optional)">
                <input value={form.patientName ?? ""} onChange={(e) => set("patientName", e.target.value)} className={inputCls} />
              </Field>
              {FIELDS.map(([key, label]) => (
                <Field key={key} label={label}>
                  <input type="number" min={0} value={form[key] ?? ""} onChange={(e) => set(key, e.target.value)} className={inputCls} />
                </Field>
              ))}
            </div>
            <ModalActions onCancel={() => setForm(null)} submitLabel="Save Estimate" />
          </form>
        </Modal>
      )}
    </DashboardShell>
  );
}
