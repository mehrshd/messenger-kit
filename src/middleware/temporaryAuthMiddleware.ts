import type { NextFunction, Request, Response } from "express";
import { LookupSessionByHash, SessionKeyHash } from "../utils/sessionKeyHash.ts";

const temporaryAuthMiddleware = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const candidates = Object.entries(req.cookies ?? {})
            .filter(([key, value]) =>
                /^temp_session_\d+$/.test(key) &&
                typeof value === "string"
            );

        for (const [key, token] of candidates) {
            const userId = Number(key.replace("temp_session_", ""));

            const session = await LookupSessionByHash(
                SessionKeyHash(token as string)
            );

            if (
                session &&
                session.id === userId &&
                session.sessionType === "temporary"
            ) {
                req.user = {
                    id: session.id,
                    sessionType: session.sessionType
                };

                return next();
            }
        }

        return res.status(401).json({
            success: false,
            message: "Temporary verification session not found"
        });
    } catch (error) {
        return next(error);
    }
};

export default temporaryAuthMiddleware;