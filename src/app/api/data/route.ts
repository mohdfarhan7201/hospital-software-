import { listAccounts, writeAccounts } from "@/lib/server/accounts";
import { currentUser, fail, guard } from "@/lib/server/auth";
import { Conflict, readAll, revision, writeKey } from "@/lib/server/data";
import { canRead, canWrite } from "@/lib/server/permissions";
import { diff } from "@/lib/syncOps";

export async function GET(request: Request) {
  return guard(async () => {
    const user = await currentUser();
    if (!user) return fail("Sign in first", 401);
    const rev = await revision();
    if (new URL(request.url).searchParams.get("rev") === String(rev)) return Response.json({ rev, unchanged: true });
    const data = await readAll((key) => canRead(user.role, key));
    data.userAccounts = await listAccounts(user.role);
    return Response.json({ rev, data });
  });
}

export async function POST(request: Request) {
  return guard(async () => {
    const user = await currentUser();
    if (!user) return fail("Sign in first", 401);
    // Requiring JSON blocks plain cross-site form posts.
    if (!request.headers.get("content-type")?.includes("application/json")) return fail("Invalid request", 415);
    const { key, init, ops } = await request.json();
    if (typeof key !== "string" || !/^[A-Za-z][A-Za-z0-9:]{0,60}$/.test(key) || !Array.isArray(ops))
      return fail("Invalid request", 400);

    if (key === "userAccounts") {
      const error = await writeAccounts(user, ops);
      return error ? fail(error, 403) : Response.json({ ok: true });
    }
    if (!canWrite(user.role, key)) return fail("Your role is not allowed to change this", 403);
    // The audit trail is append-only.
    if (key === "auditLogs" && ops.some((o) => o.type !== "insert")) return fail("Audit logs cannot be edited", 403);
    try {
      await writeKey(key, init ?? diffBase(ops), ops);
    } catch (error) {
      if (error instanceof Conflict) return fail("Someone else changed this record. Please check it and try again.", 409);
      throw error;
    }
    return Response.json({ ok: true });
  });
}

/** Empty starting value for a key the browser believed was already stored. */
function diffBase(ops: ReturnType<typeof diff>) {
  return ops[0]?.type === "insert" ? [] : null;
}
