"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Activity, FileText, Plus, Syringe, X } from "lucide-react";
import { toast } from "sonner";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable, Column } from "@/components/common/DataTable";
import { StatusBadge } from "@/components/common/StatusBadge";
import { useDoctors, useLabRequests, useLabTests, usePatients } from "@/lib/collections";
import { canAccess } from "@/config/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { newId } from "@/lib/store";
import { LabRequest } from "@/types";
import { Modal, btnPrimary, btnSecondary, inputCls } from "../../settings/_ui";
import { timestampNow } from "../_data";

function NewRequest({ onClose }: { onClose: () => void }) {
  const [patients] = usePatients();
  const [doctors] = useDoctors();
  const [tests] = useLabTests();
  const [, setRequests] = useLabRequests();
  const { user } = useAuth();
  const [uhid, setUhid] = useState("");
  const [doctor, setDoctor] = useState(() => (doctors.some((d) => d.name === user.name) ? user.name : ""));
  const [chosen, setChosen] = useState<string[]>([]);
  const [urgent, setUrgent] = useState(false);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const patient = patients.find((p) => p.uhid === uhid);
    if (!patient) return void toast.error("Select a patient");
    if (!doctor) return void toast.error("Select the ordering doctor");
    if (!chosen.length) return void toast.error("Select at least one test");
    setRequests((prev) => [
      {
        id: newId("req"),
        requestNumber: `LR-2026-${String(Math.max(411, ...prev.map((r) => Number(r.requestNumber.split("-")[2]) || 0)) + 1).padStart(5, "0")}`,
        uhid: patient.uhid,
        patientName: patient.fullName,
        doctorName: doctor,
        requestDate: timestampNow(),
        tests: chosen,
        status: "Sample Pending",
        urgent,
      },
      ...prev,
    ]);
    toast.success(`Lab request raised for ${patient.fullName}`);
    onClose();
  };

  return (
    <Modal title="New Lab Request" subtitle="The request goes to sample collection" onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        <label className="block">
          <span className="block font-semibold mb-1">Patient *</span>
          <select value={uhid} onChange={(e) => setUhid(e.target.value)} className={inputCls} autoFocus>
            <option value="">Select patient</option>
            {patients.map((p) => (
              <option key={p.id} value={p.uhid}>
                {p.fullName} ({p.uhid})
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="block font-semibold mb-1">Ordering Doctor *</span>
          <select value={doctor} onChange={(e) => setDoctor(e.target.value)} className={inputCls}>
            <option value="">Select doctor</option>
            {doctors.map((d) => (
              <option key={d.id}>{d.name}</option>
            ))}
          </select>
        </label>
        <fieldset>
          <legend className="font-semibold mb-1">Tests *</legend>
          <div className="max-h-44 overflow-y-auto space-y-1 border border-[var(--border)] rounded-lg p-2">
            {tests.map((t) => (
              <label key={t.id} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={chosen.includes(t.name)}
                  onChange={(e) => setChosen((c) => (e.target.checked ? [...c, t.name] : c.filter((n) => n !== t.name)))}
                />
                {t.name}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={urgent} onChange={(e) => setUrgent(e.target.checked)} /> STAT / Urgent
        </label>
        <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border)]">
          <button type="button" onClick={onClose} className={btnSecondary}>
            Cancel
          </button>
          <button type="submit" className={btnPrimary}>
            Raise Request
          </button>
        </div>
      </form>
    </Modal>
  );
}

const STATUSES = ["Sample Pending", "Sample Collected", "Processing", "Completed", "Critical Alert"];

export default function LabRequestsPage() {
  const [requests, setRequests] = useLabRequests();
  const { user } = useAuth();
  const [adding, setAdding] = useState(false);
  const link = "text-xs font-semibold text-blue-600 hover:underline flex items-center gap-1";

  const columns: Column<LabRequest>[] = [
    { header: "Req No.", key: "requestNumber", sortable: true, render: (r) => <span className="font-mono font-bold text-xs text-blue-600">{r.requestNumber}</span> },
    {
      header: "Patient",
      key: "patientName",
      sortable: true,
      render: (r) => (
        <div>
          <p className="font-bold">
            {r.patientName}
            {r.urgent && <span className="ml-1 px-1.5 rounded text-[10px] bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-400">STAT</span>}
          </p>
          <p className="text-[11px] text-slate-400 font-mono">{r.uhid}</p>
        </div>
      ),
    },
    { header: "Ordering Doctor", key: "doctorName" },
    {
      header: "Tests",
      render: (r) => (
        <span className="text-xs truncate max-w-xs block" title={r.tests.join(", ")}>
          {r.tests.join(", ")}
        </span>
      ),
    },
    { header: "Date Ordered", key: "requestDate", sortable: true },
    { header: "Status", key: "status", render: (r) => <StatusBadge status={r.status} /> },
    {
      header: "Actions",
      render: (r) => (
        <div className="flex items-center gap-3">
          {r.status === "Sample Pending" && canAccess(user.role, "/laboratory/samples") && (
            <Link href="/laboratory/samples" className={link}>
              <Syringe className="w-3.5 h-3.5" /> Collect
            </Link>
          )}
          {(r.status === "Sample Collected" || r.status === "Processing") && canAccess(user.role, "/laboratory/results") && (
            <Link href={`/laboratory/results?req=${r.requestNumber}`} className={link}>
              <Activity className="w-3.5 h-3.5" /> Enter Results
            </Link>
          )}
          {(r.status === "Completed" || r.status === "Critical Alert") && (
            <Link href={`/laboratory/reports?req=${r.requestNumber}`} className={link}>
              <FileText className="w-3.5 h-3.5" /> Report
            </Link>
          )}
          {r.status === "Sample Pending" && (
            <button
              type="button"
              onClick={() => {
                if (!window.confirm(`Cancel lab request ${r.requestNumber}?`)) return;
                setRequests((prev) => prev.filter((x) => x.id !== r.id));
                toast.success(`${r.requestNumber} cancelled`);
              }}
              className="text-xs font-semibold text-rose-600 hover:underline flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" /> Cancel
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[{ label: "NuvertOS", href: "/dashboard" }, { label: "Laboratory" }, { label: "Test Requests" }]}
        title="Laboratory Test Requisitions"
        description="All ordered investigations and their progress."
        actions={
          <button type="button" onClick={() => setAdding(true)} className={btnPrimary}>
            <Plus className="w-4 h-4" /> New Lab Request
          </button>
        }
      />

      <DataTable
        data={requests}
        columns={columns}
        searchPlaceholder="Search by patient, requisition no, doctor..."
        searchFields={["requestNumber", "patientName", "uhid", "doctorName"]}
        filters={[{ key: "status", label: "Statuses", options: STATUSES.map((s) => ({ label: s, value: s })) }]}
        exportFileName="lab-requests"
      />

      {adding && <NewRequest onClose={() => setAdding(false)} />}
    </DashboardShell>
  );
}
