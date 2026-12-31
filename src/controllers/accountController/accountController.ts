
import type { Request, Response } from "express";
import type { RowDataPacket } from "mysql2";
import { createHash } from "node:crypto";

import dataBase from "../../db.ts";
import { baseCookieOptions } from "../../utils/cookieOptions.ts";
import { SessionKeyHash } from "../../utils/sessionKeyHash.ts";

interface BrowserAccountRow extends RowDataPacket {
    id: number;
    fullname: string;
    username: string | null;
    email: string;
    role: string;
    avatar: string | null;
    created_at: Date | string;
}

interface SessionCookie {
    userId: number;
    tokenHash: string;
}

const getBrowserTokenHash = (req: Request): string | null => {
    const browserToken = req.cookies?.browser_device;

    if (
        typeof browserToken !== "string" ||
        !/^[a-f0-9]{64}$/i.test(browserToken)
    ) {
        return null;
    }

    return createHash("sha256")
        .update(browserToken)
        .digest("hex");
};

const getSessionCookies = (
    req: Request,
    excludedUserId?: number
): SessionCookie[] => {
    return Object.entries(req.cookies ?? {}).flatMap(
        ([name, value]) => {
            const match = name.match(/^session_(\d+)$/);

            if (
                !match ||
                typeof value !== "string" ||
                !value
            ) {
                return [];
            }

            const userId = Number(match[1]);

            if (
                !Number.isSafeInteger(userId) ||
                userId <= 0 ||
                userId === excludedUserId
            ) {
                return [];
            }

            return [{
                userId,
                tokenHash: SessionKeyHash(value)
            }];
        }
    );
};

const getRequestedUserId = (value: unknown): number | null => {
    const userId =
        typeof value === "number"
            ? value
            : typeof value === "string" && /^\d+$/.test(value)
                ? Number(value)
                : NaN;

    return Number.isSafeInteger(userId) && userId > 0
        ? userId
        : null;
};

const getActiveAccountId = (req: Request): number | null => {
    return getRequestedUserId(req.cookies?.active_account);
};

const setActiveAccountCookie = (
    res: Response,
    userId: number
): void => {
    res.cookie("active_account", String(userId), {
        ...baseCookieOptions(),
        maxAge: 60 * 60 * 1000
    });
};

const clearActiveAccountCookie = (res: Response): void => {
    res.clearCookie("active_account", baseCookieOptions());
};

const getValidBrowserAccounts = async (
    browserTokenHash: string,
    sessionCookies: SessionCookie[]
): Promise<BrowserAccountRow[]> => {
    if (sessionCookies.length === 0) {
        return [];
    }

    const conditions = sessionCookies
        .map(() => "(s.user_id = ? AND s.token_hash = ?)")
        .join(" OR ");

    const parameters = sessionCookies.flatMap(
        ({ userId, tokenHash }) => [userId, tokenHash]
    );

    const sql = `
        SELECT
            u.id,
            u.fullname,
            u.username,
            u.email,
            u.role,
            u.avatar,
            u.created_at
        FROM browser_accounts AS ba

        INNER JOIN users AS u
            ON u.id = ba.user_id

        INNER JOIN sessions AS s
            ON s.user_id = ba.user_id

        WHERE ba.browser_token_hash = ?
          AND s.session_type = 'permanent'
          AND s.expires_at > UTC_TIMESTAMP()
          AND (${conditions})

        ORDER BY s.created_at DESC
    `;

    const [rows] = await dataBase.query<BrowserAccountRow[]>(
        sql,
        [browserTokenHash, ...parameters]
    );

    return rows;
};

// GET /accounts
const GetBrowserAccountsController = async (
    req: Request,
    res: Response
) => {
    const browserTokenHash = getBrowserTokenHash(req);

    if (!browserTokenHash) {
        return res.status(200).json({
            success: true,
            message: "No browser accounts found",
            data: {
                accounts: [],
                activeAccountId: null
            }
        });
    }

    const sessionCookies = getSessionCookies(req);

    const rows = await getValidBrowserAccounts(
        browserTokenHash,
        sessionCookies
    );

    const activeId = getActiveAccountId(req);

    const activeAccountId =
        activeId !== null &&
        rows.some((account) => Number(account.id) === activeId)
            ? activeId
            : null;

    const accounts = rows.map((account) => ({
        ...account,
        id: Number(account.id),
        isActive: Number(account.id) === activeAccountId
    }));

    return res.status(200).json({
        success: true,
        message: "Accounts loaded successfully",
        data: {
            accounts,
            activeAccountId
        }
    });
};

