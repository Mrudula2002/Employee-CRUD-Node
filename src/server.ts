
import app from "./app.js";
import { connectDB, closeDB } from "./config/db.js";
import logger from "./utils/logger.js";

const PORT = 3000;


// Connect to MongoDB before starting Express
const startServer = async () => {
    try {
        await connectDB();

        app.listen(PORT, () => {
            logger.info(
                { port: PORT },
                "Server started successfully"
            );
        });
    } catch (error) {
        logger.fatal(
            { err: error },
            "Failed to start application"
        );
        process.exit(1);
    }
};

startServer();

// Graceful shutdown
process.on("SIGINT", async () => {
    logger.info("Shutting down application");

    try {
        await closeDB();
        process.exit(0);
    } catch (error) {
        logger.error(
            { err: error },
            "Error during shutdown"
        );
        process.exit(1);
    }
});
