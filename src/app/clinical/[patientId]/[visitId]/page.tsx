"use client";

import React, { use, useState } from "react";
import Link from "next/link";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { usePatients, useAppointments } from "@/lib/collections";
import { useStore, newId, todayISO } from "@/lib/store";
import { Appointment, Patient } from "@/types";
import { toast } from "sonner";
import { Activity, Stethoscope, Pill, Save, ArrowLeft, Lock } from "lucide-react";
import { useAccess, inputCls, cardCls, btnPrimary, btnSecondary } from "@/app/ipd/_shared";

interface Chart {
  subjective: string;
  objective: string;
  assessment: string;
  signedBy?: string;
  signedOn?: string;
}

const chartSeed: Record<string, Chart> = {};

function Workstation({
  patient,
  visitId,
  appointment,
  encounterNotes,
}: {
  patient: Patient;
  visitId: string;
  appointment?: Appointment;
  encounterNotes?: string;
}) {
  const [, setPatients] = usePatients();
  const [, setAppointments] = useAppointments();
  const [charts, setCharts] = useStore("encounterCharts", chartSeed);
  const { user, can } = useAccess();
  const key = `${patient.uhid}:${visitId}`;
  const saved = charts[key];
  const [draft, setDraft] = useState<Chart>(
    saved ?? { subjective: appointment?.reason ?? encounterNotes ?? "", objective: "", assessment: "" }
  );
  const locked = Boolean(saved?.signedBy) || Boolean(encounterNotes && !appointment);
  const vitals = patient.medicalSummary?.recentVitals;
  const rx = patient.prescriptionsList?.[0];

  const saveDraft = () => {
    setCharts((prev) => ({ ...prev, [key]: draft }));
    toast.success("Draft saved.");
  };

  const sign = () => {
    if (!draft.assessment.trim()) {
      toast.error("Enter an assessment / diagnosis before signing.");
      return;
    }
    const today = todayISO();
    setCharts((prev) => ({ ...prev, [key]: { ...draft, signedBy: user.name, signedOn: today } }));
    setPatients((prev) =>
      prev.map((p) =>
        p.id === patient.id
          ? {
              ...p,
              lastVisitDate: today,
              clinicalEncounterHistory: [
                {
                  id: newId("enc"),
                  date: today,
                  title: `${appointment?.visitType ?? "OPD"} Consultation`,
                  doctorName: appointment?.doctorName ?? user.name,
                  department: appointment?.department ?? user.department ?? "",
                  notes: [draft.subjective, draft.objective, draft.assessment].filter((t) => t.trim()).join(" | "),
                  type: "OPD",
                },
                ...(p.clinicalEncounterHistory ?? []),
              ],
            }
          : p
      )
    );
    if (appointment) {
      setAppointments((prev) => prev.map((a) => (a.id === appointment.id ? { ...a, status: "Completed" } : a)));
    }
    toast.success("Chart signed and locked.");
  };

  return (
    <>
      <div className={`${cardCls} p-5 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4`}>
        <div>
          <p className="font-bold text-base">
            {patient.fullName} <span className="font-mono text-xs text-[var(--primary)]">(UHID: {patient.uhid})</span>
          </p>
          <p className="text-xs text-[var(--muted-foreground)]">
            {patient.age} Y / {patient.gender} • Conditions: {patient.medicalSummary?.chronicConditions?.join(", ") || "None recorded"} • Allergies:{" "}
            {patient.medicalSummary?.allergies?.join(", ") || "None recorded"}
          </p>
          {appointment && (
            <p className="text-xs text-[var(--muted-foreground)] mt-1">
              {appointment.tokenNumber} • {appointment.appointmentDate} {appointment.timeSlot} • {appointment.doctorName}
            </p>
          )}
        </div>
        <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400 self-start">
          {locked ? (saved?.signedBy ? `Signed by ${saved.signedBy} on ${saved.signedOn}` : "Past encounter (read only)") : (appointment?.status ?? "Draft")}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className={`${cardCls} lg:col-span-2 p-5 space-y-4 text-xs`}>
          {(
            [
              ["subjective", "Subjective History & Complaints"],
              ["objective", "Objective Physical Examination"],
              ["assessment", "Assessment & Diagnosis (ICD-10)"],
            ] as const
          ).map(([field, label]) => (
            <label key={field} className="block text-sm font-bold">
              <span className="flex items-center gap-2 mb-1">
                <Stethoscope className="w-4 h-4 text-[var(--primary)]" /> {label}
              </span>
              <textarea
                rows={3}
                readOnly={locked}
                value={draft[field]}
                onChange={(e) => setDraft({ ...draft, [field]: e.target.value })}
                className={`${inputCls} text-xs font-normal read-only:opacity-70`}
              />
            </label>
          ))}
          {!locked && (
            <div className="flex flex-wrap justify-end gap-2">
              <button type="button" onClick={saveDraft} className={btnSecondary}>
                <Save className="w-3.5 h-3.5" /> Save Draft
              </button>
              <button type="button" onClick={sign} className={btnPrimary}>
                <Lock className="w-3.5 h-3.5" /> Sign & Lock Chart
              </button>
            </div>
          )}
        </div>

        <div className="space-y-4 text-xs">
          <div className={`${cardCls} p-5 space-y-2`}>
            <h4 className="font-bold flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-emerald-600" /> Latest Recorded Vitals
            </h4>
            {vitals ? (
              <>
                <p className="text-[var(--muted-foreground)]">{vitals.recordedAt}</p>
                <p>Blood Pressure: <strong className="font-mono">{vitals.bloodPressure}</strong></p>
                <p>Pulse Rate: <strong className="font-mono">{vitals.pulseRate} bpm</strong></p>
                <p>Temperature: <strong className="font-mono">{vitals.temperature}°F</strong></p>
                <p>SpO2: <strong className="font-mono">{vitals.spO2}%</strong></p>
              </>
            ) : (
              <p className="text-[var(--muted-foreground)]">No vitals recorded.</p>
            )}
            <Link href={`/clinical/vitals?patient=${patient.uhid}`} className="text-blue-600 font-semibold hover:underline block">
              Record vitals
            </Link>
          </div>

          <div className={`${cardCls} p-5 space-y-2`}>
            <h4 className="font-bold flex items-center gap-1.5">
              <Pill className="w-3.5 h-3.5 text-amber-500" /> Latest Prescription
            </h4>
            {rx ? (
              <>
                <p className="text-[var(--muted-foreground)]">
                  {rx.rxNumber} • {rx.date}
                </p>
                {rx.medicines.map((m, i) => (
                  <div key={`${m.name}-${i}`}>
                    <p className="font-semibold">{m.name}</p>
                    <p className="text-[11px] text-[var(--muted-foreground)]">{m.dosage}</p>
                  </div>
                ))}
              </>
            ) : (
              <p className="text-[var(--muted-foreground)]">No prescription on file.</p>
            )}
            {can("/prescriptions") && (
              <Link href={`/prescriptions?patient=${patient.uhid}`} className="text-blue-600 font-semibold hover:underline block">
                Open prescriptions
              </Link>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

export default function ClinicalConsultationEncounterPage({ params }: { params: Promise<{ patientId: string; visitId: string }> }) {
  const { patientId, visitId } = use(params);
  const [patients] = usePatients();
  const [appointments] = useAppointments();

  const id = decodeURIComponent(patientId);
  const visit = decodeURIComponent(visitId);
  const patient = patients.find((p) => p.uhid === id || p.id === id);
  const appointment = patient && appointments.find((a) => (a.id === visit || a.tokenNumber === visit) && a.uhid === patient.uhid);
  const encounter = patient?.clinicalEncounterHistory?.find((e) => e.id === visit);
  const found = patient && (appointment || encounter);

  return (
    <DashboardShell>
      <PageHeader
        title="Doctor Consultation Workstation"
        description={found ? `${encounter?.title ?? appointment?.visitType} for ${patient.fullName}` : "Clinical encounter charting"}
        breadcrumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: "Clinical EMR", href: "/clinical" }, { label: "Encounter" }]}
        actions={
          <Link href="/clinical" className={btnSecondary}>
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Clinical EMR
          </Link>
        }
      />
      {found ? (
        <Workstation
          key={`${patient.uhid}:${visit}`}
          patient={patient}
          visitId={visit}
          appointment={appointment || undefined}
          encounterNotes={appointment ? undefined : encounter?.notes}
        />
      ) : (
        <div className={`${cardCls} p-10 text-center`}>
          <h2 className="font-bold">Encounter not found</h2>
          <p className="text-sm text-[var(--muted-foreground)] mt-1">
            No {patient ? "visit" : "patient"} matches &quot;{patient ? visit : id}&quot;.
          </p>
        </div>
      )}
    </DashboardShell>
  );
}