// POST /accounts/switch
const SwitchAccountController = async (
    req: Request,
    res: Response
) => {
    const userId = getRequestedUserId(req.body?.userId);
    const browserTokenHash = getBrowserTokenHash(req);

    if (!userId) {
        return res.status(400).json({
            success: false,
            message: "A valid userId is required"
        });
    }

    if (!browserTokenHash) {
        return res.status(401).json({
            success: false,
            message: "Browser session not found"
        });
    }

    const sessionKey = req.cookies?.[`session_${userId}`];

    if (typeof sessionKey !== "string" || !sessionKey) {
        return res.status(401).json({
            success: false,
            message: "Session cookie not found for this account"
        });
    }

    const sessionHash = SessionKeyHash(sessionKey);

    const sql = `
        SELECT u.id
        FROM browser_accounts AS ba

        INNER JOIN users AS u
            ON u.id = ba.user_id

        INNER JOIN sessions AS s
            ON s.user_id = u.id

        WHERE ba.browser_token_hash = ?
          AND ba.user_id = ?
          AND s.token_hash = ?
          AND s.session_type = 'permanent'
          AND s.expires_at > UTC_TIMESTAMP()

        LIMIT 1
    `;

    const [rows] = await dataBase.query<RowDataPacket[]>(
        sql,
        [browserTokenHash, userId, sessionHash]
    );

    if (rows.length === 0) {
        return res.status(401).json({
            success: false,
            message: "Account session is invalid or expired"
        });
    }

    setActiveAccountCookie(res, userId);

    return res.status(200).json({
        success: true,
        message: "Account switched successfully",
        data: {
            activeAccountId: userId
        }
    });
};

// POST /accounts/logout
const LogoutAccountController = async (
    req: Request,
    res: Response
) => {
    const userId = getRequestedUserId(req.body?.userId);
    const browserTokenHash = getBrowserTokenHash(req);

    if (!userId) {
        return res.status(400).json({
            success: false,
            message: "A valid userId is required"
        });
    }

    if (!browserTokenHash) {
        return res.status(401).json({
            success: false,
            message: "Browser session not found"
        });
    }

    // اطمینان از اینکه حساب به مرورگر فعلی متصل است.
    const [browserRows] = await dataBase.query<RowDataPacket[]>(
        `
            SELECT id
            FROM browser_accounts
            WHERE browser_token_hash = ?
              AND user_id = ?
            LIMIT 1
        `,
        [browserTokenHash, userId]
    );

    if (browserRows.length === 0) {
        return res.status(404).json({
            success: false,
            message: "Account is not connected to this browser"
        });
    }

    // فقط Session همین حساب و همین مرورگر حذف می‌شود.
    const sessionKey = req.cookies?.[`session_${userId}`];

    if (typeof sessionKey === "string" && sessionKey) {
        await dataBase.query(
            `
                DELETE FROM sessions
                WHERE user_id = ?
                  AND token_hash = ?
            `,
            [userId, SessionKeyHash(sessionKey)]
        );
    }

    // فقط اتصال همین حساب به مرورگر حذف می‌شود.
    await dataBase.query(
        `
            DELETE FROM browser_accounts
            WHERE browser_token_hash = ?
              AND user_id = ?
        `,
        [browserTokenHash, userId]
    );

    // حذف کوکی اختصاصی حساب خارج‌شده.
    res.clearCookie(
        `session_${userId}`,
        baseCookieOptions()
    );

    // حساب‌های باقی‌مانده را دوباره اعتبارسنجی می‌کنیم.
    const remainingSessionCookies = getSessionCookies(
        req,
        userId
    );

    const remainingAccounts = await getValidBrowserAccounts(
        browserTokenHash,
        remainingSessionCookies
    );

    const previousActiveId = getActiveAccountId(req);

    const previousActiveStillValid =
        previousActiveId !== null &&
        remainingAccounts.some(
            (account) => Number(account.id) === previousActiveId
        );

    // اگر حساب فعال خارج شده باشد، حساب معتبر دیگری انتخاب می‌شود.
    const activeAccountId = previousActiveStillValid
        ? previousActiveId
        : remainingAccounts.length > 0
            ? Number(remainingAccounts[0].id)
            : null;

    if (activeAccountId !== null) {
        setActiveAccountCookie(res, activeAccountId);
    } else {
        clearActiveAccountCookie(res);
    }

    const accounts = remainingAccounts.map((account) => ({
        ...account,
        id: Number(account.id),
        isActive: Number(account.id) === activeAccountId
    }));

    return res.status(200).json({
        success: true,
        message: "Account logged out successfully",
        data: {
            loggedOutAccountId: userId,
            activeAccountId,
            accounts
        }
    });
};

export {
    GetBrowserAccountsController,
    SwitchAccountController,
    LogoutAccountController
};
