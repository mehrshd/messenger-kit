
import type { Request, Response } from "express";
import updateEmailService from "../../services/updateEmailService/updateEmailService.ts";
import AppError from "../../errors/AppError.ts";
import successResponse from "../../utils/successResponse.ts";

const updateEmailController = async (req: Request, res: Response) => {
    const { target } = req.body;

    if (!req.user) {
        throw new AppError("Unauthorized", 401);
    }

    if (req.user.sessionType !== "permanent") {
        throw new AppError("Full authentication required", 403);
    }

    const result = await updateEmailService(target, req.user.id);

    if (!result.success) {
        throw new AppError(result.message, 400);
    }

    return successResponse(res, result.message);
};

export {
    updateEmailController
};
