"use client";

import React, { useState } from "react";
import { CheckCircle2, Plus } from "lucide-react";
import { toast } from "sonner";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { usePatients } from "@/lib/collections";
import { useAuth } from "@/contexts/AuthContext";
import { newId } from "@/lib/store";
import { FormModal, FormValues, btnPrimary, btnSecondary, inputCls } from "../../settings/_ui";
import { BloodReq, COMPONENTS, ComponentKey, GROUPS, isExpired, useBloodBags, useBloodRequests } from "../_data";

export default function BloodRequestsPage() {
  const [requests, setRequests] = useBloodRequests();
  const [bags, setBags] = useBloodBags();
  const [patients] = usePatients();
  const { user } = useAuth();
  const [adding, setAdding] = useState(false);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All");
  const isBloodBank = ["Super Admin", "Hospital Admin", "Lab Technician"].includes(user.role);
  const patientOptions = patients.map((p) => `${p.fullName} (${p.uhid})`);

  const visible = requests.filter(
    (r) =>
      (status === "All" || r.status === status) &&
      `${r.requisitionNo} ${r.patientName} ${r.uhid} ${r.bloodGroup}`.toLowerCase().includes(search.trim().toLowerCase())
  );

  const update = (id: string, next: BloodReq["status"]) =>
    setRequests((prev) => prev.map((r) => (r.id === id ? { ...r, status: next } : r)));

  const issue = (r: BloodReq) => {
    const stock = bags
      .filter((b) => b.component === r.component && b.bloodGroup === r.bloodGroup && !isExpired(b))
      .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));
    if (stock.length < r.unitsRequested)
      return void toast.error(`Only ${stock.length} unit(s) of ${r.bloodGroup} ${r.component} in stock. ${r.unitsRequested} required.`);
    const used = new Set(stock.slice(0, r.unitsRequested).map((b) => b.id));
    setBags((prev) => prev.filter((b) => !used.has(b.id)));
    update(r.id, "Issued");
    toast.success(`${r.unitsRequested} unit(s) issued for ${r.requisitionNo}`);
  };

  const create = (v: FormValues) => {
    const patient = patients[patientOptions.indexOf(v.patient)];
    if (!patient) return "Select a patient";
    const units = Number(v.units);
    if (!Number.isInteger(units)) return "Units must be a whole number";
    setRequests((prev) => [
      {
        id: newId("br"),
        requisitionNo: `BREQ-${String(Math.max(40, ...prev.map((r) => Number(r.requisitionNo.split("-")[1]) || 0)) + 1).padStart(3, "0")}`,
        patientName: patient.fullName,
        uhid: patient.uhid,
        wardLocation: v.wardLocation,
        bloodGroup: v.bloodGroup,
        component: v.component as ComponentKey,
        unitsRequested: units,
        priority: v.priority as BloodReq["priority"],
        status: "Sample Received for Grouping",
      },
      ...prev,
    ]);
    toast.success("Blood requisition sent to the blood bank");
  };

  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[
          { label: "NuvertOS", href: "/dashboard" },
          { label: "Blood Bank", href: isBloodBank ? "/blood-bank" : undefined },
          { label: "Transfusion Requests" },
        ]}
        title="Blood Transfusion Requisitions & Issue"
        description="Request blood, confirm cross-match compatibility and issue units from stock."
        actions={
          <button type="button" onClick={() => setAdding(true)} className={btnPrimary}>
            <Plus className="w-4 h-4" /> New Requisition
          </button>
        }
      />

      <div className="flex flex-wrap gap-2 mb-3 text-xs">
        <input aria-label="Search requisitions" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search patient, requisition or group..." className={`${inputCls} !w-full sm:!w-72`} />
        <select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)} className={`${inputCls} !w-auto`}>
          {["All", "Sample Received for Grouping", "Cross-Matched Compatible", "Issued", "Cancelled"].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs text-xs">
        {visible.length === 0 && <p className="py-8 text-center text-slate-500">No requisitions match.</p>}
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {visible.map((r) => (
            <div key={r.id} className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-bold text-rose-600">{r.requisitionNo}</span>
                  <h3 className="font-bold text-sm">{r.patientName}</h3>
                  <span className="font-mono text-slate-400">({r.uhid})</span>
                  <span className="font-mono font-bold px-2 py-0.5 rounded bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-300">Group: {r.bloodGroup}</span>
                  <StatusBadge status={r.status} variant={r.status === "Issued" ? "success" : r.status === "Cancelled" ? "neutral" : r.status === "Cross-Matched Compatible" ? "info" : "warning"} />
                </div>
                <p className="text-slate-500 mt-1">
                  Required At: <strong>{r.wardLocation}</strong> • Component: <strong>{COMPONENTS[r.component].name} ({r.unitsRequested} Units)</strong>
                </p>
                <span
                  className={`inline-block mt-1 px-2 rounded text-[10px] font-bold ${
                    r.priority.includes("STAT") ? "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-400" : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  }`}
                >
                  {r.priority}
                </span>
              </div>

              <div className="self-end md:self-center flex flex-wrap items-center gap-2">
                {r.status === "Issued" && (
                  <span className="text-emerald-600 font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-4 h-4" /> Dispatched
                  </span>
                )}
                {(r.status === "Sample Received for Grouping" || r.status === "Cross-Matched Compatible") && (
                  <>
                    {isBloodBank && r.status === "Sample Received for Grouping" && (
                      <button
                        type="button"
                        onClick={() => {
                          update(r.id, "Cross-Matched Compatible");
                          toast.success(`${r.requisitionNo} cross-matched: compatible`);
                        }}
                        className={btnPrimary}
                      >
                        Confirm Cross-Match
                      </button>
                    )}
                    {isBloodBank && r.status === "Cross-Matched Compatible" && (
                      <button type="button" onClick={() => issue(r)} className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" /> Issue Blood Units
                      </button>
                    )}
                    {!isBloodBank && <span className="text-slate-500">Awaiting blood bank</span>}
                    <button
                      type="button"
                      onClick={() => {
                        if (!window.confirm(`Cancel requisition ${r.requisitionNo}?`)) return;
                        update(r.id, "Cancelled");
                        toast.success(`${r.requisitionNo} cancelled`);
                      }}
                      className={btnSecondary}
                    >
                      Cancel
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {adding && (
        <FormModal
          title="New Blood Requisition"
          submitLabel="Send Request"
          fields={[
            { name: "patient", label: "Patient", type: "select", options: patientOptions, full: true },
            { name: "bloodGroup", label: "Blood Group", type: "select", options: GROUPS },
            { name: "component", label: "Component", type: "select", options: Object.keys(COMPONENTS) },
            { name: "units", label: "Units", type: "number", required: true, min: 1, max: 10 },
            { name: "priority", label: "Priority", type: "select", options: ["Elective OT Reservation", "Emergency STAT"] },
            { name: "wardLocation", label: "Required At", required: true, placeholder: "Ward / OT", full: true },
          ]}
          initial={{ units: "1", bloodGroup: patients[0]?.bloodGroup ?? "A+" }}
          onSubmit={create}
          onClose={() => setAdding(false)}
        />
      )}
    </DashboardShell>
  );
}
