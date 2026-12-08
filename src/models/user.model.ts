import { ObjectId } from "mongodb";

export interface User {
    _id?: ObjectId;
    fullName: string;
    email: string;
    passwordHash: string;
    role: "USER" | "ADMIN";
    createdAt: Date;
}
