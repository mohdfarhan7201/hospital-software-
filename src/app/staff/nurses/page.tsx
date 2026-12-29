"use client";

import { HeartPulse, UserCheck, Clock, Award } from "lucide-react";
import { StatusBadge } from "@/components/common/StatusBadge";
import { useBeds } from "@/lib/collections";
import { MasterPage } from "../../settings/_ui";
import { Nurse, SHIFTS, nextEmpId, useNurses } from "../_data";

export default function NursesDirectoryPage() {
  const [nurses, setNurses] = useNurses();
  const [beds] = useBeds();
  const onDuty = nurses.filter((n) => n.status === "On Duty").length;
  const occupied = beds.filter((b) => b.status === "Occupied").length;
  const stations = Array.from(
    new Set([...beds.map((b) => b.wardName), "Operation Theatre Complex", "Emergency & Trauma", ...nurses.map((n) => n.wardStation)])
  );

  return (
    <MasterPage<Nurse>
      title="Nursing Staff & Ward Stations"
      description="Station allocations, certifications and duty status"
      section={{ label: "Staff", href: "/staff" }}
      crumb="Nursing Staff"
      noun="Nurse"
      rows={nurses}
      setRows={setNurses}
      exportName="nurses"
      searchFields={["name", "empId", "wardStation", "role"]}
      label={(n) => n.name}
      toggle={["On Duty", "Off Duty"]}
      columns={[
        { header: "Nurse ID", key: "empId", sortable: true },
        {
          header: "Nursing Officer",
          key: "name",
          sortable: true,
          render: (n) => (
            <div>
              <div className="font-bold">{n.name}</div>
              <div className="text-xs text-[var(--muted-foreground)]">{n.role}</div>
            </div>
          ),
        },
        { header: "Station", key: "wardStation", sortable: true },
        { header: "Shift", key: "shift" },
        { header: "Certifications", key: "certification" },
        { header: "Mobile", key: "contact" },
        { header: "Status", key: "status", render: (n) => <StatusBadge status={n.status} variant={n.status === "On Duty" ? "success" : n.status === "On Leave" ? "warning" : "neutral"} /> },
      ]}
      fields={[
        { name: "name", label: "Nurse Full Name", required: true, full: true },
        { name: "role", label: "Designation", type: "select", options: ["Staff Nurse Gr-I", "Staff Nurse Gr-II", "Nursing In-Charge", "OT Scrub Nurse", "Triage Nurse"] },
        { name: "wardStation", label: "Ward Station", type: "select", options: stations },
        { name: "shift", label: "Duty Shift", type: "select", options: SHIFTS },
        { name: "status", label: "Status", type: "select", options: ["On Duty", "Off Duty", "On Leave"] },
        { name: "contact", label: "Mobile", type: "tel", required: true },
        { name: "certification", label: "Certifications", placeholder: "BLS / ACLS" },
      ]}
      toForm={(n) => ({ name: n.name, role: n.role, wardStation: n.wardStation, shift: n.shift, status: n.status, contact: n.contact, certification: n.certification })}
      fromForm={(v, id, existing, rows) => ({
        id,
        empId: existing?.empId ?? nextEmpId(rows.map((r) => r.empId), "NUR", 200),
        name: v.name,
        role: v.role,
        wardStation: v.wardStation,
        shift: v.shift,
        status: v.status,
        contact: v.contact,
        certification: v.certification || "BLS",
      })}
      stats={[
        { title: "Total Nursing Staff", value: String(nurses.length), icon: HeartPulse },
        { title: "On Duty", value: String(onDuty), subtitle: `${new Set(nurses.map((n) => n.wardStation)).size} stations staffed`, icon: UserCheck },
        { title: "Nurse : Patient", value: onDuty ? `1 : ${(occupied / onDuty).toFixed(1)}` : "-", subtitle: `${occupied} occupied beds`, icon: Award },
        { title: "On Leave", value: String(nurses.filter((n) => n.status === "On Leave").length), icon: Clock },
      ]}
    />
  );
}
