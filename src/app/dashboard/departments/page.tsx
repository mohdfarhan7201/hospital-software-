"use client";

import React, { useState } from "react";
import { RoleLink, isInQueue } from "@/components/dashboard/shared";
import { useAppointments, useBeds, useDoctors, useSurgeries } from "@/lib/collections";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import {
  Heart,
  Bone,
  Brain,
  Baby,
  Activity,
  Scissors,
  Stethoscope,
  Users,
  BedDouble,
  ArrowRight,
  Search,
  type LucideIcon,
} from "lucide-react";

const deptStyles: Record<string, { icon: LucideIcon; iconColor: string }> = {
  Cardiology: { icon: Heart, iconColor: "text-rose-600 bg-rose-50 dark:bg-rose-950/50" },
  Orthopaedics: { icon: Bone, iconColor: "text-blue-600 bg-blue-50 dark:bg-blue-950/50" },
  Neurology: { icon: Brain, iconColor: "text-purple-600 bg-purple-50 dark:bg-purple-950/50" },
  "Obstetrics & Gynaecology": { icon: Baby, iconColor: "text-emerald-600 bg-emerald-50 dark:bg-emerald-950/50" },
  Pediatrics: { icon: Activity, iconColor: "text-amber-600 bg-amber-50 dark:bg-amber-950/50" },
  "General Surgery": { icon: Scissors, iconColor: "text-indigo-600 bg-indigo-50 dark:bg-indigo-950/50" },
};

export default function DepartmentDashboardPage() {
  const [searchTerm, setSearchTerm] = useState("");

  const [doctors] = useDoctors();
  const [appointments] = useAppointments();
  const [beds] = useBeds();
  const [surgeries] = useSurgeries();

  const departments = [...new Set(doctors.map((d) => d.department))].map((name) => {
    const team = doctors.filter((d) => d.department === name);
    const names = new Set(team.map((d) => d.name));
    const opd = appointments.filter((a) => a.department === name && isInQueue(a)).length;
    return {
      name,
      hod: [...team].sort((a, b) => b.experienceYears - a.experienceYears)[0].name,
      ...(deptStyles[name] ?? { icon: Stethoscope, iconColor: "text-slate-600 bg-slate-100 dark:bg-slate-800" }),
      doctorsCount: team.filter((d) => d.status !== "On Leave").length,
      inpatients: beds.filter((b) => b.patient && names.has(b.patient.doctorName)).length,
      opdPatients: opd,
      surgeries: surgeries.filter((s) => s.status !== "Completed" && names.has(s.leadSurgeon)).length,
      status: opd >= 5 ? "High Load" : "Normal",
    };
  });

  const filteredDepts = departments.filter(
    (d) =>
      d.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      d.hod.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[
          { label: "NuvertOS", href: "/dashboard" },
          { label: "Dashboards", href: "/dashboard" },
          { label: "Department Dashboard" },
        ]}
        title="Departmental Operations & Specialities"
        description="Senior consultant, inpatient load, and open case distribution per department."
      >
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search department or consultant..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
          />
        </div>
      </PageHeader>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredDepts.map((dept) => {
          const Icon = dept.icon;
          return (
            <div
              key={dept.name}
              className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between mb-3">
                  <div className={`p-2.5 rounded-xl ${dept.iconColor}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <StatusBadge status={dept.status} />
                </div>

                <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                  {dept.name}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">Senior Consultant: {dept.hod}</p>

                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2 text-xs">
                  <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                    <span className="flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5" /> Consultants On Duty
                    </span>
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      {dept.doctorsCount} Specialists
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                    <span className="flex items-center gap-1.5">
                      <Stethoscope className="w-3.5 h-3.5" /> Open OPD Tokens
                    </span>
                    <span className="font-bold text-blue-600">
                      {dept.opdPatients} Consults
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                    <span className="flex items-center gap-1.5">
                      <Scissors className="w-3.5 h-3.5" /> Surgeries Scheduled
                    </span>
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      {dept.surgeries} Procedures
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                    <span className="flex items-center gap-1.5">
                      <BedDouble className="w-3.5 h-3.5" /> Current Inpatients
                    </span>
                    <span className="font-bold text-slate-800 dark:text-slate-200">{dept.inpatients}</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                <RoleLink
                  href="/opd/flowboard"
                  className="text-blue-600 dark:text-blue-400 font-semibold inline-flex items-center gap-1 hover:underline"
                >
                  View OPD Flow <ArrowRight className="w-3 h-3" />
                </RoleLink>
                <RoleLink
                  href="/wards/roster"
                  className="text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                >
                  Ward Beds
                </RoleLink>
              </div>
            </div>
          );
        })}
      </div>
      {filteredDepts.length === 0 && (
        <p className="py-12 text-center text-xs text-slate-400">No department matches your search.</p>
      )}
    </DashboardShell>
  );
}
