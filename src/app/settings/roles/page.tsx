"use client";

import React, { useState } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { toast } from "sonner";
import { canAccess } from "@/config/navigation";
import { useStore } from "@/lib/store";
import { UserRole } from "@/types";
import { useAudit, useDraft } from "../_ui";
import { ShieldCheck, Save, RotateCcw, CheckSquare, Square } from "lucide-react";

interface RoleDef {
  id: string;
  name: string;
  description: string;
  role: UserRole;
}

const ROLES_LIST: RoleDef[] = [
  { id: "super_admin", name: "Super Administrator", description: "Full unrestricted platform access, system configuration, audit logs, and master settings", role: "Super Admin" },
  { id: "hospital_admin", name: "Hospital Administrator", description: "Operational oversight, HR duty rosters, facility management, and executive MIS reports", role: "Hospital Admin" },
  { id: "doctor", name: "Consultant Physician / Doctor", description: "OPD consultations, clinical notes, e-prescriptions, surgical records, and patient histories", role: "Doctor" },
  { id: "nurse", name: "Nursing Staff", description: "Vitals recording, bedside ICU charting, nursing station orders, and medication administration", role: "Nurse" },
  { id: "accountant", name: "Billing & Finance Officer", description: "Invoicing, cashier receipts, refunds, deposits, TPA pre-authorization, and GST reports", role: "Accountant" },
  { id: "pharmacist", name: "Chief Pharmacist", description: "Formulary management, POS medicine sales, purchase indents, and expiry tracking", role: "Pharmacist" },
  { id: "receptionist", name: "Front Desk Receptionist", description: "Patient registration, appointment scheduling, token queue calling, and visitor passes", role: "Receptionist" },
  { id: "lab_technician", name: "Laboratory Technologist", description: "Sample accessioning, analyzer result entry, test verification, and panic value alerts", role: "Lab Technician" },
];

const NO_USERS: { role: string }[] = [];

const MODULE_LIST: { id: string; name: string; href: string }[] = [
  { id: "patients", name: "Patient Management (Registration & 360)", href: "/patients" },
  { id: "appointments", name: "Appointments & Queue Tokens", href: "/appointments" },
  { id: "clinical", name: "Clinical EMR & Doctor Notes", href: "/clinical" },
  { id: "prescriptions", name: "E-Prescriptions & Formulary", href: "/prescriptions" },
  { id: "ipd", name: "IPD Admissions & Ward Management", href: "/ipd" },
  { id: "ot", name: "Operation Theatre (OT) & Surgeries", href: "/operation-theatre" },
  { id: "billing", name: "Billing, Invoicing & Cash Collections", href: "/billing" },
  { id: "pharmacy", name: "Pharmacy Sales & Inventory", href: "/pharmacy" },
  { id: "laboratory", name: "Laboratory Tests & Pathology Results", href: "/laboratory/reports" },
  { id: "radiology", name: "Radiology & Imaging PACS", href: "/radiology/reports" },
  { id: "blood_bank", name: "Blood Bank & Component Inventory", href: "/blood-bank/requests" },
  { id: "insurance", name: "Insurance & TPA Claims", href: "/insurance" },
  { id: "reports", name: "Financial & Operational MIS Reports", href: "/reports" },
  { id: "staff", name: "Staff HR, Attendance & Leaves", href: "/staff" },
  { id: "settings", name: "System Settings & Masters", href: "/settings" },
];

type ActionType = "view" | "create" | "edit" | "delete" | "approve" | "export";
type Matrix = Record<string, Record<ActionType, boolean>>;

/** Defaults follow the sidebar access rules of each role. */
function defaultsFor(role: UserRole): Matrix {
  return Object.fromEntries(
    MODULE_LIST.map((m) => {
      const view = canAccess(role, m.href);
      const admin = role === "Super Admin" || role === "Hospital Admin";
      return [m.id, { view, create: view, edit: view, delete: view && admin, approve: view && admin, export: view }];
    })
  );
}

const MATRIX_SEED = Object.fromEntries(ROLES_LIST.map((r) => [r.id, defaultsFor(r.role)])) as Record<string, Matrix>;

