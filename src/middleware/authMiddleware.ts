import type { NextFunction, Request, Response } from "express";
import { LookupSessionByHash, SessionKeyHash } from "../utils/sessionKeyHash.ts";
import { getBrowserToken } from "../utils/browserDevice.ts";
import { HasBrowserAccount } from "../utils/browserAccounts.ts";

const authMiddleware = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const activeAccount = req.cookies?.active_account;
        const userId = Number(activeAccount);

        if (
            !activeAccount ||
            !Number.isSafeInteger(userId) ||
            userId <= 0
        ) {
            return res.status(401).json({
                success: false,
                message: "No active account selected"
            });
        }

        const browserToken = getBrowserToken(req);
        const sessionKey = req.cookies?.[`session_${userId}`];

        if (!browserToken || typeof sessionKey !== "string") {
            return res.status(401).json({
                success: false,
                message: "Session not found"
            });
        }

        const session = await LookupSessionByHash(
            SessionKeyHash(sessionKey)
        );

        if (
            !session ||
            session.id !== userId ||
            session.sessionType !== "permanent"
        ) {
            return res.status(401).json({
                success: false,
                message: "Invalid or expired session"
            });
        }

        const isLinked = await HasBrowserAccount(
            browserToken,
            userId
        );

        if (!isLinked) {
            return res.status(401).json({
                success: false,
                message: "Account is not linked to this browser"
            });
        }

        req.user = {
            id: session.id,
            sessionType: session.sessionType
        };

        return next();
    } catch (error) {
        return next(error);
    }
};

export default authMiddleware;