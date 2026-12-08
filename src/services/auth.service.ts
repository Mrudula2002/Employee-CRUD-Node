import bcrypt from "bcrypt";
import { getDB } from "../config/db.js";
import type { User } from "../models/user.model.js";
import jwt from "jsonwebtoken";
import { ObjectId } from "mongodb";

interface RegisterInput {
    fullName: string;
    email: string;
    password: string;
}

export const registerUser = async (input: RegisterInput) => {
    const users = getDB().collection<User>("users");

    // Check whether the email is already registered
    const existingUser = await users.findOne({
        email: input.email
    });

    if (existingUser) {
        throw new Error("EMAIL_ALREADY_REGISTERED");
    }

    // Hash the password before storing it
    const passwordHash = await bcrypt.hash(input.password, 12);

    const newUser: User = {
        fullName: input.fullName,
        email: input.email,
        passwordHash,
        role: "USER",
        createdAt: new Date()
    };

    const result = await users.insertOne(newUser);

    return {
        id: result.insertedId.toString(),
        fullName: newUser.fullName,
        email: newUser.email,
        role: newUser.role
    };
};

export const loginUser = async (email: string, password: string) => {
    const users = getDB().collection<User>("users");

    // 1. Find user by email
    const user = await users.findOne({ email });

    if (!user) {
        throw new Error("INVALID_CREDENTIALS");
    }

    // 2. Verify password
    const isPasswordValid = await bcrypt.compare(
        password,
        user.passwordHash
    );

    if (!isPasswordValid) {
        throw new Error("INVALID_CREDENTIALS");
    }

    // 3. Generate JWT
    const jwtSecret = process.env.JWT_SECRET;

    if (!jwtSecret) {
        throw new Error("JWT_SECRET_MISSING");
    }

    const token = jwt.sign(
        {
            sub: user._id!.toString(),
            role: user.role
        },
        jwtSecret,
        {
            expiresIn: "15m"
        }
    );

    // 4. Return safe user details and token
    return {
        accessToken: token,
        tokenType: "Bearer",
        expiresIn: "15m",
        user: {
            id: user._id!.toString(),
            fullName: user.fullName,
            email: user.email,
            role: user.role
        }
    };
};