
// import type { Request, Response } from "express";
// import { baseCookieOptions } from "./cookieOptions.ts";

// const sessionCookieName = (userId: number) => `session_${userId}`;

// const SetSessionCookie = (
//   res: Response,
//   sessionKey: string,
//   userId: number
// ) => {
//   const options = {
//     ...baseCookieOptions(),
//     maxAge: 60 * 60 * 1000,
//   };

//   res.cookie(sessionCookieName(userId), sessionKey, options);

//   res.cookie("active_account", String(userId), options);
// };

// const ClearSessionCookie = (res: Response, userId: number) => {
//   const options = baseCookieOptions();

//   res.clearCookie(sessionCookieName(userId), options);

//   res.clearCookie("active_account", options);
// };

// const SetActiveAccountCookie = (
//   res: Response,
//   userId: number
// ) => {
//   res.cookie("active_account", String(userId), {
//     ...baseCookieOptions(),
//     maxAge: 60 * 60 * 1000,
//   });
// };

// const GetActiveAccountId = (req: Request): number | null => {
//   const value = req.cookies?.active_account;

//   if (typeof value !== "string" || !/^\d+$/.test(value)) {
//     return null;
//   }

//   const userId = Number(value);

//   return Number.isSafeInteger(userId) && userId > 0
//     ? userId
//     : null;
// };

// export {
//   SetSessionCookie,
//   ClearSessionCookie,
//   SetActiveAccountCookie,
//   GetActiveAccountId,
//   sessionCookieName,
// };

import { SessionKeyHash } from "./sessionKeyHash.ts";
import type { SessionUser } from "./sessionKeyHash.ts";

export interface ParsedSessionCookie {
    userId: number;
    sessionKey: string;
}

export type SessionLookup = (
    sessionHash: string
) => Promise<SessionUser | null>;

export type SessionResolveResult =
    | {
          ok: true;
          user: SessionUser;
      }
    | {
          ok: false;
          status: 401;
          message: string;
      };

export const parseSessionCookies = (
    cookies: Record<string, unknown>
): ParsedSessionCookie[] => {
    return Object.entries(cookies)
        .map(([name, value]) => {
            const match = name.match(/^session_(\d+)$/);

            if (!match || typeof value !== "string" || !value) {
                return null;
            }

            return {
                userId: Number(match[1]),
                sessionKey: value
            };
        })
        .filter(
            (cookie): cookie is ParsedSessionCookie =>
                cookie !== null && Number.isSafeInteger(cookie.userId)
        );
};

export const resolveSessionFromCookies = async (
    cookies: Record<string, unknown>,
    lookupSession: SessionLookup
): Promise<SessionResolveResult> => {
    const parsedCookies = parseSessionCookies(cookies);

    if (parsedCookies.length === 0) {
        return {
            ok: false,
            status: 401,
            message: "Unauthorized: Session cookie not found"
        };
    }

    const validSessions: SessionUser[] = [];

    for (const cookie of parsedCookies) {
        const sessionHash = SessionKeyHash(cookie.sessionKey);
        const session = await lookupSession(sessionHash);

        if (
            session &&
            session.id === cookie.userId &&
            session.sessionType === "permanent"
        ) {
            validSessions.push(session);
        }
    }

    if (validSessions.length === 0) {
        return {
            ok: false,
            status: 401,
            message: "Invalid or expired session"
        };
    }

    const uniqueUsers = new Set(
        validSessions.map((session) => session.id)
    );

    if (uniqueUsers.size > 1) {
        return {
            ok: false,
            status: 401,
            message: "Multiple active sessions found"
        };
    }

    return {
        ok: true,
        user: validSessions[0]
    };
};
