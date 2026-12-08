import { Router } from "express";
import { checkDBHealth } from "../config/db.js";

const router = Router();

router.get("/", async (_req, res) => {
    const databaseHealthy = await checkDBHealth();

    if (!databaseHealthy) {
        res.status(503).json({
            status: "DOWN",
            database: "DOWN",
        });
        return;
    }

    res.status(200).json({
        status: "UP",
        database: "UP",
        message: "Employee CRUD API is healthy",
    });
});
export default router;
