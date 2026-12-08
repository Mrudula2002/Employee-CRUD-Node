import type { Request, Response, NextFunction } from "express";

type UserRole = "USER" | "ADMIN";

const authorizeRoles = (...allowedRoles: UserRole[]) => {
    return (
        req: Request,
        res: Response,
        next: NextFunction
    ) => {
        const auth = res.locals.auth;

        if (!auth || !allowedRoles.includes(auth.role)) {
            res.status(403).json({
                success: false,
                message: "You do not have permission to perform this action"
            });

            return;
        }

        next();
    };
};

export default authorizeRoles;