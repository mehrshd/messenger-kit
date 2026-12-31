
import type { RowDataPacket } from "mysql2";
import dataBase from "../../db.ts";
import { ComparePassword, HashPassword } from "../../utils/hashPassword.ts";
import { ErrorValidations } from "../../errors/index.ts";

const updatePasswordService = async (
    currentPassword: string,
    newPassword: string,
    userId: number
) => {
    if (!currentPassword || !newPassword) {
        return {
            success: false,
            message: "Current password and new password are required."
        };
    }

    const checkSQL = `
        SELECT password
        FROM users
        WHERE id = ?
        LIMIT 1
    `;

    const [rows] = await dataBase.query<RowDataPacket[]>(
        checkSQL,
        [userId]
    );

    if (rows.length === 0) {
        return {
            success: false,
            message: "User not found."
        };
    }

    const statusPassword = await ComparePassword(
        currentPassword,
        rows[0].password
    );

    if (!statusPassword) {
        return {
            success: false,
            message: "The previous password is incorrect."
        };
    }

    const errorValid = ErrorValidations(
        { password: newPassword },
        ["password"]
    );

    if (errorValid.length > 0) {
        return {
            success: false,
            message: errorValid[0].message
        };
    }

    const hashNewPassword = await HashPassword(newPassword);

    const updateSQL = `
        UPDATE users
        SET password = ?
        WHERE id = ?
    `;

    await dataBase.query(updateSQL, [hashNewPassword, userId]);

    return {
        success: true,
        message: "Password successfully changed."
    };
};

export default updatePasswordService;
