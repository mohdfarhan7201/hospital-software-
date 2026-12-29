"use client";

import { Scissors, Clock, DollarSign, CheckCircle2 } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { useStore } from "@/lib/store";
import { MasterPage } from "../_ui";

interface SurgeryItem {
  id: string;
  code: string;
  name: string;
  department: string;
  category: string;
  durationMins: number;
  surgeonFee: number;
  otCharges: number;
  anesthesia: string;
}

const g = (id: number, name: string, department: string, category: string, durationMins: number, surgeonFee: number, otCharges: number, anesthesia: string): SurgeryItem => ({
  id: `surgm-${id}`,
  code: `SURG-${100 + id}`,
  name,
  department,
  category,
  durationMins,
  surgeonFee,
  otCharges,
  anesthesia,
});

const SURGERIES: SurgeryItem[] = [
  g(1, "Coronary Artery Bypass Graft (CABG)", "Cardiothoracic Surgery", "Super Major", 240, 75000, 45000, "General (GA)"),
  g(2, "Laparoscopic Cholecystectomy", "General Surgery", "Major", 75, 25000, 18000, "General (GA)"),
  g(3, "Total Knee Replacement (Unilateral)", "Orthopaedics", "Super Major", 120, 45000, 30000, "Spinal / Epidural"),
  g(4, "Lower Segment Cesarean Section (LSCS)", "Obstetrics & Gynaecology", "Major", 60, 22000, 15000, "Spinal / Epidural"),
  g(5, "Phacoemulsification with Foldable IOL", "Ophthalmology", "Intermediate", 30, 14000, 8000, "Topical / Local"),
  g(6, "Diagnostic Laparoscopy & Biopsy", "Surgical Oncology", "Intermediate", 45, 18000, 12000, "General (GA)"),
];

export default function SurgeriesMasterPage() {
  const [surgeries, setSurgeries] = useStore("surgeryMaster", SURGERIES);
  const n = surgeries.length;

  return (
    <MasterPage<SurgeryItem>
      title="Operation Theatre & Surgery Master"
      description="Surgical procedures, standard durations, anesthesia and tariffs"
      crumb="Surgery Master"
      noun="Surgery"
      rows={surgeries}
      setRows={setSurgeries}
      exportName="surgery-master"
      searchFields={["name", "code", "department", "category"]}
      label={(x) => x.name}
      columns={[
        { header: "Code", key: "code", sortable: true },
        { header: "Surgical Procedure", key: "name", sortable: true, render: (x) => <span className="font-bold">{x.name}</span> },
        { header: "Department", key: "department" },
        { header: "Class", key: "category" },
        { header: "OT Time", key: "durationMins", sortable: true, render: (x) => `${x.durationMins} mins` },
        { header: "Anesthesia", key: "anesthesia" },
        { header: "Surgeon Share", key: "surgeonFee", sortable: true, render: (x) => formatCurrency(x.surgeonFee) },
        { header: "OT Charges", key: "otCharges", sortable: true, render: (x) => formatCurrency(x.otCharges) },
      ]}
      fields={[
        { name: "code", label: "Surgery Code", required: true },
        { name: "category", label: "Class", type: "select", options: ["Minor", "Intermediate", "Major", "Super Major"] },
        { name: "name", label: "Procedure Name", required: true, full: true },
        { name: "department", label: "Department", required: true },
        { name: "anesthesia", label: "Anesthesia", type: "select", options: ["General (GA)", "Spinal / Epidural", "Regional Block", "Topical / Local"] },
        { name: "durationMins", label: "Duration (mins)", type: "number", required: true, min: 1 },
        { name: "surgeonFee", label: "Surgeon Share (₹)", type: "number", required: true },
        { name: "otCharges", label: "OT Charges (₹)", type: "number", required: true },
      ]}
      toForm={(x) => ({ code: x.code, category: x.category, name: x.name, department: x.department, anesthesia: x.anesthesia, durationMins: String(x.durationMins), surgeonFee: String(x.surgeonFee), otCharges: String(x.otCharges) })}
      fromForm={(v, id, _existing, rows) => {
        const code = v.code.toUpperCase();
        if (rows.some((r) => r.id !== id && r.code === code)) return `Code ${code} is already used`;
        return { id, code, name: v.name, department: v.department, category: v.category, anesthesia: v.anesthesia, durationMins: Number(v.durationMins), surgeonFee: Number(v.surgeonFee), otCharges: Number(v.otCharges) };
      }}
      stats={[
        { title: "Procedures", value: String(n), subtitle: "Configured", icon: Scissors },
        { title: "Super Major", value: String(surgeries.filter((x) => x.category === "Super Major").length), subtitle: "Complex procedures", icon: CheckCircle2 },
        { title: "Average OT Time", value: `${n ? Math.round(surgeries.reduce((a, x) => a + x.durationMins, 0) / n) : 0} mins`, icon: Clock },
        { title: "Average Surgeon Share", value: formatCurrency(n ? Math.round(surgeries.reduce((a, x) => a + x.surgeonFee, 0) / n) : 0), icon: DollarSign },
      ]}
    />
  );
}
