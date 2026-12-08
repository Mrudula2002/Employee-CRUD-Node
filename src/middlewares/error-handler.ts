import type { ErrorRequestHandler } from "express";
import { AppError } from "../utils/app-error.js";

const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
    const requestLogger = res.locals.logger;

    requestLogger.error(
        {
            err,
            method: req.method,
            path: req.path,
        },
        "Request failed",
    );
    // Handle errors that we intentionally created
    if (err instanceof AppError) {
        res.status(err.statusCode).json({
            success: false,
            message: err.message,
        });
        return;
    }

    // Handle unexpected errors
    res.status(500).json({
        success: false,
        message: "Internal server error",
    });
};

export default errorHandler;
