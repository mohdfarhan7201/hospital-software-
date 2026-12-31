"use client";

/** Shared building blocks for the settings, staff, diagnostics and report pages. */
import React, { useState } from "react";
import { X, Plus, Pencil, Trash2, Power } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable, Column } from "@/components/common/DataTable";
import { StatCard } from "@/components/common/StatCard";
import { useAuth } from "@/contexts/AuthContext";
import { newId, useStore } from "@/lib/store";

export const inputCls =
  "w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] focus:outline-none focus:ring-1 focus:ring-[var(--primary)] disabled:opacity-60";
export const btnPrimary =
  "px-3 py-2 text-xs font-semibold rounded-lg bg-[var(--primary)] text-white hover:opacity-90 inline-flex items-center gap-1.5";
export const btnSecondary =
  "px-3 py-2 text-xs font-semibold rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] hover:bg-[var(--muted)] inline-flex items-center gap-1.5";
export const cardCls = "bg-[var(--card)] border border-[var(--border)] rounded-xl p-5 shadow-sm";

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
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onKeyDown={(e) => e.key === "Escape" && onClose()}
    >
      <div className="bg-[var(--card)] border border-[var(--border)] rounded-xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-5 sm:p-6 shadow-xl text-xs text-left whitespace-normal">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <h3 className="text-base font-bold text-[var(--foreground)]">{title}</h3>
            {subtitle && <p className="text-[var(--muted-foreground)]">{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="p-1 rounded hover:bg-[var(--muted)]">
            <X className="w-4 h-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export interface Field {
  name: string;
  label: string;
  type?: "text" | "number" | "email" | "tel" | "date" | "password" | "select" | "textarea";
  options?: string[];
  required?: boolean;
  placeholder?: string;
  min?: number;
  max?: number;
  full?: boolean;
  disabled?: boolean;
}

export type FormValues = Record<string, string>;

export function FormModal({
  title,
  subtitle,
  fields,
  initial,
  submitLabel = "Save",
  onSubmit,
  onClose,
}: {
  title: string;
  subtitle?: string;
  fields: Field[];
  initial?: FormValues;
  submitLabel?: string;
  /** Return an error message to keep the form open. */
  onSubmit: (values: FormValues) => string | null | void;
  onClose: () => void;
}) {
  const [values, setValues] = useState<FormValues>(() =>
    Object.fromEntries(
      fields.map((f) => [f.name, initial?.[f.name] ?? (f.type === "select" ? f.options?.[0] ?? "" : "")])
    )
  );

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean: FormValues = {};
    for (const f of fields) {
      const v = (values[f.name] ?? "").trim();
      clean[f.name] = v;
      if (f.required && !v) return void toast.error(`${f.label} is required`);
      if (!v) continue;
      if (f.type === "number") {
        const n = Number(v);
        if (!Number.isFinite(n) || n < (f.min ?? 0) || (f.max !== undefined && n > f.max)) {
          return void toast.error(
            `${f.label} must be a number ${f.max !== undefined ? `between ${f.min ?? 0} and ${f.max}` : `of ${f.min ?? 0} or more`}`
          );
        }
      }
      if (f.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return void toast.error("Enter a valid email address");
      if (f.type === "tel" && v.replace(/\D/g, "").length < 10) return void toast.error(`${f.label} must have at least 10 digits`);
    }
    const error = onSubmit(clean);
    if (error) return void toast.error(error);
    onClose();
  };

  return (
    <Modal title={title} subtitle={subtitle} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {fields.map((f, i) => {
            const common = {
              id: `fld-${f.name}`,
              value: values[f.name] ?? "",
              disabled: f.disabled,
              autoFocus: i === 0,
              onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
                setValues((v) => ({ ...v, [f.name]: e.target.value })),
              className: inputCls,
            };
            return (
              <div key={f.name} className={f.full || f.type === "textarea" ? "sm:col-span-2" : ""}>
                <label htmlFor={common.id} className="block font-semibold mb-1">
                  {f.label}
                  {f.required && " *"}
                </label>
                {f.type === "select" ? (
                  <select {...common}>
                    {f.options?.map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                ) : f.type === "textarea" ? (
                  <textarea {...common} rows={3} placeholder={f.placeholder} />
                ) : (
                  <input {...common} type={f.type ?? "text"} min={f.min} max={f.max} step="any" placeholder={f.placeholder} />
                )}
              </div>
            );
          })}
        </div>
        <div className="flex justify-end gap-2 pt-4 mt-4 border-t border-[var(--border)]">
          <button type="button" onClick={onClose} className={btnSecondary}>
            Cancel
          </button>
          <button type="submit" className={btnPrimary}>
            {submitLabel}
          </button>
        </div>
      </form>
    </Modal>
  );
}

/** Makes window.print() output only the element with class "print-area". */
export function PrintStyles() {
  return (
    <style>{`@media print {
      body * { visibility: hidden !important; }
      .print-area, .print-area * { visibility: visible !important; color: #000 !important; }
      .print-area { position: absolute !important; left: 0; top: 0; width: 100% !important; max-width: none !important; background: #fff !important; }
    }`}</style>
  );
}

/* ---------- Audit trail ---------- */

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  role: string;
  action: string;
  targetEntity: string;
  severity: "INFO" | "WARNING" | "CRITICAL";
  details: string;
}

export const AUDIT_SEED: AuditLogEntry[] = [
  { id: "aud-1", timestamp: "2026-11-17 14:42", actor: "Dr. Arvind Subramaniam", role: "Doctor", action: "E-PRESCRIPTION_CREATED", targetEntity: "UHID: NU-2026-401928", severity: "INFO", details: "Prescription issued from OPD consultation" },
  { id: "aud-2", timestamp: "2026-11-17 14:38", actor: "Ramesh P. Kulkarni", role: "Accountant", action: "TAX_INVOICE_GENERATED", targetEntity: "INV-2026-00893", severity: "INFO", details: "Invoice raised against TPA cover" },
  { id: "aud-3", timestamp: "2026-11-17 11:00", actor: "Pooja V. Patil", role: "Lab Technician", action: "CRITICAL_LAB_VALUE", targetEntity: "LR-2026-00414", severity: "WARNING", details: "Panic WBC value flagged" },
  { id: "aud-4", timestamp: "2026-11-16 13:42", actor: "Kavita R. Deshmukh (Group CIO)", role: "Super Admin", action: "ROLE_PERMISSIONS_MODIFIED", targetEntity: "Role: Doctor", severity: "CRITICAL", details: "Export capability granted for clinical records" },
];

export const useAuditLogs = () => useStore("auditLogs", AUDIT_SEED);

export function useAudit() {
  const { user } = useAuth();
  const [, setLogs] = useAuditLogs();
  return (action: string, targetEntity: string, details: string, severity: AuditLogEntry["severity"] = "INFO") => {
    const d = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");
    setLogs((prev) => [
      {
        id: newId("aud"),
        timestamp: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`,
        actor: user.name,
        role: user.role,
        action,
        targetEntity,
        severity,
        details,
      },
      ...prev,
    ]);
  };
}

/* ---------- Master list page ---------- */

export interface Stat {
  title: string;
  value: string;
  subtitle?: string;
  icon: LucideIcon;
}

type Row = { id: string; status?: string };

export function MasterPage<T extends Row>({
  title,
  description,
  section = { label: "Settings", href: "/settings" },
  crumb,
  noun,
  rows,
  setRows,
  columns,
  searchFields,
  fields,
  toForm,
  fromForm,
  label,
  stats,
  toggle,
  removeBlocked,
  exportName,
  headerActions,
  children,
}: {
  title: string;
  description: string;
  section?: { label: string; href: string };
  crumb: string;
  noun: string;
  rows: T[];
  setRows: (next: (prev: T[]) => T[]) => void;
  columns: Column<T>[];
  searchFields: string[];
  fields: Field[];
  toForm: (row: T) => FormValues;
  /** Build the record from the form, or return an error message. `id` is already set for edits. */
  fromForm: (values: FormValues, id: string, existing: T | undefined, rows: T[]) => T | string;
  label: (row: T) => string;
  stats: Stat[];
  /** The two status values the power button switches between. */
  toggle?: [string, string];
  removeBlocked?: (row: T) => string | null;
  exportName: string;
  headerActions?: React.ReactNode;
  children?: React.ReactNode;
}) {
  const [editing, setEditing] = useState<T | "new" | null>(null);
  const audit = useAudit();
  const entity = noun.toUpperCase().replace(/\s+/g, "_");

  const save = (values: FormValues) => {
    const existing = editing === "new" || !editing ? undefined : editing;
    const record = fromForm(values, existing?.id ?? newId(exportName), existing, rows);
    if (typeof record === "string") return record;
    setRows((prev) => (existing ? prev.map((r) => (r.id === existing.id ? record : r)) : [record, ...prev]));
    audit(`${entity}_${existing ? "UPDATED" : "CREATED"}`, label(record), `${noun} ${existing ? "updated" : "created"}`);
    toast.success(`${label(record)} ${existing ? "updated" : "added"}`);
  };

  const remove = (row: T) => {
    const blocked = removeBlocked?.(row);
    if (blocked) return void toast.error(blocked);
    if (!window.confirm(`Delete ${noun.toLowerCase()} "${label(row)}"? This cannot be undone.`)) return;
    setRows((prev) => prev.filter((r) => r.id !== row.id));
    audit(`${entity}_DELETED`, label(row), `${noun} deleted`, "WARNING");
    toast.success(`${label(row)} deleted`);
  };

  const flip = (row: T) => {
    if (!toggle) return;
    const next = row.status === toggle[0] ? toggle[1] : toggle[0];
    setRows((prev) => prev.map((r) => (r.id === row.id ? { ...r, status: next } : r)));
    audit(`${entity}_STATUS_CHANGED`, label(row), `Status set to ${next}`);
    toast.success(`${label(row)} is now ${next}`);
  };

  const actionColumn: Column<T> = {
    header: "Actions",
    render: (row) => (
      <div className="flex items-center gap-1">
        <button type="button" title="Edit" aria-label={`Edit ${label(row)}`} onClick={() => setEditing(row)} className="p-1.5 rounded hover:bg-[var(--muted)] text-[var(--primary)]">
          <Pencil className="w-3.5 h-3.5" />
        </button>
        {toggle && (
          <button type="button" title={`Switch ${toggle[0]} / ${toggle[1]}`} aria-label={`Change status of ${label(row)}`} onClick={() => flip(row)} className="p-1.5 rounded hover:bg-[var(--muted)] text-amber-600">
            <Power className="w-3.5 h-3.5" />
          </button>
        )}
        <button type="button" title="Delete" aria-label={`Delete ${label(row)}`} onClick={() => remove(row)} className="p-1.5 rounded hover:bg-[var(--muted)] text-rose-600">
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    ),
  };

  return (
    <DashboardShell>
      <PageHeader
        title={title}
        description={description}
        breadcrumbs={[{ label: "Dashboard", href: "/dashboard" }, section, { label: crumb }]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {headerActions}
            <button type="button" onClick={() => setEditing("new")} className={btnPrimary}>
              <Plus className="w-3.5 h-3.5" /> Add {noun}
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {stats.map((s) => (
          <StatCard key={s.title} {...s} />
        ))}
      </div>

      <DataTable data={rows} columns={[...columns, actionColumn]} searchFields={searchFields} searchPlaceholder={`Search ${noun.toLowerCase()} records...`} exportFileName={exportName} />

      {children}

      {editing && (
        <FormModal
          title={editing === "new" ? `Add ${noun}` : `Edit ${noun}`}
          fields={fields}
          initial={editing === "new" ? undefined : toForm(editing)}
          onSubmit={save}
          onClose={() => setEditing(null)}
        />
      )}
    </DashboardShell>
  );
}

/** Unsaved edits layered over a persisted record. `save` commits, `discard` reverts. */
export function useDraft<T>(key: string, seed: T) {
  const [saved, setSaved] = useStore(key, seed);
  const [draft, setDraft] = useState<T | null>(null);
  const value = draft ?? saved;
  return {
    value,
    dirty: draft !== null,
    change: (next: T) => setDraft(next),
    save: () => {
      setSaved(value);
      setDraft(null);
    },
    discard: () => setDraft(null),
    saved,
    setSaved,
  };
}
