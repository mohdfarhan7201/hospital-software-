"use client";

import React, { useRef, useState } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { usePatients, useDoctors } from "@/lib/collections";
import { useStore, newId, todayISO } from "@/lib/store";
import { formatDate } from "@/lib/utils";
import { FileCheck, Plus, PenTool, Printer } from "lucide-react";
import { toast } from "sonner";
import { useAccess, Modal, PrintStyles, inputCls, cardCls, btnPrimary, btnSecondary } from "@/app/ipd/_shared";

interface ConsentRecord {
  id: string;
  patientName: string;
  uhid: string;
  consentType: string;
  doctorName: string;
  witnessName: string;
  dateSigned: string;
  status: "Digitally Signed" | "Pending Signature";
  signature?: string;
}

const consentSeed: ConsentRecord[] = [
  { id: "con-1", patientName: "Mohammed Irfan Siddiqui", uhid: "NU-2026-890234", consentType: "Informed Consent for Emergency Laparoscopic Appendectomy & General Anesthesia", doctorName: "Dr. Amitesh Mukherjee", witnessName: "Farida Siddiqui (Spouse)", dateSigned: "2026-11-17", status: "Digitally Signed" },
  { id: "con-2", patientName: "Vikramaditya Patel", uhid: "NU-2026-621874", consentType: "Total Knee Arthroplasty Surgical Consent & Blood Transfusion", doctorName: "Dr. Sandeep Chawla", witnessName: "Chirag Patel (Son)", dateSigned: "2026-11-16", status: "Digitally Signed" },
  { id: "con-3", patientName: "Ananya S. Sen", uhid: "NU-2026-512093", consentType: "High-Risk Pregnancy Admission & Emergency Cesarean Section Protocol", doctorName: "Dr. Meenakshi Sundaram", witnessName: "Subhash Sen (Father)", dateSigned: "", status: "Pending Signature" },
];

function SignaturePad({ onChange }: { onChange: (data: string) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);

  const point = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = e.currentTarget;
    const r = c.getBoundingClientRect();
    return [(e.clientX - r.left) * (c.width / r.width), (e.clientY - r.top) * (c.height / r.height)] as const;
  };

  return (
    <div>
      <canvas
        ref={canvasRef}
        width={460}
        height={120}
        aria-label="Patient or guardian signature pad"
        className="w-full h-28 rounded-lg border-2 border-dashed border-slate-300 !bg-white touch-none cursor-crosshair"
        onPointerDown={(e) => {
          drawing.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          const ctx = e.currentTarget.getContext("2d");
          if (!ctx) return;
          ctx.lineWidth = 2;
          ctx.strokeStyle = "#111";
          ctx.beginPath();
          ctx.moveTo(...point(e));
        }}
        onPointerMove={(e) => {
          if (!drawing.current) return;
          const ctx = e.currentTarget.getContext("2d");
          if (!ctx) return;
          ctx.lineTo(...point(e));
          ctx.stroke();
        }}
        onPointerUp={(e) => {
          if (!drawing.current) return;
          drawing.current = false;
          onChange(e.currentTarget.toDataURL());
        }}
      />
      <div className="flex justify-between text-slate-500 mt-1">
        <span>Draw the patient / guardian signature above</span>
        <button
          type="button"
          className="font-semibold text-blue-600"
          onClick={() => {
            const c = canvasRef.current;
            c?.getContext("2d")?.clearRect(0, 0, c.width, c.height);
            onChange("");
          }}
        >
          Clear
        </button>
      </div>
    </div>
  );
}

