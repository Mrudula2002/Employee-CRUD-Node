import { describe, it, expect } from "vitest";
import { employeeSchema } from "../src/validators/employee.validator.js";

const validEmployee = {
    employeeName: "Ravi Kumar",
    email: "ravi@example.com",
    department: "IT",
    age: 25,
};
describe("employeeSchema", () => {
    // Test cases for employeeSchema validation
    // Test case for valid employee data
    it("should accept valid employee data", () => {
        const employee = {
            employeeName: "John Smith",
            email: "john@example.com",
            department: "Engineering",
            age: 25,
        };

        const result = employeeSchema.safeParse(employee);
        expect(result.success).toBe(true);
    });

    // Test case for missing required fields
    it("should reject an invalid email", () => {
        const employee = {
            employeeName: "John Smith",
            email: "invalid-email",
            department: "Engineering",
            age: 25,
        };

        const result = employeeSchema.safeParse(employee);
        expect(result.success).toBe(false);
    });

    // Test case for age less than 18
    it("should reject an employee younger than 18", () => {
        const employee = {
            employeeName: "John Smith",
            email: "john@example.com",
            department: "Engineering",
            age: 16,
        };

        const result = employeeSchema.safeParse(employee);
        expect(result.success).toBe(false);
    });

    // Test case for age greater than 65
    it("should accept employee data when age is omitted", () => {
        const employee = {
            employeeName: "John Smith",
            email: "john@example.com",
            department: "Engineering",
        };

        const result = employeeSchema.safeParse(employee);
        expect(result.success).toBe(true);
    });

    it("should reject an employee name with one character", () => {
        const result = employeeSchema.safeParse({
            ...validEmployee,
            employeeName: "R",
        });

        expect(result.success).toBe(false);
    });

    it("should accept age 18", () => {
        const result = employeeSchema.safeParse({
            ...validEmployee,
            age: 18,
        });

        expect(result.success).toBe(true);
    });

    it("should reject decimal age", () => {
        const result = employeeSchema.safeParse({
            ...validEmployee,
            age: 20.5,
        });

        expect(result.success).toBe(false);
    });
});
