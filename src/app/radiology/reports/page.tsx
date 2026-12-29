"use client";

import React, { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Printer, ZoomIn, ZoomOut, RotateCw, Contrast, FilePenLine } from "lucide-react";
import { toast } from "sonner";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { useAuth } from "@/contexts/AuthContext";
import { todayISO } from "@/lib/store";
import { formatDate } from "@/lib/utils";
import { FormModal, PrintStyles, btnPrimary, btnSecondary, inputCls } from "../../settings/_ui";
import { useHospitalProfile } from "../../settings/_data";
import { RadiologyOrder, useRadiologyOrders } from "../_data";

const VIEWS = ["AP View", "Lateral", "Bone Window", "Inverted"];
const VIEW_FILTERS: Record<string, string> = {
  "AP View": "none",
  Lateral: "grayscale(1)",
  "Bone Window": "grayscale(1) contrast(1.8)",
  Inverted: "grayscale(1) invert(1)",
};

function Viewer({ order }: { order: RadiologyOrder }) {
  const [zoom, setZoom] = useState(100);
  const [rotation, setRotation] = useState(0);
  const [contrast, setContrast] = useState(100);
  const [view, setView] = useState(VIEWS[0]);
  const tool = "p-1.5 rounded bg-zinc-800 hover:bg-zinc-700";
  const filter = `${VIEW_FILTERS[view] === "none" ? "" : VIEW_FILTERS[view]} brightness(0.95) contrast(${contrast}%)`;

  return (
    <div className="lg:col-span-6 bg-slate-950 rounded-2xl border border-slate-800 p-4 text-white flex flex-col justify-between shadow-2xl min-h-[450px]">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800 text-xs">
        <span className="font-mono text-emerald-400 font-bold">PACS VIEWER (sample image)</span>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setZoom((z) => Math.min(150, z + 10))} className={tool} title="Zoom In" aria-label="Zoom In">
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button type="button" onClick={() => setZoom((z) => Math.max(70, z - 10))} className={tool} title="Zoom Out" aria-label="Zoom Out">
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button type="button" onClick={() => setRotation((r) => r + 90)} className={tool} title="Rotate" aria-label="Rotate">
            <RotateCw className="w-3.5 h-3.5" />
          </button>
          <button type="button" onClick={() => setContrast((c) => (c >= 175 ? 75 : c + 25))} className={tool} title="Contrast Level" aria-label="Contrast Level">
            <Contrast className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setZoom(100);
              setRotation(0);
              setContrast(100);
              setView(VIEWS[0]);
            }}
            className={`${tool} text-[10px]`}
          >
            Reset
          </button>
        </div>
      </div>

      <div className="relative my-auto py-4 flex flex-col items-center justify-center overflow-hidden">
        <div className="relative w-full max-w-sm aspect-square rounded-xl bg-black border border-zinc-800 overflow-hidden flex items-center justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="https://images.unsplash.com/photo-1516549655169-df83a0774514?w=800&auto=format&fit=crop&q=80"
            alt={`${order.modality} scan of ${order.patientName}`}
            className="w-full h-full object-cover transition-transform duration-200"
            style={{ filter, transform: `scale(${zoom / 100}) rotate(${rotation}deg)` }}
          />
          <div className="absolute top-2 left-2 bg-black/70 px-2 py-0.5 rounded text-[10px] font-mono text-emerald-400">{view}</div>
        </div>

        <div className="flex flex-wrap justify-center items-center gap-2 mt-4 px-2 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800">
          <span className="text-[10px] text-zinc-400 font-mono">SERIES:</span>
          {VIEWS.map((v) => (
            <button type="button" key={v} onClick={() => setView(v)} className={`px-2 py-0.5 rounded text-[10px] ${view === v ? "font-bold bg-blue-600 text-white" : "bg-zinc-800 hover:bg-zinc-700 text-zinc-300"}`}>
              {v}
            </button>
          ))}
        </div>

        <p className="font-mono text-xs text-zinc-300 mt-2">
          {order.patientName} • {order.uhid}
        </p>
        <p className="text-[11px] text-zinc-400">{order.modality} • {order.bodyPart}</p>
      </div>

      <div className="flex items-center justify-between pt-3 border-t border-zinc-800 text-[10px] text-zinc-400 font-mono">
        <span>Contrast: {contrast}%</span>
        <span>Zoom: {zoom}%</span>
      </div>
    </div>
  );
}

