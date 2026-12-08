import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import logger from "../utils/logger.js";

const authenticateToken = (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        // 1. Read Authorization header
        const authHeader = req.headers.authorization;

        // 2. Check Bearer token format
        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            res.status(401).json({
                success: false,
                message: "Access token is required"
            });
            return;
        }

        const token = authHeader.split(" ")[1];

        if (!token) {
            res.status(401).json({
                success: false,
                message: "Access token is required"
            });
            return;
        }

        // 3. Verify JWT signature and expiration
        const jwtSecret = process.env.JWT_SECRET;

        if (!jwtSecret) {
            throw new Error("JWT_SECRET_MISSING");
        }

        const decoded = jwt.verify(token, jwtSecret);

        // 4. Store verified identity for later middleware/controllers
        res.locals.auth = decoded;

        next();

    } catch (error) {
        if (
            error instanceof jwt.JsonWebTokenError ||
            error instanceof jwt.TokenExpiredError
        ) {
            res.status(401).json({
                success: false,
                message: "Invalid or expired access token"
            });
            return;
        }

        logger.error({ err: error }, "JWT authentication failed");
        next(error);
    }
};

export default authenticateToken;