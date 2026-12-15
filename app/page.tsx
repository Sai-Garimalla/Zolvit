import { getSessionFromCookies } from "@/lib/auth";
import AppShell from "@/components/AppShell";
import type { AuthUser } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const session = await getSessionFromCookies();
  const initialUser: AuthUser | null = session
    ? { id: session.userId, username: session.username, role: session.role }
    : null;

  return <AppShell initialUser={initialUser} />;
}
