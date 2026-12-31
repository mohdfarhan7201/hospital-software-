"use client";

import React, { useEffect, useState } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { BookAppointmentModal } from "@/components/dashboard/BookAppointmentModal";
import { RoleLink, useCan } from "@/components/dashboard/shared";
import { useAuth } from "@/contexts/AuthContext";
import { useAppointments, usePatients } from "@/lib/collections";
import { newId, todayISO, useStore } from "@/lib/store";
import { formatDate } from "@/lib/utils";
import { Appointment } from "@/types";
import {
  Video,
  Copy,
  PhoneOff,
  MessageSquare,
  FileText,
  User,
  Send,
  Pill,
  Plus,
} from "lucide-react";
import { toast } from "sonner";

type ChatMessage = { id: string; sender: string; time: string; text: string };
const NO_CHATS: Record<string, ChatMessage[]> = {};
const NO_NOTES: Record<string, string> = {};
const NO_ROOMS: Record<string, string> = {};

/** Long random name, so nobody can guess a patient's room. */
const newRoomName = () =>
  `NuvertOS-${Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, "0")).join("")}`;
const roomUrl = (room: string) => `https://meet.jit.si/${room}`;

/** Mounted only while the call is live, so it restarts from zero. */
function CallTimer() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, []);
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    <>
      {pad(Math.floor(seconds / 60))}:{pad(seconds % 60)}
    </>
  );
}

