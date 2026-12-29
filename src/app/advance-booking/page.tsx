"use client";

import React, { useState } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import {
  RoleLink,
  addDays,
  inputClass,
  labelClass,
  nextBillNumber,
  nextToken,
  patientOptionLabel,
  useCan,
} from "@/components/dashboard/shared";
import { useAppointments, useDoctors, useInvoices, usePatients } from "@/lib/collections";
import { newId, todayISO } from "@/lib/store";
import { formatDate } from "@/lib/utils";
import { Appointment, BillingInvoice } from "@/types";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";

const SLOTS = [
  "09:30 AM - 10:00 AM",
  "10:30 AM - 11:00 AM",
  "11:30 AM - 12:00 PM",
  "02:30 PM - 03:00 PM",
  "04:00 PM - 04:30 PM",
];
const CATEGORIES = [
  "Specialist Second Opinion",
  "Executive Comprehensive Health Check",
  "Pre-Operative Anaesthesia Assessment",
  "Post-Op Review Consultation",
];
const PAYMENT_MODES: BillingInvoice["paymentMethod"][] = ["Cash", "UPI", "Credit Card", "Net Banking"];

export default function AdvanceBookingPage() {
  const [patients] = usePatients();
  const [doctors] = useDoctors();
  const [appointments, setAppointments] = useAppointments();
  const [invoices, setInvoices] = useInvoices();
  const can = useCan();

  const today = todayISO();
  const [search, setSearch] = useState("");
  const [patientId, setPatientId] = useState("");
  const [doctorId, setDoctorId] = useState("");
  const [date, setDate] = useState(() => addDays(todayISO(), 1));
  const [slot, setSlot] = useState(SLOTS[0]);
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [deposit, setDeposit] = useState("");
  const [mode, setMode] = useState<BillingInvoice["paymentMethod"]>("Cash");

  const q = search.trim().toLowerCase();
  const matches = patients.filter(
    (p) => p.id === patientId || !q || `${p.fullName} ${p.uhid} ${p.mobile}`.toLowerCase().includes(q)
  );
  const upcoming = appointments
    .filter((a) => a.appointmentDate > today && a.status !== "Cancelled")
    .sort((a, b) => a.appointmentDate.localeCompare(b.appointmentDate));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const patient = patients.find((p) => p.id === patientId);
    const doctor = doctors.find((d) => d.id === doctorId);
    const amount = Number(deposit || 0);
    if (!patient || !doctor) return toast.error("Please select a patient and a consultant.");
    if (date <= today || date > addDays(today, 90)) {
      return toast.error("Advance bookings must be between tomorrow and 90 days ahead.");
    }
    if (!Number.isFinite(amount) || amount < 0) return toast.error("Deposit must be zero or a positive amount.");
    const clash = appointments.find(
      (a) =>
        a.status !== "Cancelled" &&
        a.appointmentDate === date &&
        a.timeSlot === slot &&
        (a.doctorId === doctor.id || a.patientId === patient.id)
    );
    if (clash) return toast.error(`This slot is already taken (token ${clash.tokenNumber}). Choose another slot.`);

    const token = nextToken(appointments);
    const appointment: Appointment = {
      id: newId("apt"),
      tokenNumber: token,
      patientId: patient.id,
      uhid: patient.uhid,
      patientName: patient.fullName,
      patientMobile: patient.mobile,
      patientAddress: patient.address,
      doctorId: doctor.id,
      doctorName: doctor.name,
      department: doctor.department,
      appointmentDate: date,
      timeSlot: slot,
      visitType: category === "Post-Op Review Consultation" ? "Follow-up" : "New Visit",
      reason: category,
      status: "Confirmed",
      priority: "Normal",
      queueWaitingMins: 0,
    };
    setAppointments((prev) => [appointment, ...prev]);

    let receipt = "";
    if (amount > 0) {
      receipt = nextBillNumber(invoices);
      const invoice: BillingInvoice = {
        id: newId("inv"),
        billNumber: receipt,
        uhid: patient.uhid,
        patientName: patient.fullName,
        patientMobile: patient.mobile,
        billingDate: today,
        department: doctor.department,
        items: [
          {
            description: `Advance booking deposit - ${category} (${token})`,
            category: "Consultation",
            quantity: 1,
            unitPrice: amount,
            taxPercent: 0,
            total: amount,
          },
        ],
        subtotal: amount,
        tax: 0,
        discount: 0,
        totalAmount: amount,
        paidAmount: amount,
        outstandingAmount: 0,
        paymentMethod: mode,
        status: "Paid",
      };
      setInvoices((prev) => [invoice, ...prev]);
    }

    toast.success(`Booked token ${token} for ${patient.fullName}${receipt ? `, receipt ${receipt}` : ""}.`);
    setPatientId("");
    setDoctorId("");
    setSearch("");
    setDeposit("");
  };

  const cancelBooking = (a: Appointment) => {
    if (!window.confirm(`Cancel booking ${a.tokenNumber} for ${a.patientName}? Any deposit must be refunded from Billing.`)) {
      return;
    }
    setAppointments((prev) => prev.map((x) => (x.id === a.id ? { ...x, status: "Cancelled" } : x)));
    toast.success(`Booking ${a.tokenNumber} cancelled.`);
  };

  const card = "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-6 shadow-xs";

  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[
          { label: "NuvertOS", href: "/dashboard" },
          { label: "Front Desk", href: can("/patients") ? "/patients" : undefined },
          { label: "Advance Booking" },
        ]}
        title="Advance Clinical Appointment & Procedure Booking"
        description="Reserve consulting slots and health checkups up to 90 days in advance."
      >
        <RoleLink
          href="/bookings"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> All Bookings
        </RoleLink>
      </PageHeader>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <div className={card}>
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div>
              <label className={labelClass}>Patient</label>
              <input
                aria-label="Search patient"
                placeholder="Filter by name, UHID or mobile"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className={`${inputClass} mb-2`}
              />
              <select aria-label="Select Registered Patient" required value={patientId} onChange={(e) => setPatientId(e.target.value)} className={inputClass}>
                <option value="">Select a registered patient ({matches.length})</option>
                {matches.map((p) => (
                  <option key={p.id} value={p.id}>
                    {patientOptionLabel(p)}
                  </option>
                ))}
              </select>
              <RoleLink href="/patients/new" className="inline-block mt-1 text-blue-600 font-semibold hover:underline">
                + Register a new patient
              </RoleLink>
            </div>

            <div>
              <label className={labelClass}>Consulting Specialist</label>
              <select aria-label="Consulting Specialist" required value={doctorId} onChange={(e) => setDoctorId(e.target.value)} className={inputClass}>
                <option value="">Select a specialist</option>
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} — {d.specialization} ({d.department})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>Advance Date</label>
                <input
                  type="date"
                  aria-label="Advance Date"
                  required
                  min={addDays(today, 1)}
                  max={addDays(today, 90)}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Preferred Slot</label>
                <select aria-label="Preferred Slot" value={slot} onChange={(e) => setSlot(e.target.value)} className={inputClass}>
                  {SLOTS.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className={labelClass}>Package / Visit Category</label>
                <select aria-label="Package / Visit Category" value={category} onChange={(e) => setCategory(e.target.value)} className={inputClass}>
                  {CATEGORIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClass}>Advance Deposit (₹, optional)</label>
                <input type="number" min={0} aria-label="Advance Deposit" value={deposit} onChange={(e) => setDeposit(e.target.value)} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Payment Mode</label>
                <select aria-label="Payment Mode" value={mode} onChange={(e) => setMode(e.target.value as BillingInvoice["paymentMethod"])} className={inputClass}>
                  {PAYMENT_MODES.map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end">
              <button type="submit" className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs">
                Confirm Advance Booking & Issue Token
              </button>
            </div>
          </form>
        </div>

        <div className={card}>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">Upcoming Bookings ({upcoming.length})</h2>
            <RoleLink href="/billing" className="text-xs font-semibold text-blue-600 hover:underline">
              Receipts →
            </RoleLink>
          </div>
          {upcoming.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400">No future bookings yet.</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {upcoming.map((a) => (
                <div key={a.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-slate-900 dark:text-slate-100">
                      {a.tokenNumber} • {a.patientName}
                    </p>
                    <p className="text-slate-500">
                      {formatDate(a.appointmentDate)}, {a.timeSlot} • {a.doctorName}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={a.status} />
                    <button onClick={() => cancelBooking(a)} className="text-rose-600 font-semibold hover:underline">
                      Cancel
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardShell>
  );
}
