import type { Request as ExpressRequest, Response } from "express";

import crypto from 'crypto';
import dataBase from '../../db.ts';
import { CreateVerification } from '../../repositories/verification.ts'
import SendVerificationEmail from '../../utils/sendVerificationCode.ts'
import { HashPassword } from '../../utils/hashPassword.ts'
import type { RowDataPacket } from "mysql2";
import type { TypeGnCodeSv } from '../../types/user.ts';
import pendingVerifications from './pendingRegistrations.ts';
import PendingPasswordResets from './PendingPasswordReset.ts';
import { baseCookieOptions } from '../../utils/cookieOptions.ts';

type CookieRequest = Omit<ExpressRequest, "cookies"> & {
    cookies: Record<string, string>;
};

const GenerateCodeService = async({
    userId,
    purpose,
    target
}: TypeGnCodeSv) => {

    const checkCreatedAtSql = `
        SELECT created_at
        FROM verification_codes
        WHERE user_id = ?
        AND purpose = ?
        ORDER BY created_at DESC
        LIMIT 1;
    `;

    const [result] = await dataBase.query<RowDataPacket[]>(checkCreatedAtSql, [userId, purpose]);
    if(result[0]?.created_at){

        const now = Date.now();
        const lastRequest = new Date(result[0].created_at).getTime();
        const cooldown = 2 * 60 * 1000;

        if(now - lastRequest < cooldown){
            throw new Error("Please wait 10 minutes before requesting another verification code.");
        }
    }

    const checkSql = `SELECT email FROM users WHERE id = ?`;
    const [row] = await dataBase.query<RowDataPacket[]>(checkSql, [userId]);

    if(row.length === 0){
        return {
            success: false,
            message: "User not found"
        };
    }

    const code = crypto.randomInt(100000, 1000000);
    const expires_at = new Date(Date.now() + 5 * 60 * 1000);
    const codeHash = await HashPassword(String(code));

    await CreateVerification({
        userId,
        codeHash,
        purpose,
        expires_at,
        target
    });

    const email = row[0].email;

    await SendVerificationEmail(email, code);

    return {
        success: true,
        message: "The code was sent successfully."
    }

}

const GenerateCodeRegister = async(dataVerifyUser: any) => {

    const code = crypto.randomInt(100000, 1000000);
    const codeHash = await HashPassword(String(code));
    const passwordHash = await HashPassword(dataVerifyUser.password)

    const sessionKey = crypto.randomBytes(32).toString("hex");

    pendingVerifications.set(sessionKey, {
        fullname: dataVerifyUser.fullname,
        email: dataVerifyUser.email,
        passwordHash,
        codeHash,
        expiresAt: Date.now() + 5 * 60 * 1000,
        attempts: 0
    });

    await SendVerificationEmail(dataVerifyUser?.email, code);

    return {
        success: true,
        message: "The code was sent successfully.",
        sessionKey
    }

}

const GenerateCode = async(dataVerifyUser: string, res:Response) => {

    const code = crypto.randomInt(100000, 1000000);
    const codeHash = await HashPassword(String(code));

    const sessionKey = crypto.randomBytes(32).toString("hex");

    PendingPasswordResets.set(sessionKey, {
        email: dataVerifyUser,
        codeHash,
        verified: false,
        expiresAt: Date.now() + 5 * 60 * 1000,
        attempts: 0,
        lastSentAt: Date.now()
    });

    await SendVerificationEmail(dataVerifyUser, code);

    res.cookie("password_reset_session", sessionKey, {
        ...baseCookieOptions(),
        maxAge: 5 * 60 * 1000
    });

    return {
        success: true,
        message: "The code was sent successfully.",
    }

}

const ResendPasswordResetCode = async (req: CookieRequest, res: Response) => {
    const sessionKey = req.cookies?.password_reset_session;

    if (typeof sessionKey !== "string") {
        return {
            success: false,
            message: "Verification session not found"
        };
    }

    const dataUser = PendingPasswordResets.get(sessionKey);

    if (!dataUser) {
        return {
            success: false,
            message: "Verification session not found"
        };
    }

    if (Date.now() > dataUser.expiresAt) {
        PendingPasswordResets.delete(sessionKey);
        res.clearCookie("password_reset_session", baseCookieOptions());

        return {
            success: false,
            message: "The verification session has expired. Please start again."
        };
    }

    if (dataUser.verified) {
        return {
            success: false,
            message: "This verification session has already been verified."
        };
    }

    const cooldown = 60 * 1000;

    if (Date.now() - dataUser.lastSentAt < cooldown) {
        return {
            success: false,
            message: "Please wait before requesting another code."
        };
    }

    const code = crypto.randomInt(100000, 1000000);
    const codeHash = await HashPassword(String(code));

    await SendVerificationEmail(dataUser.email, code);

    dataUser.codeHash = codeHash;
    dataUser.attempts = 0;
    dataUser.expiresAt = Date.now() + 5 * 60 * 1000;
    dataUser.lastSentAt = Date.now();

    res.cookie("password_reset_session", sessionKey, {
        ...baseCookieOptions(),
        maxAge: 5 * 60 * 1000
    });

    return {
        success: true,
        message: "A new verification code has been sent."
    };
};

export {
    GenerateCodeService,
    GenerateCodeRegister,
    GenerateCode,
    ResendPasswordResetCode
}