import { currentUser, guard, publicUser } from "@/lib/server/auth";

export async function GET() {
  return guard(async () => {
    const user = await currentUser();
    return Response.json({ user: user ? publicUser(user) : null });
  });
}
