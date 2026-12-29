"use client";

import { Package, Heart, Activity, Layers } from "lucide-react";
import { StatusBadge } from "@/components/common/StatusBadge";
import { formatCurrency } from "@/lib/utils";
import { useStore } from "@/lib/store";
import { MasterPage } from "../_ui";

interface HealthPackage {
  id: string;
  code: string;
  name: string;
  department: string;
  targetGroup: string;
  tests: number;
  marketPrice: number;
  packagePrice: number;
  status: string;
}

const p = (id: number, code: string, name: string, department: string, targetGroup: string, tests: number, marketPrice: number, packagePrice: number): HealthPackage => ({
  id: `pkg-${id}`,
  code,
  name,
  department,
  targetGroup,
  tests,
  marketPrice,
  packagePrice,
  status: "Active",
});

const PACKAGES: HealthPackage[] = [
  p(1, "PKG-EXEC", "Comprehensive Executive Health Checkup", "Preventive Care", "Adults (35+ yrs)", 42, 12500, 5999),
  p(2, "PKG-CARDIO", "Advanced Healthy Heart Comprehensive", "Cardiology", "Hypertension / Cardiac Risk", 18, 9800, 4499),
  p(3, "PKG-DIABETIC", "Comprehensive Diabetic Care Annual", "Endocrinology", "Diabetic Patients", 24, 8500, 3800),
  p(4, "PKG-WOMEN", "Well-Woman Vitality & Cancer Screen", "Gynaecology", "Women (25+ yrs)", 28, 11000, 4999),
  p(5, "PKG-SENIOR", "Golden Age Senior Citizen Wellness", "Geriatrics", "Seniors (60+ yrs)", 36, 14000, 6500),
];

export default function PackagesMasterPage() {
  const [packages, setPackages] = useStore("healthPackages", PACKAGES);
  const count = packages.length;
  const saving = count ? Math.round((packages.reduce((a, x) => a + (1 - x.packagePrice / x.marketPrice), 0) / count) * 100) : 0;
  const avg = count ? Math.round(packages.reduce((a, x) => a + x.packagePrice, 0) / count) : 0;

  return (
    <MasterPage<HealthPackage>
      title="Preventive Healthcare & Surgical Packages"
      description="Bundled health checkup and wellness packages"
      crumb="Healthcare Packages"
      noun="Package"
      rows={packages}
      setRows={setPackages}
      exportName="health-packages"
      searchFields={["name", "code", "department", "targetGroup"]}
      label={(x) => x.name}
      toggle={["Active", "Inactive"]}
      columns={[
        { header: "Code", key: "code", sortable: true },
        { header: "Package", key: "name", sortable: true, render: (x) => <span className="font-bold">{x.name}</span> },
        { header: "Specialty", key: "department" },
        { header: "Target Audience", key: "targetGroup" },
        { header: "Tests", key: "tests", sortable: true },
        { header: "Market Value", key: "marketPrice", render: (x) => <span className="line-through text-[var(--muted-foreground)]">{formatCurrency(x.marketPrice)}</span> },
        { header: "Package Price", key: "packagePrice", sortable: true, render: (x) => <span className="font-bold text-emerald-600">{formatCurrency(x.packagePrice)}</span> },
        { header: "Status", key: "status", render: (x) => <StatusBadge status={x.status} variant={x.status === "Active" ? "success" : "neutral"} /> },
      ]}
      fields={[
        { name: "code", label: "Package Code", required: true, placeholder: "PKG-XXXX" },
        { name: "tests", label: "Tests Included", type: "number", required: true, min: 1 },
        { name: "name", label: "Package Title", required: true, full: true },
        { name: "department", label: "Specialty", required: true },
        { name: "targetGroup", label: "Target Audience", required: true },
        { name: "marketPrice", label: "Market Value (₹)", type: "number", required: true, min: 1 },
        { name: "packagePrice", label: "Package Price (₹)", type: "number", required: true, min: 1 },
      ]}
      toForm={(x) => ({ code: x.code, tests: String(x.tests), name: x.name, department: x.department, targetGroup: x.targetGroup, marketPrice: String(x.marketPrice), packagePrice: String(x.packagePrice) })}
      fromForm={(v, id, existing, rows) => {
        const code = v.code.toUpperCase();
        if (rows.some((r) => r.id !== id && r.code === code)) return `Code ${code} is already used`;
        const marketPrice = Number(v.marketPrice);
        const packagePrice = Number(v.packagePrice);
        if (packagePrice > marketPrice) return "Package price cannot exceed the market value";
        return { id, code, name: v.name, department: v.department, targetGroup: v.targetGroup, tests: Number(v.tests), marketPrice, packagePrice, status: existing?.status ?? "Active" };
      }}
      stats={[
        { title: "Total Packages", value: String(count), subtitle: "Configured", icon: Package },
        { title: "Active Packages", value: String(packages.filter((x) => x.status === "Active").length), subtitle: "Available at counter", icon: Heart },
        { title: "Average Savings", value: `${saving}%`, subtitle: "Against market value", icon: Activity },
        { title: "Average Price", value: formatCurrency(avg), subtitle: "Per package", icon: Layers },
      ]}
    />
  );
}