export default function RolesAndPermissionsPage() {
  const [selectedRole, setSelectedRole] = useState<string>("doctor");
  const { value: matrix, change, save, dirty, saved, setSaved, discard } = useDraft("rolePermissions", MATRIX_SEED);
  const [users] = useStore<{ role: string }[]>("userAccounts", NO_USERS);
  const audit = useAudit();
  const activeRoleObj = ROLES_LIST.find((r) => r.id === selectedRole) ?? ROLES_LIST[0];
  const locked = activeRoleObj.role === "Super Admin";
  const permissions = matrix[selectedRole] ?? defaultsFor(activeRoleObj.role);
  const userCount = (role: UserRole) => (users.length ? users.filter((u) => u.role === role).length : 1);

  const setPermissions = (next: Matrix) => {
    if (locked) return void toast.error("Super Admin always has full access");
    change({ ...matrix, [selectedRole]: next });
  };

  const togglePermission = (moduleId: string, action: ActionType) => {
    setPermissions({ ...permissions, [moduleId]: { ...permissions[moduleId], [action]: !permissions[moduleId]?.[action] } });
  };

  const handleSelectAllForModule = (moduleId: string, enable: boolean) => {
    setPermissions({
      ...permissions,
      [moduleId]: { view: enable, create: enable, edit: enable, delete: enable, approve: enable, export: enable },
    });
  };

  const handleSave = () => {
    if (!dirty) return void toast.info("No changes to save");
    save();
    audit("ROLE_PERMISSIONS_MODIFIED", `Role: ${activeRoleObj.name}`, "Permission matrix saved", "CRITICAL");
    toast.success("Permission matrix saved");
  };

  const handleReset = () => {
    discard();
    setSaved({ ...saved, [selectedRole]: defaultsFor(activeRoleObj.role) });
    audit("ROLE_PERMISSIONS_RESET", `Role: ${activeRoleObj.name}`, "Permissions reset to defaults", "WARNING");
    toast.success(`${activeRoleObj.name} permissions reset to defaults`);
  };

  return (
    <DashboardShell>
      <PageHeader
        title="Roles & Interactive Permission Matrix"
        description="Fine-grained Role-Based Access Control (RBAC) across hospital operational modules, clinical charts, and action permissions"
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Settings", href: "/settings" },
          { label: "Roles & Permissions" },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <button
              onClick={handleReset}
              className="px-3 py-2 text-xs font-semibold rounded-lg border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--background)] flex items-center gap-1.5 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset Defaults
            </button>
            <button
              onClick={handleSave}
              className="px-3 py-2 text-xs font-semibold rounded-lg bg-[var(--primary)] text-white hover:opacity-90 flex items-center gap-1.5 transition-opacity"
            >
              <Save className="w-3.5 h-3.5" /> Save Matrix
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Role Selector Sidebar */}
        <div className="lg:col-span-1 space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--muted-foreground)] mb-3">
            Institutional User Roles
          </h3>
          {ROLES_LIST.map((role) => (
            <button
              key={role.id}
              onClick={() => setSelectedRole(role.id)}
              className={`w-full text-left p-3 rounded-xl border transition-all ${
                selectedRole === role.id
                  ? "bg-[var(--primary)] text-white border-[var(--primary)] shadow-sm"
                  : "bg-[var(--card)] border-[var(--border)] hover:border-[var(--primary)] text-[var(--foreground)]"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs">{role.name}</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                  selectedRole === role.id ? "bg-white/20 text-white" : "bg-[var(--background)] text-[var(--muted-foreground)]"
                }`}>
                  {userCount(role.role)} users
                </span>
              </div>
              <p className={`text-[11px] mt-1 line-clamp-2 leading-relaxed ${
                selectedRole === role.id ? "text-white/80" : "text-[var(--muted-foreground)]"
              }`}>
                {role.description}
              </p>
            </button>
          ))}
        </div>

        {/* Permission Matrix Table */}
        <div className="lg:col-span-3 bg-[var(--card)] border border-[var(--border)] rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-[var(--border)]">
            <div>
              <h3 className="text-base font-bold text-[var(--foreground)]">
                Permissions Matrix: <span className="text-[var(--primary)]">{activeRoleObj?.name}</span>
              </h3>
              <p className="text-xs text-[var(--muted-foreground)]">
                Grant or revoke module-level capabilities: View, Create, Edit, Delete, Clinical/Financial Approve, and CSV Export
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-emerald-600 font-semibold">
              <ShieldCheck className="w-4 h-4" /> {dirty ? "Unsaved changes" : "Saved"}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--background)] text-[11px] uppercase tracking-wider text-[var(--muted-foreground)] border-b border-[var(--border)]">
                <tr>
                  <th className="px-4 py-3 font-semibold w-1/3">Hospital Operating Module</th>
                  <th className="px-3 py-3 font-semibold text-center">View</th>
                  <th className="px-3 py-3 font-semibold text-center">Create</th>
                  <th className="px-3 py-3 font-semibold text-center">Edit</th>
                  <th className="px-3 py-3 font-semibold text-center">Delete</th>
                  <th className="px-3 py-3 font-semibold text-center">Approve</th>
                  <th className="px-3 py-3 font-semibold text-center">Export</th>
                  <th className="px-3 py-3 font-semibold text-center">Quick</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {MODULE_LIST.map((mod) => {
                  const modPerms = permissions[mod.id] || { view: false, create: false, edit: false, delete: false, approve: false, export: false };
                  const allActive = Object.values(modPerms).every(Boolean);

                  return (
                    <tr key={mod.id} className="hover:bg-[var(--background)]/40 transition-colors">
                      <td className="px-4 py-3 font-medium text-[var(--foreground)]">{mod.name}</td>
                      
                      {(["view", "create", "edit", "delete", "approve", "export"] as ActionType[]).map((action) => {
                        const isChecked = modPerms[action];
                        return (
                          <td key={action} className="px-3 py-3 text-center">
                            <button
                              type="button"
                              onClick={() => togglePermission(mod.id, action)}
                              className={`p-1.5 rounded transition-colors ${
                                isChecked
                                  ? "text-[var(--primary)] bg-[var(--primary)]/10 hover:bg-[var(--primary)]/20"
                                  : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                              }`}
                              title={`${action.toUpperCase()} ${mod.name}`}
                            >
                              {isChecked ? (
                                <CheckSquare className="w-4 h-4" />
                              ) : (
                                <Square className="w-4 h-4 opacity-40" />
                              )}
                            </button>
                          </td>
                        );
                      })}

                      <td className="px-3 py-3 text-center">
                        <button
                          type="button"
                          onClick={() => handleSelectAllForModule(mod.id, !allActive)}
                          className="text-[10px] px-2 py-0.5 rounded border border-[var(--border)] hover:bg-[var(--background)] font-medium text-[var(--muted-foreground)]"
                        >
                          {allActive ? "None" : "All"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
