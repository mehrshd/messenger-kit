import type { Response } from "express";
import { baseCookieOptions } from "./cookieOptions.ts";

const ACTIVE_ACCOUNT_COOKIE = "active_account";

const SetActiveAccountCookie = (
    res: Response,
    userId: number
) => {
    res.cookie(ACTIVE_ACCOUNT_COOKIE, String(userId), {
        ...baseCookieOptions(),
        maxAge: 60 * 60 * 1000
    });
};

const ClearActiveAccountCookie = (res: Response) => {
    res.clearCookie(
        ACTIVE_ACCOUNT_COOKIE,
        baseCookieOptions()
    );
};

export {
    ACTIVE_ACCOUNT_COOKIE,
    SetActiveAccountCookie,
    ClearActiveAccountCookie
};