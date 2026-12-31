import { createHash, randomBytes, scryptSync, timingSafeEqual, randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { demoProfiles } from "@/lib/profiles";
import { UserRole } from "@/types";
import { getDb } from "./db";

export const SESSION_COOKIE = "nuvertos_session";
/** Password of the eight starter accounts created in an empty database. */
const INITIAL_PASSWORD = process.env.INITIAL_PASSWORD || "Hospital@2026";

export interface UserDoc {
  _id: string;
  email: string;
  name: string;
  role: UserRole;
  department: string;
  photoUrl: string;
  status: string;
  passwordHash: string;
  salt: string;
}

export const users = async () => (await getDb()).collection<UserDoc>("users");
const sessions = async () =>
  (await getDb()).collection<{ _id: string; userId: string; expiresAt: Date }>("sessions");

export function hashPassword(password: string, salt = randomBytes(16).toString("hex")) {
  return { salt, passwordHash: scryptSync(password, salt, 64).toString("hex") };
}

export function checkPassword(password: string, user: UserDoc) {
  const actual = Buffer.from(hashPassword(password, user.salt).passwordHash, "hex");
  return timingSafeEqual(actual, Buffer.from(user.passwordHash, "hex"));
}

export function passwordProblem(password: string) {
  return password.length < 8 || !/[a-z]/i.test(password) || !/\d/.test(password)
    ? "Password must be at least 8 characters with a letter and a number"
    : null;
}

export async function ensureStarterUsers() {
  const collection = await users();
  if (await collection.estimatedDocumentCount()) return;
  const docs = (Object.keys(demoProfiles) as UserRole[]).map((role) => ({
    _id: randomUUID(),
    role,
    status: "Active",
    ...demoProfiles[role],
    ...hashPassword(INITIAL_PASSWORD),
  }));
  // Ignore duplicates if two first logins race each other.
  await collection.insertMany(docs, { ordered: false }).catch(() => {});
}

export const publicUser = (u: UserDoc) => ({
  id: u._id,
  email: u.email,
  name: u.name,
  role: u.role,
  department: u.department,
  photoUrl: u.photoUrl,
});

const tokenHash = (token: string) => createHash("sha256").update(token).digest("hex");

export async function createSession(userId: string, remember: boolean, secure: boolean) {
  const token = randomBytes(32).toString("hex");
  const hours = remember ? 24 * 30 : 12;
  await (await sessions()).insertOne({
    _id: tokenHash(token),
    userId,
    expiresAt: new Date(Date.now() + hours * 3600_000),
  });
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    ...(remember ? { maxAge: hours * 3600 } : {}),
  });
}

export async function currentUser() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = await (await sessions()).findOne({ _id: tokenHash(token) });
  if (!session || session.expiresAt < new Date()) return null;
  const user = await (await users()).findOne({ _id: session.userId });
  return user && user.status === "Active" ? user : null;
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await (await sessions()).deleteOne({ _id: tokenHash(token) });
  jar.delete(SESSION_COOKIE);
}

export async function destroyUserSessions(userId: string) {
  await (await sessions()).deleteMany({ userId });
}

export const fail = (message: string, status: number) => Response.json({ error: message }, { status });

/** Turns database outages into a readable 503 instead of a crash page. */
export async function guard(handler: () => Promise<Response>) {
  try {
    return await handler();
  } catch (error) {
    console.error(error);
    return fail("Cannot reach the database. Check that the MongoDB service is running.", 503);
  }
}
