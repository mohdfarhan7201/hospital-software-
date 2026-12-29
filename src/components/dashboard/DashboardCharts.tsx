"use client";

import React from "react";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { useBeds, useInvoices } from "@/lib/collections";
import { formatCurrency } from "@/lib/utils";

const tooltipStyle = {
  backgroundColor: "rgba(17, 24, 39, 0.9)",
  borderRadius: "8px",
  border: "none",
  color: "#fff",
  fontSize: "12px",
};

const patientTrendData = [
  { day: "Mon", opd: 142, ipd: 28 },
  { day: "Tue", opd: 188, ipd: 34 },
  { day: "Wed", opd: 165, ipd: 30 },
  { day: "Thu", opd: 210, ipd: 42 },
  { day: "Fri", opd: 195, ipd: 38 },
  { day: "Sat", opd: 170, ipd: 25 },
  { day: "Sun", opd: 85, ipd: 18 },
];

/** Historical sample trend (no encounter history is kept in the demo data). */
export const PatientFlowChart: React.FC = () => {
  return (
    <div className="h-[280px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={patientTrendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="colorOpd" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#2563EB" stopOpacity={0.4} />
              <stop offset="95%" stopColor="#2563EB" stopOpacity={0.0} />
            </linearGradient>
            <linearGradient id="colorIpd" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10B981" stopOpacity={0.4} />
              <stop offset="95%" stopColor="#10B981" stopOpacity={0.0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.2} />
          <XAxis dataKey="day" stroke="#94A3B8" fontSize={11} tickLine={false} />
          <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} />
          <Tooltip contentStyle={tooltipStyle} />
          <Area type="monotone" dataKey="opd" stroke="#2563EB" strokeWidth={2} fill="url(#colorOpd)" name="OPD Consultations" />
          <Area type="monotone" dataKey="ipd" stroke="#10B981" strokeWidth={2} fill="url(#colorIpd)" name="IPD Admissions" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};

/** Collected vs outstanding amounts per department, from the live invoices. */
export const RevenueBarChart: React.FC = () => {
  const [invoices] = useInvoices();
  const byDept = new Map<string, { department: string; collected: number; outstanding: number }>();
  invoices
    .filter((i) => i.status !== "Cancelled" && i.status !== "Refunded")
    .forEach((i) => {
      const row = byDept.get(i.department) ?? { department: i.department, collected: 0, outstanding: 0 };
      row.collected += i.paidAmount;
      row.outstanding += i.outstandingAmount;
      byDept.set(i.department, row);
    });
  const data = [...byDept.values()].map((d) => ({
    ...d,
    short: d.department.length > 12 ? `${d.department.slice(0, 11)}…` : d.department,
  }));

  if (!data.length) {
    return <p className="h-[280px] flex items-center justify-center text-xs text-slate-400">No invoices yet.</p>;
  }

  return (
    <div className="h-[280px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.2} />
          <XAxis dataKey="short" stroke="#94A3B8" fontSize={11} tickLine={false} />
          <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} />
          <Tooltip formatter={(value) => formatCurrency(Number(value))} contentStyle={tooltipStyle} />
          <Bar dataKey="collected" fill="#2563EB" radius={[4, 4, 0, 0]} name="Collected" />
          <Bar dataKey="outstanding" fill="#F59E0B" radius={[4, 4, 0, 0]} name="Outstanding" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

const PIE_COLORS = ["#2563EB", "#10B981", "#F59E0B", "#8B5CF6", "#EC4899", "#06B6D4", "#EF4444"];

/** Beds by category, from the live bed records. */
export const DepartmentPieChart: React.FC = () => {
  const [beds] = useBeds();
  const data = [...new Set(beds.map((b) => b.type))].map((type) => ({
    name: type,
    value: beds.filter((b) => b.type === type).length,
  }));

  return (
    <div>
      <div className="h-[220px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} cx="50%" cy="50%" innerRadius={55} outerRadius={80} paddingAngle={4} dataKey="value">
              {data.map((entry, index) => (
                <Cell key={entry.name} fill={PIE_COLORS[index % PIE_COLORS.length]} />
              ))}
            </Pie>
            <Tooltip formatter={(value) => `${value} beds`} contentStyle={tooltipStyle} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="flex flex-wrap justify-center gap-x-3 gap-y-1 text-[11px] text-[var(--muted-foreground)] mb-3">
        {data.map((d, i) => (
          <span key={d.name} className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }} />
            {d.name} ({d.value})
          </span>
        ))}
      </div>
    </div>
  );
};
