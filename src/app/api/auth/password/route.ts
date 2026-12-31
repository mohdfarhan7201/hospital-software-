import { checkPassword, currentUser, fail, guard, hashPassword, passwordProblem, users } from "@/lib/server/auth";
import { recordAudit } from "@/lib/server/audit";

export async function POST(request: Request) {
  return guard(async () => {
    const user = await currentUser();
    if (!user) return fail("Sign in first", 401);
    const { current, next } = await request.json();
    if (typeof current !== "string" || typeof next !== "string") return fail("Both passwords are required", 400);
    if (!checkPassword(current, user)) return fail("Current password is wrong", 400);
    const problem = passwordProblem(next);
    if (problem) return fail(problem, 400);
    await (await users()).updateOne({ _id: user._id }, { $set: hashPassword(next) });
    await recordAudit(user, "PASSWORD_CHANGED", user.email, "Changed own password");
    return Response.json({ ok: true });
  });
}
