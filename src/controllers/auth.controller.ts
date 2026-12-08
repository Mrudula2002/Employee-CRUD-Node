import type { Request, Response, NextFunction } from "express";
import { registerUser,loginUser } from "../services/auth.service.js";

export const register = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const user = await registerUser(req.body);

        res.status(201).json({
            success: true,
            message: "Registration successful",
            data: user
        });
    } catch (error) {
        if (
            error instanceof Error &&
            error.message === "EMAIL_ALREADY_REGISTERED"
        ) {
            //409- conflict status code is used when a request could not be completed due to a conflict with the current state of the resource.
            res.status(409).json({
                success: false,
                message: "Email is already registered"
            });

            return;
        }

        next(error);
    }
};
export const login = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const { email, password } = req.body;

        const result = await loginUser(email, password);

        res.status(200).json({
            success: true,
            message: "Login successful",
            data: result
        });
    } catch (error) {
        if (
            error instanceof Error &&
            error.message === "INVALID_CREDENTIALS"
        ) {
            res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });

            return;
        }

        next(error);
    }
};