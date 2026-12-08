import { Router } from "express";
import { registerApiClient, revokeApiClientAccess } from "../controllers/api-client.controller.js";

const router = Router();

router.post("/", registerApiClient);

router.delete("/:id", revokeApiClientAccess);

export default router;
