"use client";

/** Staff records shared by the directory, nursing, attendance, leave and shift pages. */
import { useDoctors } from "@/lib/collections";
import { useStore, todayISO } from "@/lib/store";
import { Doctor } from "@/types";

export type DoctorRecord = Doctor & { registrationNo?: string };

export const SHIFTS = [
  "Morning (07:00 - 15:30)",
  "Evening (15:00 - 23:00)",
  "Night (22:30 - 07:30)",
  "General (09:00 - 18:00)",
];

export interface Nurse {
  id: string;
  empId: string;
  name: string;
  role: string;
  wardStation: string;
  shift: string;
  contact: string;
  certification: string;
  status: string;
}

const nurse = (n: number, name: string, role: string, wardStation: string, shift: number, certification: string, status: string): Nurse => ({
  id: `nur-${n}`,
  empId: `NUR-${200 + n}`,
  name,
  role,
  wardStation,
  shift: SHIFTS[shift],
  contact: `+91 98111 2244${n}`,
  certification,
  status,
});

const NURSES: Nurse[] = [
  nurse(1, "Sister Marykutty Thomas", "Nursing In-Charge", "Coronary ICU (CCU)", 0, "Critical Care (CCRN)", "On Duty"),
  nurse(2, "Nurse Anjali Nair", "Staff Nurse Gr-I", "Male Medical Ward", 0, "BLS / ACLS", "On Duty"),
  nurse(3, "Nurse Sarita Joseph", "Staff Nurse Gr-II", "Neonatal ICU", 1, "PALS Certified", "Off Duty"),
  nurse(4, "Nurse Bincy Mathew", "OT Scrub Nurse", "Operation Theatre Complex", 0, "Perioperative Nursing", "On Duty"),
  nurse(5, "Nurse Kavita Sharma", "Staff Nurse Gr-I", "Deluxe Surgical Ward", 2, "IV Cannulation / ACLS", "Off Duty"),
  nurse(6, "Nurse Reena Kurien", "Triage Nurse", "Emergency & Trauma", 0, "TNCC Certified", "On Duty"),
];

export interface SupportStaff {
  id: string;
  empId: string;
  name: string;
  role: string;
  department: string;
  email: string;
  phone: string;
  shift: string;
  status: string;
}

const support = (n: number, name: string, role: string, department: string, email: string, shift: number): SupportStaff => ({
  id: `stf-${n}`,
  empId: `EMP-${1000 + n}`,
  name,
  role,
  department,
  email,
  phone: `+91 98111 0000${n}`,
  shift: SHIFTS[shift],
  status: "Active",
});

const SUPPORT: SupportStaff[] = [
  support(1, "Deepak S. Joshi", "Chief Pharmacist", "Pharmacy", "pharmacy@nuvertos.health", 3),
  support(2, "Pooja V. Patil", "Senior Lab Technologist", "Laboratory", "lab@nuvertos.health", 0),
  support(3, "Ramesh P. Kulkarni", "Accountant", "Accounts & Billing", "accounts@nuvertos.health", 3),
  support(4, "Sneha K. Varma", "Receptionist", "Front Desk", "frontdesk@nuvertos.health", 0),
];

export const useNurses = () => useStore("nurses", NURSES);
export const useSupportStaff = () => useStore("staffMembers", SUPPORT);

export function shiftDate(iso: string, days: number) {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(y, m - 1, d + days);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export interface Leave {
  id: string;
  empId: string;
  name: string;
  department: string;
  leaveType: string;
  fromDate: string;
  toDate: string;
  days: number;
  reason: string;
  status: "Pending" | "Approved" | "Rejected";
}

// Sample applications are dated around today so the page is never empty of current leave.
const leave = (n: number, empId: string, name: string, department: string, leaveType: string, from: number, days: number, reason: string, status: Leave["status"]): Leave => ({
  id: `lv-${n}`,
  empId,
  name,
  department,
  leaveType,
  fromDate: shiftDate(todayISO(), from),
  toDate: shiftDate(todayISO(), from + days - 1),
  days,
  reason,
  status,
});

const LEAVES: Leave[] = [
  leave(1, "EMP-1002", "Pooja V. Patil", "Laboratory", "Sick Leave (SL)", 2, 3, "Viral fever and throat infection", "Pending"),
  leave(2, "DOC-3", "Dr. Sandeep Chawla", "Orthopaedics", "Casual Leave (CL)", 6, 2, "Orthopaedic association conference", "Approved"),
  leave(3, "NUR-206", "Nurse Reena Kurien", "Emergency & Trauma", "Privilege Leave (PL)", -1, 6, "Annual family visit", "Approved"),
  leave(4, "EMP-1001", "Deepak S. Joshi", "Pharmacy", "Casual Leave (CL)", 10, 2, "Family wedding", "Pending"),
];

export const useLeaves = () => useStore("leaveRequests", LEAVES);

export interface StaffRow {
  id: string;
  empId: string;
  name: string;
  role: string;
  department: string;
  email: string;
  phone: string;
  shift: string;
  status: string;
  category: "Doctor" | "Nurse" | "Support";
}

export const doctorEmpId = (id: string) => (id.startsWith("doc-") ? id.toUpperCase() : `DOC-${id.slice(-5).toUpperCase()}`);

/** Every employee (doctors, nurses, support staff) with approved leave applied. */
export function useAllStaff(): StaffRow[] {
  const [doctors] = useDoctors();
  const [nurses] = useNurses();
  const [supportStaff] = useSupportStaff();
  const [leaves] = useLeaves();
  const today = todayISO();
  const onLeave = new Set(
    leaves.filter((l) => l.status === "Approved" && l.fromDate <= today && l.toDate >= today).map((l) => l.empId)
  );
  const rows: StaffRow[] = [
    ...doctors.map((d) => ({
      id: d.id,
      empId: doctorEmpId(d.id),
      name: d.name,
      role: d.specialization,
      department: d.department,
      email: d.email,
      phone: d.phone,
      shift: SHIFTS[3],
      status: d.status === "On Leave" ? "On Leave" : "Active",
      category: "Doctor" as const,
    })),
    ...nurses.map((n) => ({
      id: n.id,
      empId: n.empId,
      name: n.name,
      role: n.role,
      department: n.wardStation,
      email: "-",
      phone: n.contact,
      shift: n.shift,
      status: n.status === "On Duty" ? "Active" : n.status,
      category: "Nurse" as const,
    })),
    ...supportStaff.map((s) => ({ ...s, category: "Support" as const })),
  ];
  return rows.map((r) => (onLeave.has(r.empId) ? { ...r, status: "On Leave" } : r));
}

export const nextEmpId = (ids: string[], prefix: string, start: number) =>
  `${prefix}-${Math.max(start, ...ids.map((i) => Number(i.split("-")[1]) || 0)) + 1}`;
