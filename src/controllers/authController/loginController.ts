
import type { Request, Response } from "express";

import LoginService from "../../services/authService/loginService.ts";
import SetSessionCookie from "../../utils/SessionCookie.ts";
import AppError from "../../errors/AppError.ts";
import successResponse from "../../utils/successResponse.ts";

import { ensureBrowserToken } from "../../utils/browserDevice.ts";
import { AddBrowserAccount } from "../../utils/browserAccounts.ts";
import { SetTemporarySessionCookie } from "../../utils/TemporarySessionCookie.ts";

import dataBase from "../../db.ts";
import { SessionKeyHash } from "../../utils/sessionKeyHash.ts";

const LoginController = async (
    req: Request,
    res: Response
) => {
    const { identifier, password } = req.body;

    const result = await LoginService(identifier, password);

    if (!result.success) {
        throw new AppError(result.message, 401);
    }

    // Two-Factor Authentication
    if (result.requiresTwoFactor) {
        SetTemporarySessionCookie(
            res,
            result.temporarySessionKey,
            result.userId
        );

        return successResponse(
            res,
            result.message,
            {
                requiresTwoFactor: true
            },
            false
        );
    }

    // Normal Login
    const browserToken = ensureBrowserToken(req, res);

    await AddBrowserAccount(
        browserToken,
        result.userId
    );

    // Remove previous session for this account in this browser
    const previousSession = req.cookies?.[`session_${result.userId}`];

    if (typeof previousSession === "string") {
        await dataBase.query(
            `
                DELETE FROM sessions
                WHERE user_id = ?
                  AND token_hash = ?
            `,
            [
                result.userId,
                SessionKeyHash(previousSession)
            ]
        );
    }

    // Set permanent session cookie
    SetSessionCookie(
        res,
        result.sessionKey,
        result.userId
    );

    return successResponse(
        res,
        result.message,
        {
            requiresTwoFactor: false
        },
        false
    );
};

export default LoginController;
