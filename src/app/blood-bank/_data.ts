"use client";

/** Blood bags, donors and requisitions shared by the blood bank pages. */
import { todayISO, useStore } from "@/lib/store";
import { shiftDate } from "../staff/_data";

export const GROUPS = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"];

export const COMPONENTS = {
  PRBC: { name: "Packed Red Blood Cells (PRBC)", volume: 350, shelfDays: 42, storage: "+2°C to +6°C Refrigerator #01" },
  FFP: { name: "Fresh Frozen Plasma (FFP)", volume: 220, shelfDays: 365, storage: "-30°C Deep Freezer #02" },
  PLT: { name: "Platelet Concentrate", volume: 60, shelfDays: 5, storage: "+22°C Platelet Agitator" },
} as const;

export type ComponentKey = keyof typeof COMPONENTS;

export interface BloodBag {
  id: string;
  bagNumber: string;
  bloodGroup: string;
  component: ComponentKey;
  collectionDate: string;
  expiryDate: string;
}

export function makeBag(seq: number, bloodGroup: string, component: ComponentKey, collectionDate: string): BloodBag {
  return {
    id: `bag-${seq}`,
    bagNumber: `BB-${seq}`,
    bloodGroup,
    component,
    collectionDate,
    expiryDate: shiftDate(collectionDate, COMPONENTS[component].shelfDays),
  };
}

// Opening stock per group (order of GROUPS), collected over the last few days.
const OPENING: Record<ComponentKey, number[]> = {
  PRBC: [8, 2, 10, 2, 12, 1, 5, 1],
  FFP: [4, 1, 5, 1, 6, 1, 3, 1],
  PLT: [3, 1, 4, 1, 4, 1, 2, 1],
};

const BAGS: BloodBag[] = (() => {
  let seq = 4400;
  return (Object.keys(OPENING) as ComponentKey[]).flatMap((component) =>
    OPENING[component].flatMap((count, g) =>
      Array.from({ length: count }, (_, i) => makeBag(++seq, GROUPS[g], component, shiftDate(todayISO(), -(i % 4))))
    )
  );
})();

export const useBloodBags = () => useStore("bloodBags", BAGS);

export const isExpired = (bag: BloodBag) => bag.expiryDate < todayISO();

export const nextBagSeq = (bags: BloodBag[]) => Math.max(4400, ...bags.map((b) => Number(b.bagNumber.split("-")[1]) || 0)) + 1;

export interface Donor {
  id: string;
  donorId: string;
  fullName: string;
  bloodGroup: string;
  age: number;
  gender: string;
  mobile: string;
  lastDonationDate: string;
  totalDonations: number;
}

const DONORS: Donor[] = [
  { id: "dn-1", donorId: "DNR-081", fullName: "Karan S. Malhotra", bloodGroup: "O-", age: 32, gender: "Male", mobile: "+91 98201 88123", lastDonationDate: shiftDate(todayISO(), -140), totalDonations: 8 },
  { id: "dn-2", donorId: "DNR-082", fullName: "Pooja V. Nair", bloodGroup: "A+", age: 26, gender: "Female", mobile: "+91 98202 77112", lastDonationDate: shiftDate(todayISO(), -40), totalDonations: 3 },
  { id: "dn-3", donorId: "DNR-083", fullName: "Sameer A. Deshpande", bloodGroup: "B+", age: 41, gender: "Male", mobile: "+91 98203 55441", lastDonationDate: shiftDate(todayISO(), -200), totalDonations: 12 },
];

export const useDonors = () => useStore("bloodDonors", DONORS);

export const isEligible = (donor: Donor) => !donor.lastDonationDate || donor.lastDonationDate <= shiftDate(todayISO(), -90);

export interface BloodReq {
  id: string;
  requisitionNo: string;
  patientName: string;
  uhid: string;
  wardLocation: string;
  bloodGroup: string;
  component: ComponentKey;
  unitsRequested: number;
  priority: "Emergency STAT" | "Elective OT Reservation";
  status: "Sample Received for Grouping" | "Cross-Matched Compatible" | "Issued" | "Cancelled";
}

const REQUESTS: BloodReq[] = [
  { id: "br-1", requisitionNo: "BREQ-041", patientName: "Mohammed Irfan Siddiqui", uhid: "NU-2026-890234", wardLocation: "OT Suite 02 (Emergency Surgery)", bloodGroup: "O-", component: "PRBC", unitsRequested: 1, priority: "Emergency STAT", status: "Cross-Matched Compatible" },
  { id: "br-2", requisitionNo: "BREQ-042", patientName: "Vikramaditya Patel", uhid: "NU-2026-621874", wardLocation: "OT Suite 01 (Ortho TKR)", bloodGroup: "A+", component: "PRBC", unitsRequested: 1, priority: "Elective OT Reservation", status: "Issued" },
  { id: "br-3", requisitionNo: "BREQ-043", patientName: "Ananya S. Sen", uhid: "NU-2026-512093", wardLocation: "Floor 4, Maternity Suite", bloodGroup: "O+", component: "FFP", unitsRequested: 2, priority: "Elective OT Reservation", status: "Sample Received for Grouping" },
];

export const useBloodRequests = () => useStore("bloodRequests", REQUESTS);
