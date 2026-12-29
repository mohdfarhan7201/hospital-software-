"use client";

import React, { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable, Column } from "@/components/common/DataTable";
import { StatusBadge } from "@/components/common/StatusBadge";
import { useSurgeries, usePatients, useDoctors } from "@/lib/collections";
import { newId, todayISO } from "@/lib/store";
import { SurgeryRecord } from "@/types";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { useAccess, Modal, inputCls, btnPrimary, btnSecondary } from "@/app/ipd/_shared";
import { otRooms, parseSlot, formatSlot } from "../_ot";
import { SurgeryStep } from "../_actions";

const anesthetists = ["Dr. Neha Agarwal", "Dr. Sameer Joshi", "Dr. Farah Khan"];

function BookingForm({ onClose }: { onClose: () => void }) {
  const [surgeries, setSurgeries] = useSurgeries();
  const [patients] = usePatients();
  const [doctors] = useDoctors();
  const [form, setForm] = useState({
    uhid: "",
    surgeryName: "",
    surgeonId: "",
    anesthetist: anesthetists[0],
    otRoom: otRooms[0].name,
    date: todayISO(),
    time: "09:00",
    duration: "90",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const patient = patients.find((p) => p.uhid === form.uhid);
    const surgeon = doctors.find((d) => d.id === form.surgeonId);
    const duration = Number(form.duration);
    if (!patient || !surgeon || !form.surgeryName.trim() || !form.date || !form.time || !(duration >= 15)) {
      toast.error("Please complete every field (duration at least 15 minutes).");
      return;
    }
    const slot = formatSlot(form.date, form.time);
    const start = parseSlot(slot)!.minutes;
    const clash = surgeries.find((s) => {
      const other = parseSlot(s.scheduledTime);
      return (
        s.status !== "Completed" &&
        s.otRoom === form.otRoom &&
        other?.date === form.date &&
        start < other.minutes + s.durationMins &&
        other.minutes < start + duration
      );
    });
    if (clash) {
      toast.error(`${form.otRoom} is already booked at that time (${clash.surgeryNumber}).`);
      return;
    }
    const highest = Math.max(0, ...surgeries.map((s) => Number(s.surgeryNumber.split("-").pop()) || 0));
    const record: SurgeryRecord = {
      id: newId("surg"),
      surgeryNumber: `OT-${form.date.slice(0, 4)}-${String(highest + 1).padStart(3, "0")}`,
      uhid: patient.uhid,
      patientName: patient.fullName,
      surgeryName: form.surgeryName.trim(),
      otRoom: form.otRoom,
      leadSurgeon: surgeon.name,
      anesthetist: form.anesthetist,
      scheduledTime: slot,
      durationMins: duration,
      status: "Scheduled",
    };
    setSurgeries((prev) => [record, ...prev]);
    toast.success(`Surgery ${record.surgeryNumber} scheduled in ${record.otRoom}.`);
    onClose();
  };

  const set = (key: keyof typeof form, value: string) => setForm((f) => ({ ...f, [key]: value }));

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <label className="block font-semibold">
        Patient
        <select required value={form.uhid} onChange={(e) => set("uhid", e.target.value)} className={`${inputCls} mt-1`}>
          <option value="">Select patient...</option>
          {patients.map((p) => (
            <option key={p.id} value={p.uhid}>
              {p.fullName} ({p.uhid})
            </option>
          ))}
        </select>
      </label>
      <label className="block font-semibold">
        Procedure Name
        <input required value={form.surgeryName} onChange={(e) => set("surgeryName", e.target.value)} className={`${inputCls} mt-1`} />
      </label>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="block font-semibold">
          Lead Surgeon
          <select required value={form.surgeonId} onChange={(e) => set("surgeonId", e.target.value)} className={`${inputCls} mt-1`}>
            <option value="">Select surgeon...</option>
            {doctors.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name} ({d.department})
              </option>
            ))}
          </select>
        </label>
        <label className="block font-semibold">
          Anesthetist
          <select value={form.anesthetist} onChange={(e) => set("anesthetist", e.target.value)} className={`${inputCls} mt-1`}>
            {anesthetists.map((a) => (
              <option key={a}>{a}</option>
            ))}
          </select>
        </label>
        <label className="block font-semibold">
          OT Suite
          <select value={form.otRoom} onChange={(e) => set("otRoom", e.target.value)} className={`${inputCls} mt-1`}>
            {otRooms.map((r) => (
              <option key={r.name}>{r.name}</option>
            ))}
          </select>
        </label>
        <label className="block font-semibold">
          Duration (minutes)
          <input type="number" required min={15} max={900} value={form.duration} onChange={(e) => set("duration", e.target.value)} className={`${inputCls} mt-1`} />
        </label>
        <label className="block font-semibold">
          Date
          <input type="date" required min={todayISO()} value={form.date} onChange={(e) => set("date", e.target.value)} className={`${inputCls} mt-1`} />
        </label>
        <label className="block font-semibold">
          Start Time
          <input type="time" required value={form.time} onChange={(e) => set("time", e.target.value)} className={`${inputCls} mt-1`} />
        </label>
      </div>
      <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
        <button type="button" onClick={onClose} className={btnSecondary}>
          Cancel
        </button>
        <button type="submit" className={btnPrimary}>
          Confirm Surgery Slot
        </button>
      </div>
    </form>
  );
}

