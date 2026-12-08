import { z } from "zod";

export const registerSchema = z.object({
    fullName: z.string().trim().min(2, "Name must contain at least 2 characters"),

    email: z
        .string()
        .trim()
        .email("Please provide a valid email")
        .transform((value) => value.toLowerCase()),

    password: z
        .string()
        .min(8, "Password must contain at least 8 characters")
        .refine(
            (value) => Buffer.byteLength(value, "utf8") <= 72,
            "Password must not exceed 72 bytes",
        ),
});

export const loginSchema = z.object({
    email: z
        .string()
        .trim()
        .email("Please provide a valid email")
        .transform((value) => value.toLowerCase()),

    password: z.string().min(1, "Password is required"),
});
