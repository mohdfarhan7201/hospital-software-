"use client";

import { Building, Bed, DollarSign, CheckCircle2 } from "lucide-react";
import { StatusBadge } from "@/components/common/StatusBadge";
import { formatCurrency } from "@/lib/utils";
import { useStore } from "@/lib/store";
import { useBeds } from "@/lib/collections";
import { MasterPage } from "../_ui";

interface WardClass {
  id: string;
  code: string;
  name: string;
  floor: string;
  dailyRent: number;
  nursingDailyCharge: number;
  status: string;
}

const w = (id: number, code: string, name: string, floor: string, dailyRent: number, nursingDailyCharge: number): WardClass => ({
  id: `ward-${id}`,
  code,
  name,
  floor,
  dailyRent,
  nursingDailyCharge,
  status: "Active",
});

// Ward names match the bed records so capacity is counted from the live bed list.
const WARDS: WardClass[] = [
  w(1, "CCU", "Coronary Intensive Care Unit (CCU)", "Floor 3", 12500, 2500),
  w(2, "MMW", "Male Medical Ward", "Floor 2", 2200, 400),
  w(3, "OBG", "Maternity & OBG Special Care", "Floor 4", 7500, 1500),
  w(4, "DSW", "Deluxe Surgical Ward", "Floor 4", 7500, 1200),
  w(5, "HDU", "High Dependency Unit", "Floor 3", 8500, 1800),
  w(6, "NICU", "Neonatal ICU", "Floor 4", 9500, 2000),
  w(7, "ORTHO", "Semi-Private Ortho Ward", "Floor 2", 4200, 800),
];

export default function RoomsMasterPage() {
  const [wards, setWards] = useStore("wardClasses", WARDS);
  const [beds] = useBeds();
  const bedCount = (name: string) => beds.filter((b) => b.wardName === name).length;
  const rents = wards.map((x) => x.dailyRent);

  return (
    <MasterPage<WardClass>
      title="Rooms & Wards Master"
      description="Ward classes and daily tariffs. Bed capacity is counted from the bed records."
      crumb="Rooms & Wards"
      noun="Ward"
      rows={wards}
      setRows={setWards}
      exportName="ward-classes"
      searchFields={["name", "code", "floor"]}
      label={(x) => x.name}
      toggle={["Active", "Maintenance"]}
      removeBlocked={(x) => (bedCount(x.name) ? `${x.name} still has beds. Move or delete them in Beds Master first.` : null)}
      columns={[
        { header: "Code", key: "code", sortable: true },
        { header: "Room / Ward", key: "name", sortable: true, render: (x) => <span className="font-bold">{x.name}</span> },
        { header: "Floor", key: "floor" },
        { header: "Beds", render: (x) => bedCount(x.name) },
        { header: "Daily Rent", key: "dailyRent", sortable: true, render: (x) => `${formatCurrency(x.dailyRent)}/day` },
        { header: "Nursing Charge", key: "nursingDailyCharge", render: (x) => `${formatCurrency(x.nursingDailyCharge)}/day` },
        { header: "Status", key: "status", render: (x) => <StatusBadge status={x.status} variant={x.status === "Active" ? "success" : "warning"} /> },
      ]}
      fields={[
        { name: "code", label: "Ward Code", required: true },
        { name: "floor", label: "Floor", required: true, placeholder: "Floor 2" },
        { name: "name", label: "Ward Name", required: true, full: true },
        { name: "dailyRent", label: "Daily Rent (₹)", type: "number", required: true },
        { name: "nursingDailyCharge", label: "Nursing Charge (₹/day)", type: "number", required: true },
      ]}
      toForm={(x) => ({ code: x.code, floor: x.floor, name: x.name, dailyRent: String(x.dailyRent), nursingDailyCharge: String(x.nursingDailyCharge) })}
      fromForm={(v, id, existing, rows) => {
        const code = v.code.toUpperCase();
        if (rows.some((r) => r.id !== id && (r.code === code || r.name.toLowerCase() === v.name.toLowerCase()))) return "A ward with this code or name already exists";
        if (existing && existing.name !== v.name && bedCount(existing.name)) return "Beds are linked to this ward, so its name cannot be changed";
        return { id, code, name: v.name, floor: v.floor, dailyRent: Number(v.dailyRent), nursingDailyCharge: Number(v.nursingDailyCharge), status: existing?.status ?? "Active" };
      }}
      stats={[
        { title: "Ward Categories", value: String(wards.length), subtitle: "Configured", icon: Building },
        { title: "Total Beds", value: String(beds.length), subtitle: `${beds.filter((b) => b.status === "Available").length} available`, icon: Bed },
        { title: "ICU / HDU / NICU Beds", value: String(beds.filter((b) => ["ICU", "HDU", "NICU"].includes(b.type)).length), subtitle: "Critical care", icon: CheckCircle2 },
        { title: "Base Room Tariff", value: rents.length ? `${formatCurrency(Math.min(...rents))}/day` : "-", subtitle: "Lowest ward rent", icon: DollarSign },
      ]}
    />
  );
}
