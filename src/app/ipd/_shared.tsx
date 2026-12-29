"use client";

/** Helpers shared by the clinical, OPD, IPD, ward, discharge and OT pages. */

import React from "react";
import { useAuth } from "@/contexts/AuthContext";
import { canAccess } from "@/config/navigation";
import { useStore, todayISO } from "@/lib/store";
import { seedDeposits } from "../billing/_lib/deposits";

export const inputCls =
  "w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800";
export const cardCls =
  "bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs";
export const btnPrimary =
  "inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50 disabled:cursor-not-allowed";
export const btnSecondary =
  "inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 disabled:opacity-50 disabled:cursor-not-allowed";

/** Current role plus a route-permission check, for hiding links the role cannot open. */
export function useAccess() {
  const { user } = useAuth();
  const can = (href: string) => canAccess(user.role, href);
  const isAdmin = user.role === "Super Admin" || user.role === "Hospital Admin";
  /** Breadcrumb that is only clickable when the role may open it. */
  const crumb = (label: string, href: string) => ({ label, href: can(href) ? href : undefined });
  return { user, role: user.role, can, isAdmin, crumb };
}

/** "YYYY-MM-DD hh:mm AM" in local time. */
export function nowStamp() {
  const time = new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
  return `${todayISO()} ${time}`;
}

export function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 print:static print:bg-white print:p-0">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-2xl text-xs space-y-4 print:max-h-none print:shadow-none print:border-0"
      >
        <div className="flex items-start justify-between gap-3 print:hidden">
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">{title}</h3>
          <button type="button" onClick={onClose} aria-label="Close" className="px-2 text-lg leading-none text-slate-500">
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/** Removes the sidebar offset and toasts from printed documents. */
export function PrintStyles() {
  return (
    <style>{`@media print {
      .md\\:pl-72, .md\\:pl-20 { padding-left: 0 !important; }
      [data-sonner-toaster] { display: none !important; }
      main { overflow: visible !important; }
    }`}</style>
  );
}

/* ---------- Inpatient records shared by admission, transfer and discharge ---------- */

export interface AdmissionRecord {
  uhid: string;
  admissionType: string;
  mlc: boolean;
  deposit: number;
}
export interface TransferRecord {
  id: string;
  at: string;
  uhid: string;
  patientName: string;
  fromBed: string;
  toBed: string;
  reason: string;
  by: string;
}
export interface Clearance {
  doctor?: boolean;
  nurse?: boolean;
  pharmacy?: boolean;
  billing?: boolean;
}
export interface DischargeSummary {
  diagnosis: string;
  course: string;
  medications: string;
  followUp: string;
  admissionDate: string;
  dischargeDate: string;
  finalizedBy?: string;
}
export interface DischargeRecord {
  id: string;
  at: string;
  uhid: string;
  patientName: string;
  bedNumber: string;
  wardName: string;
  doctorName: string;
  summary: DischargeSummary;
}

const admissionSeed: Record<string, AdmissionRecord> = {
  "NU-2026-890234": { uhid: "NU-2026-890234", admissionType: "Emergency Admission (ER Triage)", mlc: false, deposit: 25000 },
  "NU-2026-401928": { uhid: "NU-2026-401928", admissionType: "Planned Elective", mlc: false, deposit: 50000 },
  "NU-2026-512093": { uhid: "NU-2026-512093", admissionType: "Planned Elective", mlc: false, deposit: 40000 },
};
const transferSeed: TransferRecord[] = [];
const clearanceSeed: Record<string, Clearance> = {
  "NU-2026-401928": { doctor: true, nurse: true, pharmacy: true, billing: true },
  "NU-2026-512093": { doctor: true, nurse: true },
};
const summarySeed: Record<string, DischargeSummary> = {
  "NU-2026-401928": {
    diagnosis: "Coronary Artery Disease • Post Successful PCI to LAD • Grade 1 Hypertension",
    course:
      "Patient admitted with unstable angina. Coronary angiogram revealed 90% stenosis in mid-LAD, stented with 3.0 x 24mm DES uneventfully. Post-procedure hemodynamics stable without arrhythmia. Pre-discharge 2D Echo EF 55%.",
    medications: "1. Tab Ecospirin 75mg OD after lunch\n2. Tab Brilinta 90mg BD x 12 months\n3. Tab Telma 40mg OD morning\n4. Tab Rosuvas 20mg OD night",
    followUp: "Review in Cardiology OPD after 7 days. Report immediately for chest pain, breathlessness or bleeding.",
    admissionDate: "2026-11-15",
    dischargeDate: "",
  },
};
const dischargeSeed: DischargeRecord[] = [];

export const useDeposits = () => useStore("billing:deposits", seedDeposits);

export const useAdmissions = () => useStore("admissions", admissionSeed);
export const useTransfers = () => useStore("transfers", transferSeed);
export const useClearances = () => useStore("dischargeClearances", clearanceSeed);
export const useDischargeSummaries = () => useStore("dischargeSummaries", summarySeed);
export const useDischarges = () => useStore("discharges", dischargeSeed);
