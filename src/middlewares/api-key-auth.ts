import type { Request, Response, NextFunction } from "express";
import { createHash } from "crypto";
import { getDB } from "../config/db.js";
import type { ApiClient } from "../models/api-client.model.js";
import logger from "../utils/logger.js";

const apiKeyAuth = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const receivedApiKey = req.headers["x-api-key"];

        if (typeof receivedApiKey !== "string") {
            res.status(401).json({
                success: false,
                message: "API key is required"
            });
            return;
        }

        const keyHash = createHash("sha256")
            .update(receivedApiKey)
            .digest("hex");

        const apiClient = await getDB()
            .collection<ApiClient>("api_clients")
            .findOne({
                keyHash,
                isActive: true
            });

        if (!apiClient) {
            logger.warn(
                { path: req.path },
                "Request rejected: invalid or revoked API key"
            );

            res.status(401).json({
                success: false,
                message: "Invalid or revoked API key"
            });
            return;
        }

        res.locals.apiClient = {
            id: apiClient._id?.toString(),
            name: apiClient.name
        };

        next();

    } catch (error) {
        next(error);
    }
};

export default apiKeyAuth;