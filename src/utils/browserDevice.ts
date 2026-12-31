
import type { Request, Response } from "express";
import crypto from "node:crypto";
import { baseCookieOptions } from "./cookieOptions.ts";

const COOKIE_NAME = "browser_device";

const createBrowserToken = () =>
    crypto.randomBytes(32).toString("hex");

const hashBrowserToken = (token: string) =>
    crypto.createHash("sha256").update(token).digest("hex");

const getBrowserToken = (req: Request): string | null => {
    const token = req.cookies?.[COOKIE_NAME];

    return typeof token === "string" && token.length === 64
        ? token
        : null;
};

const ensureBrowserToken = (
    req: Request,
    res: Response
): string => {
    const existing = getBrowserToken(req);

    if (existing) return existing;

    const token = createBrowserToken();

    res.cookie(COOKIE_NAME, token, {
        ...baseCookieOptions(),
        maxAge: 365 * 24 * 60 * 60 * 1000
    });

    return token;
};

export {
    COOKIE_NAME,
    createBrowserToken,
    hashBrowserToken,
    getBrowserToken,
    ensureBrowserToken
};
