"use client";

import React, { useState } from "react";
import { toast } from "sonner";
import { useAppointments, useDoctors, usePatients } from "@/lib/collections";
import { newId, todayISO } from "@/lib/store";
import { Appointment } from "@/types";
import {
  Modal,
  ModalActions,
  TIME_SLOTS,
  inputClass,
  labelClass,
  nextToken,
  patientOptionLabel,
} from "./shared";

interface Props {
  onClose: () => void;
  initialPatientId?: string;
  initialDoctorId?: string;
  initialDate?: string;
  initialSlot?: string;
  /** Walk-in: the patient is at the desk, so the token starts as "Checked In" today. */
  checkIn?: boolean;
}

/** Mount only while open, so the form starts fresh every time. */
export function BookAppointmentModal({
  onClose,
  initialPatientId = "",
  initialDoctorId = "",
  initialDate,
  initialSlot,
  checkIn = false,
}: Props) {
  const [patients, setPatients] = usePatients();
  const [doctors] = useDoctors();
  const [appointments, setAppointments] = useAppointments();

  const [patientId, setPatientId] = useState(initialPatientId);
  const [doctorId, setDoctorId] = useState(initialDoctorId);
  const [date, setDate] = useState(initialDate || todayISO());
  const [timeSlot, setTimeSlot] = useState(initialSlot || TIME_SLOTS[2]);
  const [visitType, setVisitType] = useState<Appointment["visitType"]>("New Visit");
  const [priority, setPriority] = useState<Appointment["priority"]>("Normal");
  const [reason, setReason] = useState("");

  const patient = patients.find((p) => p.id === patientId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const doctor = doctors.find((d) => d.id === doctorId);
    if (!patient) return toast.error("Please select a patient.");
    if (!doctor) return toast.error("Please select a consulting doctor.");
    if (!checkIn && date < todayISO()) return toast.error("Appointment date cannot be in the past.");

    const clash = appointments.find(
      (a) =>
        a.status !== "Cancelled" &&
        a.status !== "Completed" &&
        a.appointmentDate === date &&
        a.timeSlot === timeSlot &&
        (a.patientId === patient.id || (!checkIn && a.doctorId === doctor.id))
    );
    if (clash) {
      return toast.error(
        clash.patientId === patient.id
          ? `${patient.fullName} already has token ${clash.tokenNumber} in this slot.`
          : `${doctor.name} is already booked in this slot (token ${clash.tokenNumber}).`
      );
    }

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
      timeSlot,
      visitType,
      reason: reason.trim() || "Routine Consultation",
      status: checkIn ? "Checked In" : "Confirmed",
      priority,
      queueWaitingMins: 0,
    };

    setAppointments((prev) => [appointment, ...prev]);
    if (checkIn) {
      setPatients((prev) => prev.map((p) => (p.id === patient.id ? { ...p, lastVisitDate: date } : p)));
    }
    toast.success(`Token ${token} ${checkIn ? "checked in" : "booked"} for ${patient.fullName} with ${doctor.name}`);
    onClose();
  };

  return (
    <Modal
      title={checkIn ? "New OPD Visit" : "Book Appointment"}
      subtitle="Select the patient, consultant and OPD time slot."
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        <div>
          <label className={labelClass}>Patient</label>
          <select aria-label="Patient" required value={patientId} onChange={(e) => setPatientId(e.target.value)} className={inputClass}>
            <option value="">Select a registered patient</option>
            {patients.map((p) => (
              <option key={p.id} value={p.id}>
                {patientOptionLabel(p)}
              </option>
            ))}
          </select>
          {patient && (
            <p className="mt-1 text-[11px] text-slate-500">
              {[patient.address.street, patient.address.city, patient.address.state, patient.address.pincode]
                .filter(Boolean)
                .join(", ") || "No address on file"}
            </p>
          )}
        </div>

        <div>
          <label className={labelClass}>Consulting Doctor</label>
          <select aria-label="Consulting Doctor" required value={doctorId} onChange={(e) => setDoctorId(e.target.value)} className={inputClass}>
            <option value="">Select a doctor</option>
            {doctors.map((d) => (
              <option key={d.id} value={d.id} disabled={d.status === "On Leave"}>
                {d.name} ({d.department} - {d.opdRoom}){d.status === "On Leave" ? " - On Leave" : ""}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelClass}>Appointment Date</label>
            <input
              type="date"
              aria-label="Appointment Date"
              required
              min={todayISO()}
              value={date}
              readOnly={checkIn}
              onChange={(e) => setDate(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Time Slot</label>
            <select aria-label="Time Slot" value={timeSlot} onChange={(e) => setTimeSlot(e.target.value)} className={inputClass}>
              {TIME_SLOTS.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Visit Type</label>
            <select
              aria-label="Visit Type"
              value={visitType}
              onChange={(e) => setVisitType(e.target.value as Appointment["visitType"])}
              className={inputClass}
            >
              <option>New Visit</option>
              <option>Follow-up</option>
              <option>Emergency</option>
              <option>Virtual Consultation</option>
            </select>
          </div>
          <div>
            <label className={labelClass}>Priority</label>
            <select
              aria-label="Priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as Appointment["priority"])}
              className={inputClass}
            >
              <option>Normal</option>
              <option>Urgent</option>
              <option>VIP</option>
            </select>
          </div>
        </div>

        <div>
          <label className={labelClass}>Chief Complaint / Reason{checkIn ? "" : " (optional)"}</label>
          <textarea
            rows={2}
            required={checkIn}
            placeholder="e.g. Follow-up after ECHO"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className={inputClass}
          />
        </div>

        <ModalActions onCancel={onClose} submitLabel={checkIn ? "Generate Token & Check-In" : "Generate Token & Confirm"} />
      </form>
    </Modal>
  );
}
