"use client";

import { useState } from "react";
import { History, UserCheck, AlertTriangle, Download, Lock } from "lucide-react";
import { toast } from "sonner";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable } from "@/components/common/DataTable";
import { StatCard } from "@/components/common/StatCard";
import { exportToCSV } from "@/lib/utils";
import { AuditLogEntry, btnPrimary, cardCls, inputCls, useAuditLogs } from "../_ui";

export default function AuditLogsPage() {
  const [logs] = useAuditLogs();
  const [severity, setSeverity] = useState("All");
  const data = severity === "All" ? logs : logs.filter((l) => l.severity === severity);

  const columns = [
    { key: "timestamp", header: "Timestamp", sortable: true, render: (r: AuditLogEntry) => <span className="font-mono text-xs">{r.timestamp}</span> },
    {
      key: "actor",
      header: "Actor",
      render: (r: AuditLogEntry) => (
        <div>
          <div className="font-bold">{r.actor}</div>
          <div className="text-[11px] text-[var(--muted-foreground)]">{r.role}</div>
        </div>
      ),
    },
    { key: "action", header: "Event Code", render: (r: AuditLogEntry) => <span className="font-mono text-xs font-semibold text-[var(--primary)]">{r.action}</span> },
    { key: "targetEntity", header: "Target", render: (r: AuditLogEntry) => <span className="font-mono text-xs">{r.targetEntity}</span> },
    {
      key: "severity",
      header: "Severity",
      render: (r: AuditLogEntry) => (
        <span
          className={`px-2 py-0.5 rounded text-xs font-bold ${
            r.severity === "CRITICAL"
              ? "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-400"
              : r.severity === "WARNING"
              ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-400"
              : "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-400"
          }`}
        >
          {r.severity}
        </span>
      ),
    },
    { key: "details", header: "Description", render: (r: AuditLogEntry) => <span className="text-xs text-[var(--muted-foreground)]">{r.details}</span> },
  ];

  return (
    <DashboardShell>
      <PageHeader
        title="Audit Trail & Logs"
        description="Changes made in settings and staff administration are recorded here"
        breadcrumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: "Settings", href: "/settings" }, { label: "Audit Trail & Logs" }]}
        actions={
          <button
            type="button"
            onClick={() => {
              if (!data.length) return void toast.error("No records to export");
              exportToCSV(data, "audit-logs.csv");
              toast.success("Audit trail exported");
            }}
            className={btnPrimary}
          >
            <Download className="w-3.5 h-3.5" /> Export Audit Trail
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard title="Event Records" value={String(logs.length)} icon={History} />
        <StatCard title="Distinct Users" value={String(new Set(logs.map((l) => l.actor)).size)} icon={UserCheck} />
        <StatCard title="Warnings" value={String(logs.filter((l) => l.severity === "WARNING").length)} icon={AlertTriangle} />
        <StatCard title="Critical Events" value={String(logs.filter((l) => l.severity === "CRITICAL").length)} icon={Lock} />
      </div>

      <div className={cardCls}>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h3 className="text-sm font-bold">Action Trail</h3>
          <select aria-label="Severity" value={severity} onChange={(e) => setSeverity(e.target.value)} className={`${inputCls} !w-auto text-xs`}>
            {["All", "INFO", "WARNING", "CRITICAL"].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
        <DataTable columns={columns} data={data} searchFields={["action", "actor", "targetEntity", "details"]} searchPlaceholder="Search action, actor or target..." exportFileName="audit-logs" />
      </div>
    </DashboardShell>
  );
}
