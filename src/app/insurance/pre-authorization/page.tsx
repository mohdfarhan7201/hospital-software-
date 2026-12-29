"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { useClaims, useDoctors, usePatients } from "@/lib/collections";
import { newId, todayISO } from "@/lib/store";
import { ShieldCheck, ArrowLeft, Upload } from "lucide-react";
import { toast } from "sonner";
import { btnSecondary, cardCls, Field, inputCls } from "../../billing/_lib/ui";
import { useCompanies, useTpas } from "../_lib/data";

export default function PreAuthorizationPage() {
  const router = useRouter();
  const [patients] = usePatients();
  const [doctors] = useDoctors();
  const [claims, setClaims] = useClaims();
  const [companies] = useCompanies();
  const [tpas] = useTpas();

  const [patientId, setPatientId] = useState("");
  const [company, setCompany] = useState("");
  const [tpa, setTpa] = useState("");
  const [policy, setPolicy] = useState<string | null>(null);
  const [diagnosis, setDiagnosis] = useState("");
  const [doctor, setDoctor] = useState("");
  const [cost, setCost] = useState("");
  const [files, setFiles] = useState<string[]>([]);

  const patient = patients.find((p) => p.id === patientId);
  const policyNo = policy ?? patient?.insurance?.policyNumber ?? "";
  const companyOptions = [...new Set([patient?.insurance?.provider, ...companies.map((c) => c.name)].filter(Boolean))] as string[];
  const tpaOptions = [...new Set([patient?.insurance?.tpaName, ...tpas.map((t) => t.name)].filter(Boolean))] as string[];
  const insurer = company || patient?.insurance?.provider || "";
  const tpaName = tpa || patient?.insurance?.tpaName || "";

  const selectPatient = (id: string) => {
    setPatientId(id);
    setCompany("");
    setTpa("");
    setPolicy(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(cost);
    if (!patient) return void toast.error("Select a patient.");
    if (!insurer || !tpaName) return void toast.error("Select the insurance company and TPA.");
    if (!policyNo.trim()) return void toast.error("Enter the policy number.");
    if (!diagnosis.trim() || !doctor) return void toast.error("Enter the diagnosis and consultant.");
    if (!(amount > 0)) return void toast.error("Estimated cost must be greater than zero.");
    const next = claims.reduce((m, c) => Math.max(m, Number(c.claimId.split("-").pop())), 9040) + 1;
    const claimId = `CLM-2026-${next}`;
    setClaims((prev) => [
      {
        id: newId("clm"),
        claimId,
        uhid: patient.uhid,
        patientName: patient.fullName,
        insuranceCompany: insurer,
        tpaName,
        policyNumber: policyNo.trim(),
        claimAmount: amount,
        status: "Pre-Auth Submitted",
        submissionDate: todayISO(),
      },
      ...prev,
    ]);
    toast.success(`Pre-authorization submitted. Reference: ${claimId}.`);
    router.push("/insurance/claims");
  };

  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[
          { label: "NuvertOS", href: "/dashboard" },
          { label: "Insurance", href: "/insurance" },
          { label: "Pre-Authorization" },
        ]}
        title="Cashless Hospital Pre-Authorization Request"
        description="Submit a cashless pre-authorization request to the TPA."
      >
        <Link href="/insurance/claims" className={btnSecondary}>
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Claims
        </Link>
      </PageHeader>

      <div className={`${cardCls} max-w-3xl mx-auto`}>
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Patient">
              <select value={patientId} onChange={(e) => selectPatient(e.target.value)} className={inputCls}>
                <option value="">Select patient...</option>
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.fullName} ({p.uhid})
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Health Insurance Company">
              <select value={insurer} onChange={(e) => setCompany(e.target.value)} className={inputCls}>
                <option value="">Select insurer...</option>
                {companyOptions.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </Field>
            <Field label="Third-Party Administrator (TPA)">
              <select value={tpaName} onChange={(e) => setTpa(e.target.value)} className={inputCls}>
                <option value="">Select TPA...</option>
                {tpaOptions.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </Field>
            <Field label="Insurance Policy / Member ID">
              <input value={policyNo} onChange={(e) => setPolicy(e.target.value)} className={inputCls} />
            </Field>
            <Field label="Admitting Clinical Diagnosis" className="sm:col-span-2">
              <input value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)} className={inputCls} />
            </Field>
            <Field label="Attending Consultant">
              <select value={doctor} onChange={(e) => setDoctor(e.target.value)} className={inputCls}>
                <option value="">Select consultant...</option>
                {doctors.map((d) => (
                  <option key={d.id}>{d.name}</option>
                ))}
              </select>
            </Field>
            <Field label="Estimated Hospitalization Cost (₹)">
              <input type="number" min={0} value={cost} onChange={(e) => setCost(e.target.value)} className={inputCls} />
            </Field>
          </div>

          <label className="block p-4 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/20 text-center cursor-pointer">
            <Upload className="w-6 h-6 mx-auto mb-1 text-slate-400" />
            <span className="block font-semibold text-slate-700 dark:text-slate-300">Attach insurance card and consultation sheet</span>
            <span className="block text-[10px] text-slate-400 break-all">{files.length ? files.join(", ") : "Click to choose PDF or image files"}</span>
            <input
              type="file"
              multiple
              accept=".pdf,image/*"
              className="sr-only"
              onChange={(e) => setFiles(Array.from(e.target.files ?? []).map((f) => f.name))}
            />
          </label>

          <div className="flex justify-end pt-2 border-t border-slate-100 dark:border-slate-800">
            <button type="submit" className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" /> Submit Pre-Auth Request
            </button>
          </div>
        </form>
      </div>
    </DashboardShell>
  );
}
