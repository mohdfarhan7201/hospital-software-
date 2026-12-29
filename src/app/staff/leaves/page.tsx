"use client";

import React, { useState } from "react";
import { Calendar, CheckCircle2, XCircle, Clock, Plus } from "lucide-react";
import { toast } from "sonner";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable, Column } from "@/components/common/DataTable";
import { StatCard } from "@/components/common/StatCard";
import { StatusBadge } from "@/components/common/StatusBadge";
import { newId, todayISO } from "@/lib/store";
import { formatDate } from "@/lib/utils";
import { FormModal, FormValues, btnPrimary, inputCls, useAudit } from "../../settings/_ui";
import { Leave, useAllStaff, useLeaves } from "../_data";

export default function LeaveManagementPage() {
  const [leaves, setLeaves] = useLeaves();
  const staff = useAllStaff();
  const [applying, setApplying] = useState(false);
  const [filter, setFilter] = useState("All");
  const audit = useAudit();
  const today = todayISO();
  const staffOptions = staff.map((s) => `${s.name} (${s.empId})`);

  const decide = (leave: Leave, status: "Approved" | "Rejected") => {
    setLeaves((prev) => prev.map((l) => (l.id === leave.id ? { ...l, status } : l)));
    audit(`LEAVE_${status.toUpperCase()}`, leave.name, `${leave.leaveType}, ${leave.days} day(s)`);
    toast.success(`Leave request of ${leave.name} ${status.toLowerCase()}`);
  };

  const apply = (v: FormValues) => {
    const person = staff[staffOptions.indexOf(v.employee)];
    if (!person) return "Select an employee";
    if (v.toDate < v.fromDate) return "The end date cannot be before the start date";
    if (leaves.some((l) => l.empId === person.empId && l.status !== "Rejected" && l.fromDate <= v.toDate && l.toDate >= v.fromDate))
      return "This employee already has leave in that period";
    const days = Math.round((Date.parse(v.toDate) - Date.parse(v.fromDate)) / 86400000) + 1;
    setLeaves((prev) => [
      {
        id: newId("lv"),
        empId: person.empId,
        name: person.name,
        department: person.department,
        leaveType: v.leaveType,
        fromDate: v.fromDate,
        toDate: v.toDate,
        days,
        reason: v.reason,
        status: "Pending",
      },
      ...prev,
    ]);
    toast.success(`Leave application recorded for ${person.name}`);
  };

  const columns: Column<Leave>[] = [
    { header: "Emp ID", key: "empId", render: (r) => <span className="font-mono font-bold text-[var(--primary)]">{r.empId}</span> },
    { header: "Employee", key: "name", sortable: true, render: (r) => <span className="font-bold">{r.name}</span> },
    { header: "Department", key: "department" },
    { header: "Leave Type", key: "leaveType" },
    { header: "Period", key: "fromDate", sortable: true, render: (r) => `${formatDate(r.fromDate)} to ${formatDate(r.toDate)} (${r.days} d)` },
    { header: "Reason", render: (r) => <span className="text-xs text-[var(--muted-foreground)] max-w-xs truncate block" title={r.reason}>{r.reason}</span> },
    { header: "Status", key: "status", render: (r) => <StatusBadge status={r.status} variant={r.status === "Approved" ? "success" : r.status === "Rejected" ? "danger" : "warning"} /> },
    {
      header: "HR Decision",
      render: (r) =>
        r.status === "Pending" ? (
          <div className="flex gap-1.5">
            <button type="button" onClick={() => decide(r, "Approved")} className="px-2 py-1 text-xs rounded bg-emerald-600 text-white hover:bg-emerald-700 font-semibold">
              Approve
            </button>
            <button type="button" onClick={() => decide(r, "Rejected")} className="px-2 py-1 text-xs rounded bg-rose-600 text-white hover:bg-rose-700 font-semibold">
              Reject
            </button>
          </div>
        ) : (
          <span className="text-xs text-[var(--muted-foreground)] italic">Decided</span>
        ),
    },
  ];

  return (
    <DashboardShell>
      <PageHeader
        title="Staff Leave Administration & Approvals"
        description="Record leave applications and approve or reject them"
        breadcrumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: "Staff", href: "/staff" }, { label: "Leave Approvals" }]}
        actions={
          <button type="button" onClick={() => setApplying(true)} className={btnPrimary}>
            <Plus className="w-3.5 h-3.5" /> Apply Leave
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard title="On Leave Today" value={String(leaves.filter((l) => l.status === "Approved" && l.fromDate <= today && l.toDate >= today).length)} icon={Calendar} />
        <StatCard title="Pending Approvals" value={String(leaves.filter((l) => l.status === "Pending").length)} icon={Clock} />
        <StatCard title="Approved" value={String(leaves.filter((l) => l.status === "Approved").length)} icon={CheckCircle2} />
        <StatCard title="Rejected" value={String(leaves.filter((l) => l.status === "Rejected").length)} icon={XCircle} />
      </div>

      <div className="mb-3">
        <select aria-label="Filter by status" value={filter} onChange={(e) => setFilter(e.target.value)} className={`${inputCls} !w-auto text-xs`}>
          {["All", "Pending", "Approved", "Rejected"].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>
      <DataTable
        columns={columns}
        data={filter === "All" ? leaves : leaves.filter((l) => l.status === filter)}
        searchFields={["name", "empId", "reason", "department"]}
        searchPlaceholder="Search employee, ID or reason..."
        exportFileName="leave-applications"
      />

      {applying && (
        <FormModal
          title="Apply Leave"
          submitLabel="Submit Application"
          fields={[
            { name: "employee", label: "Employee", type: "select", options: staffOptions, full: true },
            { name: "leaveType", label: "Leave Type", type: "select", options: ["Privilege Leave (PL)", "Casual Leave (CL)", "Sick Leave (SL)", "Maternity Leave"], full: true },
            { name: "fromDate", label: "From", type: "date", required: true },
            { name: "toDate", label: "To", type: "date", required: true },
            { name: "reason", label: "Reason", type: "textarea", required: true },
          ]}
          initial={{ fromDate: today, toDate: today }}
          onSubmit={apply}
          onClose={() => setApplying(false)}
        />
      )}
    </DashboardShell>
  );
}
