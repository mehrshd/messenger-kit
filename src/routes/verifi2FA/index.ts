
import express from "express";

import authMiddleware from "../../middleware/authMiddleware.ts";
import temporaryAuthMiddleware from "../../middleware/temporaryAuthMiddleware.ts";

import {
    Verifi2FAController,
    VerifiRegisterController,
    VerifiUpdateEmail
} from "../../controllers/verifi2FAController/index.ts";

import {
    forgotPasswordCntrl_verifyCode
} from "../../controllers/forgotpassController/forgotpassController.ts";

import VerificationRegisterMiddleware from "../../middleware/verificationRegisterMiddleware.ts";

const router = express.Router();

router.post(
    "/login",
    temporaryAuthMiddleware,
    Verifi2FAController
);

router.post(
    "/register",
    VerificationRegisterMiddleware,
    VerifiRegisterController
);

router.post(
    "/forgotpassword",
    forgotPasswordCntrl_verifyCode
);

router.post(
    "/update_email",
    authMiddleware,
    VerifiUpdateEmail
);

export default router;
