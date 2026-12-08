
import {
    beforeAll,
    afterAll,
    describe,
    it,
    expect
} from "vitest";
import request from "supertest";
import { createHash } from "crypto";
import jwt from "jsonwebtoken";
import { ObjectId } from "mongodb";

import app from "../../src/app.js";
import {
    connectDB,
    closeDB,
    getDB
} from "../../src/config/db.js";

const testApiKey = "integration-test-api-key";
const testApiKeyHash = createHash("sha256")
    .update(testApiKey)
    .digest("hex");

const testUserId = new ObjectId().toString();

let accessToken: string;

describe("Employee creation integration test", () => {
    beforeAll(async () => {
        await connectDB();

        const jwtSecret = process.env.JWT_SECRET;

        if (!jwtSecret) {
            throw new Error("JWT_SECRET is missing");
        }

        accessToken = jwt.sign(
            { role: "ADMIN" },
            jwtSecret,
            {
                subject: testUserId,
                expiresIn: "5m"
            }
        );

        await getDB()
            .collection("api_clients")
            .insertOne({
                name: "Integration Test Client",
                keyHash: testApiKeyHash,
                isActive: true,
                createdAt: new Date()
            });
    });

    afterAll(async () => {
        await getDB()
            .collection("employees")
            .deleteMany({
                email: "integration.employee@example.com"
            });

        await getDB()
            .collection("api_clients")
            .deleteMany({
                keyHash: testApiKeyHash
            });

        await closeDB();
    });

    it("should create an employee through the API", async () => {
        const response = await request(app)
            .post("/api/employees/add")
            .set("x-api-key", testApiKey)
            .set("Authorization", `Bearer ${accessToken}`)
            .send({
                employeeName: "Integration Employee",
                email: "integration.employee@example.com",
                department: "Engineering",
                age: 25
            });

        expect(response.status).toBe(201);

        expect(response.body.message).toBe(
            "Employee created successfully"
        );

        expect(response.body.data.employeeName).toBe(
            "Integration Employee"
        );

        const savedEmployee = await getDB()
            .collection("employees")
            .findOne({
                email: "integration.employee@example.com"
            });

        expect(savedEmployee).not.toBeNull();
        expect(savedEmployee?.createdBy.toString()).toBe(
            testUserId
        );
    });
});