function ReportWorkspace() {
  const [orders, setOrders] = useRadiologyOrders();
  const [profile] = useHospitalProfile();
  const { user } = useAuth();
  const requested = useSearchParams().get("order");
  const [picked, setPicked] = useState<string | null>(null);
  const [writing, setWriting] = useState(false);
  const order =
    orders.find((o) => o.orderNumber === (picked ?? requested)) ?? orders.find((o) => o.status === "Report Completed") ?? orders[0];
  const canWrite = ["Super Admin", "Hospital Admin", "Lab Technician", "Doctor"].includes(user.role);
  const final = order?.status === "Report Completed";

  if (!order) return <p className="text-sm text-center py-10 text-[var(--muted-foreground)]">No imaging orders yet.</p>;

  const sections = [
    ["CLINICAL INDICATION", order.indication],
    ["TECHNIQUE & PROJECTIONS", order.technique],
  ] as const;

  return (
    <>
      <div className="flex flex-wrap items-center gap-2 mb-4 text-xs">
        <select aria-label="Select imaging order" value={order.orderNumber} onChange={(e) => setPicked(e.target.value)} className={`${inputCls} !w-full sm:!w-auto max-w-full`}>
          {orders.map((o) => (
            <option key={o.id} value={o.orderNumber}>
              {o.orderNumber} — {o.patientName} ({o.status})
            </option>
          ))}
        </select>
        {canWrite && order.status !== "Scheduled" && (
          <button type="button" onClick={() => setWriting(true)} className={btnSecondary}>
            <FilePenLine className="w-3.5 h-3.5" /> {final ? "Amend Report" : "Write Report"}
          </button>
        )}
        {final && (
          <button type="button" onClick={() => window.print()} className={btnPrimary}>
            <Printer className="w-3.5 h-3.5" /> Print Radiology Report
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Viewer key={order.id} order={order} />

        <div className="print-area lg:col-span-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs text-xs space-y-4">
          <div className="border-b pb-3 border-slate-100 dark:border-slate-800 flex justify-between items-start gap-2">
            <div>
              <h2 className="font-bold text-sm">{profile.name}</h2>
              <p className="text-slate-500 text-[11px]">Department of Radiology & Imaging • Report ID: {order.orderNumber}</p>
              <p className="text-slate-500 text-[11px]">
                {order.patientName} ({order.uhid}) • {order.modality}: {order.bodyPart}
              </p>
              <p className="text-slate-500 text-[11px]">Referred by {order.referringDoctor}</p>
            </div>
            <StatusBadge status={order.status} />
          </div>

          {!final ? (
            <p className="py-8 text-center text-slate-500">
              {order.status === "Scheduled" ? "The scan has not been performed yet." : "The scan is done and awaiting the radiologist's report."}
            </p>
          ) : (
            <>
              {sections.map(([heading, text]) => (
                <div key={heading}>
                  <p className="font-bold uppercase tracking-wider text-[11px]">{heading}</p>
                  <p className="text-slate-600 dark:text-slate-300 mt-0.5">{text || "Not recorded"}</p>
                </div>
              ))}
              <div>
                <p className="font-bold uppercase tracking-wider text-[11px]">FINDINGS / OBSERVATIONS</p>
                <ul className="list-disc list-inside text-slate-600 dark:text-slate-300 space-y-1 mt-0.5">
                  {(order.findings ?? "").split("\n").filter(Boolean).map((line, i) => (
                    <li key={i}>{line}</li>
                  ))}
                </ul>
              </div>
              <div className="p-3 rounded-lg border border-blue-200 dark:border-blue-900 bg-blue-50/50 dark:bg-blue-950/40">
                <p className="font-bold text-xs">IMPRESSION:</p>
                <p className="mt-0.5 font-medium">{order.impression}</p>
              </div>
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <span className="text-[11px] text-slate-500">Signed off: {formatDate(order.reportedDate)}</span>
                <p className="font-bold">{order.radiologist}</p>
              </div>
            </>
          )}
        </div>
      </div>

      {writing && (
        <FormModal
          title={`Radiology Report • ${order.orderNumber}`}
          submitLabel="Finalize Report"
          fields={[
            { name: "indication", label: "Clinical Indication", type: "textarea", required: true },
            { name: "technique", label: "Technique", type: "textarea", required: true },
            { name: "findings", label: "Findings (one per line)", type: "textarea", required: true },
            { name: "impression", label: "Impression", type: "textarea", required: true },
            { name: "radiologist", label: "Reporting Radiologist", required: true, full: true },
          ]}
          initial={{
            indication: order.indication ?? "",
            technique: order.technique ?? "",
            findings: order.findings ?? "",
            impression: order.impression ?? "",
            radiologist: order.radiologist ?? user.name,
          }}
          onSubmit={(v) => {
            setOrders((prev) =>
              prev.map((o) =>
                o.id === order.id
                  ? { ...o, indication: v.indication, technique: v.technique, findings: v.findings, impression: v.impression, radiologist: v.radiologist, reportedDate: todayISO(), status: "Report Completed" }
                  : o
              )
            );
            toast.success(`Report ${order.orderNumber} finalized`);
          }}
          onClose={() => setWriting(false)}
        />
      )}
    </>
  );
}

export default function RadiologyReportViewPage() {
  return (
    <DashboardShell>
      <PrintStyles />
      <PageHeader
        breadcrumbs={[{ label: "NuvertOS", href: "/dashboard" }, { label: "Radiology" }, { label: "Imaging Report & PACS" }]}
        title="Radiology Report & PACS Viewer"
        description="Image viewer with structured radiologist findings."
      />
      <Suspense fallback={null}>
        <ReportWorkspace />
      </Suspense>
    </DashboardShell>
  );
}
