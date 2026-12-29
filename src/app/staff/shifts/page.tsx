"use client";

import React, { useState } from "react";
import { Moon, Sun, Sunrise, Plus, Download, ChevronLeft, ChevronRight, X } from "lucide-react";
import { toast } from "sonner";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { todayISO, useStore } from "@/lib/store";
import { exportToCSV, formatDate } from "@/lib/utils";
import { FormModal, btnPrimary, btnSecondary, cardCls } from "../../settings/_ui";
import { shiftDate, useAllStaff } from "../_data";

const SLOTS = [
  { key: "morning", label: "Morning", time: "07:00 - 15:30", icon: Sunrise, tone: "text-amber-700 dark:text-amber-300", dot: "bg-amber-500" },
  { key: "evening", label: "Evening", time: "15:00 - 23:00", icon: Sun, tone: "text-blue-700 dark:text-blue-300", dot: "bg-blue-500" },
  { key: "night", label: "Night", time: "22:30 - 07:30", icon: Moon, tone: "text-purple-700 dark:text-purple-300", dot: "bg-purple-500" },
] as const;

type SlotKey = (typeof SLOTS)[number]["key"];
type Week = Record<string, Record<SlotKey, string[]>>;

const UNITS = ["ICU & Critical Care", "Emergency & Trauma", "General Wards", "Operation Theatre (OT)", "Pharmacy (24x7)"];

function mondayOf(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return shiftDate(iso, -((new Date(y, m - 1, d).getDay() + 6) % 7));
}

const unit = (morning: string[], evening: string[], night: string[]) => ({ morning, evening, night });
const ROSTER_SEED: Record<string, Week> = {
  [mondayOf(todayISO())]: {
    "ICU & Critical Care": unit(["Dr. Arvind Subramaniam", "Sister Marykutty Thomas"], ["Dr. Radhika Kulkarni"], ["Dr. Farhan Qureshi", "Nurse Kavita Sharma"]),
    "Emergency & Trauma": unit(["Dr. Amitesh Mukherjee", "Nurse Reena Kurien"], ["Dr. Sandeep Chawla"], []),
    "General Wards": unit(["Nurse Anjali Nair"], ["Nurse Sarita Joseph"], []),
    "Operation Theatre (OT)": unit(["Dr. Sandeep Chawla", "Nurse Bincy Mathew"], ["Dr. Amitesh Mukherjee"], []),
    "Pharmacy (24x7)": unit(["Deepak S. Joshi"], [], []),
  },
};

const emptyWeek = (): Week => Object.fromEntries(UNITS.map((u) => [u, unit([], [], [])]));

