import dataBase from "../../db.ts";
import type { RowDataPacket } from "mysql2";
import { ComparePassword } from "../../utils/hashPassword.ts";
import { SessionToken } from "../../utils/sessionToken.ts";
import { GenerateCodeService } from "../verificationService/generateCodeService.ts";

const LoginService = async (
    identifier: string,
    password: string
) => {
    const sql = `
        SELECT id, email, fullname, password, two_factor_enabled
        FROM users
        WHERE username = ? OR email = ?
        LIMIT 1
    `;

    const [rows] = await dataBase.query<RowDataPacket[]>(
        sql,
        [identifier, identifier]
    );

    if (rows.length === 0) {
        return {
            success: false as const,
            message: "The username, email, or phone entered is incorrect."
        };
    }

    const user = rows[0];

    const isPasswordCorrect = await ComparePassword(
        password,
        user.password
    );

    if (!isPasswordCorrect) {
        return {
            success: false as const,
            message: "The password entered is incorrect."
        };
    }

    const userId = Number(user.id);

    if (Number(user.two_factor_enabled) === 1) {
        const temporarySessionKey = await SessionToken(
            userId,
            "temporary"
        );

        const code = await GenerateCodeService({
            userId,
            purpose: "login"
        });

        if (!code.success) {
            return {
                success: false as const,
                message: code.message
            };
        }

        return {
            success: true as const,
            message: code.message,
            userId,
            temporarySessionKey,
            requiresTwoFactor: true as const
        };
    }

    const sessionKey = await SessionToken(
        userId,
        "permanent"
    );

    return {
        success: true as const,
        message: `Welcome ${user.fullname}`,
        userId,
        sessionKey,
        requiresTwoFactor: false as const
    };
};

export default LoginService;