"use client";

import { Users, ShieldCheck, Key, Lock } from "lucide-react";
import { StatusBadge } from "@/components/common/StatusBadge";
import { demoProfiles, useAuth } from "@/contexts/AuthContext";
import { useStore } from "@/lib/store";
import { UserRole } from "@/types";
import { MasterPage } from "../_ui";
import { useDepartments } from "../_data";

interface UserAccount {
  id: string;
  username: string;
  name: string;
  role: string;
  department: string;
  mfa: "Enabled" | "Disabled";
  status: string;
}

const ROLES = Object.keys(demoProfiles) as UserRole[];
const USERS: UserAccount[] = ROLES.map((role, i) => ({
  id: `acc-${i + 1}`,
  username: demoProfiles[role].email,
  name: demoProfiles[role].name,
  role,
  department: demoProfiles[role].department,
  mfa: ["Super Admin", "Hospital Admin", "Accountant"].includes(role) ? "Enabled" : "Disabled",
  status: "Active",
}));

export default function UsersAccessPage() {
  const [users, setUsers] = useStore("userAccounts", USERS);
  const [departments] = useDepartments();
  const { user } = useAuth();
  const active = users.filter((u) => u.status === "Active").length;
  const departmentOptions = Array.from(new Set([...departments.map((d) => d.name), ...users.map((u) => u.department)]));
  // Only a Super Admin may manage Super Admin accounts.
  const isSuper = user.role === "Super Admin";
  const visible = isSuper ? users : users.filter((u) => u.role !== "Super Admin");

  return (
    <MasterPage<UserAccount>
      title="User Access & Security"
      description="Staff accounts, roles and 2FA. Demo sign-in works with the eight built-in demo accounts."
      crumb="User Access"
      noun="User"
      rows={visible}
      setRows={(update) =>
        setUsers((all) => {
          const hidden = isSuper ? [] : all.filter((u) => u.role === "Super Admin");
          return [...update(all.filter((u) => !hidden.includes(u))), ...hidden];
        })
      }
      exportName="user-accounts"
      searchFields={["username", "name", "role", "department"]}
      label={(u) => u.username}
      toggle={["Active", "Suspended"]}
      removeBlocked={(u) => (u.username === user.email ? "You cannot delete the account you are signed in with" : null)}
      columns={[
        {
          header: "Login Email",
          key: "username",
          sortable: true,
          render: (u) => (
            <div>
              <div className="font-mono font-semibold text-[var(--primary)] text-xs">{u.username}</div>
              <div className="text-[11px] text-[var(--muted-foreground)]">{u.name}</div>
            </div>
          ),
        },
        { header: "Role", key: "role", sortable: true },
        { header: "Department", key: "department" },
        { header: "2FA", key: "mfa", render: (u) => <StatusBadge status={u.mfa} variant={u.mfa === "Enabled" ? "success" : "warning"} /> },
        { header: "State", key: "status", render: (u) => <StatusBadge status={u.status} variant={u.status === "Active" ? "success" : "danger"} /> },
      ]}
      fields={[
        { name: "name", label: "Staff Member Name", required: true, full: true },
        { name: "username", label: "Login Email", type: "email", required: true, full: true },
        { name: "role", label: "Role", type: "select", options: ROLES.filter((r) => isSuper || r !== "Super Admin") },
        { name: "department", label: "Department", type: "select", options: departmentOptions },
        { name: "mfa", label: "Two-Factor Auth", type: "select", options: ["Enabled", "Disabled"] },
      ]}
      toForm={(u) => ({ name: u.name, username: u.username, role: u.role, department: u.department, mfa: u.mfa })}
      fromForm={(v, id, existing) => {
        const username = v.username.toLowerCase();
        if (users.some((r) => r.id !== id && r.username === username)) return "An account with this email already exists";
        return { id, username, name: v.name, role: v.role, department: v.department, mfa: v.mfa as UserAccount["mfa"], status: existing?.status ?? "Active" };
      }}
      stats={[
        { title: "Accounts", value: String(visible.length), icon: Users },
        { title: "Active", value: String(isSuper ? active : visible.filter((u) => u.status === "Active").length), icon: Key },
        { title: "Suspended", value: String(visible.filter((u) => u.status !== "Active").length), icon: Lock },
        { title: "2FA Enabled", value: `${visible.length ? Math.round((visible.filter((u) => u.mfa === "Enabled").length / visible.length) * 100) : 0}%`, icon: ShieldCheck },
      ]}
    />
  );
}
