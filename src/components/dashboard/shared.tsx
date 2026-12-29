"use client";

import React from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { canAccess } from "@/config/navigation";
import { todayISO } from "@/lib/store";
import { Appointment, Patient } from "@/types";

export const TIME_SLOTS = [
  "09:00 AM - 09:20 AM",
  "09:30 AM - 09:50 AM",
  "10:00 AM - 10:20 AM",
  "10:30 AM - 10:50 AM",
  "11:00 AM - 11:20 AM",
  "11:30 AM - 11:50 AM",
  "12:00 PM - 12:20 PM",
  "02:00 PM - 02:20 PM",
  "03:00 PM - 03:20 PM",
  "04:00 PM - 04:20 PM",
  "05:00 PM - 05:20 PM",
];

export const inputClass =
  "w-full p-2.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100";
export const labelClass = "block font-semibold mb-1 text-slate-700 dark:text-slate-300";

/** Today's OPD queue: live appointments due today, plus anything still open from earlier days. */
export function isInQueue(a: Appointment) {
  if (a.status === "Cancelled" || a.status === "Unconfirmed") return false;
  return a.appointmentDate <= todayISO();
}

export function isWaiting(a: Appointment) {
  return a.status === "Confirmed" || a.status === "Checked In";
}

export function nextToken(list: Appointment[]) {
  const max = list.reduce((m, a) => Math.max(m, Number(a.tokenNumber.replace(/\D/g, "")) || 0), 100);
  return `TK-${max + 1}`;
}

export function nextBillNumber(list: { billNumber: string }[]) {
  const max = list.reduce((m, i) => Math.max(m, Number(i.billNumber.split("-").pop()) || 0), 0);
  return `INV-${todayISO().slice(0, 4)}-${String(max + 1).padStart(5, "0")}`;
}

export function addDays(iso: string, days: number) {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + days);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** True when the string holds a plausible 10 digit Indian mobile number (with or without +91). */
export function isValidMobile(value: string) {
  const digits = value.replace(/\D/g, "");
  return digits.length === 10 || (digits.length === 12 && digits.startsWith("91"));
}

export function formatMobile(value: string) {
  const digits = value.replace(/\D/g, "").slice(-10);
  return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
}

export function downloadText(filename: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function useCan() {
  const { user } = useAuth();
  return (href: string) => canAccess(user.role, href);
}

/** A link that is only rendered when the signed-in role can open the target page. */
export function RoleLink({
  href,
  className,
  children,
  title,
}: {
  href: string;
  className?: string;
  children: React.ReactNode;
  title?: string;
}) {
  const can = useCan();
  if (!can(href)) return null;
  return (
    <Link href={href} className={className} title={title}>
      {children}
    </Link>
  );
}

export function Avatar({
  name,
  src,
  className = "w-9 h-9 rounded-full text-xs",
}: {
  name: string;
  src?: string;
  className?: string;
}) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={name} className={`${className} object-cover shrink-0`} />;
  }
  return (
    <div
      className={`${className} bg-[var(--primary)]/10 text-[var(--primary)] font-bold flex items-center justify-center shrink-0`}
    >
      {name
        .split(" ")
        .filter(Boolean)
        .map((n) => n[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()}
    </div>
  );
}

export function Modal({
  title,
  subtitle,
  onClose,
  children,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 sm:p-4">
      <div
        role="dialog"
        aria-label={title}
        className="w-full max-w-lg max-h-[92vh] overflow-y-auto bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl p-5 sm:p-6"
      >
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <h3 className="text-base font-bold">{title}</h3>
            {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="p-1 rounded text-slate-400 hover:text-slate-700">
            <X className="w-4 h-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function ModalActions({ onCancel, submitLabel }: { onCancel: () => void; submitLabel: string }) {
  return (
    <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
      <button
        type="button"
        onClick={onCancel}
        className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 font-semibold"
      >
        Cancel
      </button>
      <button type="submit" className="px-4 py-2 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700">
        {submitLabel}
      </button>
    </div>
  );
}

export function NotFound({ title, message }: { title: string; message: string }) {
  const can = useCan();
  return (
    <div className="max-w-md mx-auto mt-12 text-center bg-[var(--card)] border border-[var(--border)] rounded-2xl p-8">
      <h2 className="text-lg font-bold text-[var(--foreground)]">{title}</h2>
      <p className="text-xs text-[var(--muted-foreground)] mt-2 mb-5">{message}</p>
      <Link
        href={can("/patients") ? "/patients" : "/dashboard"}
        className="inline-block px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 text-white"
      >
        {can("/patients") ? "Back to Patient Directory" : "Back to Dashboard"}
      </Link>
    </div>
  );
}

export function patientOptionLabel(p: Patient) {
  return `${p.fullName} (${p.uhid}) - ${p.mobile}`;
}
