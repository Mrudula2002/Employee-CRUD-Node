
import { connectDB, getDB, closeDB } from "../config/db.js";
import { up as addEmploymentType } from "./001-add-employment-type.js";
import { up as addWorkLocation } from "./002-add-work-location.js";
import { down as removeWorkLocation } from "./002-add-work-location.js";
import type { Db } from "mongodb";
import logger from "../utils/logger.js";


const environment = process.env.NODE_ENV || "development";
const databaseName = process.env.DB_NAME;

const allowedEnvironments = [
    "development",
    "test",
    "production"
];

function validateMigrationEnvironment(): void {

    if (!allowedEnvironments.includes(environment)) {
        throw new Error(`Invalid environment: ${environment}`);
    }

    if (!databaseName) {
        throw new Error("Database name is missing!");
    }

    if (environment === "production" &&
        process.env.CONFIRM_PRODUCTION_MIGRATION !== "true") {

        throw new Error(
            "Production migration blocked! Set CONFIRM_PRODUCTION_MIGRATION=true to proceed."
        );
    }

    logger.info(
        {
            environment,
            database: databaseName
        },
        "Migration environment validated"
    );
}


type Migration = {
    name: string;
    up: (db: Db) => Promise<void>;
    down?: (db: Db) => Promise<void>;
};

// List of all available migrations
const migrations: Migration[] = [
    {
        name: "001-add-employment-type",
        up: addEmploymentType
    },
    {
        name: "002-add-work-location",
        up: addWorkLocation,
        down: removeWorkLocation
    }
];

// Main migration runner
const runMigrations = async (): Promise<void> => {

    try {
        // Step 1: Connect to MongoDB
        await connectDB();

        // Step 2: Get the connected database
        const db = getDB();

        // Step 3: Access the migrations collection
        const migrationCollection = db.collection("migrations");

        // Step 4: Read previously executed migrations
        const executedMigrations = await migrationCollection
            .find({})
            .toArray();

        // Step 5: Extract names of executed migrations
        const executedMigrationNames = new Set(
            executedMigrations.map(migration => migration.name)
        );

        // Step 6: Check each available migration
        for (const migration of migrations) {

            // Skip migrations that have already executed
            if (executedMigrationNames.has(migration.name)) {
                logger.warn(
                    { migration: migration.name },
                    "Migration already executed. Skipping."
                );
                continue;
            }

            logger.info(
                { migration: migration.name },
                "Starting migration"
            );

            try {

                await migration.up(db);

                await migrationCollection.insertOne({
                    name: migration.name,
                    executedAt: new Date()
                });

                logger.info(
                    { migration: migration.name },
                    "Migration completed successfully"
                );
            } catch (error) {

                logger.error(
                    {
                        err: error,
                        migration: migration.name
                    },
                    "Migration execution failed"
                );

                throw error;
            }
        }

    } catch (error) {
        logger.error(
            {
                err: error,
                environment,
                database: databaseName
            },
            "Migration runner failed"
        );

        process.exitCode = 1;

    } finally {
        // Always close the database connection
        await closeDB();
    }
};

// Rollback the last executed migration
const rollbackLastMigration = async (): Promise<void> => {

    try {
        // Step 1: Connect to MongoDB
        await connectDB();

        // Step 2: Get the database
        const db = getDB();

        // Step 3: Access migration history
        const migrationCollection = db.collection("migrations");

        // Step 4: Find the latest executed migration
        const lastMigration = await migrationCollection.findOne(
            {},
            {
                sort: { executedAt: -1 }
            }
        );

        // Step 5: Check whether any migration exists
        if (!lastMigration) {
            logger.warn("No migrations available to rollback.");
            return;
        }

        // Step 6: Find the migration in our registered list
        const migration = migrations.find(
            item => item.name === lastMigration.name
        );

        if (!migration) {
            throw new Error(
                `Migration not found: ${lastMigration.name}`
            );
        }

        // Step 7: Check whether a down function exists
        if (!migration.down) {
            throw new Error(
                `Rollback function not available: ${lastMigration.name}`
            );
        }

        // Step 8: Execute rollback
        logger.info(
            { migration: lastMigration.name },
            "Starting migration rollback"
        );
        await migration.down(db);

        // Step 9: Remove migration history record
        await migrationCollection.deleteOne({
            _id: lastMigration._id
        });

        logger.info(
            { migration: lastMigration.name },
            "Migration rollback completed successfully"
        );
    } catch (error) {
        logger.error(
            {
                err: error,
                environment,
                database: databaseName
            },
            "Migration rollback failed"
        );

        process.exitCode = 1;


    } finally {
        await closeDB();
    }
};

// Start the migration runner
const command = process.argv[2];

try {
    validateMigrationEnvironment();

    if (command === "up") {
        runMigrations();
    } else if (command === "down") {
        rollbackLastMigration();
    } else {
        logger.warn(
            { command },
            "Invalid migration command. Use 'up' or 'down'."
        );
    }
} catch (error) {
    logger.error(
        {
            err: error,
            command,
            environment
        },
        "Migration execution failed"
    );
    process.exitCode = 1;
}