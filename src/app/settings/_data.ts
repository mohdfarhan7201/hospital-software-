"use client";

/** Records owned by the settings pages (and read by printouts). */
import { mockBranches } from "@/data/mockData";
import { useStore } from "@/lib/store";
import { Branch } from "@/types";

export const PROFILE_SEED = {
  name: "NuvertOS Apex Super-Speciality Hospital",
  tagline: "Advanced Multispecialty Tertiary Healthcare Institute",
  registrationNo: "MH-HOSP-2024-9042",
  rohiniCode: "890042",
  gstin: "27AAACN4820P1Z4",
  pan: "AAACN4820P",
  phone: "+91 22 4589 1000",
  emergencyPhone: "+91 22 4589 1066",
  email: "contact@nuvertos.health",
  website: "https://www.nuvertos.health",
  addressLine1: "Plot 42, Health City Avenue, Bandra West",
  city: "Mumbai",
  state: "Maharashtra",
  pincode: "400050",
  nabhStatus: "Fully Accredited (5th Edition)",
  nabhExpiry: "2028-11-30",
  bedCapacity: 250,
};
export const useHospitalProfile = () => useStore("hospitalProfile", PROFILE_SEED);

export type BranchRecord = Branch & { bedCount?: number; status?: string };
const BRANCH_SEED: BranchRecord[] = mockBranches.map((b, i) => ({ ...b, bedCount: [250, 80, 30][i] ?? 30, status: "Active" }));
export const useBranchRecords = () => useStore("branches", BRANCH_SEED);

export interface Department {
  id: string;
  code: string;
  name: string;
  type: string;
  headOfDept: string;
  status: string;
}
const dept = (id: number, code: string, name: string, type: string, headOfDept: string): Department => ({
  id: `dep-${id}`,
  code,
  name,
  type,
  headOfDept,
  status: "Active",
});
export const DEPARTMENT_SEED: Department[] = [
  dept(1, "CARDIO", "Cardiology", "Clinical", "Dr. Arvind Subramaniam"),
  dept(2, "NEURO", "Neurology", "Clinical", "Dr. Radhika Kulkarni"),
  dept(3, "ORTHO", "Orthopaedics", "Clinical", "Dr. Sandeep Chawla"),
  dept(4, "OBGYN", "Obstetrics & Gynaecology", "Clinical", "Dr. Meenakshi Sundaram"),
  dept(5, "PEDIA", "Pediatrics", "Clinical", "Dr. Farhan Qureshi"),
  dept(6, "SURG", "General Surgery", "Clinical", "Dr. Amitesh Mukherjee"),
  dept(7, "PATHLAB", "Laboratory", "Diagnostic", "Dr. Pooja V. Patil"),
  dept(8, "RADIOL", "Radiology", "Diagnostic", "Dr. Anand M. Joshi"),
  dept(9, "PHARM", "Pharmacy", "Supportive", "Deepak S. Joshi"),
];
export const useDepartments = () => useStore("departments", DEPARTMENT_SEED);
