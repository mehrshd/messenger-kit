
import type { RowDataPacket } from "mysql2";
import dataBase from "../../db.ts";
import { DuplicateErrors, ErrorValidations } from "../../errors/index.ts";
import { GenerateCodeService } from "../verificationService/generateCodeService.ts";

const updateEmailService = async (target: string, userId: number) => {
    const normalizedEmail = target.trim().toLowerCase();

    const errorValid = ErrorValidations(
        { email: normalizedEmail },
        ["email"]
    );

    if (errorValid.length > 0) {
        return {
            success: false,
            message: errorValid[0].message
        };
    }

    const checkSQL = `
        SELECT email
        FROM users
        WHERE LOWER(email) = ?
          AND id != ?
        LIMIT 1
    `;

    const [rows] = await dataBase.query<RowDataPacket[]>(
        checkSQL,
        [normalizedEmail, userId]
    );

    if (rows.length > 0) {
        return {
            success: false,
            message: "An account already exists with this email."
        };
    }

    const purpose = "update_email";

    return await GenerateCodeService({
        userId,
        purpose,
        target: normalizedEmail
    });
};

export default updateEmailService;
