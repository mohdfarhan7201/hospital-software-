import { randomUUID } from "node:crypto";
import { UserDoc } from "./auth";
import { writeKey } from "./data";

export async function recordAudit(user: UserDoc, action: string, targetEntity: string, details: string) {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  const record = {
    id: `aud-${randomUUID()}`,
    timestamp: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`,
    actor: user.name,
    role: user.role,
    action,
    targetEntity,
    severity: "INFO",
    details,
  };
  // An audit failure must not block signing in.
  await writeKey("auditLogs", [], [{ type: "insert", record, atStart: true }]).catch(console.error);
}
