import type { RowDataPacket } from "mysql2";
import dataBase from "../db.ts";
import { hashBrowserToken } from "./browserDevice.ts";

const AddBrowserAccount = async (
    browserToken: string,
    userId: number
) => {
    const sql = `
        INSERT INTO browser_accounts (browser_token_hash, user_id)
        VALUES (?, ?)
        ON DUPLICATE KEY UPDATE user_id = VALUES(user_id)
    `;

    await dataBase.query(sql, [
        hashBrowserToken(browserToken),
        userId
    ]);
};

const RemoveBrowserAccount = async (
    browserToken: string,
    userId: number
) => {
    await dataBase.query(
        `DELETE FROM browser_accounts
         WHERE browser_token_hash = ? AND user_id = ?`,
        [hashBrowserToken(browserToken), userId]
    );
};

const HasBrowserAccount = async (
    browserToken: string,
    userId: number
): Promise<boolean> => {
    const [rows] = await dataBase.query<RowDataPacket[]>(
        `SELECT id FROM browser_accounts
         WHERE browser_token_hash = ? AND user_id = ?
         LIMIT 1`,
        [hashBrowserToken(browserToken), userId]
    );

    return rows.length > 0;
};

export {
    AddBrowserAccount,
    RemoveBrowserAccount,
    HasBrowserAccount
};