import type { Request, Response, NextFunction } from "express";

const allowedIPs = [
    "127.0.0.1",
    "::1",
    "::ffff:127.0.0.1"
];
const ipWhitelist = (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    //we are the client here ,since we are sending the request from our postman, it will be our localhost IP,
    // In production, you might want to consider using a more robust method to get the real client IP, especially if your app is behind a proxy or load balancer.
    const clientIP = req.ip;
    const requestLogger = res.locals.logger;

    requestLogger.info(
        { clientIP },
        "Client IP received"
    );
    if (!clientIP || !allowedIPs.includes(clientIP)) {
        requestLogger.warn(
            { clientIP, path: req.path },
            "Request blocked: IP not whitelisted"
        );

        res.status(403).json({
            success: false,
            message: "Access denied: IP not allowed"
        });

        return;
    }

    next();
};

export default ipWhitelist;