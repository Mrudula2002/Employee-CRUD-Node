
import type { Request, Response, NextFunction } from "express";
import { employeeSchema } from "../validators/employee.validator.js";

export const validateEmployee = (
    req: Request,
    res: Response,
    next: NextFunction
) => {

    const result = employeeSchema.safeParse(req.body);

    if (!result.success) {
        return res.status(400).json({
            success: false,
            message: "Validation failed",
            errors: result.error.issues
        });
    }

    // Validation successful: continue to the controller
    req.body = result.data;

    next();
};
