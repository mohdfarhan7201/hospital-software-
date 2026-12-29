"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { usePatients, useDoctors, useBeds } from "@/lib/collections";
import { newId, todayISO } from "@/lib/store";
import { formatCurrency } from "@/lib/utils";
import { BedDouble, User, ArrowLeft, Save } from "lucide-react";
import { toast } from "sonner";
import { useAccess, useAdmissions, useClearances, useDischargeSummaries, useDeposits, nowStamp, inputCls, cardCls, btnPrimary, btnSecondary } from "@/app/ipd/_shared";
import type { PayMode } from "@/app/billing/_lib/data";

const categories = ["Emergency Admission (ER Triage)", "Planned Elective", "Day Care Procedure (Dialysis / Chemo)", "Inter-Hospital Transfer"];

function AdmissionForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [patients, setPatients] = usePatients();
  const [doctors] = useDoctors();
  const [beds, setBeds] = useBeds();
  const [, setAdmissions] = useAdmissions();
  const [, setClearances] = useClearances();
  const [, setSummaries] = useDischargeSummaries();
  const [, setDeposits] = useDeposits();
  const { can } = useAccess();

  const admitted = new Set(beds.flatMap((b) => (b.patient ? [b.patient.uhid] : [])));
  const eligible = patients.filter((p) => !admitted.has(p.uhid));
  const availableBeds = beds.filter((b) => b.status === "Available");
  const requestedPatient = params.get("patient");

  const [form, setForm] = useState({
    uhid: requestedPatient ?? "",
    doctorId: "",
    bedId: params.get("bed") ?? "",
    admissionType: categories[1],
    diagnosis: "",
    mlc: false,
    deposit: "",
    depositMode: "Cash",
  });

  const bed = availableBeds.find((b) => b.id === form.bedId);

  if (eligible.length === 0 || availableBeds.length === 0) {
    return (
      <div className={`${cardCls} max-w-3xl mx-auto p-8 text-center text-sm text-slate-500 space-y-3`}>
        <p>{availableBeds.length === 0 ? "No beds are available right now." : "Every registered patient is already admitted."}</p>
        {availableBeds.length === 0 && can("/wards/roster") && (
          <Link href="/wards/roster" className={btnPrimary}>
            Open Bed Roster
          </Link>
        )}
        {eligible.length === 0 && can("/patients/new") && (
          <Link href="/patients/new" className={btnPrimary}>
            Register Patient
          </Link>
        )}
      </div>
    );
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const patient = eligible.find((p) => p.uhid === form.uhid);
    const doctor = doctors.find((d) => d.id === form.doctorId);
    const deposit = Number(form.deposit || 0);
    if (!patient || !doctor || !bed) {
      toast.error("Select a patient, a consultant and an available bed.");
      return;
    }
    if (!form.diagnosis.trim()) {
      toast.error("Enter the admitting diagnosis.");
      return;
    }
    if (!(deposit >= 0)) {
      toast.error("Deposit cannot be negative.");
      return;
    }
    setBeds((prev) =>
      prev.map((b) =>
        b.id === bed.id
          ? {
              ...b,
              status: "Occupied",
              patient: { uhid: patient.uhid, name: patient.fullName, admissionDate: nowStamp(), doctorName: doctor.name, diagnosis: form.diagnosis.trim() },
            }
          : b
      )
    );
    setPatients((prev) => prev.map((p) => (p.id === patient.id ? { ...p, status: "Admitted", lastVisitDate: todayISO() } : p)));
    setAdmissions((prev) => ({ ...prev, [patient.uhid]: { uhid: patient.uhid, admissionType: form.admissionType, mlc: form.mlc, deposit } }));
    if (deposit > 0) {
      setDeposits((prev) => [
        {
          id: newId("dep"),
          uhid: patient.uhid,
          patientName: patient.fullName,
          depositDate: todayISO(),
          amount: deposit,
          mode: form.depositMode as PayMode,
          balanceRemaining: deposit,
          remarks: `Admission deposit for bed ${bed.bedNumber}`,
        },
        ...prev,
      ]);
    }
    // A new admission starts with no clearances or summary from an earlier stay.
    const drop = <T,>(map: Record<string, T>) => {
      const next = { ...map };
      delete next[patient.uhid];
      return next;
    };
    setClearances(drop);
    setSummaries(drop);
    toast.success(`${patient.fullName} admitted to bed ${bed.bedNumber}.`);
    router.push(can("/ipd") ? "/ipd" : "/ipd/admission");
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-3xl mx-auto space-y-6 text-xs">
      <div className={`${cardCls} p-6 space-y-4`}>
        <h2 className="text-sm font-bold flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
          <User className="w-4 h-4 text-blue-600" /> 1. Inpatient Identity & Consultant
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block font-semibold">
            Registered Patient (UHID)
            <select required value={form.uhid} onChange={(e) => setForm({ ...form, uhid: e.target.value })} className={`${inputCls} mt-1`}>
              <option value="">Select patient...</option>
              {eligible.map((p) => (
                <option key={p.id} value={p.uhid}>
                  {p.fullName} ({p.uhid}) — {p.age}Y/{p.gender}
                </option>
              ))}
            </select>
          </label>
          <label className="block font-semibold">
            Admitting Consultant
            <select required value={form.doctorId} onChange={(e) => setForm({ ...form, doctorId: e.target.value })} className={`${inputCls} mt-1`}>
              <option value="">Select consultant...</option>
              {doctors.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.department})
                </option>
              ))}
            </select>
          </label>
          <label className="block font-semibold">
            Admission Category
            <select value={form.admissionType} onChange={(e) => setForm({ ...form, admissionType: e.target.value })} className={`${inputCls} mt-1`}>
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <fieldset>
            <legend className="font-semibold mb-2">Medico-Legal Case (MLC)?</legend>
            <div className="flex flex-wrap items-center gap-4">
              <label className="flex items-center gap-1.5">
                <input type="radio" name="mlc" checked={!form.mlc} onChange={() => setForm({ ...form, mlc: false })} /> No
              </label>
              <label className="flex items-center gap-1.5 font-semibold text-rose-600">
                <input type="radio" name="mlc" checked={form.mlc} onChange={() => setForm({ ...form, mlc: true })} /> Yes (MLC Intimation)
              </label>
            </div>
          </fieldset>
          <label className="block font-semibold sm:col-span-2">
            Provisional / Admitting Diagnosis
            <input required value={form.diagnosis} onChange={(e) => setForm({ ...form, diagnosis: e.target.value })} className={`${inputCls} mt-1`} />
          </label>
        </div>
      </div>

      <div className={`${cardCls} p-6 space-y-4`}>
        <h2 className="text-sm font-bold flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
          <BedDouble className="w-4 h-4 text-emerald-600" /> 2. Ward & Bed Allocation
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block font-semibold">
            Available Bed
            <select required value={bed?.id ?? ""} onChange={(e) => setForm({ ...form, bedId: e.target.value })} className={`${inputCls} mt-1 font-bold`}>
              <option value="">Select bed...</option>
              {availableBeds.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.bedNumber} — {b.wardName} ({b.type} • {formatCurrency(b.ratePerDay)}/day)
                </option>
              ))}
            </select>
          </label>
          <label className="block font-semibold">
            Initial Admission Deposit (₹)
            <input type="number" min={0} value={form.deposit} onChange={(e) => setForm({ ...form, deposit: e.target.value })} className={`${inputCls} mt-1 font-mono font-bold`} />
          </label>
          <label className="block font-semibold">
            Deposit Payment Mode
            <select value={form.depositMode} onChange={(e) => setForm({ ...form, depositMode: e.target.value })} className={`${inputCls} mt-1`}>
              {["Cash", "UPI", "Credit Card", "Net Banking", "Insurance TPA"].map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className="flex justify-end gap-3 pt-2">
        <Link href="/ipd/admission" className={btnSecondary}>
          Cancel
        </Link>
        <button type="submit" className={`${btnPrimary} px-6 py-2.5`}>
          <Save className="w-4 h-4" /> Confirm Admission
        </button>
      </div>
    </form>
  );
}

export default function NewIPDAdmissionPage() {
  const { can, crumb } = useAccess();
  const back = can("/ipd") ? "/ipd" : "/ipd/admission";
  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[{ label: "NuvertOS", href: "/dashboard" }, crumb("IPD", "/ipd"), { label: "New Admission" }]}
        title="Inpatient (IPD) Admission"
        description="Allocate a bed, record the admitting diagnosis, assign a consultant and note the deposit."
      >
        <Link href={back} className={btnSecondary}>
          <ArrowLeft className="w-3.5 h-3.5" /> Back
        </Link>
      </PageHeader>
      <Suspense fallback={null}>
        <AdmissionForm />
      </Suspense>
    </DashboardShell>
  );
}
