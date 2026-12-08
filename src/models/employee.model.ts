import { ObjectId } from "mongodb";

export interface Employee {
    id: string;
    employeeName: string;
    email: string;
    department: string;
    age?: number;
    createdBy: ObjectId;
    isDeleted: boolean;
    deletedAt?: Date;
}
