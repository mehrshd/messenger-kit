import express from "express";
import dataBase from "../db.ts";
import type { RowDataPacket } from "mysql2";

const router = express.Router();

router.get("/users", async (req, res, next) => {
    try {
        const sql = "SELECT * FROM users";

        const [dataUsers] = await dataBase.query<RowDataPacket[]>(sql);

        return res.status(200).json({
            success: true,
            data: dataUsers
        });

    } catch (error) {
        next(error);
    }
});

export default router;