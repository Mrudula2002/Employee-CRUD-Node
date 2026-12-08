import type { Request, Response, NextFunction } from "express";
import { registerSchema } from "../validators/auth.validator.js";

const validateRegister = (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    //safe parse method is used to validate the request body against the registerSchema. 
    const result = registerSchema.safeParse(req.body);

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

export default validateRegister;