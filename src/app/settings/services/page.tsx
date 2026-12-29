"use client";

import { Receipt, DollarSign, Layers, CheckCircle2 } from "lucide-react";
import { StatusBadge } from "@/components/common/StatusBadge";
import { formatCurrency } from "@/lib/utils";
import { useStore } from "@/lib/store";
import { MasterPage } from "../_ui";
import { useDepartments } from "../_data";

interface ServiceItem {
  id: string;
  code: string;
  name: string;
  department: string;
  category: string;
  standardPrice: number;
  tpaPrice: number;
  status: string;
}

const s = (id: number, name: string, department: string, category: string, standardPrice: number, tpaPrice: number): ServiceItem => ({
  id: `srv-${id}`,
  code: `SRV-${100 + id}`,
  name,
  department,
  category,
  standardPrice,
  tpaPrice,
  status: "Active",
});

const SERVICES: ServiceItem[] = [
  s(1, "OPD Specialist Consultation", "Cardiology", "Consultation", 800, 700),
  s(2, "Complete Blood Count (CBC) Automated", "Laboratory", "Investigation", 450, 380),
  s(3, "Digital Chest X-Ray (PA View)", "Radiology", "Investigation", 750, 650),
  s(4, "12-Lead Electrocardiogram (ECG)", "Cardiology", "Investigation", 500, 420),
  s(5, "2D Echocardiography with Color Doppler", "Cardiology", "Investigation", 2800, 2400),
  s(6, "ICU Day Telemetry & Monitoring", "Cardiology", "Bed Charge", 6500, 5500),
  s(7, "Wound Debridement & Suturing (Minor OT)", "General Surgery", "Procedure", 1800, 1500),
];

export default function ServicesMasterPage() {
  const [services, setServices] = useStore("serviceTariff", SERVICES);
  const [departments] = useDepartments();
  const active = services.filter((x) => x.status === "Active");
  const avg = active.length ? Math.round(active.reduce((a, x) => a + x.standardPrice, 0) / active.length) : 0;

  return (
    <MasterPage<ServiceItem>
      title="Hospital Services Tariff & Pricing Master"
      description="Service catalog with standard and TPA cashless rates"
      crumb="Services Tariff"
      noun="Service"
      rows={services}
      setRows={setServices}
      exportName="service-tariff"
      searchFields={["name", "code", "department", "category"]}
      label={(x) => x.name}
      toggle={["Active", "Inactive"]}
      columns={[
        { header: "Code", key: "code", sortable: true },
        { header: "Service / Procedure", key: "name", sortable: true, render: (x) => <span className="font-semibold">{x.name}</span> },
        { header: "Department", key: "department" },
        { header: "Category", key: "category" },
        { header: "Standard Tariff", key: "standardPrice", sortable: true, render: (x) => formatCurrency(x.standardPrice) },
        { header: "TPA Rate", key: "tpaPrice", sortable: true, render: (x) => formatCurrency(x.tpaPrice) },
        { header: "Status", key: "status", render: (x) => <StatusBadge status={x.status} variant={x.status === "Active" ? "success" : "neutral"} /> },
      ]}
      fields={[
        { name: "code", label: "Service Code", required: true, placeholder: "e.g. SRV-201" },
        { name: "category", label: "Category", type: "select", options: ["Consultation", "Investigation", "Procedure", "Nursing", "Bed Charge"] },
        { name: "name", label: "Service Name", required: true, full: true },
        { name: "department", label: "Department", type: "select", options: departments.map((d) => d.name), full: true },
        { name: "standardPrice", label: "Standard Price (₹)", type: "number", required: true },
        { name: "tpaPrice", label: "TPA Price (₹)", type: "number" },
      ]}
      toForm={(x) => ({ code: x.code, category: x.category, name: x.name, department: x.department, standardPrice: String(x.standardPrice), tpaPrice: String(x.tpaPrice) })}
      fromForm={(v, id, existing, rows) => {
        const code = v.code.toUpperCase();
        if (rows.some((r) => r.id !== id && r.code === code)) return `Code ${code} is already used`;
        const standardPrice = Number(v.standardPrice);
        const tpaPrice = v.tpaPrice ? Number(v.tpaPrice) : standardPrice;
        return { id, code, name: v.name, department: v.department, category: v.category, standardPrice, tpaPrice, status: existing?.status ?? "Active" };
      }}
      stats={[
        { title: "Tariff Items", value: String(services.length), subtitle: `${active.length} active`, icon: Receipt },
        { title: "Investigations", value: String(services.filter((x) => x.category === "Investigation").length), subtitle: "Diagnostics", icon: Layers },
        { title: "Procedures", value: String(services.filter((x) => x.category === "Procedure").length), subtitle: "Day-care and minor OT", icon: CheckCircle2 },
        { title: "Average Tariff", value: formatCurrency(avg), subtitle: "Active services", icon: DollarSign },
      ]}
    />
  );
}
