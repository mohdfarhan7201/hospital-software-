"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Eye, Plus, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable, Column } from "@/components/common/DataTable";
import { StatusBadge } from "@/components/common/StatusBadge";
import { useDoctors, usePatients } from "@/lib/collections";
import { useAuth } from "@/contexts/AuthContext";
import { newId } from "@/lib/store";
import { FormModal, FormValues, btnPrimary } from "../../settings/_ui";
import { MODALITIES, RadiologyOrder, useRadiologyOrders } from "../_data";

export default function RadiologyRequestsPage() {
  const [orders, setOrders] = useRadiologyOrders();
  const [patients] = usePatients();
  const [doctors] = useDoctors();
  const { user } = useAuth();
  const [adding, setAdding] = useState(false);
  const patientOptions = patients.map((p) => `${p.fullName} (${p.uhid})`);
  const canScan = ["Super Admin", "Hospital Admin", "Lab Technician"].includes(user.role);

  const create = (v: FormValues) => {
    const patient = patients[patientOptions.indexOf(v.patient)];
    if (!patient) return "Select a patient";
    setOrders((prev) => [
      {
        id: newId("rad"),
        orderNumber: `RAD-2026-${Math.max(900, ...prev.map((o) => Number(o.orderNumber.split("-")[2]) || 0)) + 1}`,
        uhid: patient.uhid,
        patientName: patient.fullName,
        modality: v.modality,
        bodyPart: v.bodyPart,
        referringDoctor: v.doctor,
        priority: v.priority as RadiologyOrder["priority"],
        status: "Scheduled",
        indication: v.indication,
      },
      ...prev,
    ]);
    toast.success("Imaging order created");
  };

  const columns: Column<RadiologyOrder>[] = [
    { header: "Order ID", key: "orderNumber", sortable: true, render: (r) => <span className="font-mono font-bold text-xs text-blue-600">{r.orderNumber}</span> },
    {
      header: "Patient",
      key: "patientName",
      sortable: true,
      render: (r) => (
        <div>
          <p className="font-bold">{r.patientName}</p>
          <p className="text-[11px] text-slate-400 font-mono">{r.uhid}</p>
        </div>
      ),
    },
    { header: "Modality", key: "modality", sortable: true },
    { header: "Study", key: "bodyPart" },
    { header: "Referring Consultant", key: "referringDoctor" },
    {
      header: "Priority",
      key: "priority",
      render: (r) => (
        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${r.priority.includes("STAT") ? "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-400" : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"}`}>
          {r.priority}
        </span>
      ),
    },
    { header: "Status", key: "status", render: (r) => <StatusBadge status={r.status} /> },
    {
      header: "Actions",
      render: (r) => (
        <div className="flex items-center gap-3">
          {canScan && r.status === "Scheduled" && (
            <button
              type="button"
              onClick={() => {
                setOrders((prev) => prev.map((o) => (o.id === r.id ? { ...o, status: "Scan Completed" } : o)));
                toast.success(`${r.orderNumber} marked as scanned`);
              }}
              className="text-xs font-semibold text-emerald-600 hover:underline flex items-center gap-1"
            >
              <CheckCircle2 className="w-3.5 h-3.5" /> Scan Done
            </button>
          )}
          <Link href={`/radiology/reports?order=${r.orderNumber}`} className="text-xs font-semibold text-blue-600 hover:underline flex items-center gap-1">
            <Eye className="w-3.5 h-3.5" /> {r.status === "Report Completed" ? "View Report" : "Open"}
          </Link>
        </div>
      ),
    },
  ];

  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[{ label: "NuvertOS", href: "/dashboard" }, { label: "Radiology" }, { label: "Imaging Requests" }]}
        title="Radiology & Imaging Requisitions"
        description="X-Ray, CT, MRI, ultrasound and mammography orders."
        actions={
          <button type="button" onClick={() => setAdding(true)} className={btnPrimary}>
            <Plus className="w-4 h-4" /> New Imaging Order
          </button>
        }
      />

      <DataTable
        data={orders}
        columns={columns}
        searchPlaceholder="Search orders by patient, modality or study..."
        searchFields={["orderNumber", "patientName", "uhid", "modality", "bodyPart"]}
        filters={[
          { key: "status", label: "Statuses", options: ["Scheduled", "Scan Completed", "Reporting", "Report Completed"].map((s) => ({ label: s, value: s })) },
          { key: "modality", label: "Modalities", options: MODALITIES.map((s) => ({ label: s, value: s })) },
        ]}
        exportFileName="radiology-orders"
      />

      {adding && (
        <FormModal
          title="New Imaging Order"
          submitLabel="Place Order"
          fields={[
            { name: "patient", label: "Patient", type: "select", options: patientOptions, full: true },
            { name: "modality", label: "Modality", type: "select", options: MODALITIES },
            { name: "priority", label: "Priority", type: "select", options: ["Routine Outpatient", "Emergency STAT"] },
            { name: "bodyPart", label: "Study / Body Part", required: true, full: true },
            { name: "doctor", label: "Referring Consultant", type: "select", options: doctors.map((d) => d.name), full: true },
            { name: "indication", label: "Clinical Indication", type: "textarea" },
          ]}
          initial={user.role === "Doctor" && doctors.some((d) => d.name === user.name) ? { doctor: user.name } : undefined}
          onSubmit={create}
          onClose={() => setAdding(false)}
        />
      )}
    </DashboardShell>
  );
}
