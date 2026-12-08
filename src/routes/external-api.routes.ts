import { Router } from "express";
import { fetchExternalUsers } from "../controllers/external-api.controller.js";

const router = Router();

router.get("/users", fetchExternalUsers);

export default router;
