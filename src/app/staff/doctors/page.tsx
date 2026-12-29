"use client";

import { Award, UserCheck, Clock, DollarSign } from "lucide-react";
import { StatusBadge } from "@/components/common/StatusBadge";
import { useAppointments, useDoctors } from "@/lib/collections";
import { formatCurrency } from "@/lib/utils";
import { MasterPage } from "../../settings/_ui";
import { useDepartments } from "../../settings/_data";
import { DoctorRecord } from "../_data";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function DoctorsDirectoryPage() {
  const [doctors, setDoctors] = useDoctors();
  const [appointments] = useAppointments();
  const [departments] = useDepartments();
  const rows: DoctorRecord[] = doctors;
  const departmentOptions = Array.from(new Set([...departments.map((d) => d.name), ...doctors.map((d) => d.department)]));
  const openBookings = (id: string) =>
    appointments.filter((a) => a.doctorId === id && a.status !== "Cancelled" && a.status !== "Completed").length;
  const avgFee = doctors.length ? Math.round(doctors.reduce((a, d) => a + d.consultationFee, 0) / doctors.length) : 0;

  return (
    <MasterPage<DoctorRecord>
      title="Consultant Physicians & Surgeons Directory"
      description="Doctors listed here are available for appointment booking"
      section={{ label: "Staff", href: "/staff" }}
      crumb="Doctor Directory"
      noun="Doctor"
      rows={rows}
      setRows={setDoctors}
      exportName="doctors"
      searchFields={["name", "specialization", "department", "registrationNo"]}
      label={(d) => d.name}
      removeBlocked={(d) => (openBookings(d.id) ? `${d.name} has ${openBookings(d.id)} open appointment(s). Complete or cancel them first.` : null)}
      columns={[
        {
          header: "Physician",
          key: "name",
          sortable: true,
          render: (d) => (
            <div>
              <div className="font-bold">{d.name}</div>
              <div className="text-xs text-[var(--muted-foreground)]">{d.qualifications}</div>
            </div>
          ),
        },
        { header: "Reg No", render: (d) => d.registrationNo ?? "-" },
        { header: "Department", key: "department", sortable: true },
        { header: "Experience", key: "experienceYears", sortable: true, render: (d) => `${d.experienceYears} yrs` },
        { header: "OPD Room", key: "opdRoom" },
        { header: "Days", render: (d) => <span className="text-xs">{d.availableDays.join(", ")}</span> },
        { header: "OPD Fee", key: "consultationFee", sortable: true, render: (d) => formatCurrency(d.consultationFee) },
        { header: "Status", key: "status", render: (d) => <StatusBadge status={d.status} /> },
      ]}
      fields={[
        { name: "name", label: "Doctor Name", required: true, placeholder: "Dr. Full Name", full: true },
        { name: "registrationNo", label: "MCI / SMC Reg No", placeholder: "MCI-XXXXX" },
        { name: "department", label: "Department", type: "select", options: departmentOptions },
        { name: "specialization", label: "Specialization", required: true },
        { name: "qualifications", label: "Qualifications", required: true, placeholder: "MBBS, MD" },
        { name: "experienceYears", label: "Experience (Years)", type: "number", required: true, max: 60 },
        { name: "consultationFee", label: "OPD Fee (₹)", type: "number", required: true },
        { name: "opdRoom", label: "OPD Room", required: true },
        { name: "status", label: "Status", type: "select", options: ["Available", "In OPD", "In Surgery", "On Leave"] },
        { name: "phone", label: "Mobile", type: "tel", required: true },
        { name: "email", label: "Email", type: "email", required: true },
        { name: "availableDays", label: "OPD Days (e.g. Mon, Wed, Fri)", required: true, full: true },
      ]}
      toForm={(d) => ({
        name: d.name,
        registrationNo: d.registrationNo ?? "",
        department: d.department,
        specialization: d.specialization,
        qualifications: d.qualifications,
        experienceYears: String(d.experienceYears),
        consultationFee: String(d.consultationFee),
        opdRoom: d.opdRoom,
        status: d.status,
        phone: d.phone,
        email: d.email,
        availableDays: d.availableDays.join(", "),
      })}
      fromForm={(v, id, existing) => {
        const availableDays = DAYS.filter((day) => v.availableDays.toLowerCase().includes(day.toLowerCase()));
        if (!availableDays.length) return "Enter OPD days such as Mon, Wed, Fri";
        return {
          ...existing,
          id,
          name: v.name,
          registrationNo: v.registrationNo,
          department: v.department,
          specialization: v.specialization,
          qualifications: v.qualifications,
          experienceYears: Number(v.experienceYears),
          consultationFee: Number(v.consultationFee),
          opdRoom: v.opdRoom,
          status: v.status as DoctorRecord["status"],
          phone: v.phone,
          email: v.email,
          availableDays,
        };
      }}
      stats={[
        { title: "Total Specialists", value: String(doctors.length), subtitle: `${new Set(doctors.map((d) => d.department)).size} departments`, icon: Award },
        { title: "In Consultation", value: String(doctors.filter((d) => d.status === "In OPD").length), icon: UserCheck },
        { title: "In Operation Theatre", value: String(doctors.filter((d) => d.status === "In Surgery").length), icon: Clock },
        { title: "Avg Consultation Fee", value: formatCurrency(avgFee), icon: DollarSign },
      ]}
    />
  );
}
