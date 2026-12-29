"use client";

import React from "react";
import { useSurgeries } from "@/lib/collections";
import { SurgeryRecord } from "@/types";
import { CheckCircle, Play } from "lucide-react";
import { toast } from "sonner";
import { btnPrimary } from "@/app/ipd/_shared";
import { useRoomCleaning, roomStatus } from "./_ot";

const steps: Partial<Record<SurgeryRecord["status"], { next: SurgeryRecord["status"]; label: string }>> = {
  Scheduled: { next: "Pre-Op Ready", label: "Mark Pre-Op Ready" },
  "Pre-Op Ready": { next: "In Progress", label: "Start Surgery" },
  "In Progress": { next: "Post-Op Recovery", label: "Transfer to PACU" },
  "Post-Op Recovery": { next: "Completed", label: "Complete Recovery" },
};

/** The single button that moves a surgery to its next stage. */
export function SurgeryStep({ surgery }: { surgery: SurgeryRecord }) {
  const [surgeries, setSurgeries] = useSurgeries();
  const [cleaning, setCleaning] = useRoomCleaning();
  const step = steps[surgery.status];
  if (!step) return null;

  const advance = () => {
    if (step.next === "In Progress") {
      const state = roomStatus(surgery.otRoom, surgeries, cleaning);
      if (state !== "Ready") {
        toast.error(`${surgery.otRoom} is ${state === "Active" ? "in use" : "awaiting cleaning"}.`);
        return;
      }
    }
    setSurgeries((prev) => prev.map((s) => (s.id === surgery.id ? { ...s, status: step.next } : s)));
    if (step.next === "Post-Op Recovery") setCleaning((prev) => ({ ...prev, [surgery.otRoom]: true }));
    toast.success(`${surgery.surgeryNumber} is now ${step.next}.`);
  };

  return (
    <button type="button" onClick={advance} className={btnPrimary}>
      {step.next === "In Progress" ? <Play className="w-3.5 h-3.5" /> : <CheckCircle className="w-3.5 h-3.5" />}
      {step.label}
    </button>
  );
}
