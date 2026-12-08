
import { MongoClient, Db } from "mongodb";
import dotenv from "dotenv";
import logger from "../utils/logger.js";

// Load environment variables from .env
// Identify the current environment
const environment = process.env.NODE_ENV || "development";

// Load the matching environment file
dotenv.config({
    path: `.env.${environment}`
});

// Read configuration from environment variables
const MONGO_URI = process.env.MONGO_URI;
const DB_NAME = process.env.DB_NAME;

// Check required configuration
if (!MONGO_URI || !DB_NAME) {
    throw new Error("MONGO_URI and DB_NAME must be configured in .env");
}

// Create MongoDB client
const client = new MongoClient(MONGO_URI);

let database: Db;

// Connect to MongoDB
export const connectDB = async (): Promise<void> => {
    try {
        await client.connect();

        database = client.db(DB_NAME);

        logger.info(
            { database: DB_NAME },
            "MongoDB connected successfully"
        );

    } catch (error) {
        logger.error(
            { err: error },
            "MongoDB connection failed"
        ); throw error;
    }
};

// Get connected database
export const getDB = (): Db => {
    if (!database) {
        throw new Error("Database is not connected");
    }

    return database;
};

// Check whether MongoDB is responding
export const checkDBHealth = async (): Promise<boolean> => {
    try {
        await getDB().command({ ping: 1 });
        return true;
    } catch (error) {
        logger.error(
            { err: error },
            "MongoDB health check failed"
        );
        return false;
    }
};
// Close MongoDB connection
export const closeDB = async (): Promise<void> => {
    await client.close();
    logger.info("MongoDB connection closed");
};
