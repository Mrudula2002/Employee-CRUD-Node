import pino from "pino";

const logger = pino({
    level: process.env.NODE_ENV === "production" ? "info" : "debug",

    // Hide sensitive information from logs
    redact: {
        paths: [
            "password",
            "email",
            "token",
            "req.headers.authorization"
        ],
        censor: "[REDACTED]"
    },

    transport: {
        target: "pino-pretty",
        options: {
            colorize: true,
            translateTime: "SYS:standard",
            ignore: "pid,hostname"
        }
    }
});

export default logger;