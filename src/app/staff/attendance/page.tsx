"use client";

import React, { useState } from "react";
import { Clock, CheckCircle2, AlertTriangle, Fingerprint, Download } from "lucide-react";
import { toast } from "sonner";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable, Column } from "@/components/common/DataTable";
import { StatCard } from "@/components/common/StatCard";
import { StatusBadge } from "@/components/common/StatusBadge";
import { todayISO, useStore } from "@/lib/store";
import { exportToCSV } from "@/lib/utils";
import { btnPrimary, btnSecondary, inputCls } from "../../settings/_ui";
import { useAllStaff, useLeaves } from "../_data";

interface Punch {
  checkIn?: string;
  checkOut?: string;
  absent?: boolean;
}

type Register = Record<string, Record<string, Punch>>;

// A few punches for today so the register opens with data.
const REGISTER_SEED: Register = {
  [todayISO()]: {
    "DOC-1": { checkIn: "08:54" },
    "NUR-201": { checkIn: "06:50" },
    "NUR-202": { checkIn: "07:24" },
    "EMP-1001": { checkIn: "08:55" },
    "EMP-1004": { checkIn: "07:02" },
  },
};

const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const nowTime = () => new Date().toTimeString().slice(0, 5);

interface Row {
  id: string;
  empId: string;
  name: string;
  department: string;
  shift: string;
  checkIn: string;
  checkOut: string;
  workHours: string;
  status: "Present" | "Late In" | "Absent" | "On Leave" | "Not Marked";
}

export default function AttendancePage() {
  const staff = useAllStaff();
  const [leaves] = useLeaves();
  const [register, setRegister] = useStore("attendance", REGISTER_SEED);
  const today = todayISO();
  const [date, setDate] = useState(today);
  const day = register[date] ?? {};

  const rows: Row[] = staff.map((s) => {
    const punch = day[s.empId] ?? {};
    const onLeave = leaves.some((l) => l.empId === s.empId && l.status === "Approved" && l.fromDate <= date && l.toDate >= date);
    // Shift label looks like "Morning (07:00 - 15:30)"
    const start = s.shift.match(/\d\d:\d\d/)?.[0] ?? "09:00";
    let status: Row["status"] = "Not Marked";
    if (punch.checkIn) status = minutes(punch.checkIn) > minutes(start) + 15 ? "Late In" : "Present";
    else if (onLeave) status = "On Leave";
    else if (punch.absent) status = "Absent";
    let workHours = "-";
    if (punch.checkIn && punch.checkOut) {
      const total = (minutes(punch.checkOut) - minutes(punch.checkIn) + 1440) % 1440;
      workHours = `${Math.floor(total / 60)}h ${String(total % 60).padStart(2, "0")}m`;
    }
    return { id: s.id, empId: s.empId, name: s.name, department: s.department, shift: s.shift, checkIn: punch.checkIn ?? "-", checkOut: punch.checkOut ?? "-", workHours, status };
  });

  const mark = (row: Row, punch: Punch, message: string) => {
    setRegister((prev) => ({ ...prev, [date]: { ...prev[date], [row.empId]: punch } }));
    toast.success(`${row.name}: ${message}`);
  };

  const action = "px-2 py-1 rounded text-xs font-semibold border border-[var(--border)] hover:bg-[var(--muted)]";
  const columns: Column<Row>[] = [
    { header: "Emp ID", key: "empId", sortable: true, render: (r) => <span className="font-mono font-bold text-[var(--primary)]">{r.empId}</span> },
    { header: "Employee", key: "name", sortable: true, render: (r) => <span className="font-semibold">{r.name}</span> },
    { header: "Department", key: "department" },
    { header: "Shift", key: "shift", render: (r) => <span className="text-xs">{r.shift}</span> },
    { header: "Check In", key: "checkIn" },
    { header: "Check Out", key: "checkOut" },
    { header: "Duration", key: "workHours" },
    {
      header: "Status",
      key: "status",
      sortable: true,
      render: (r) => (
        <StatusBadge status={r.status} variant={r.status === "Present" ? "success" : r.status === "Late In" ? "warning" : r.status === "Absent" ? "danger" : r.status === "On Leave" ? "info" : "neutral"} />
      ),
    },
    {
      header: "Mark",
      render: (r) => {
        if (date > today || r.status === "On Leave") return "-";
        if (r.checkIn === "-")
          return (
            <div className="flex gap-1">
              <button type="button" className={action} onClick={() => mark(r, { checkIn: date === today ? nowTime() : r.shift.match(/\d\d:\d\d/)?.[0] ?? "09:00" }, "checked in")}>
                Check In
              </button>
              {r.status !== "Absent" && (
                <button type="button" className={action} onClick={() => mark(r, { absent: true }, "marked absent")}>
                  Absent
                </button>
              )}
            </div>
          );
        if (r.checkOut === "-")
          return (
            <button
              type="button"
              className={action}
              onClick={() => mark(r, { checkIn: r.checkIn, checkOut: date === today ? nowTime() : r.shift.match(/- (\d\d:\d\d)/)?.[1] ?? "18:00" }, "checked out")}
            >
              Check Out
            </button>
          );
        return (
          <button type="button" className={action} onClick={() => mark(r, {}, "entry cleared")}>
            Reset
          </button>
        );
      },
    },
  ];

  const count = (status: Row["status"]) => rows.filter((r) => r.status === status).length;
  const present = count("Present") + count("Late In");

  return (
    <DashboardShell>
      <PageHeader
        title="Attendance & Time Tracking"
        description="Daily check-in and check-out register"
        breadcrumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: "Staff", href: "/staff" }, { label: "Attendance" }]}
        actions={
          <button
            type="button"
            onClick={() => {
              exportToCSV(rows.map((r) => ({ date, ...r })), `attendance-${date}.csv`);
              toast.success("Punch log exported");
            }}
            className={btnPrimary}
          >
            <Download className="w-3.5 h-3.5" /> Export Punch Log
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard title="Punched In" value={String(present)} subtitle={`of ${rows.length} staff`} icon={Fingerprint} />
        <StatCard title="Present On Time" value={String(count("Present"))} icon={CheckCircle2} />
        <StatCard title="Late Punches" value={String(count("Late In"))} subtitle="Beyond 15 min grace" icon={AlertTriangle} />
        <StatCard title="Absent / On Leave" value={`${count("Absent")} / ${count("On Leave")}`} icon={Clock} />
      </div>

      <div className="flex flex-wrap items-center gap-2 mb-3 text-xs">
        <label htmlFor="att-date" className="font-semibold">Register date</label>
        <input id="att-date" type="date" max={today} value={date} onChange={(e) => setDate(e.target.value || today)} className={`${inputCls} !w-auto`} />
        {date !== today && (
          <button type="button" onClick={() => setDate(today)} className={btnSecondary}>
            Today
          </button>
        )}
      </div>
      <DataTable columns={columns} data={rows} searchFields={["name", "empId", "department", "status"]} searchPlaceholder="Search employee, ID or department..." exportFileName={`attendance-${date}`} pageSize={10} />
    </DashboardShell>
  );
}