function SurgeryBoard() {
  const router = useRouter();
  const [surgeries, setSurgeries] = useSurgeries();
  const booking = useSearchParams().get("book") === "1";
  const [open, setOpen] = useState(booking);

  const close = () => {
    setOpen(false);
    if (booking) router.replace("/operation-theatre/surgeries");
  };

  const columns: Column<SurgeryRecord>[] = [
    { header: "OT ID", accessorKey: "surgeryNumber", sortable: true, cell: (s) => <span className="font-mono font-bold text-rose-600">{s.surgeryNumber}</span> },
    {
      header: "Patient",
      accessorKey: "patientName",
      sortable: true,
      cell: (s) => (
        <div>
          <p className="font-bold">{s.patientName}</p>
          <p className="text-[11px] text-slate-400 font-mono">{s.uhid}</p>
        </div>
      ),
    },
    { header: "Procedure Name", accessorKey: "surgeryName", cell: (s) => <span className="font-semibold">{s.surgeryName}</span> },
    { header: "OT Room", accessorKey: "otRoom" },
    { header: "Lead Surgeon", accessorKey: "leadSurgeon" },
    { header: "Schedule", accessorKey: "scheduledTime", sortable: true, cell: (s) => `${s.scheduledTime} (${s.durationMins}m)` },
    { header: "Status", accessorKey: "status", cell: (s) => <StatusBadge status={s.status} /> },
    {
      header: "Actions",
      cell: (s) => (
        <div className="flex items-center gap-2">
          <SurgeryStep surgery={s} />
          {(s.status === "Scheduled" || s.status === "Pre-Op Ready") && (
            <button
              type="button"
              className={`${btnSecondary} !text-rose-600`}
              onClick={() => {
                if (!window.confirm(`Cancel ${s.surgeryNumber} (${s.surgeryName}) for ${s.patientName}?`)) return;
                setSurgeries((prev) => prev.filter((x) => x.id !== s.id));
                toast.success(`Booking ${s.surgeryNumber} cancelled.`);
              }}
            >
              Cancel
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <div className="mb-3 flex justify-end">
        <button type="button" onClick={() => setOpen(true)} className={btnPrimary}>
          <Plus className="w-4 h-4" /> Schedule New Surgery
        </button>
      </div>
      <DataTable
        data={surgeries}
        columns={columns}
        searchPlaceholder="Search surgeries by procedure, surgeon, patient..."
        searchFields={["surgeryName", "patientName", "leadSurgeon", "surgeryNumber", "otRoom", "uhid"]}
        exportFileName="surgeries"
        filters={[
          {
            key: "status",
            label: "Statuses",
            options: ["Scheduled", "Pre-Op Ready", "In Progress", "Post-Op Recovery", "Completed"].map((s) => ({ label: s, value: s })),
          },
        ]}
      />
      {open && (
        <Modal title="Schedule New Surgical Procedure" onClose={close}>
          <BookingForm onClose={close} />
        </Modal>
      )}
    </>
  );
}

export default function SurgerySchedulingPage() {
  const { crumb } = useAccess();
  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[{ label: "NuvertOS", href: "/dashboard" }, crumb("Operation Theatre", "/operation-theatre"), { label: "Surgery Scheduling" }]}
        title="Operation Theatre Surgery Scheduling & Log"
        description="Elective and emergency procedures, lead surgeons, anesthetists and theatre bookings."
      />
      <Suspense fallback={null}>
        <SurgeryBoard />
      </Suspense>
    </DashboardShell>
  );
}
