import { randomUUID } from "node:crypto";
import { demoProfiles } from "@/lib/profiles";
import { Op } from "@/lib/syncOps";
import { UserRole } from "@/types";
import { destroyUserSessions, hashPassword, passwordProblem, UserDoc, users } from "./auth";
import { bumpRevision } from "./data";
import { isAdmin } from "./permissions";

/** Shape used by Settings > Users. Password hashes never leave the server. */
export async function listAccounts(role: UserRole) {
  if (!isAdmin(role)) return [];
  const all = await (await users()).find().toArray();
  return all.map((u) => ({
    id: u._id,
    username: u.email,
    name: u.name,
    role: u.role,
    department: u.department,
    status: u.status,
  }));
}

type Account = { id: string; username: string; name: string; role: UserRole; department: string; status: string; password?: string };

/** Applies the user-management edits; returns an error message if one is refused. */
export async function writeAccounts(actor: UserDoc, ops: Op[]) {
  if (!isAdmin(actor.role)) return "Only administrators can manage user accounts";
  const collection = await users();
  for (const op of ops) {
    if (op.type !== "insert" && op.type !== "update" && op.type !== "delete") return "Unsupported change";
    const id = op.type === "delete" ? op.id : op.type === "insert" ? op.record.id : op.after.id;
    const existing = await collection.findOne({ _id: id });
    const account = (op.type === "insert" ? op.record : op.type === "update" ? op.after : null) as Account | null;

    if (actor.role !== "Super Admin" && (existing?.role === "Super Admin" || account?.role === "Super Admin"))
      return "Only a Super Admin can manage Super Admin accounts";
    if (id === actor._id && (!account || account.status !== "Active" || account.role !== actor.role))
      return "You cannot delete, suspend or change the role of your own account";

    if (!account) {
      await collection.deleteOne({ _id: id });
      await destroyUserSessions(id);
      continue;
    }
    if (!demoProfiles[account.role]) return "Unknown role";
    const password = account.password?.trim();
    if (!existing && !password) return "Set a password for the new user";
    const problem = password ? passwordProblem(password) : null;
    if (problem) return problem;

    const fields = {
      email: account.username.trim().toLowerCase(),
      name: account.name,
      role: account.role,
      department: account.department,
      status: account.status,
      ...(password ? hashPassword(password) : {}),
    };
    if (await collection.findOne({ email: fields.email, _id: { $ne: existing?._id ?? "" } }))
      return "An account with this email already exists";

    if (existing) await collection.updateOne({ _id: existing._id }, { $set: fields });
    else await collection.insertOne({ _id: randomUUID(), photoUrl: "", ...fields } as UserDoc);
    if (existing && existing._id !== actor._id && (password || fields.status !== "Active"))
      await destroyUserSessions(existing._id);
  }
  await bumpRevision();
  return null;
}
