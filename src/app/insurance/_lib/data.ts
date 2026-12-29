"use client";

import { useStore } from "@/lib/store";
import { InsuranceClaim } from "@/types";

export interface InsuranceCompany {
  id: string;
  name: string;
  category: "Private Health Insurer" | "Public Sector (GIPSA PSU)" | "Standalone Health";
  tollFree: string;
  email: string;
  cashlessNetworkStatus: "Empanelled Active" | "Under Renewal";
}

export interface TPADesk {
  id: string;
  name: string;
  code: string;
  portalUrl: string;
  contactNumber: string;
  avgTurnaround: string;
  status: "Active Connected" | "Portal Maintenance";
}

const seedCompanies: InsuranceCompany[] = [
  { id: "ic-1", name: "Star Health and Allied Insurance Co Ltd", category: "Standalone Health", tollFree: "1800 425 2255", email: "cashless@starhealth.in", cashlessNetworkStatus: "Empanelled Active" },
  { id: "ic-2", name: "ICICI Lombard General Insurance Co Ltd", category: "Private Health Insurer", tollFree: "1800 2666", email: "hospitalcashless@icicilombard.com", cashlessNetworkStatus: "Empanelled Active" },
  { id: "ic-3", name: "HDFC ERGO General Insurance Co Ltd", category: "Private Health Insurer", tollFree: "1800 266 0700", email: "healthclaims@hdfcergo.com", cashlessNetworkStatus: "Empanelled Active" },
  { id: "ic-4", name: "New India Assurance Co Ltd (GIPSA)", category: "Public Sector (GIPSA PSU)", tollFree: "1800 209 1415", email: "gipsadesk@newindia.co.in", cashlessNetworkStatus: "Empanelled Active" },
];

const seedTpas: TPADesk[] = [
  { id: "tpa-1", name: "MediAssist Insurance TPA Pvt Ltd", code: "TPA-MEDIASST", portalUrl: "portal.mediassist.in", contactNumber: "+91 80 2206 7000", avgTurnaround: "1.4 Hours", status: "Active Connected" },
  { id: "tpa-2", name: "Family Health Plan Insurance TPA Ltd (FHPL)", code: "TPA-FHPL", portalUrl: "claims.fhpl.net", contactNumber: "+91 40 2355 2200", avgTurnaround: "1.9 Hours", status: "Active Connected" },
  { id: "tpa-3", name: "Vidal Health TPA Pvt Ltd", code: "TPA-VIDAL", portalUrl: "vidalhealthtpa.com", contactNumber: "+91 80 4333 4333", avgTurnaround: "2.1 Hours", status: "Active Connected" },
  { id: "tpa-4", name: "MDIndia Health Insurance TPA Pvt Ltd", code: "TPA-MDINDIA", portalUrl: "mdindiaonline.com", contactNumber: "+91 20 2530 0000", avgTurnaround: "1.8 Hours", status: "Active Connected" },
];

export const useCompanies = () => useStore("insurance:companies", seedCompanies);
export const useTpas = () => useStore("insurance:tpas", seedTpas);

export function claimVariant(status: InsuranceClaim["status"]) {
  if (status === "Settled") return "success" as const;
  if (status === "Approved") return "info" as const;
  if (status === "Rejected") return "danger" as const;
  return "warning" as const;
}