export default function VirtualClinicPage() {
  const [appointments, setAppointments] = useAppointments();
  const [patients, setPatients] = usePatients();
  const { user } = useAuth();
  const can = useCan();
  const [chats, setChats] = useStore("virtualClinicChats", NO_CHATS);
  const [savedNotes, setSavedNotes] = useStore("virtualClinicNotes", NO_NOTES);

  const [selectedId, setSelectedId] = useState("");
  const [callId, setCallId] = useState<string | null>(null);
  const [rooms, setRooms] = useStore("virtualClinicRooms", NO_ROOMS);
  const [chatMessage, setChatMessage] = useState("");
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [booking, setBooking] = useState(false);

  const sessions = appointments.filter((a) => a.visitType === "Virtual Consultation" && a.status !== "Cancelled");
  const session =
    sessions.find((a) => a.id === selectedId) ?? sessions.find((a) => a.status !== "Completed") ?? sessions[0];
  const patient = patients.find((p) => p.uhid === session?.uhid);
  const inCall = !!session && callId === session.id;
  const chat = session ? (chats[session.id] ?? []) : [];
  const note = session ? (drafts[session.id] ?? savedNotes[session.id] ?? "") : "";
  const clinical = can("/clinical/notes");

  const setStatus = (id: string, status: Appointment["status"]) =>
    setAppointments((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)));

  const link = session && rooms[session.id] ? roomUrl(rooms[session.id]) : "";

  const ensureRoom = (id: string) => {
    if (rooms[id]) return rooms[id];
    const room = newRoomName();
    setRooms((prev) => ({ ...prev, [id]: room }));
    return room;
  };

  const copyLink = async () => {
    if (!session) return;
    const url = roomUrl(ensureRoom(session.id));
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Patient link copied.");
    } catch {
      toast.info("Select the link below and copy it.");
    }
  };

  const sendWhatsApp = () => {
    if (!session) return;
    const digits = (patient?.mobile ?? "").replace(/\D/g, "");
    if (digits.length < 10) {
      toast.error("This patient has no valid mobile number.");
      return;
    }
    const text = `Dear ${session.patientName}, join your video consultation with ${session.doctorName} on ${formatDate(session.appointmentDate)} at ${session.timeSlot}: ${roomUrl(ensureRoom(session.id))}`;
    const number = digits.length === 10 ? `91${digits}` : digits;
    window.open(`https://wa.me/${number}?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
  };

  const startCall = () => {
    if (!session) return;
    window.open(roomUrl(ensureRoom(session.id)), "_blank", "noopener,noreferrer");
    setCallId(session.id);
    if (session.status !== "Completed") setStatus(session.id, "In Consultation");
  };

  const endCall = () => {
    if (!session) return;
    setCallId(null);
    setStatus(session.id, "Completed");
    toast.info("Consultation ended and marked Completed.");
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!session || !chatMessage.trim()) return;
    const message = {
      id: newId("msg"),
      sender: user.name,
      time: new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
      text: chatMessage.trim(),
    };
    setChats((prev) => ({ ...prev, [session.id]: [...(prev[session.id] ?? []), message] }));
    setChatMessage("");
  };

  const saveNote = () => {
    if (!session || !patient) return;
    if (!note.trim()) {
      toast.error("Write a note before saving.");
      return;
    }
    setSavedNotes((prev) => ({ ...prev, [session.id]: note.trim() }));
    const entry = {
      id: `vc-${session.id}`,
      date: todayISO(),
      doctorName: session.doctorName,
      department: session.department,
      diagnosis: `Telemedicine consultation: ${session.reason}`,
      icd10: "Not coded",
      treatmentPlan: note.trim(),
    };
    setPatients((prev) =>
      prev.map((p) =>
        p.id === patient.id
          ? { ...p, clinicalNotesList: [entry, ...(p.clinicalNotesList ?? []).filter((n) => n.id !== entry.id)] }
          : p
      )
    );
    toast.success("Note saved to the patient record.");
  };

  const card = "bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs";

  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[
          { label: "NuvertOS", href: "/dashboard" },
          { label: "Appointments", href: can("/appointments") ? "/appointments" : undefined },
          { label: "Virtual Clinic (Telemedicine)" },
        ]}
        title="Telemedicine & Virtual Clinic Console"
        description="Video consultation room with patient record and session notes."
      >
        <button
          onClick={() => setBooking(true)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700"
        >
          <Plus className="w-4 h-4" /> Book Virtual Session
        </button>
      </PageHeader>

      {!session ? (
        <div className={`${card} text-center text-xs text-slate-400 py-12`}>
          No virtual consultations yet. Book one with visit type &ldquo;Virtual Consultation&rdquo;.
        </div>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-2 text-xs">
            <label className="font-semibold text-slate-600 dark:text-slate-300">Session:</label>
            <select
              aria-label="Session"
              value={session.id}
              onChange={(e) => {
                setSelectedId(e.target.value);
                setChatMessage("");
              }}
              className="max-w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
            >
              {sessions.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.tokenNumber} • {a.patientName} • {formatDate(a.appointmentDate)} {a.timeSlot}
                </option>
              ))}
            </select>
            <StatusBadge status={session.status} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
              <div className="min-h-[260px] rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center text-white">
                <div className="text-center p-6 space-y-3 max-w-md w-full">
                  <Video className="w-10 h-10 mx-auto text-blue-400" />
                  <p className="text-sm font-semibold">
                    {inCall ? (
                      <span className="text-emerald-400">
                        ● Consultation running <CallTimer />
                      </span>
                    ) : session.status === "Completed" ? (
                      "Consultation Completed"
                    ) : (
                      `${session.patientName} is scheduled`
                    )}
                  </p>
                  <p className="text-xs text-slate-400">
                    The video call opens in a new tab on Jitsi Meet. Send the same link to the patient so they can join.
                  </p>
                  <div className="flex flex-wrap justify-center gap-2">
                    <button onClick={startCall} className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-xs font-semibold">
                      {inCall ? "Reopen Video Room" : session.status === "Completed" ? "Reconnect Room" : "Start Video Consultation"}
                    </button>
                    <button onClick={copyLink} className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold inline-flex items-center gap-1.5">
                      <Copy className="w-3.5 h-3.5" /> Copy Patient Link
                    </button>
                    <button onClick={sendWhatsApp} className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-xs font-semibold inline-flex items-center gap-1.5">
                      <MessageSquare className="w-3.5 h-3.5" /> Send on WhatsApp
                    </button>
                    {inCall && (
                      <button onClick={endCall} className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-xs font-semibold inline-flex items-center gap-1.5">
                        <PhoneOff className="w-3.5 h-3.5" /> End Consultation
                      </button>
                    )}
                  </div>
                  {link && (
                    <input
                      readOnly
                      aria-label="Patient meeting link"
                      value={link}
                      onFocus={(e) => e.target.select()}
                      className="w-full text-[11px] px-2 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-300"
                    />
                  )}
                </div>
              </div>

              {clinical && (
                <div className={card}>
                  <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 mb-2 flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-blue-600" />
                    Clinical Consultation Notes
                  </h3>
                  <textarea
                    rows={3}
                    aria-label="Consultation notes"
                    placeholder="Record chief complaints, findings, and follow-up advice..."
                    value={note}
                    onChange={(e) => setDrafts({ ...drafts, [session.id]: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                  <div className="flex flex-wrap justify-end gap-2 mt-2">
                    <RoleLink
                      href="/prescriptions"
                      className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 text-white flex items-center gap-1"
                    >
                      <Pill className="w-3.5 h-3.5" /> Write E-Prescription
                    </RoleLink>
                    <button onClick={saveNote} className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 text-white">
                      Save to Patient Record
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-4">
              <div className={`${card} text-xs space-y-2`}>
                <h3 className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-blue-600" />
                  Patient Profile
                </h3>
                <p className="font-semibold text-sm">{session.patientName}</p>
                <p className="text-slate-500">
                  UHID: {session.uhid}
                  {patient ? ` • ${patient.age}Y / ${patient.gender}` : ""}
                </p>
                <p className="text-slate-500">
                  Known Conditions: {patient?.medicalSummary?.chronicConditions?.join(", ") || "None recorded"}
                </p>
                <p className="text-slate-500">Reason: {session.reason}</p>
                <RoleLink href={`/patients/${session.uhid}`} className="text-blue-600 font-semibold hover:underline">
                  Open Patient 360 →
                </RoleLink>
              </div>

              <div className={`${card} flex flex-col h-80 justify-between`}>
                <div className="min-h-0 flex flex-col">
                  <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 mb-3 flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5 text-purple-600" />
                    Staff Notes Chat
                  </h3>
                  <div className="space-y-3 overflow-y-auto max-h-52 pr-1">
                    {chat.length === 0 && <p className="text-xs text-slate-400">No messages yet.</p>}
                    {chat.map((c) => (
                      <div key={c.id} className="text-xs p-2 rounded-lg bg-blue-50 dark:bg-blue-950/60 border border-blue-100 dark:border-blue-900">
                        <div className="flex items-center justify-between text-[10px] text-slate-400 mb-0.5">
                          <span className="font-bold text-slate-700 dark:text-slate-300">{c.sender}</span>
                          <span>{c.time}</span>
                        </div>
                        <p className="text-slate-800 dark:text-slate-200 break-words">{c.text}</p>
                      </div>
                    ))}
                  </div>
                </div>
                <form onSubmit={handleSendMessage} className="flex gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <input
                    type="text"
                    aria-label="Chat message"
                    placeholder="Note for your team (patient does not see this)"
                    value={chatMessage}
                    onChange={(e) => setChatMessage(e.target.value)}
                    className="flex-1 min-w-0 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                  <button type="submit" title="Send" className="p-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white">
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              </div>
            </div>
          </div>
        </>
      )}

      {booking && <BookAppointmentModal onClose={() => setBooking(false)} />}
    </DashboardShell>
  );
}
