import { UserRole } from "@/types";

const ADMINS: UserRole[] = ["Super Admin", "Hospital Admin"];
const FINANCE: UserRole[] = [...ADMINS, "Accountant"];

/** Hospital configuration: everyone may read it, only administrators change it. */
const ADMIN_WRITE = new Set([
  "departments",
  "branches",
  "serviceTariff",
  "surgeryMaster",
  "healthPackages",
  "vitalsMaster",
  "fieldMaster",
  "wardClasses",
  "hospitalProfile",
  "integrations",
]);

export function canRead(role: UserRole, key: string) {
  return !key.startsWith("finance:") || FINANCE.includes(role);
}

export function canWrite(role: UserRole, key: string) {
  if (key.startsWith("finance:")) return FINANCE.includes(role);
  if (ADMIN_WRITE.has(key)) return ADMINS.includes(role);
  return true;
}

export const isAdmin = (role: UserRole) => ADMINS.includes(role);
