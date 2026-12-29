/** Consultant payout ledger shared by Finance and Reports. */
export interface DoctorPayout {
  id: string;
  doctorName: string;
  department: string;
  opdShare: number;
  surgeryShare: number;
  status: "Disbursed" | "Pending Approval";
  paidOn?: string;
}

export const seedPayouts: DoctorPayout[] = [
  { id: "dp-1", doctorName: "Dr. Arvind Subramaniam", department: "Cardiology", opdShare: 84000, surgeryShare: 240000, status: "Pending Approval" },
  { id: "dp-2", doctorName: "Dr. Sandeep Chawla", department: "Orthopaedics", opdShare: 62000, surgeryShare: 195000, status: "Pending Approval" },
  { id: "dp-3", doctorName: "Dr. Radhika Kulkarni", department: "Neurology", opdShare: 72000, surgeryShare: 80000, status: "Disbursed", paidOn: "2026-11-15" },
];
