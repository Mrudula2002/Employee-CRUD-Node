import type { Request, Response, NextFunction } from "express";
import { createApiClient } from "../services/api-client.service.js";
import { revokeApiClient } from "../services/api-client.service.js";

export const registerApiClient = async (
    req: Request,
    res: Response,
    next: NextFunction,
): Promise<void> => {
    try {
        const { name } = req.body;

        if (typeof name !== "string" || name.trim().length < 2) {
            res.status(400).json({
                success: false,
                message: "A valid client name is required",
            });
            return;
        }

        const apiClient = await createApiClient(name.trim());

        res.status(201).json({
            success: true,
            message:
                "API client registered successfully. Save this API key securely; it will not be shown again.",
            data: apiClient,
        });
    } catch (error) {
        next(error);
    }
};

// Revoke API client access
export const revokeApiClientAccess = async (
    req: Request,
    res: Response,
    next: NextFunction,
): Promise<void> => {
    try {
        const clientId = String(req.params.id);

        const revoked = await revokeApiClient(clientId);

        if (!revoked) {
            res.status(404).json({
                success: false,
                message: "API client not found or already revoked",
            });
            return;
        }

        res.status(200).json({
            success: true,
            message: "API client access revoked successfully",
        });
    } catch (error) {
        next(error);
    }
};
