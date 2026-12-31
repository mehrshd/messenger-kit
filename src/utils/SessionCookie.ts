import type { Response } from "express";
import { baseCookieOptions } from "./cookieOptions.ts";
import { SetActiveAccountCookie } from "./activeAccount.ts";

const sessionCookieName = (userId: number) =>
    `session_${userId}`;

const SetSessionCookie = (
    res: Response,
    sessionKey: string,
    userId: number
) => {
    res.cookie(sessionCookieName(userId), sessionKey, {
        ...baseCookieOptions(),
        maxAge: 60 * 60 * 1000
    });

    SetActiveAccountCookie(res, userId);
};

const ClearSessionCookie = (
    res: Response,
    userId: number
) => {
    res.clearCookie(
        sessionCookieName(userId),
        baseCookieOptions()
    );
};

export {
    sessionCookieName,
    ClearSessionCookie
};

export default SetSessionCookie;