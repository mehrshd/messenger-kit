import type { Response } from "express";
import { baseCookieOptions } from "./cookieOptions.ts";

const temporarySessionCookieName = (userId: number) =>
    `temp_session_${userId}`;

const SetTemporarySessionCookie = (
    res: Response,
    sessionKey: string,
    userId: number
) => {
    res.cookie(temporarySessionCookieName(userId), sessionKey, {
        ...baseCookieOptions(),
        maxAge: 5 * 60 * 1000
    });
};

const ClearTemporarySessionCookie = (
    res: Response,
    userId: number
) => {
    res.clearCookie(
        temporarySessionCookieName(userId),
        baseCookieOptions()
    );
};

export {
    temporarySessionCookieName,
    SetTemporarySessionCookie,
    ClearTemporarySessionCookie
};