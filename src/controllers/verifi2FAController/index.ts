import type { Request, Response } from "express";
import dataBase from "../../db.ts";
import type { RowDataPacket } from "mysql2";

import { VerifyCodeRegisterService, VerifyCodeService } from "../../services/verificationService/verifyCodeService.ts";
import { SessionToken } from "../../utils/sessionToken.ts";
import SetSessionCookie, { ClearSessionCookie } from "../../utils/SessionCookie.ts";
import { temporarySessionCookieName, ClearTemporarySessionCookie } from "../../utils/TemporarySessionCookie.ts";
import { SessionKeyHash } from "../../utils/sessionKeyHash.ts";
import { AddBrowserAccount } from "../../utils/browserAccounts.ts";
import { ensureBrowserToken } from "../../utils/browserDevice.ts";
import { baseCookieOptions } from "../../utils/cookieOptions.ts";

import { createUser } from "../../repositories/userRepositories.ts";
import pendingVerifications from "../../services/verificationService/pendingRegistrations.ts";
import AppError from "../../errors/AppError.ts";
import successResponse from "../../utils/successResponse.ts";

const Verifi2FAController = async (
    req: Request,
    res: Response
) => {
    const { code } = req.body;
    const userId = req.user?.id;

    if (!userId) {
        throw new AppError("User not found", 401);
    }

    const CodeReviewResult = await VerifyCodeService({
        userId,
        purpose: "login",
        code
    });

    if (!CodeReviewResult.success) {
        throw new AppError(CodeReviewResult.message, 400);
    }

    const temporaryCookieName = temporarySessionCookieName(userId);
    const temporaryToken = req.cookies?.[temporaryCookieName];

    if (typeof temporaryToken === "string") {
        await dataBase.query(
            `DELETE FROM sessions WHERE token_hash = ? AND user_id = ?`,
            [SessionKeyHash(temporaryToken), userId]
        );
    }

    const sessionKey = await SessionToken(userId, "permanent");
    const browserToken = ensureBrowserToken(req, res);

    await AddBrowserAccount(browserToken, userId);

    ClearTemporarySessionCookie(res, userId);

    const previousSession = req.cookies?.[`session_${userId}`];

    if (typeof previousSession === "string") {
        await dataBase.query(
            `DELETE FROM sessions WHERE user_id = ? AND token_hash = ?`,
            [userId, SessionKeyHash(previousSession)]
        );
    }


    SetSessionCookie(res, sessionKey, userId);

    return successResponse(res, "Verification successful");
};

const VerifiRegisterController = async (
    req: Request,
    res: Response
) => {
    const { code } = req.body;
    const verificationSession = req.cookies?.verification_session;

    if (typeof verificationSession !== "string") {
        throw new AppError("Verification session not found", 401);
    }

    const dataUser = pendingVerifications.get(verificationSession);

    if (!dataUser) {
        throw new AppError("Verification data not found", 401);
    }

    const result = await VerifyCodeRegisterService(
        dataUser,
        verificationSession,
        String(code)
    );

    if (!result.success) {
        throw new AppError(result.message, 400);
    }

    const id = await createUser({
        email: dataUser.email,
        fullname: dataUser.fullname,
        password: dataUser.passwordHash
    });

    const sessionKey = await SessionToken(id, "permanent");
    const browserToken = ensureBrowserToken(req, res);

    await AddBrowserAccount(browserToken, id);

    SetSessionCookie(res, sessionKey, id);

    res.clearCookie("verification_session", baseCookieOptions());

    pendingVerifications.delete(verificationSession);

    return successResponse(res, `Welcome ${dataUser.fullname}`);
};

const VerifiFrogetPassword = async (
    req: Request,
    res: Response
) => {
    const { code } = req.body;
    const verificationSession = req.cookies?.verification_session;

    if (typeof verificationSession !== "string") {
        throw new AppError("Verification session not found", 401);
    }

    const dataUser = pendingVerifications.get(verificationSession);

    if (!dataUser) {
        throw new AppError("Verification data not found", 401);
    }

    const result = await VerifyCodeRegisterService(
        dataUser,
        verificationSession,
        String(code)
    );

    if (!result.success) {
        throw new AppError(result.message, 400);
    }

    dataUser.verified = true;

    return successResponse(res, "Verification successful");
};

const VerifiUpdateEmail = async (
    req: Request,
    res: Response
) => {
    const { code } = req.body;
    const userId = req.user?.id;

    if (!userId) {
        throw new AppError("User not found", 401);
    }

        const sql = `
            SELECT target
            FROM verification_codes
            WHERE user_id = ?
            AND purpose = ?
            AND target IS NOT NULL
            AND target <> ''
            ORDER BY created_at DESC
            LIMIT 1
        `;

        const [result] = await dataBase.query<RowDataPacket[]>(
            sql,
            [userId, "update_email"]
        );

        const target = result[0]?.target;

        if (typeof target !== "string" || !target.trim()) {
            throw new AppError("Email update request not found.", 404);
        }

    const CodeReviewResult = await VerifyCodeService({
        userId,
        purpose: "update_email",
        code
    });

    if (!CodeReviewResult.success) {
        throw new AppError(CodeReviewResult.message, 401);
    }

    await dataBase.query(
        `UPDATE users SET email = ? WHERE id = ?`,
        [target, userId]
    );

    return successResponse(res, "Email changed successfully");
};

export {
    Verifi2FAController,
    VerifiRegisterController,
    VerifiFrogetPassword,
    VerifiUpdateEmail
};