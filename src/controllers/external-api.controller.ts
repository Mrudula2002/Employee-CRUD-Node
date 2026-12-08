import type { Request, Response, NextFunction } from "express";
import axios from "axios";
import logger from "../utils/logger.js";
import { getExternalUsers } from "../services/external-api.service.js";

export const fetchExternalUsers = async (
    req: Request,
    res: Response,
    next: NextFunction,
): Promise<void> => {
    try {
        const users = await getExternalUsers();

        res.status(200).json({
            success: true,
            message: "External users retrieved successfully",
            data: users,
        });
    } catch (error) {
        if (axios.isAxiosError(error)) {
            logger.warn(
                {
                    error: error.message,
                    status: error.response?.status,
                },
                "External API unavailable. Returning fallback response.",
            );

            res.status(503).json({
                success: false,
                message:
                    "External user service is temporarily unavailable. Please try again later.",
                data: [],
            });

            return;
        }

        next(error);
    }
};
