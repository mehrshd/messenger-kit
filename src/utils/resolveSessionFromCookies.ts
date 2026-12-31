
import { SessionKeyHash } from "./sessionKeyHash.ts";

type SessionUser = {
  id: number;
  sessionType: string;
};

type SessionLookup = (
  sessionKeyHash: string
) => Promise<SessionUser | null>;

type ResolveSessionResult =
  | { ok: true; user: SessionUser }
  | { ok: false; status: 401; message: string };

const resolveSessionFromCookies = async (
  cookies: Record<string, unknown> | undefined,
  activeAccountId: number | null,
  lookup: SessionLookup
): Promise<ResolveSessionResult> => {
  if (!activeAccountId) {
    return {
      ok: false,
      status: 401,
      message: "Active account not found",
    };
  }

  const sessionKey = cookies?.[`session_${activeAccountId}`];

  if (typeof sessionKey !== "string" || !sessionKey) {
    return {
      ok: false,
      status: 401,
      message: "Session cookie not found",
    };
  }

  const session = await lookup(SessionKeyHash(sessionKey));

  if (!session || session.id !== activeAccountId) {
    return {
      ok: false,
      status: 401,
      message: "Invalid or expired session",
    };
  }

  return {
    ok: true,
    user: session,
  };
};

export { resolveSessionFromCookies };
export type { SessionUser, SessionLookup, ResolveSessionResult };