export default function ConsentManagementPage() {
  const [consents, setConsents] = useStore("consents", consentSeed);
  const [patients] = usePatients();
  const [doctors] = useDoctors();
  const { crumb } = useAccess();

  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("ALL");
  const [signing, setSigning] = useState<ConsentRecord | null>(null);
  const [viewing, setViewing] = useState<ConsentRecord | null>(null);
  const [signature, setSignature] = useState("");
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ uhid: "", consentType: "", doctorName: "", witnessName: "" });

  const q = query.trim().toLowerCase();
  const list = consents.filter(
    (c) => (status === "ALL" || c.status === status) && (!q || `${c.patientName} ${c.uhid} ${c.consentType} ${c.doctorName}`.toLowerCase().includes(q))
  );

  const handleSign = () => {
    if (!signing) return;
    if (!signature) {
      toast.error("Please capture a signature first.");
      return;
    }
    setConsents((prev) => prev.map((c) => (c.id === signing.id ? { ...c, status: "Digitally Signed", signature, dateSigned: todayISO() } : c)));
    setSigning(null);
    setSignature("");
    toast.success("Consent signed and sealed.");
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const patient = patients.find((p) => p.uhid === form.uhid);
    if (!patient || !form.consentType.trim() || !form.doctorName || !form.witnessName.trim()) {
      toast.error("Please fill in every field.");
      return;
    }
    setConsents((prev) => [
      { id: newId("con"), patientName: patient.fullName, uhid: patient.uhid, consentType: form.consentType.trim(), doctorName: form.doctorName, witnessName: form.witnessName.trim(), dateSigned: "", status: "Pending Signature" },
      ...prev,
    ]);
    setForm({ uhid: "", consentType: "", doctorName: "", witnessName: "" });
    setCreating(false);
    toast.success(`Consent form created for ${patient.fullName}.`);
  };

  return (
    <DashboardShell>
      <PrintStyles />
      <div className="print:hidden">
        <PageHeader
          breadcrumbs={[{ label: "NuvertOS", href: "/dashboard" }, crumb("Clinical Care", "/clinical"), { label: "Consent Management" }]}
          title="Informed Surgical & Clinical Consent Management"
          description="Medico-legal informed consent documentation, high-risk surgical approvals, and digital signatures."
        >
          <button type="button" onClick={() => setCreating(true)} className={btnPrimary}>
            <Plus className="w-4 h-4" /> New Consent
          </button>
        </PageHeader>

        <div className={`${cardCls} p-5 space-y-4 text-xs`}>
          <div className="flex flex-col sm:flex-row gap-2">
            <input aria-label="Search consents" placeholder="Search patient, UHID, procedure or doctor..." value={query} onChange={(e) => setQuery(e.target.value)} className={inputCls} />
            <select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)} className={`${inputCls} sm:!w-52`}>
              <option value="ALL">All Statuses</option>
              <option>Pending Signature</option>
              <option>Digitally Signed</option>
            </select>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {list.length === 0 && <p className="py-8 text-center text-slate-400">No consent forms match.</p>}
            {list.map((item) => (
              <div key={item.id} className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold text-sm">{item.patientName}</h3>
                    <span className="font-mono text-slate-400">({item.uhid})</span>
                    <StatusBadge status={item.status} />
                  </div>
                  <p className="font-semibold text-blue-600 mt-1">{item.consentType}</p>
                  <p className="text-slate-500 mt-0.5">
                    Physician: {item.doctorName} • Witness: {item.witnessName} • Signed: {item.dateSigned ? formatDate(item.dateSigned) : "Not yet"}
                  </p>
                </div>
                <div className="self-end md:self-center">
                  {item.status === "Pending Signature" ? (
                    <button
                      type="button"
                      onClick={() => {
                        setSignature("");
                        setSigning(item);
                      }}
                      className={btnPrimary}
                    >
                      <PenTool className="w-3.5 h-3.5" /> e-Sign Document
                    </button>
                  ) : (
                    <button type="button" onClick={() => setViewing(item)} className={btnSecondary}>
                      <FileCheck className="w-3.5 h-3.5 text-emerald-600" /> View Signed Form
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {signing && (
        <Modal title="Execute Informed Consent" onClose={() => setSigning(null)}>
          <p className="text-slate-500">
            I, or my legal guardian, acknowledge that the planned clinical procedure, risks, benefits and alternative therapies have been explained in full.
          </p>
          <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800">
            <p className="font-bold">{signing.consentType}</p>
            <p className="text-slate-500 mt-1">
              Patient: {signing.patientName} ({signing.uhid})
            </p>
          </div>
          <SignaturePad onChange={setSignature} />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setSigning(null)} className={btnSecondary}>
              Cancel
            </button>
            <button type="button" onClick={handleSign} disabled={!signature} className={btnPrimary}>
              Confirm & Seal Digitally
            </button>
          </div>
        </Modal>
      )}

      {viewing && (
        <Modal title="Signed Consent Form" onClose={() => setViewing(null)}>
          <div className="space-y-2 print:text-black">
            <h2 className="text-sm font-bold">Informed Consent</h2>
            <p className="font-semibold">{viewing.consentType}</p>
            <p>Patient: {viewing.patientName} ({viewing.uhid})</p>
            <p>Physician: {viewing.doctorName}</p>
            <p>Witness: {viewing.witnessName}</p>
            <p>Signed on: {formatDate(viewing.dateSigned)}</p>
            <p className="text-slate-500">
              The planned procedure, its risks, benefits and alternatives were explained in full and consent was given.
            </p>
            {viewing.signature ? (
              <img src={viewing.signature} alt="Signature" className="h-20 !bg-white border rounded" />
            ) : (
              <p className="italic">Signed on paper; original held in medical records.</p>
            )}
          </div>
          <div className="flex justify-end gap-2 print:hidden">
            <button type="button" onClick={() => setViewing(null)} className={btnSecondary}>
              Close
            </button>
            <button type="button" onClick={() => window.print()} className={btnPrimary}>
              <Printer className="w-3.5 h-3.5" /> Print
            </button>
          </div>
        </Modal>
      )}

      {creating && (
        <Modal title="New Consent Form" onClose={() => setCreating(false)}>
          <form onSubmit={handleCreate} className="space-y-3">
            <label className="block font-semibold">
              Patient
              <select required value={form.uhid} onChange={(e) => setForm({ ...form, uhid: e.target.value })} className={`${inputCls} mt-1`}>
                <option value="">Select patient...</option>
                {patients.map((p) => (
                  <option key={p.id} value={p.uhid}>
                    {p.fullName} ({p.uhid})
                  </option>
                ))}
              </select>
            </label>
            <label className="block font-semibold">
              Procedure / Consent Type
              <input required value={form.consentType} onChange={(e) => setForm({ ...form, consentType: e.target.value })} className={`${inputCls} mt-1`} />
            </label>
            <label className="block font-semibold">
              Physician
              <select required value={form.doctorName} onChange={(e) => setForm({ ...form, doctorName: e.target.value })} className={`${inputCls} mt-1`}>
                <option value="">Select doctor...</option>
                {doctors.map((d) => (
                  <option key={d.id}>{d.name}</option>
                ))}
              </select>
            </label>
            <label className="block font-semibold">
              Witness (name & relation)
              <input required value={form.witnessName} onChange={(e) => setForm({ ...form, witnessName: e.target.value })} className={`${inputCls} mt-1`} />
            </label>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setCreating(false)} className={btnSecondary}>
                Cancel
              </button>
              <button type="submit" className={btnPrimary}>
                Create Form
              </button>
            </div>
          </form>
        </Modal>
      )}
    </DashboardShell>
  );
}
