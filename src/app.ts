
import express from "express";
import employeeRoutes from "./routes/employee.routes.js";
import errorHandler from "./middlewares/error-handler.js";
import externalApiRoutes from "./routes/external-api.routes.js";
import ipWhitelist from "./middlewares/ip-whitelist.js";
import authRoutes from "./routes/auth.routes.js";
import authenticateToken from "./middlewares/authenticate-token.js";
import helmet from "helmet";
import apiKeyAuth from "./middlewares/api-key-auth.js";
import apiClientRoutes from "./routes/api-client.routes.js";
import authorizeRoles from "./middlewares/authorize-roles.js";
import requestId from "./middlewares/request-id.js";
import logger from "./utils/logger.js";
import healthRoutes from "./routes/health.routes.js";

const app = express();

app.use(requestId);

app.use((req, res, next) => {
    const startTime = Date.now();

    const requestLogger = logger.child({
        requestId: res.locals.requestId
    });

    res.locals.logger = requestLogger;

    requestLogger.info(
        {
            method: req.method,
            url: req.originalUrl
        },
        "Incoming request"
    );

    res.on("finish", () => {
        const durationMs = Date.now() - startTime;

        //Monitoring: Log a warning if the request took longer than 1 second
        if (durationMs > 1000) {
            requestLogger.warn(
                { durationMs },
                "Slow request detected"
            );
        }

        // Monitoring: Log a warning if the response status code indicates an error
        if (res.statusCode >= 400) {
            requestLogger.warn(
                {
                    statusCode: res.statusCode,
                    method: req.method,
                    url: req.originalUrl
                },
                "Request completed with an error"
            );
        }

        requestLogger.info(
            {
                method: req.method,
                url: req.originalUrl,
                statusCode: res.statusCode,
                durationMs
            },
            "Request completed"
        );
    });

    next();
});

app.use(helmet());
app.use(express.json());

// IP Whitelist Middleware
app.use(ipWhitelist);

app.use("/health", healthRoutes);
// Basic test endpoint
app.get("/", (req, res) => {
    res.status(200).json({
        message: "Employee CRUD API is running!"
    });
});

// Employee routes
app.use(
    "/api/employees",
    apiKeyAuth,
    authenticateToken,
    employeeRoutes
);

app.use("/api/external", externalApiRoutes);
app.use("/api/auth", authRoutes);

app.use(
    "/api/admin/api-clients",
    authenticateToken,
    authorizeRoles("ADMIN"),
    apiClientRoutes
);

// Centralized error handling middleware
app.use(errorHandler);

export default app;
