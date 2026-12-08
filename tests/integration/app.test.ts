
import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../../src/app.js";

describe("Application integration tests", () => {
    it("should return the API welcome message", async () => {
        const response = await request(app).get("/");

        expect(response.status).toBe(200);

        expect(response.body).toEqual({
            message: "Employee CRUD API is running!"
        });
    });
});