export default function ShiftsRosterPage() {
  const staff = useAllStaff();
  const [roster, setRoster] = useStore("shiftRoster", ROSTER_SEED);
  const [weekStart, setWeekStart] = useState(() => mondayOf(todayISO()));
  const [adding, setAdding] = useState<{ unit: string; slot: SlotKey } | null>(null);
  const week = roster[weekStart] ?? emptyWeek();
  const nextStart = shiftDate(weekStart, 7);
  const total = (slot: SlotKey) => UNITS.reduce((a, u) => a + (week[u]?.[slot].length ?? 0), 0);

  const setCell = (name: string, slot: SlotKey, people: string[]) => {
    setRoster((prev) => {
      const current = prev[weekStart] ?? emptyWeek();
      return { ...prev, [weekStart]: { ...current, [name]: { ...current[name], [slot]: people } } };
    });
  };

  const generateNext = () => {
    if (!UNITS.some((u) => SLOTS.some((s) => week[u]?.[s.key].length))) return void toast.error("This week has no assignments to copy");
    if (roster[nextStart] && !window.confirm("Next week already has a roster. Replace it with a copy of this week?")) return;
    setRoster((prev) => ({ ...prev, [nextStart]: week }));
    setWeekStart(nextStart);
    toast.success(`Roster copied to week of ${formatDate(nextStart)}`);
  };

  return (
    <DashboardShell>
      <PageHeader
        title="Shift Schedule & Duty Roster"
        description="Weekly departmental shift assignments"
        breadcrumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: "Staff", href: "/staff" }, { label: "Shift Roster" }]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                exportToCSV(
                  UNITS.map((u) => ({ week: weekStart, unit: u, ...Object.fromEntries(SLOTS.map((s) => [s.key, (week[u]?.[s.key] ?? []).join("; ")])) })),
                  `shift-roster-${weekStart}.csv`
                );
                toast.success("Shift roster exported");
              }}
              className={btnSecondary}
            >
              <Download className="w-3.5 h-3.5" /> Export Roster
            </button>
            <button type="button" onClick={generateNext} className={btnPrimary}>
              <Plus className="w-3.5 h-3.5" /> Generate Next Week
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        {SLOTS.map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.key} className="bg-[var(--card)] border border-[var(--border)] rounded-xl p-4 flex items-center gap-4">
              <Icon className={`w-6 h-6 ${s.tone}`} />
              <div>
                <div className="text-xs text-[var(--muted-foreground)]">{s.label} Shift</div>
                <div className="text-lg font-bold">{s.time}</div>
                <div className={`text-xs font-medium ${s.tone}`}>{total(s.key)} assigned this week</div>
              </div>
            </div>
          );
        })}
      </div>

      <div className={cardCls}>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h3 className="text-base font-bold">
            Week of {formatDate(weekStart)} – {formatDate(shiftDate(weekStart, 6))}
          </h3>
          <div className="flex gap-2">
            <button type="button" aria-label="Previous week" onClick={() => setWeekStart(shiftDate(weekStart, -7))} className={btnSecondary}>
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button type="button" onClick={() => setWeekStart(mondayOf(todayISO()))} className={btnSecondary}>
              This Week
            </button>
            <button type="button" aria-label="Next week" onClick={() => setWeekStart(nextStart)} className={btnSecondary}>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-[var(--background)] text-xs uppercase tracking-wider text-[var(--muted-foreground)] border-b border-[var(--border)]">
              <tr>
                <th className="px-4 py-3 font-semibold">Department Unit</th>
                {SLOTS.map((s) => (
                  <th key={s.key} className="px-4 py-3 font-semibold">
                    {s.label} ({s.time})
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {UNITS.map((name) => (
                <tr key={name} className="align-top">
                  <td className="px-4 py-3 font-bold">{name}</td>
                  {SLOTS.map((s) => {
                    const people = week[name]?.[s.key] ?? [];
                    return (
                      <td key={s.key} className="px-4 py-3">
                        <div className="space-y-1">
                          {people.map((person) => (
                            <div key={person} className={`text-xs font-medium ${s.tone} flex items-center gap-1.5`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} /> {person}
                              <button type="button" aria-label={`Remove ${person}`} onClick={() => setCell(name, s.key, people.filter((p) => p !== person))} className="text-[var(--muted-foreground)] hover:text-rose-600">
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          ))}
                          <button type="button" onClick={() => setAdding({ unit: name, slot: s.key })} className="text-[11px] text-[var(--primary)] font-semibold hover:underline">
                            + Assign
                          </button>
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

      {adding && (
        <FormModal
          title="Assign Staff to Shift"
          subtitle={`${adding.unit} • ${SLOTS.find((s) => s.key === adding.slot)?.label} shift`}
          submitLabel="Assign"
          fields={[{ name: "person", label: "Staff Member", type: "select", options: staff.map((s) => s.name), full: true }]}
          onSubmit={(v) => {
            const people = week[adding.unit]?.[adding.slot] ?? [];
            if (people.includes(v.person)) return `${v.person} is already on this shift`;
            setCell(adding.unit, adding.slot, [...people, v.person]);
            toast.success(`${v.person} assigned`);
          }}
          onClose={() => setAdding(null)}
        />
      )}
    </DashboardShell>
  );
}
