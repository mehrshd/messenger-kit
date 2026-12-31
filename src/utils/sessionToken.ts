
import type { ResultSetHeader } from "mysql2";
import dataBase from "../db.ts";
import crypto from "node:crypto";
import { SessionKeyHash } from "./sessionKeyHash.ts";

type SessionType = "temporary" | "permanent";

const SessionToken = async (
    userId: number,
    session_type: SessionType
): Promise<string> => {
    const sessionKey = crypto.randomBytes(32).toString("hex");
    const sessionKeyHash = SessionKeyHash(sessionKey);

    const expiresInSeconds =
        session_type === "temporary" ? 5 * 60 : 60 * 60;

    const sql = `
        INSERT INTO sessions
            (user_id, token_hash, expires_at, session_type)
        VALUES (
            ?,
            ?,
            DATE_ADD(UTC_TIMESTAMP(), INTERVAL ? SECOND),
            ?
        )
    `;

    await dataBase.query<ResultSetHeader>(sql, [
        userId,
        sessionKeyHash,
        expiresInSeconds,
        session_type
    ]);

    return sessionKey;
};

export { SessionToken };
