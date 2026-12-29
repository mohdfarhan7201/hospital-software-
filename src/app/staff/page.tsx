"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Users, UserCheck, Calendar, Clock, Plus, Pencil, Trash2, Download } from "lucide-react";
import { toast } from "sonner";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable, Column } from "@/components/common/DataTable";
import { StatCard } from "@/components/common/StatCard";
import { StatusBadge } from "@/components/common/StatusBadge";
import { useDoctors } from "@/lib/collections";
import { newId } from "@/lib/store";
import { exportToCSV } from "@/lib/utils";
import { FormModal, FormValues, btnPrimary, btnSecondary, useAudit } from "../settings/_ui";
import { useDepartments } from "../settings/_data";
import { SHIFTS, StaffRow, nextEmpId, useAllStaff, useLeaves, useNurses, useSupportStaff } from "./_data";

export default function StaffDirectoryPage() {
  const staff = useAllStaff();
  const [, setDoctors] = useDoctors();
  const [, setNurses] = useNurses();
  const [supportStaff, setSupportStaff] = useSupportStaff();
  const [departments] = useDepartments();
  const [leaves] = useLeaves();
  const [editing, setEditing] = useState<StaffRow | "new" | null>(null);
  const audit = useAudit();

  const departmentOptions = Array.from(
    new Set([...departments.map((d) => d.name), "Accounts & Billing", "Front Desk", "General Administration", ...supportStaff.map((s) => s.department)])
  );

  const save = (v: FormValues) => {
    if (staff.some((s) => s.email.toLowerCase() === v.email.toLowerCase() && (editing === "new" || s.id !== editing?.id)))
      return "Another staff member already uses this email";

    if (editing && editing !== "new") {
      setSupportStaff((prev) =>
        prev.map((s) => (s.id === editing.id ? { ...s, name: v.name, role: v.role, department: v.department, email: v.email, phone: v.phone, shift: v.shift, status: v.status } : s))
      );
    } else if (v.category === "Doctor") {
      setDoctors((prev) => [
        ...prev,
        {
          id: newId("doc"),
          name: v.name,
          specialization: v.role,
          department: v.department,
          qualifications: "MBBS",
          experienceYears: 0,
          availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri"],
          opdRoom: "To be assigned",
          consultationFee: 500,
          phone: v.phone,
          email: v.email,
          status: "Available",
        },
      ]);
    } else if (v.category === "Nurse") {
      setNurses((prev) => [
        ...prev,
        {
          id: newId("nur"),
          empId: nextEmpId(prev.map((n) => n.empId), "NUR", 200),
          name: v.name,
          role: v.role,
          wardStation: v.department,
          shift: v.shift,
          contact: v.phone,
          certification: "BLS",
          status: "On Duty",
        },
      ]);
    } else {
      setSupportStaff((prev) => [
        ...prev,
        {
          id: newId("stf"),
          empId: nextEmpId(prev.map((s) => s.empId), "EMP", 1000),
          name: v.name,
          role: v.role,
          department: v.department,
          email: v.email,
          phone: v.phone,
          shift: v.shift,
          status: v.status,
        },
      ]);
    }
    audit(editing === "new" ? "STAFF_ONBOARDED" : "STAFF_UPDATED", v.name, `${v.role}, ${v.department}`);
    toast.success(`${v.name} ${editing === "new" ? "onboarded" : "updated"}`);
  };

  const remove = (row: StaffRow) => {
    if (!window.confirm(`Remove ${row.name} from the staff directory?`)) return;
    setSupportStaff((prev) => prev.filter((s) => s.id !== row.id));
    audit("STAFF_REMOVED", row.name, row.role, "WARNING");
    toast.success(`${row.name} removed`);
  };

  const columns: Column<StaffRow>[] = [
    { header: "Emp ID", key: "empId", sortable: true, render: (r) => <span className="font-mono font-bold text-[var(--primary)]">{r.empId}</span> },
    {
      header: "Staff Name",
      key: "name",
      sortable: true,
      render: (r) => (
        <div>
          <div className="font-bold">{r.name}</div>
          <div className="text-xs text-[var(--muted-foreground)]">{r.role}</div>
        </div>
      ),
    },
    { header: "Category", key: "category", sortable: true },
    { header: "Department", key: "department", sortable: true },
    {
      header: "Contact",
      render: (r) => (
        <div className="text-xs">
          <div>{r.email}</div>
          <div className="font-mono text-[var(--muted-foreground)]">{r.phone}</div>
        </div>
      ),
    },
    { header: "Shift", key: "shift" },
    { header: "Status", key: "status", render: (r) => <StatusBadge status={r.status} variant={r.status === "Active" ? "success" : r.status === "On Leave" ? "warning" : "neutral"} /> },
    {
      header: "Actions",
      render: (r) =>
        r.category === "Support" ? (
          <div className="flex gap-1">
            <button type="button" aria-label={`Edit ${r.name}`} onClick={() => setEditing(r)} className="p-1.5 rounded hover:bg-[var(--muted)] text-[var(--primary)]">
              <Pencil className="w-3.5 h-3.5" />
            </button>
            <button type="button" aria-label={`Remove ${r.name}`} onClick={() => remove(r)} className="p-1.5 rounded hover:bg-[var(--muted)] text-rose-600">
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <Link href={r.category === "Doctor" ? "/staff/doctors" : "/staff/nurses"} className="text-xs font-semibold text-[var(--primary)] hover:underline">
            Manage
          </Link>
        ),
    },
  ];

  const isNew = editing === "new";

  return (
    <DashboardShell>
      <PageHeader
        title="Hospital Staff & HR Directory"
        description="All doctors, nurses and support staff"
        breadcrumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: "Staff Directory" }]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                exportToCSV(staff, "staff-directory.csv");
                toast.success("Staff directory exported");
              }}
              className={btnSecondary}
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
            <button type="button" onClick={() => setEditing("new")} className={btnPrimary}>
              <Plus className="w-3.5 h-3.5" /> Onboard New Staff
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard title="Total Workforce" value={String(staff.length)} subtitle={`${staff.filter((s) => s.category === "Doctor").length} doctors, ${staff.filter((s) => s.category === "Nurse").length} nurses`} icon={Users} />
        <StatCard title="Active" value={String(staff.filter((s) => s.status === "Active").length)} icon={UserCheck} />
        <StatCard title="On Leave Today" value={String(staff.filter((s) => s.status === "On Leave").length)} icon={Calendar} />
        <StatCard title="Pending Leave Requests" value={String(leaves.filter((l) => l.status === "Pending").length)} icon={Clock} />
      </div>

      <div className="flex flex-wrap items-center gap-3 mb-3 text-xs">
        <Link href="/staff/doctors" className="text-[var(--primary)] hover:underline font-semibold">Doctors Directory →</Link>
        <Link href="/staff/nurses" className="text-[var(--primary)] hover:underline font-semibold">Nursing Directory →</Link>
        <Link href="/staff/leaves" className="text-[var(--primary)] hover:underline font-semibold">Leave Approvals →</Link>
      </div>
      <DataTable columns={columns} data={staff} searchFields={["name", "empId", "department", "role", "category"]} searchPlaceholder="Search by name, emp ID or department..." exportFileName="staff-directory" />

      {editing && (
        <FormModal
          title={isNew ? "Onboard Staff" : "Edit Staff"}
          subtitle={isNew ? "Doctors and nurses also appear in their own directories" : undefined}
          fields={[
            ...(isNew ? [{ name: "category", label: "Staff Category", type: "select" as const, options: ["Support", "Nurse", "Doctor"], full: true }] : []),
            { name: "name", label: "Full Name", required: true, full: true },
            { name: "role", label: "Role / Designation", required: true },
            { name: "department", label: "Department / Station", type: "select", options: departmentOptions },
            { name: "email", label: "Hospital Email", type: "email", required: true },
            { name: "phone", label: "Mobile", type: "tel", required: true },
            { name: "shift", label: "Duty Shift", type: "select", options: SHIFTS },
            { name: "status", label: "Status", type: "select", options: ["Active", "Off Duty"] },
          ]}
          initial={editing === "new" ? undefined : { ...editing, status: editing.status === "Off Duty" ? "Off Duty" : "Active" }}
          onSubmit={save}
          onClose={() => setEditing(null)}
        />
      )}
    </DashboardShell>
  );
}
