"use client";

import { Layers, Users, Stethoscope, CheckCircle2 } from "lucide-react";
import { StatusBadge } from "@/components/common/StatusBadge";
import { useBeds, useDoctors } from "@/lib/collections";
import { MasterPage } from "../_ui";
import { Department, useDepartments } from "../_data";

export default function DepartmentsMasterPage() {
  const [departments, setDepartments] = useDepartments();
  const [doctors] = useDoctors();
  const [beds] = useBeds();
  const doctorCount = (name: string) => doctors.filter((d) => d.department === name).length;

  return (
    <MasterPage<Department>
      title="Hospital Departments Master"
      description="Clinical specialties, diagnostic wings and service units"
      crumb="Departments Master"
      noun="Department"
      rows={departments}
      setRows={setDepartments}
      exportName="departments"
      searchFields={["name", "code", "headOfDept", "type"]}
      label={(d) => d.name}
      toggle={["Active", "Inactive"]}
      removeBlocked={(d) => (doctorCount(d.name) ? `${d.name} still has doctors assigned. Reassign them first.` : null)}
      columns={[
        { header: "Code", key: "code", sortable: true },
        { header: "Department Name", key: "name", sortable: true, render: (d) => <span className="font-bold">{d.name}</span> },
        { header: "Category", key: "type" },
        { header: "Head of Department", key: "headOfDept" },
        { header: "Doctors", render: (d) => doctorCount(d.name) },
        { header: "Status", key: "status", render: (d) => <StatusBadge status={d.status} variant={d.status === "Active" ? "success" : "neutral"} /> },
      ]}
      fields={[
        { name: "code", label: "Department Code", required: true, placeholder: "e.g. DERMA" },
        { name: "type", label: "Category", type: "select", options: ["Clinical", "Diagnostic", "Administrative", "Supportive"] },
        { name: "name", label: "Department Name", required: true, full: true },
        { name: "headOfDept", label: "Head of Department", full: true },
      ]}
      toForm={(d) => ({ code: d.code, type: d.type, name: d.name, headOfDept: d.headOfDept })}
      fromForm={(v, id, existing, rows) => {
        const code = v.code.toUpperCase();
        if (rows.some((r) => r.id !== id && r.code === code)) return `Code ${code} is already used`;
        if (rows.some((r) => r.id !== id && r.name.toLowerCase() === v.name.toLowerCase())) return "A department with this name already exists";
        return { id, code, name: v.name, type: v.type, headOfDept: v.headOfDept || "To Be Assigned", status: existing?.status ?? "Active" };
      }}
      stats={[
        { title: "Total Departments", value: String(departments.length), subtitle: "Configured", icon: Layers },
        { title: "Clinical Specialties", value: String(departments.filter((d) => d.type === "Clinical").length), subtitle: "Outpatient & inpatient", icon: Stethoscope },
        { title: "Diagnostic Units", value: String(departments.filter((d) => d.type === "Diagnostic").length), subtitle: "Pathology & radiology", icon: CheckCircle2 },
        { title: "Doctors / Beds", value: `${doctors.length} / ${beds.length}`, subtitle: "Hospital-wide", icon: Users },
      ]}
    />
  );
}
