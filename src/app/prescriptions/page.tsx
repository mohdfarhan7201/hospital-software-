"use client";

import React, { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { usePatients, useDoctors, useMedicines } from "@/lib/collections";
import { newId, todayISO } from "@/lib/store";
import { Patient } from "@/types";
import { Pill, Plus, Trash2, Printer, Save, AlertTriangle, CheckCircle } from "lucide-react";
import { toast } from "sonner";
import { useAccess, PrintStyles, inputCls, cardCls, btnPrimary, btnSecondary } from "@/app/ipd/_shared";

type Rx = NonNullable<Patient["prescriptionsList"]>[number];

interface RxItem {
  id: string;
  medicineId: string;
  dosage: string;
  frequency: string;
  durationDays: string;
  instructions: string;
}

const frequencies = ["1 - 0 - 1 (Twice Daily)", "1 - 0 - 0 (Morning)", "0 - 0 - 1 (Night)", "1 - 1 - 1 (Thrice Daily)", "SOS (As Needed)"];

const blankItem = (id: string): RxItem => ({ id, medicineId: "", dosage: "", frequency: frequencies[0], durationDays: "5", instructions: "" });

/** Drug-name fragments that indicate a conflict with a documented allergy. */
const allergyGroups: Record<string, string[]> = {
  penicillin: ["penicillin", "amoxicillin", "ampicillin", "augmentin"],
  cephalosporin: ["cef"],
  aspirin: ["aspirin", "ecospirin"],
  ibuprofen: ["ibuprofen"],
  sulfa: ["sulfa", "sulpha"],
};

function conflictsFor(patient: Patient, drugText: string) {
  const text = drugText.toLowerCase();
  return (patient.medicalSummary?.allergies ?? []).filter((allergy) => {
    const a = allergy.toLowerCase();
    return Object.entries(allergyGroups).some(([group, names]) => a.includes(group) && names.some((n) => text.includes(n)));
  });
}

function RxDocument({ patient, rx }: { patient: Patient; rx: Rx }) {
  return (
    <div className="hidden print:block text-black text-sm space-y-3">
      <h1 className="text-lg font-bold">NuvertOS — Prescription {rx.rxNumber}</h1>
      <p>
        Patient: {patient.fullName} ({patient.uhid}), {patient.age}Y/{patient.gender}
      </p>
      <p>
        Consultant: {rx.doctorName} ({rx.department}) • Date: {rx.date} • Valid for {rx.validityDays} days
      </p>
      <p>Allergies: {patient.medicalSummary?.allergies?.join(", ") || "None recorded"}</p>
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="border-b border-black">
            <th className="py-1">Medicine</th>
            <th>Dosage & Instructions</th>
            <th>Duration</th>
          </tr>
        </thead>
        <tbody>
          {rx.medicines.map((m, i) => (
            <tr key={`${m.name}-${i}`} className="border-b border-gray-300">
              <td className="py-1">
                {m.name}
                <div className="text-xs">{m.genericName}</div>
              </td>
              <td>{m.dosage}</td>
              <td>{m.duration}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="pt-10 text-right">Doctor&apos;s signature: ____________________</p>
    </div>
  );
}

function PrescriptionDesk() {
  const [patients, setPatients] = usePatients();
  const [doctors] = useDoctors();
  const [medicines] = useMedicines();
  const { user, role } = useAccess();
  const requested = useSearchParams().get("patient");
  const canPrescribe = role !== "Pharmacist";

  const [selected, setSelected] = useState(requested ?? "");
  const [doctorId, setDoctorId] = useState(() => doctors.find((d) => d.name === user.name)?.id ?? "");
  const [items, setItems] = useState<RxItem[]>([blankItem("item-1")]);
  const [override, setOverride] = useState(false);
  const [printing, setPrinting] = useState<string>("");

  const patient = patients.find((p) => p.uhid === selected) ?? patients[0];
  if (!patient) return <p className="text-sm text-slate-500">No registered patients yet.</p>;
  const doctor = doctors.find((d) => d.id === doctorId) ?? doctors[0];
  const history = patient.prescriptionsList ?? [];
  const printRx = history.find((r) => r.id === printing) ?? history[0];
  const today = todayISO();

  const update = (id: string, patch: Partial<RxItem>) => setItems((prev) => prev.map((i) => (i.id === id ? { ...i, ...patch } : i)));

  const conflicts = Array.from(
    new Set(
      items.flatMap((i) => {
        const m = medicines.find((x) => x.id === i.medicineId);
        return m ? conflictsFor(patient, `${m.name} ${m.genericName}`) : [];
      })
    )
  );

  const resetForm = () => {
    setItems([blankItem(newId("item"))]);
    setOverride(false);
  };

  const handleIssue = (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0 || items.some((i) => !i.medicineId || !i.dosage.trim() || !(Number(i.durationDays) >= 1))) {
      toast.error("Each line needs a medicine, a dosage and at least 1 day.");
      return;
    }
    if (conflicts.length > 0 && !override) {
      toast.error("Resolve the allergy conflict or confirm the override.");
      return;
    }
    const rx: Rx = {
      id: newId("rx"),
      rxNumber: `RX-${today.slice(0, 4)}-${Date.now().toString().slice(-6)}`,
      date: today,
      doctorName: doctor.name,
      department: doctor.department,
      validityDays: Math.max(...items.map((i) => Number(i.durationDays))),
      medicines: items.map((i) => {
        const m = medicines.find((x) => x.id === i.medicineId)!;
        return {
          name: m.name,
          genericName: m.genericName,
          dosage: [i.dosage.trim(), i.frequency, i.instructions.trim()].filter(Boolean).join(" • "),
          duration: `${i.durationDays} Days`,
          quantity: `${i.durationDays} Days supply`,
          status: "Pending",
        };
      }),
    };
    setPatients((prev) => prev.map((p) => (p.id === patient.id ? { ...p, prescriptionsList: [rx, ...(p.prescriptionsList ?? [])] } : p)));
    setPrinting(rx.id);
    resetForm();
    toast.success(`Prescription ${rx.rxNumber} issued for ${patient.fullName} and sent to pharmacy.`);
  };

  const markDispensed = (rxId: string) => {
    setPatients((prev) =>
      prev.map((p) =>
        p.id === patient.id
          ? {
              ...p,
              prescriptionsList: p.prescriptionsList?.map((r) =>
                r.id === rxId ? { ...r, medicines: r.medicines.map((m) => ({ ...m, status: "Dispensed" })) } : r
              ),
            }
          : p
      )
    );
    toast.success("Prescription marked as dispensed.");
  };

  const pendingCount = (p: Patient) => (p.prescriptionsList ?? []).filter((r) => r.medicines.some((m) => m.status !== "Dispensed")).length;

  return (
    <>
      {printRx && <RxDocument patient={patient} rx={printRx} />}
      <div className="space-y-6 text-xs print:hidden">
        <div className={`${cardCls} p-6 space-y-4`}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block font-semibold">
              Patient (UHID / Name)
              <select
                value={patient.uhid}
                onChange={(e) => {
                  setSelected(e.target.value);
                  setPrinting("");
                  resetForm();
                }}
                className={`${inputCls} mt-1`}
              >
                {patients.map((p) => (
                  <option key={p.id} value={p.uhid}>
                    {p.fullName} ({p.uhid}) — {p.age}Y/{p.gender}
                    {pendingCount(p) ? ` — ${pendingCount(p)} pending` : ""}
                  </option>
                ))}
              </select>
            </label>
            {canPrescribe && doctor && (
              <label className="block font-semibold">
                Prescribing Consultant
                <select value={doctor.id} onChange={(e) => setDoctorId(e.target.value)} className={`${inputCls} mt-1`}>
                  {doctors.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.specialization})
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
          <div className="p-3 rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50/60 dark:bg-rose-950/30 flex items-center gap-2 text-rose-700 dark:text-rose-400">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              Documented allergies: <strong>{patient.medicalSummary?.allergies?.join(", ") || "None recorded"}</strong>
            </span>
          </div>
        </div>

        {canPrescribe && doctor && (
          <form onSubmit={handleIssue} className={`${cardCls} p-6 space-y-4`}>
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h2 className="text-sm font-bold flex items-center gap-2">
                <Pill className="w-4 h-4 text-blue-600" /> Rx Medication Items
              </h2>
              <button type="button" onClick={() => setItems((prev) => [...prev, blankItem(newId("item"))])} className={btnSecondary}>
                <Plus className="w-3.5 h-3.5" /> Add Drug Row
              </button>
            </div>

            {items.length === 0 && <p className="text-slate-400">No medicines added. Use “Add Drug Row”.</p>}
            {items.map((item) => (
              <div key={item.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                <label className="block md:col-span-4 font-semibold text-slate-500">
                  Medicine
                  <select required value={item.medicineId} onChange={(e) => update(item.id, { medicineId: e.target.value })} className={`${inputCls} mt-1`}>
                    <option value="">Select medicine...</option>
                    {medicines.map((m) => {
                      const unavailable = m.stockQty <= 0 || m.expiryDate < today;
                      return (
                        <option key={m.id} value={m.id} disabled={unavailable}>
                          {m.name} ({m.dosageForm}) - {m.genericName}
                          {m.stockQty <= 0 ? " [Out of stock]" : m.expiryDate < today ? " [Expired]" : ""}
                        </option>
                      );
                    })}
                  </select>
                </label>
                <label className="block md:col-span-2 font-semibold text-slate-500">
                  Dosage
                  <input required placeholder="e.g. 1 tablet" value={item.dosage} onChange={(e) => update(item.id, { dosage: e.target.value })} className={`${inputCls} mt-1`} />
                </label>
                <label className="block md:col-span-2 font-semibold text-slate-500">
                  Frequency
                  <select value={item.frequency} onChange={(e) => update(item.id, { frequency: e.target.value })} className={`${inputCls} mt-1`}>
                    {frequencies.map((f) => (
                      <option key={f}>{f}</option>
                    ))}
                  </select>
                </label>
                <label className="block md:col-span-1 font-semibold text-slate-500">
                  Days
                  <input type="number" required min={1} max={365} value={item.durationDays} onChange={(e) => update(item.id, { durationDays: e.target.value })} className={`${inputCls} mt-1 text-center font-mono`} />
                </label>
                <label className="block md:col-span-2 font-semibold text-slate-500">
                  Instructions
                  <input value={item.instructions} onChange={(e) => update(item.id, { instructions: e.target.value })} className={`${inputCls} mt-1`} />
                </label>
                <div className="md:col-span-1 flex justify-center">
                  <button type="button" onClick={() => setItems((prev) => prev.filter((i) => i.id !== item.id))} className="p-2 text-rose-500" title="Remove item" aria-label="Remove item">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}

            {conflicts.length > 0 && (
              <label className="flex items-start gap-2 p-3 rounded-lg border border-rose-400 text-rose-600 font-semibold">
                <input type="checkbox" checked={override} onChange={(e) => setOverride(e.target.checked)} />
                Allergy conflict with {conflicts.join(", ")}. Tick to confirm you want to prescribe anyway.
              </label>
            )}

            <div className="flex justify-end pt-4 border-t border-slate-100 dark:border-slate-800">
              <button type="submit" className={`${btnPrimary} px-6 py-2.5`}>
                <Save className="w-4 h-4" /> Sign & Dispatch E-Prescription
              </button>
            </div>
          </form>
        )}

        <div className={`${cardCls} p-5 space-y-3`}>
          <h2 className="text-sm font-bold">
            Prescriptions on file — {patient.fullName} ({history.length})
          </h2>
          {history.length === 0 && <p className="text-slate-400">No prescriptions yet.</p>}
          {history.map((rx) => {
            const pending = rx.medicines.some((m) => m.status !== "Dispensed");
            return (
              <div key={rx.id} className="rounded-lg border border-slate-200 dark:border-slate-800 p-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p>
                    <strong className="font-mono">{rx.rxNumber}</strong> • {rx.date} • {rx.doctorName}
                  </p>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={pending ? "Pending" : "Completed"} />
                    {pending && !canPrescribe && (
                      <button type="button" onClick={() => markDispensed(rx.id)} className={btnPrimary}>
                        <CheckCircle className="w-3.5 h-3.5" /> Mark Dispensed
                      </button>
                    )}
                    <button
                      type="button"
                      className={btnSecondary}
                      onClick={() => {
                        setPrinting(rx.id);
                        setTimeout(() => window.print(), 100);
                      }}
                    >
                      <Printer className="w-3.5 h-3.5" /> Print
                    </button>
                  </div>
                </div>
                <ul className="list-disc list-inside text-slate-600 dark:text-slate-300">
                  {rx.medicines.map((m, i) => (
                    <li key={`${m.name}-${i}`}>
                      <strong>{m.name}</strong> — {m.dosage} ({m.duration})
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}

export default function PrescriptionManagementPage() {
  const { crumb } = useAccess();
  return (
    <DashboardShell>
      <PrintStyles />
      <div className="print:hidden">
        <PageHeader
          breadcrumbs={[{ label: "NuvertOS", href: "/dashboard" }, crumb("Clinical Care", "/clinical"), { label: "Prescription Management" }]}
          title="E-Prescribing & Medication Management"
          description="E-prescriptions with drug-allergy alerts, dosage schedules and pharmacy dispensing."
        />
      </div>
      <Suspense fallback={null}>
        <PrescriptionDesk />
      </Suspense>
    </DashboardShell>
  );
}
