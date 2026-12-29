import { useStore } from "@/lib/store";
import { SurgeryRecord } from "@/types";

export const otRooms = [
  {
    name: "OT Suite 01 (Laminar Flow Ortho)",
    speciality: "Orthopaedics & Joint Replacement",
    hvac: "Positive Pressure Laminar Airflow (HEPA 99.99%)",
    equipment: ["Brainlab Navigation System", "Stryker Ortho Power Tools", "C-Arm Fluoroscopy"],
  },
  {
    name: "OT Suite 02 (Major Laparoscopy)",
    speciality: "Laparoscopic & Minimally Invasive Surgery",
    hvac: "Positive Pressure Cleanroom Class 100",
    equipment: ["Karl Storz 4K Laparoscopy Tower", "Olympus Thunderbeat Energy Device"],
  },
  {
    name: "OT Suite 03 (Neurosurgery)",
    speciality: "Neurosurgery & Spine Centre",
    hvac: "Positive Laminar Airflow",
    equipment: ["Zeiss Kinevo 900 Surgical Microscope", "Medtronic StealthStation S8"],
  },
  {
    name: "Minor OT (Daycare)",
    speciality: "Plastic & Minor Trauma Procedures",
    hvac: "Standard Clean Air",
    equipment: ["Electrocautery", "Minor Procedure Sets"],
  },
];

const cleaningSeed: Record<string, boolean> = { "Minor OT (Daycare)": true };

/** Rooms currently awaiting cleaning. */
export const useRoomCleaning = () => useStore("otRoomCleaning", cleaningSeed);

export type RoomStatus = "Active" | "Cleaning" | "Ready";

export function roomStatus(name: string, surgeries: SurgeryRecord[], cleaning: Record<string, boolean>): RoomStatus {
  if (surgeries.some((s) => s.otRoom === name && s.status === "In Progress")) return "Active";
  return cleaning[name] ? "Cleaning" : "Ready";
}

/** Parses "YYYY-MM-DD hh:mm AM" into a date and minutes after midnight. */
export function parseSlot(value: string) {
  const m = value.match(/^(\d{4}-\d{2}-\d{2}) (\d{1,2}):(\d{2})\s*([AP]M)$/i);
  if (!m) return null;
  const hours = (Number(m[2]) % 12) + (m[4].toUpperCase() === "PM" ? 12 : 0);
  return { date: m[1], minutes: hours * 60 + Number(m[3]) };
}

export function formatSlot(date: string, time24: string) {
  const [h, min] = time24.split(":").map(Number);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date} ${pad(h % 12 || 12)}:${pad(min)} ${h >= 12 ? "PM" : "AM"}`;
}

export function bySchedule(a: SurgeryRecord, b: SurgeryRecord) {
  const x = parseSlot(a.scheduledTime);
  const y = parseSlot(b.scheduledTime);
  if (!x || !y) return 0;
  return x.date.localeCompare(y.date) || x.minutes - y.minutes;
}
