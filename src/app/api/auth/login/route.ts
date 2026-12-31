import { checkPassword, createSession, ensureStarterUsers, fail, guard, publicUser, users } from "@/lib/server/auth";
import { recordAudit } from "@/lib/server/audit";

// Slows down password guessing: 8 failures locks the email for 5 minutes.
const failures = new Map<string, { count: number; until: number }>();

export async function POST(request: Request) {
  return guard(async () => {
    const { email, password, remember } = await request.json();
    if (typeof email !== "string" || typeof password !== "string") return fail("Email and password are required", 400);
    const address = email.trim().toLowerCase();
    const entry = failures.get(address);
    if (entry && entry.count >= 8 && entry.until > Date.now())
      return fail("Too many failed attempts. Try again in a few minutes.", 429);

    await ensureStarterUsers();
    const user = await (await users()).findOne({ email: address });
    if (!user || !checkPassword(password, user)) {
      const count = entry && entry.until > Date.now() ? entry.count + 1 : 1;
      failures.set(address, { count, until: Date.now() + 5 * 60_000 });
      return fail("Invalid email or password", 401);
    }
    if (user.status !== "Active") return fail("This account is suspended. Contact your administrator.", 403);

    failures.delete(address);
    await createSession(user._id, Boolean(remember), new URL(request.url).protocol === "https:");
    await recordAudit(user, "USER_LOGIN", user.email, "Signed in");
    return Response.json({ user: publicUser(user) });
  });
}
