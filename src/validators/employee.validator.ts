import { z } from "zod";

// Zod schema for validating employee data
export const employeeSchema = z.object({

    employeeName: z.string()
        .min(2, "Employee name must contain at least 2 characters"),

    email: z.string()
        .email("Please provide a valid email address"),

    department: z.string()
        .min(2, "Department must contain at least 2 characters"),

    age: z.number()
        .int("Age must be a whole number")
        .min(18, "Employee must be at least 18 years old")
        .optional()

});