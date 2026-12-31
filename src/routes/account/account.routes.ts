
import { Router } from "express";

import {
    GetBrowserAccountsController,
    SwitchAccountController,
    LogoutAccountController
} from "../../controllers/accountController/accountController.ts";

const router = Router();

router.get("/", GetBrowserAccountsController);

router.post("/switch", SwitchAccountController);

router.post("/logout", LogoutAccountController);

export default router;
