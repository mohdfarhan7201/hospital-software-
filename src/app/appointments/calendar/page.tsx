"use client";

import React, { useState } from "react";
import Link from "next/link";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { BookAppointmentModal } from "@/components/dashboard/BookAppointmentModal";
import { TIME_SLOTS, addDays, useCan } from "@/components/dashboard/shared";
import { useAppointments, useDoctors } from "@/lib/collections";
import { todayISO } from "@/lib/store";
import { formatDate } from "@/lib/utils";
import { ChevronLeft, ChevronRight, Calendar as CalIcon } from "lucide-react";
import { toast } from "sonner";

/** Monday of the week containing the given date. */
function weekStartOf(iso: string) {
  const day = new Date(`${iso}T00:00:00`).getDay();
  return addDays(iso, day === 0 ? -6 : 1 - day);
}

/** 24h hour of a slot such as "02:00 PM - 02:30 PM". */
function hourOf(slot: string) {
  const match = slot.match(/(\d{1,2}):\d{2}\s*(AM|PM)/i);
  if (!match) return 9;
  return (Number(match[1]) % 12) + (match[2].toUpperCase() === "PM" ? 12 : 0);
}

function hourLabel(hour: number) {
  return `${String(hour % 12 || 12).padStart(2, "0")}:00 ${hour < 12 ? "AM" : "PM"}`;
}

export default function AppointmentCalendarPage() {
  const [appointments] = useAppointments();
  const [doctors] = useDoctors();
  const can = useCan();
  const [selectedDoctor, setSelectedDoctor] = useState("ALL");
  const [pickedWeek, setPickedWeek] = useState<string | null>(null);
  const [booking, setBooking] = useState<{ date: string; slot: string } | null>(null);

  const today = todayISO();
  const live = appointments.filter((a) => a.status !== "Cancelled");
  const thisWeek = weekStartOf(today);

  // Open on the current week; if it is empty, on the latest week that has bookings.
  const hasThisWeek = live.some((a) => weekStartOf(a.appointmentDate) === thisWeek);
  const latest = live.map((a) => a.appointmentDate).sort().pop();
  const weekStart = pickedWeek ?? (hasThisWeek || !latest ? thisWeek : weekStartOf(latest));

  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const weekApts = live.filter(
    (a) => days.includes(a.appointmentDate) && (selectedDoctor === "ALL" || a.doctorId === selectedDoctor)
  );
  const hours = [...new Set([9, 10, 11, 12, 14, 15, 16, 17, ...weekApts.map((a) => hourOf(a.timeSlot))])].sort(
    (a, b) => a - b
  );

  const handleSlotClick = (date: string, hour: number) => {
    if (date < today) return toast.error("That date is in the past. Pick today or a later date.");
    const slot = TIME_SLOTS.find((s) => hourOf(s) === hour) ?? TIME_SLOTS[0];
    setBooking({ date, slot });
  };

  const navButton = "p-1.5 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800";

  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[
          { label: "NuvertOS", href: "/dashboard" },
          { label: "Appointments", href: "/appointments" },
          { label: "Calendar Grid" },
        ]}
        title="Outpatient Appointment Calendar"
        description="Weekly schedule by doctor. Click an empty cell to book that slot."
      >
        {can("/appointments") && (
          <Link
            href="/appointments"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 transition-colors"
          >
            Table View
          </Link>
        )}
        <select
          aria-label="Filter by Doctor"
          value={selectedDoctor}
          onChange={(e) => setSelectedDoctor(e.target.value)}
          className="max-w-full px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200"
        >
          <option value="ALL">All Consulting Doctors</option>
          {doctors.map((doc) => (
            <option key={doc.id} value={doc.id}>
              {doc.name} ({doc.department})
            </option>
          ))}
        </select>
      </PageHeader>

      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <CalIcon className="w-4 h-4 text-blue-600" />
              {formatDate(days[0])} – {formatDate(days[6])}
            </h2>
            <span className="text-xs text-slate-500 font-medium">{weekApts.length} bookings</span>
          </div>

          <div className="flex items-center gap-2">
            <button className={navButton} title="Previous Week" onClick={() => setPickedWeek(addDays(weekStart, -7))}>
              <ChevronLeft className="w-4 h-4 text-slate-500" />
            </button>
            <button
              onClick={() => setPickedWeek(thisWeek)}
              className="px-3 py-1 text-xs font-semibold rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Today
            </button>
            <button className={navButton} title="Next Week" onClick={() => setPickedWeek(addDays(weekStart, 7))}>
              <ChevronRight className="w-4 h-4 text-slate-500" />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[900px] table-fixed">
            <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
              <tr>
                <th className="p-3 w-24 text-center">Time</th>
                {days.map((day) => (
                  <th
                    key={day}
                    className={`p-3 border-l border-slate-200 dark:border-slate-800 font-bold ${day === today ? "text-blue-600" : ""}`}
                  >
                    {new Date(`${day}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "2-digit", month: "short" })}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {hours.map((hour) => (
                <tr key={hour}>
                  <td className="p-3 text-center font-mono font-medium text-slate-400 bg-slate-50/30 dark:bg-slate-800/20">
                    {hourLabel(hour)}
                  </td>
                  {days.map((day) => {
                    const cell = weekApts.filter((a) => a.appointmentDate === day && hourOf(a.timeSlot) === hour);
                    return (
                      <td
                        key={day}
                        onClick={() => handleSlotClick(day, hour)}
                        className="group p-2 border-l border-slate-100 dark:border-slate-800 cursor-pointer align-top h-20 hover:bg-blue-50/40 dark:hover:bg-blue-950/20"
                      >
                        <div className="space-y-1">
                          {cell.map((a) => (
                            <Link
                              key={a.id}
                              href={`/patients/${a.uhid}`}
                              onClick={(e) => e.stopPropagation()}
                              className="block p-2 rounded-lg bg-blue-50 dark:bg-blue-950/70 border border-blue-200 dark:border-blue-900 text-[11px]"
                            >
                              <p className="font-bold text-blue-900 dark:text-blue-200 truncate">{a.patientName}</p>
                              <p className="text-blue-700 dark:text-blue-400 truncate">{a.doctorName}</p>
                              <p className="text-[10px] text-blue-800 dark:text-blue-300 truncate">
                                {a.tokenNumber} • {a.status}
                              </p>
                            </Link>
                          ))}
                          {cell.length === 0 && day >= today && (
                            <p className="text-center pt-5 opacity-0 group-hover:opacity-100 text-slate-400 text-[10px]">+ Book</p>
                          )}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {booking && (
        <BookAppointmentModal
          initialDate={booking.date}
          initialSlot={booking.slot}
          initialDoctorId={selectedDoctor === "ALL" ? "" : selectedDoctor}
          onClose={() => setBooking(null)}
        />
      )}
    </DashboardShell>
  );
}
