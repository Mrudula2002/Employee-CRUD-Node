import type { Request, Response, NextFunction } from "express";
import { loginSchema } from "../validators/auth.validator.js";

const validateLogin = (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    const result = loginSchema.safeParse(req.body);

    if (!result.success) {
        res.status(400).json({
            success: false,
            message: "Validation failed",
            errors: result.error.issues.map(issue => ({
                field: issue.path.join("."),
                message: issue.message
            }))
        });

        return;
    }

    req.body = result.data;
    next();
};

export default validateLogin;