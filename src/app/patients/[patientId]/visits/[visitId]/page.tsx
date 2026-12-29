"use client";

import React, { use } from "react";
import Link from "next/link";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Avatar, NotFound, useCan } from "@/components/dashboard/shared";
import { useAppointments, usePatients } from "@/lib/collections";
import { formatDate } from "@/lib/utils";
import { Activity, ArrowLeft, Pill, Printer, Stethoscope } from "lucide-react";

const card = "bg-[var(--card)] border border-[var(--border)] rounded-xl p-5 shadow-sm";

export default function PatientVisitDetailPage({ params }: { params: Promise<{ patientId: string; visitId: string }> }) {
  const resolved = use(params);
  const patientId = decodeURIComponent(resolved.patientId);
  const visitId = decodeURIComponent(resolved.visitId);
  const [patients] = usePatients();
  const [appointments] = useAppointments();
  const can = useCan();

  const patient = patients.find((p) => p.uhid === patientId || p.id === patientId);
  const appointment = appointments.find(
    (a) => (a.id === visitId || a.tokenNumber === visitId) && a.uhid === patient?.uhid
  );
  const encounter = patient?.clinicalEncounterHistory?.find((e) => e.id === visitId);

  if (!patient || (!appointment && !encounter)) {
    return (
      <DashboardShell>
        <NotFound
          title={patient ? "Visit not found" : "Patient not found"}
          message={
            patient
              ? `${patient.fullName} has no visit with reference "${visitId}".`
              : `No patient record exists for "${patientId}".`
          }
        />
      </DashboardShell>
    );
  }

  const date = appointment?.appointmentDate ?? encounter!.date;
  const doctorName = appointment?.doctorName ?? encounter!.doctorName;
  const department = appointment?.department ?? encounter!.department;
  const reference = appointment?.tokenNumber ?? encounter!.title;
  const vitals = patient.medicalSummary?.recentVitals;
  const notes = (patient.clinicalNotesList ?? []).filter((n) => n.date === date);
  const medicines = (patient.prescriptionsList ?? []).filter((r) => r.date === date).flatMap((r) => r.medicines);

  return (
    <DashboardShell>
      <PageHeader
        title={`Visit Encounter: ${reference}`}
        description={`Consultation details for ${patient.fullName} (${patient.uhid})`}
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Patients", href: can("/patients") ? "/patients" : undefined },
          { label: patient.uhid, href: `/patients/${patient.uhid}` },
          { label: "Visit" },
        ]}
        actions={
          <div className="flex items-center gap-2 print:hidden">
            <Link
              href={`/patients/${patient.uhid}`}
              className="px-3 py-2 text-xs font-semibold rounded-lg border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--background)] flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Patient 360
            </Link>
            <button
              onClick={() => window.print()}
              className="px-3 py-2 text-xs font-semibold rounded-lg bg-[var(--primary)] text-white hover:opacity-90 flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5" /> Print Summary
            </button>
          </div>
        }
      />

      <div className={`${card} mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4`}>
        <div className="flex items-center gap-3">
          <Avatar name={patient.fullName} src={patient.photoUrl} className="w-12 h-12 rounded-xl text-sm" />
          <div>
            <h2 className="text-base font-bold text-[var(--foreground)]">{patient.fullName}</h2>
            <p className="text-xs text-[var(--muted-foreground)]">
              {patient.age} Y / {patient.gender} • Blood Group: {patient.bloodGroup} • Mobile: {patient.mobile}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs">
          <div>
            <span className="text-[var(--muted-foreground)] block">Attending Consultant</span>
            <span className="font-bold text-[var(--foreground)]">
              {doctorName} ({department})
            </span>
          </div>
          <div>
            <span className="text-[var(--muted-foreground)] block">Encounter Date</span>
            <span className="font-medium text-[var(--foreground)]">
              {formatDate(date)}
              {appointment ? `, ${appointment.timeSlot}` : ""}
            </span>
          </div>
          {appointment && <StatusBadge status={appointment.status} />}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <div className={`${card} space-y-3`}>
          <h3 className="text-sm font-bold text-[var(--foreground)] flex items-center gap-2">
            <Activity className="w-4 h-4 text-[var(--primary)]" /> Latest Recorded Vitals
          </h3>
          {vitals ? (
            <div className="grid grid-cols-2 gap-2 text-xs">
              {[
                ["Blood Pressure", vitals.bloodPressure],
                ["Heart Rate", `${vitals.pulseRate} bpm`],
                ["Oxygen (SpO2)", `${vitals.spO2}%`],
                ["Temperature", `${vitals.temperature} °F`],
              ].map(([label, value]) => (
                <div key={label} className="p-2.5 rounded-lg bg-[var(--background)] border border-[var(--border)]">
                  <span className="text-[var(--muted-foreground)] block text-[10px]">{label}</span>
                  <span className="font-bold font-mono">{value}</span>
                </div>
              ))}
              <p className="col-span-2 text-[10px] text-[var(--muted-foreground)]">Recorded {vitals.recordedAt}</p>
            </div>
          ) : (
            <p className="text-xs text-[var(--muted-foreground)]">No vitals recorded yet.</p>
          )}
        </div>

        <div className={`${card} md:col-span-2 space-y-3 text-xs`}>
          <h3 className="text-sm font-bold text-[var(--foreground)] flex items-center gap-2">
            <Stethoscope className="w-4 h-4 text-emerald-600" /> Clinical Notes & Diagnosis
          </h3>
          <div>
            <span className="font-bold text-[var(--foreground)]">{appointment ? "Chief Complaint:" : "Encounter Notes:"}</span>
            <p className="text-[var(--muted-foreground)] mt-0.5">{appointment?.reason ?? encounter!.notes}</p>
          </div>
          {notes.map((n) => (
            <div key={n.id}>
              <span className="font-bold text-[var(--foreground)]">
                Diagnosis (ICD-10 {n.icd10}): {n.diagnosis}
              </span>
              <p className="text-[var(--muted-foreground)] mt-0.5">{n.treatmentPlan}</p>
            </div>
          ))}
          {notes.length === 0 && <p className="text-[var(--muted-foreground)]">No diagnosis recorded for this visit.</p>}
        </div>
      </div>

      <div className={`${card} mb-6`}>
        <h3 className="text-sm font-bold text-[var(--foreground)] flex items-center gap-2 mb-3">
          <Pill className="w-4 h-4 text-amber-500" /> Medications Prescribed in this Visit
        </h3>
        <div className="space-y-2 text-xs">
          {medicines.length === 0 && (
            <p className="text-[var(--muted-foreground)]">No medicines prescribed on this visit.</p>
          )}
          {medicines.map((m, i) => (
            <div key={`${m.name}-${i}`} className="p-3 rounded-lg border border-[var(--border)] bg-[var(--background)] flex items-center justify-between gap-3">
              <div>
                <span className="font-bold text-[var(--foreground)]">
                  {m.name} ({m.genericName})
                </span>
                <div className="text-[var(--muted-foreground)] text-[11px]">
                  {m.dosage} • {m.duration}
                </div>
              </div>
              <StatusBadge status={m.status} />
            </div>
          ))}
        </div>
      </div>
    </DashboardShell>
  );
}
