import { ObjectId } from "mongodb";

export interface ApiClient {
    _id?: ObjectId;
    name: string;
    keyHash: string;
    isActive: boolean;
    createdAt: Date;
    revokedAt?: Date;
}
