"use client";

/** Imaging orders and their reports, shared by the two radiology pages. */
import { useStore } from "@/lib/store";

export const MODALITIES = ["Digital X-Ray", "CT 128 Slice", "MRI 3.0 Tesla", "Ultrasound 4D", "Mammography"];

export interface RadiologyOrder {
  id: string;
  orderNumber: string;
  uhid: string;
  patientName: string;
  modality: string;
  bodyPart: string;
  referringDoctor: string;
  priority: "Emergency STAT" | "Routine Outpatient";
  status: "Scheduled" | "Scan Completed" | "Reporting" | "Report Completed";
  indication?: string;
  technique?: string;
  findings?: string;
  impression?: string;
  radiologist?: string;
  reportedDate?: string;
}

const ORDERS: RadiologyOrder[] = [
  {
    id: "rad-1",
    orderNumber: "RAD-2026-901",
    uhid: "NU-2026-621874",
    patientName: "Vikramaditya Patel",
    modality: "Digital X-Ray",
    bodyPart: "Bilateral Knee AP & Lateral Standing",
    referringDoctor: "Dr. Sandeep Chawla",
    priority: "Routine Outpatient",
    status: "Report Completed",
    indication: "Chronic severe bilateral knee pain with restricted mobility. Evaluation for total knee replacement.",
    technique: "Digital radiography of both knees in weight-bearing AP and lateral views.",
    findings:
      "Marked narrowing of medial joint compartments bilaterally (Right > Left).\nProminent subchondral sclerosis and osteophyte formation along tibiofemoral margins.\nTibial spine sharpening with a small subchondral cyst in the medial tibial plateau.\nPatellofemoral joint space moderately preserved. No erosion or effusion.",
    impression: "Severe bilateral knee osteoarthritis (Kellgren-Lawrence Grade IV right, Grade III left).",
    radiologist: "Dr. Anand M. Joshi",
    reportedDate: "2026-11-17",
  },
  {
    id: "rad-2",
    orderNumber: "RAD-2026-902",
    uhid: "NU-2026-512093",
    patientName: "Ananya S. Sen",
    modality: "Ultrasound 4D",
    bodyPart: "Obstetric Anomaly & Fetal Doppler Scan",
    referringDoctor: "Dr. Meenakshi Sundaram",
    priority: "Routine Outpatient",
    status: "Scan Completed",
  },
  {
    id: "rad-3",
    orderNumber: "RAD-2026-903",
    uhid: "NU-2026-890234",
    patientName: "Mohammed Irfan Siddiqui",
    modality: "CT 128 Slice",
    bodyPart: "Contrast Enhanced CT Abdomen & Pelvis",
    referringDoctor: "Dr. Amitesh Mukherjee",
    priority: "Emergency STAT",
    status: "Scheduled",
  },
];

export const useRadiologyOrders = () => useStore("radiologyOrders", ORDERS);
