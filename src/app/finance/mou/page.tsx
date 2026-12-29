"use client";

import React, { useState } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { newId, todayISO, useStore } from "@/lib/store";
import { formatDate } from "@/lib/utils";
import { Plus, Printer } from "lucide-react";
import { toast } from "sonner";
import { printDocument } from "../../billing/_lib/print";
import { btnPrimary, btnSecondary, btnSuccess, cardCls, Details, Field, inputCls, Modal, ModalActions } from "../../billing/_lib/ui";

const CATEGORIES = ["Public Sector (PSU)", "Corporate IT", "TPA Insurance", "Government Scheme"];

interface CorporateMOU {
  id: string;
  corporateName: string;
  category: string;
  discountAgreed: string;
  creditDays: number;
  validTill: string;
}

const seedMOUs: CorporateMOU[] = [
  {
    id: "mou-1",
    corporateName: "Oil and Natural Gas Corporation (ONGC)",
    category: "Public Sector (PSU)",
    discountAgreed: "CGHS NABH Empanelled Rates",
    creditDays: 45,
    validTill: "2027-12-31",
  },
  {
    id: "mou-2",
    corporateName: "Tata Consultancy Services (TCS) Healthcare Desk",
    category: "Corporate IT",
    discountAgreed: "15% on Diagnostics • 10% on Room Tariff",
    creditDays: 30,
    validTill: "2027-06-30",
  },
  {
    id: "mou-3",
    corporateName: "Ayushman Bharat PM-JAY Scheme",
    category: "Government Scheme",
    discountAgreed: "Government Fixed Health Package Tariffs",
    creditDays: 60,
    validTill: "2028-03-31",
  },
];

function statusOf(m: CorporateMOU) {
  const days = (Date.parse(m.validTill) - Date.parse(todayISO())) / 86_400_000;
  if (days < 0) return { label: "Expired", variant: "danger" as const };
  if (days <= 90) return { label: "Due for Renewal", variant: "warning" as const };
  return { label: "Active Agreement", variant: "success" as const };
}

export default function MOUManagementPage() {
  const [mous, setMous] = useStore("finance:mous", seedMOUs);
  const [viewId, setViewId] = useState<string | null>(null);
  const [form, setForm] = useState<Record<string, string> | null>(null);
  const viewing = mous.find((m) => m.id === viewId);

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    const creditDays = Number(form.creditDays);
    if (!form.name.trim() || !form.tariff.trim()) return void toast.error("Enter the organisation and tariff terms.");
    if (!Number.isInteger(creditDays) || creditDays < 0) return void toast.error("Credit days must be 0 or more.");
    if (!form.validTill || form.validTill <= todayISO()) return void toast.error("Valid-till date must be in the future.");
    setMous((prev) => [
      {
        id: newId("mou"),
        corporateName: form.name.trim(),
        category: form.category,
        discountAgreed: form.tariff.trim(),
        creditDays,
        validTill: form.validTill,
      },
      ...prev,
    ]);
    setForm(null);
    toast.success("MOU added.");
  };

  const renew = (m: CorporateMOU) => {
    const base = m.validTill > todayISO() ? m.validTill : todayISO();
    const [y, rest] = [Number(base.slice(0, 4)), base.slice(4)];
    const validTill = `${y + 1}${rest === "-02-29" ? "-02-28" : rest}`;
    setMous((prev) => prev.map((x) => (x.id === m.id ? { ...x, validTill } : x)));
    toast.success(`Agreement renewed till ${formatDate(validTill)}.`);
  };

  const print = (m: CorporateMOU) =>
    printDocument({
      title: "Memorandum of Understanding - Summary",
      meta: [
        ["Organisation", m.corporateName],
        ["Category", m.category],
        ["Tariff Rule", m.discountAgreed],
        ["Credit Period", `${m.creditDays} days`],
        ["Valid Till", formatDate(m.validTill)],
        ["Status", statusOf(m).label],
      ],
    });

  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[
          { label: "NuvertOS", href: "/dashboard" },
          { label: "Finance", href: "/billing" },
          { label: "MOU Management" },
        ]}
        title="Corporate & TPA Memorandums of Understanding (MOU)"
        description="Empanelment contracts, credit limits, negotiated tariffs and renewals."
      >
        <button onClick={() => setForm({ name: "", category: CATEGORIES[0], tariff: "", creditDays: "30", validTill: "" })} className={btnPrimary}>
          <Plus className="w-4 h-4" /> Add MOU
        </button>
      </PageHeader>

      <div className={cardCls}>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {mous.map((m) => (
            <div key={m.id} className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">{m.corporateName}</h3>
                  <StatusBadge status={statusOf(m).label} variant={statusOf(m).variant} />
                </div>
                <p className="text-blue-600 dark:text-blue-400 font-semibold mt-0.5">
                  Category: {m.category} • Tariff Rule: {m.discountAgreed}
                </p>
                <p className="text-slate-500 mt-0.5">
                  Credit Terms: {m.creditDays} Days • Valid Till: {formatDate(m.validTill)}
                </p>
              </div>
              <button onClick={() => setViewId(m.id)} className={`${btnSecondary} self-end md:self-center`}>
                View Contract Details
              </button>
            </div>
          ))}
        </div>
      </div>

      {viewing && (
        <Modal title={viewing.corporateName} onClose={() => setViewId(null)}>
          <Details
            rows={[
              ["Category", viewing.category],
              ["Tariff Rule", viewing.discountAgreed],
              ["Credit Period", `${viewing.creditDays} days`],
              ["Valid Till", formatDate(viewing.validTill)],
              ["Status", statusOf(viewing).label],
            ]}
          />
          <div className="flex flex-wrap justify-end gap-2">
            <button onClick={() => renew(viewing)} className={btnSuccess}>
              Renew for 1 Year
            </button>
            <button onClick={() => print(viewing)} className={btnPrimary}>
              <Printer className="w-3.5 h-3.5" /> Print
            </button>
          </div>
        </Modal>
      )}

      {form && (
        <Modal title="Add MOU" onClose={() => setForm(null)}>
          <form onSubmit={add} noValidate className="space-y-3">
            <Field label="Organisation Name">
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputCls} />
            </Field>
            <Field label="Category">
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={inputCls}>
                {CATEGORIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </Field>
            <Field label="Tariff / Discount Terms">
              <input value={form.tariff} onChange={(e) => setForm({ ...form, tariff: e.target.value })} className={inputCls} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Credit Days">
                <input type="number" min={0} value={form.creditDays} onChange={(e) => setForm({ ...form, creditDays: e.target.value })} className={inputCls} />
              </Field>
              <Field label="Valid Till">
                <input type="date" min={todayISO()} value={form.validTill} onChange={(e) => setForm({ ...form, validTill: e.target.value })} className={inputCls} />
              </Field>
            </div>
            <ModalActions onCancel={() => setForm(null)} submitLabel="Save MOU" />
          </form>
        </Modal>
      )}
    </DashboardShell>
  );
}
