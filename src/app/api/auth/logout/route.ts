import { currentUser, destroySession, guard } from "@/lib/server/auth";
import { recordAudit } from "@/lib/server/audit";

export async function POST() {
  return guard(async () => {
    const user = await currentUser();
    if (user) await recordAudit(user, "USER_LOGOUT", user.email, "Signed out");
    await destroySession();
    return Response.json({ ok: true });
  });
}
