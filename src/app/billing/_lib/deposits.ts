/** Patient deposit ledger shared by Billing and admissions. */
import type { PayMode } from "./data";

export interface DepositEntry {
  id: string;
  uhid: string;
  patientName: string;
  depositDate: string;
  amount: number;
  mode: PayMode;
  balanceRemaining: number;
  remarks: string;
}

export const seedDeposits: DepositEntry[] = [
  {
    id: "dep-1",
    uhid: "NU-2026-401928",
    patientName: "Rajesh V. Sharma",
    depositDate: "2026-11-15",
    amount: 50000,
    mode: "UPI",
    balanceRemaining: 18000,
    remarks: "Admission initial deposit for CCU monitoring",
  },
  {
    id: "dep-2",
    uhid: "NU-2026-512093",
    patientName: "Ananya S. Sen",
    depositDate: "2026-11-16",
    amount: 40000,
    mode: "Credit Card",
    balanceRemaining: 15000,
    remarks: "Maternity suite admission security deposit",
  },
];
