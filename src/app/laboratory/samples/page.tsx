"use client";

import React, { useState } from "react";
import { QrCode, CheckCircle2, Printer, FlaskConical } from "lucide-react";
import { toast } from "sonner";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { useLabRequests, useLabTests } from "@/lib/collections";
import { useAuth } from "@/contexts/AuthContext";
import { LabRequest } from "@/types";
import { Modal, PrintStyles, btnPrimary, btnSecondary, inputCls } from "../../settings/_ui";

const TUBES: Record<string, string> = {
  Blood: "Lavender Top (K2-EDTA)",
  Serum: "Gold Top (SST / Gel Separator)",
  Urine: "Sterile Urine Container",
  Swab: "Sterile Swab Tube",
  Tissue: "Formalin Jar",
};

const barcodeOf = (r: LabRequest) => `BC-${r.requestNumber.split("-").pop()}`;

export default function PhlebotomySamplesPage() {
  const [requests, setRequests] = useLabRequests();
  const [tests] = useLabTests();
  const { user } = useAuth();
  const [search, setSearch] = useState("");
  const [show, setShow] = useState("Open");
  const [label, setLabel] = useState<LabRequest | null>(null);
  const isLab = ["Super Admin", "Hospital Admin", "Lab Technician"].includes(user.role);

  const tubes = (r: LabRequest) =>
    Array.from(
      new Set(
        r.tests.map((name) => {
          const test = tests.find((t) => t.name === name);
          if (test) return TUBES[test.sampleType];
          return /blood count|cbc|hba1c/i.test(name) ? TUBES.Blood : TUBES.Serum;
        })
      )
    ).join(", ");

  const setStatus = (r: LabRequest, status: LabRequest["status"], message: string) => {
    setRequests((prev) => prev.map((x) => (x.id === r.id ? { ...x, status } : x)));
    toast.success(message);
  };

  const visible = requests.filter((r) => {
    const open = r.status === "Sample Pending" || r.status === "Sample Collected";
    return (
      (show === "All" || (show === "Open" ? open : r.status === show)) &&
      `${barcodeOf(r)} ${r.requestNumber} ${r.patientName} ${r.uhid}`.toLowerCase().includes(search.trim().toLowerCase())
    );
  });

  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[{ label: "NuvertOS", href: "/dashboard" }, { label: "Laboratory" }, { label: "Phlebotomy Samples" }]}
        title="Specimen Collection & Barcode Tracking"
        description="Collect pending samples and receive them at the laboratory bench."
      />

      <div className="flex flex-wrap gap-2 mb-3 text-xs">
        <input aria-label="Search samples" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search barcode, patient or UHID..." className={`${inputCls} !w-full sm:!w-72`} />
        <select aria-label="Filter samples" value={show} onChange={(e) => setShow(e.target.value)} className={`${inputCls} !w-auto`}>
          <option value="Open">Open samples</option>
          <option value="Sample Pending">Awaiting collection</option>
          <option value="Sample Collected">In transit</option>
          <option value="Processing">At bench</option>
          <option value="All">All</option>
        </select>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs text-xs">
        {visible.length === 0 && <p className="py-8 text-center text-slate-500">No samples to show.</p>}
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {visible.map((r) => (
            <div key={r.id} className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-bold bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded text-blue-600 flex items-center gap-1">
                    <QrCode className="w-3.5 h-3.5" /> {barcodeOf(r)}
                  </span>
                  <h3 className="font-bold text-sm">{r.patientName}</h3>
                  <span className="font-mono text-slate-400">({r.uhid})</span>
                  <StatusBadge status={r.status} />
                </div>
                <p className="font-semibold text-blue-600 dark:text-blue-400 mt-1">Investigation: {r.tests.join(", ")}</p>
                <p className="text-slate-500 mt-0.5">
                  Specimen: <strong>{tubes(r)}</strong> • Ordered: {r.requestDate}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 self-end md:self-center">
                {r.status === "Sample Pending" && (
                  <button type="button" onClick={() => setStatus(r, "Sample Collected", `Sample ${barcodeOf(r)} collected`)} className={btnPrimary}>
                    <CheckCircle2 className="w-3.5 h-3.5" /> Collect Sample
                  </button>
                )}
                {r.status === "Sample Collected" && isLab && (
                  <button type="button" onClick={() => setStatus(r, "Processing", `Sample ${barcodeOf(r)} received at bench`)} className={btnPrimary}>
                    <FlaskConical className="w-3.5 h-3.5" /> Receive at Bench
                  </button>
                )}
                <button type="button" onClick={() => setLabel(r)} className={btnSecondary}>
                  <Printer className="w-3.5 h-3.5" /> Barcode Label
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {label && (
        <Modal title="Barcode Label" onClose={() => setLabel(null)}>
          <PrintStyles />
          <div className="print-area border border-dashed border-[var(--border)] rounded-lg p-4 text-center bg-white text-black">
            <div
              aria-hidden="true"
              className="h-12 mx-auto w-52"
              style={{ background: "repeating-linear-gradient(90deg,#000 0 2px,#fff 2px 4px,#000 4px 7px,#fff 7px 9px,#000 9px 10px,#fff 10px 14px)", printColorAdjust: "exact" }}
            />
            <p className="font-mono font-bold mt-1">{barcodeOf(label)}</p>
            <p className="font-bold">{label.patientName}</p>
            <p className="font-mono">{label.uhid}</p>
            <p>{tubes(label)}</p>
          </div>
          <div className="flex justify-end gap-2 mt-3">
            <button type="button" onClick={() => setLabel(null)} className={btnSecondary}>
              Close
            </button>
            <button type="button" onClick={() => window.print()} className={btnPrimary}>
              <Printer className="w-3.5 h-3.5" /> Print Label
            </button>
          </div>
        </Modal>
      )}
    </DashboardShell>
  );
}
