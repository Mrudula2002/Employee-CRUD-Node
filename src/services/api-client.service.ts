import { createHash, randomBytes } from "crypto";
import { getDB } from "../config/db.js";
import type { ApiClient } from "../models/api-client.model.js";
import { ObjectId } from "mongodb";

const getApiClientCollection = () => {
    return getDB().collection<ApiClient>("api_clients");
};

// Generate and register a new API client
export const createApiClient = async (name: string) => {

    // Generate a unique secret API key
    const apiKey = randomBytes(32).toString("hex");

    // Hash the API key before storing it
    const keyHash = createHash("sha256")
        .update(apiKey)
        .digest("hex");

    const apiClient: ApiClient = {
        name,
        keyHash,
        isActive: true,
        createdAt: new Date()
    };

    await getApiClientCollection().insertOne(apiClient);

    // Return the original key only once
    return {
        name,
        apiKey
    };
};

// Revoke an existing API client by its ID
export const revokeApiClient = async (id: string): Promise<boolean> => {

    if (!ObjectId.isValid(id)) {
        return false;
    }

    const result = await getApiClientCollection().updateOne(
        {
            _id: new ObjectId(id),
            isActive: true
        },
        {
            $set: {
                isActive: false,
                revokedAt: new Date()
            }
        }
    );

    return result.modifiedCount === 1;
};