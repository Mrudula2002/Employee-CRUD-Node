import { beforeEach, describe, it, expect, vi } from "vitest";

// Mock database connection
vi.mock("../src/config/db.js", () => ({
    getDB: vi.fn(),
}));

// Mock cache
vi.mock("../src/utils/cache.js", () => ({
    default: {
        get: vi.fn(),
        set: vi.fn(),
        del: vi.fn(),
    },
}));

// Mock logger
vi.mock("../src/utils/logger.js", () => ({
    default: {
        info: vi.fn(),
    },
}));

import {
    getAllEmployees,
    getEmployeeById,
    createEmployee,
    updateEmployee,
    deleteEmployee,
    restoreEmployee,
    permanentlyDeleteEmployee,
    queryEmployees,
} from "../src/services/employee.service.js";
import { getDB } from "../src/config/db.js";
import cache from "../src/utils/cache.js";
import type { Employee } from "../src/models/employee.model.js";
import { ObjectId } from "mongodb";

describe("getAllEmployees", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("should return employees from cache without querying MongoDB", async () => {
        const cachedEmployees = [
            {
                id: "employee123",
                employeeName: "Ravi Kumar",
                email: "ravi@example.com",
                department: "IT",
                age: 25,
            },
        ] as Employee[];

        vi.mocked(cache.get).mockReturnValue(cachedEmployees);

        const result = await getAllEmployees();

        expect(result).toEqual(cachedEmployees);
        expect(getDB).not.toHaveBeenCalled();
    });

    it("should fetch employees from MongoDB when cache is empty", async () => {
        // Arrange: cache has no employee data
        vi.mocked(cache.get).mockReturnValue(undefined);

        // Create a fake MongoDB employee document
        const employeeId = new ObjectId();

        const mongoEmployee = {
            _id: employeeId,
            employeeName: "Ravi Kumar",
            email: "ravi@example.com",
            department: "IT",
            age: 25,
            isDeleted: false,
        };

        // Mock MongoDB's toArray() response
        const toArray = vi.fn().mockResolvedValue([mongoEmployee]);

        // Mock the MongoDB query chain
        const find = vi.fn().mockReturnValue({ toArray });
        const collection = vi.fn().mockReturnValue({ find });

        const fakeDB = { collection };

        vi.mocked(getDB).mockReturnValue(fakeDB as unknown as ReturnType<typeof getDB>);

        // Act: call the service
        const result = await getAllEmployees();

        // Assert: MongoDB query was used
        expect(collection).toHaveBeenCalledWith("employees");
        expect(find).toHaveBeenCalledWith({
            isDeleted: { $ne: true },
        });

        // Assert: MongoDB _id was mapped to a string id
        expect(result).toEqual([
            {
                id: employeeId.toString(),
                employeeName: "Ravi Kumar",
                email: "ravi@example.com",
                department: "IT",
                age: 25,
                isDeleted: false,
            },
        ]);

        // Assert: fetched data was saved in cache
        expect(cache.set).toHaveBeenCalledWith("employees:all", result);
    });

    it("should return an empty array when MongoDB has no employees", async () => {
        // Arrange: cache is empty
        vi.mocked(cache.get).mockReturnValue(undefined);

        // Mock MongoDB returning no documents
        const toArray = vi.fn().mockResolvedValue([]);

        const find = vi.fn().mockReturnValue({ toArray });
        const collection = vi.fn().mockReturnValue({ find });

        const fakeDB = { collection };

        vi.mocked(getDB).mockReturnValue(fakeDB as unknown as ReturnType<typeof getDB>);

        // Act
        const result = await getAllEmployees();

        // Assert
        expect(result).toEqual([]);
        expect(toArray).toHaveBeenCalled();
        expect(cache.set).toHaveBeenCalledWith("employees:all", []);
    });
    it("should throw an error when MongoDB fetch fails", async () => {
        // Arrange: cache is empty
        vi.mocked(cache.get).mockReturnValue(undefined);

        // Simulate a MongoDB failure
        const databaseError = new Error("Database connection failed");

        const toArray = vi.fn().mockRejectedValue(databaseError);

        const find = vi.fn().mockReturnValue({ toArray });
        const collection = vi.fn().mockReturnValue({ find });

        const fakeDB = { collection };

        vi.mocked(getDB).mockReturnValue(fakeDB as unknown as ReturnType<typeof getDB>);

        // Act + Assert
        await expect(getAllEmployees()).rejects.toThrow("Database connection failed");
    });
});

describe("getEmployeeById", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("should return an employee when the ID exists", async () => {
        // Arrange
        const employeeId = new ObjectId();

        const mongoEmployee = {
            _id: employeeId,
            employeeName: "Ravi Kumar",
            email: "ravi@example.com",
            department: "IT",
            age: 25,
            isDeleted: false,
        };

        const findOne = vi.fn().mockResolvedValue(mongoEmployee);
        const collection = vi.fn().mockReturnValue({ findOne });

        const fakeDB = { collection };

        vi.mocked(getDB).mockReturnValue(fakeDB as unknown as ReturnType<typeof getDB>);

        // Act
        const result = await getEmployeeById(employeeId.toString());

        // Assert
        expect(collection).toHaveBeenCalledWith("employees");

        expect(findOne).toHaveBeenCalledWith({
            _id: employeeId,
            isDeleted: { $ne: true },
        });

        expect(result).toEqual({
            id: employeeId.toString(),
            employeeName: "Ravi Kumar",
            email: "ravi@example.com",
            department: "IT",
            age: 25,
            isDeleted: false,
        });
    });

    it("should return undefined when employee is not found", async () => {
        // Arrange
        const employeeId = new ObjectId();

        const findOne = vi.fn().mockResolvedValue(null);
        const collection = vi.fn().mockReturnValue({ findOne });

        const fakeDB = { collection };

        vi.mocked(getDB).mockReturnValue(fakeDB as unknown as ReturnType<typeof getDB>);

        // Act
        const result = await getEmployeeById(employeeId.toString());

        // Assert
        expect(result).toBeUndefined();
        expect(findOne).toHaveBeenCalled();
    });

    it("should return undefined when employee ID is invalid", async () => {
        // Arrange
        const invalidId = "not-a-valid-object-id";

        // Act
        const result = await getEmployeeById(invalidId);

        // Assert
        expect(result).toBeUndefined();

        // MongoDB should not be queried
        expect(getDB).not.toHaveBeenCalled();
    });
});

describe("createEmployee", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("should create an employee and invalidate cache", async () => {
        // Arrange
        const createdBy = new ObjectId();

        const employeeData = {
            employeeName: "Ravi Kumar",
            email: "ravi@example.com",
            department: "IT",
            age: 25,
            createdBy,
        };

        const employeeId = new ObjectId();

        const insertOne = vi.fn().mockResolvedValue({
            insertedId: employeeId,
        });

        const collection = vi.fn().mockReturnValue({
            insertOne,
        });

        const fakeDB = { collection };

        vi.mocked(getDB).mockReturnValue(fakeDB as unknown as ReturnType<typeof getDB>);

        // Act
        const result = await createEmployee(employeeData);

        // Assert: correct collection
        expect(collection).toHaveBeenCalledWith("employees");

        // Assert: employee was inserted with isDeleted false
        expect(insertOne).toHaveBeenCalledWith({
            ...employeeData,
            isDeleted: false,
        });

        // Assert: returned employee contains generated ID
        expect(result).toEqual({
            id: employeeId.toString(),
            ...employeeData,
            isDeleted: false,
        });

        // Assert: employee list cache was invalidated
        expect(cache.del).toHaveBeenCalledWith("employees:all");
    });
});

describe("updateEmployee", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("should update an employee and invalidate cache", async () => {
        // Arrange
        const employeeId = new ObjectId();
        const userId = new ObjectId().toString();
        const createdBy = new ObjectId();

        const employeeData = {
            employeeName: "Ravi Kumar Updated",
            email: "ravi.updated@example.com",
            department: "Engineering",
            age: 26,
        };

        const updatedMongoEmployee = {
            _id: employeeId,
            ...employeeData,
            createdBy,
            isDeleted: false,
        };

        const updateOne = vi.fn().mockResolvedValue({
            matchedCount: 1,
            modifiedCount: 1,
        });

        const findOne = vi.fn().mockResolvedValue(updatedMongoEmployee);

        const collection = vi.fn().mockReturnValue({
            updateOne,
            findOne,
        });

        const fakeDB = { collection };

        vi.mocked(getDB).mockReturnValue(fakeDB as unknown as ReturnType<typeof getDB>);

        // Act
        const result = await updateEmployee(employeeId.toString(), employeeData, userId, "ADMIN");

        // Assert: update query was performed
        expect(updateOne).toHaveBeenCalledWith(
            {
                _id: employeeId,
                isDeleted: { $ne: true },
            },
            {
                $set: employeeData,
            },
        );

        // Assert: updated employee was fetched
        expect(findOne).toHaveBeenCalled();

        expect(result).toEqual({
            id: employeeId.toString(),
            ...employeeData,
            createdBy,
            isDeleted: false,
        });

        // Assert: cache was invalidated
        expect(cache.del).toHaveBeenCalledWith("employees:all");
    });

    it("should return undefined when no employee matches the update filter", async () => {
        // Arrange
        const employeeId = new ObjectId();
        const userId = new ObjectId();

        const employeeData = {
            employeeName: "Updated Name",
            email: "updated@example.com",
            department: "IT",
            age: 27,
        };

        const updateOne = vi.fn().mockResolvedValue({
            matchedCount: 0,
            modifiedCount: 0,
        });

        const findOne = vi.fn();

        const collection = vi.fn().mockReturnValue({
            updateOne,
            findOne,
        });

        const fakeDB = { collection };

        vi.mocked(getDB).mockReturnValue(fakeDB as unknown as ReturnType<typeof getDB>);

        // Act
        const result = await updateEmployee(
            employeeId.toString(),
            employeeData,
            userId.toString(),
            "USER",
        );

        // Assert
        expect(result).toBeUndefined();

        // No matching employee, so no follow-up fetch
        expect(findOne).not.toHaveBeenCalled();

        // Cache should remain untouched
        expect(cache.del).not.toHaveBeenCalled();
    });
});

describe("deleteEmployee", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("should soft delete an employee and invalidate cache", async () => {
        // Arrange
        const employeeId = new ObjectId();

        const updateOne = vi.fn().mockResolvedValue({
            matchedCount: 1,
            modifiedCount: 1,
        });

        const collection = vi.fn().mockReturnValue({
            updateOne,
        });

        const fakeDB = { collection };

        vi.mocked(getDB).mockReturnValue(fakeDB as unknown as ReturnType<typeof getDB>);

        // Act
        const result = await deleteEmployee(employeeId.toString());

        // Assert: correct collection
        expect(collection).toHaveBeenCalledWith("employees");

        // Assert: correct employee and active status filter
        expect(updateOne).toHaveBeenCalledWith(
            {
                _id: employeeId,
                isDeleted: { $ne: true },
            },
            {
                $set: {
                    isDeleted: true,
                    deletedAt: expect.any(Date),
                },
            },
        );

        // Assert: deletion succeeded
        expect(result).toBe(true);

        // Assert: cache invalidated
        expect(cache.del).toHaveBeenCalledWith("employees:all");
    });
    it("should return false when employee ID is invalid", async () => {
        // Arrange
        const invalidId = "invalid-id";

        // Act
        const result = await deleteEmployee(invalidId);

        // Assert
        expect(result).toBe(false);
        expect(getDB).not.toHaveBeenCalled();
        expect(cache.del).not.toHaveBeenCalled();
    });

    it("should return false when no employee is modified", async () => {
        // Arrange
        const employeeId = new ObjectId();

        const updateOne = vi.fn().mockResolvedValue({
            matchedCount: 0,
            modifiedCount: 0,
        });

        const collection = vi.fn().mockReturnValue({
            updateOne,
        });

        const fakeDB = { collection };

        vi.mocked(getDB).mockReturnValue(fakeDB as unknown as ReturnType<typeof getDB>);

        // Act
        const result = await deleteEmployee(employeeId.toString());

        // Assert
        expect(result).toBe(false);
        expect(cache.del).not.toHaveBeenCalled();
    });
});

describe("restoreEmployee", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("should restore a soft-deleted employee", async () => {
        // Arrange
        const employeeId = new ObjectId();

        const updateOne = vi.fn().mockResolvedValue({
            matchedCount: 1,
            modifiedCount: 1,
        });

        const collection = vi.fn().mockReturnValue({
            updateOne,
        });

        const fakeDB = { collection };

        vi.mocked(getDB).mockReturnValue(fakeDB as unknown as ReturnType<typeof getDB>);

        // Act
        const result = await restoreEmployee(employeeId.toString());

        // Assert: only a soft-deleted employee can be restored
        expect(updateOne).toHaveBeenCalledWith(
            {
                _id: employeeId,
                isDeleted: true,
            },
            {
                $set: {
                    isDeleted: false,
                },
                $unset: {
                    deletedAt: "",
                },
            },
        );

        expect(result).toBe(true);

        // Assert: cache was invalidated
        expect(cache.del).toHaveBeenCalledWith("employees:all");
    });
    it("should return false when employee ID is invalid", async () => {
        const result = await restoreEmployee("invalid-id");

        expect(result).toBe(false);
        expect(getDB).not.toHaveBeenCalled();
        expect(cache.del).not.toHaveBeenCalled();
    });
    it("should return false when no employee is restored", async () => {
        // Arrange
        const employeeId = new ObjectId();

        const updateOne = vi.fn().mockResolvedValue({
            matchedCount: 0,
            modifiedCount: 0,
        });

        const collection = vi.fn().mockReturnValue({
            updateOne,
        });

        const fakeDB = { collection };

        vi.mocked(getDB).mockReturnValue(fakeDB as unknown as ReturnType<typeof getDB>);

        // Act
        const result = await restoreEmployee(employeeId.toString());

        // Assert
        expect(result).toBe(false);
        expect(cache.del).not.toHaveBeenCalled();
    });
});
describe("permanentlyDeleteEmployee", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("should permanently delete a soft-deleted employee", async () => {
        const employeeId = new ObjectId();

        const deleteOne = vi.fn().mockResolvedValue({
            deletedCount: 1,
        });

        const collection = vi.fn().mockReturnValue({
            deleteOne,
        });

        const fakeDB = { collection };

        vi.mocked(getDB).mockReturnValue(fakeDB as unknown as ReturnType<typeof getDB>);

        const result = await permanentlyDeleteEmployee(employeeId.toString());

        expect(result).toBe(true);

        expect(deleteOne).toHaveBeenCalledWith({
            _id: employeeId,
            isDeleted: true,
        });

        expect(cache.del).toHaveBeenCalledWith("employees:all");
    });
    it("should return false when employee ID is invalid", async () => {
        const result = await permanentlyDeleteEmployee("invalid-id");

        expect(result).toBe(false);

        expect(getDB).not.toHaveBeenCalled();

        expect(cache.del).not.toHaveBeenCalled();
    });
    it("should return false when no employee is deleted", async () => {
        const employeeId = new ObjectId();

        const deleteOne = vi.fn().mockResolvedValue({
            deletedCount: 0,
        });

        const collection = vi.fn().mockReturnValue({
            deleteOne,
        });

        const fakeDB = { collection };

        vi.mocked(getDB).mockReturnValue(fakeDB as unknown as ReturnType<typeof getDB>);

        const result = await permanentlyDeleteEmployee(employeeId.toString());

        expect(result).toBe(false);

        expect(deleteOne).toHaveBeenCalledWith({
            _id: employeeId,
            isDeleted: true,
        });

        expect(cache.del).not.toHaveBeenCalled();
    });
});

describe("queryEmployees", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });
    it("should return employees matching the search criteria", async () => {
        const employeeId = new ObjectId();

        const employeeDocument = {
            _id: employeeId,
            employeeName: "John Smith",
            email: "john@example.com",
            department: "IT",
            age: 25,
            createdBy: new ObjectId(),
        };

        const toArray = vi.fn().mockResolvedValue([employeeDocument]);

        const find = vi.fn().mockReturnValue({
            toArray,
        });

        const collection = vi.fn().mockReturnValue({
            find,
        });

        const fakeDB = { collection };

        vi.mocked(getDB).mockReturnValue(fakeDB as unknown as ReturnType<typeof getDB>);

        const result = await queryEmployees({
            department: "IT",
            employeeName: "john",
        });

        expect(find).toHaveBeenCalledWith({
            isDeleted: { $ne: true },
            department: "IT",
            employeeName: {
                $regex: "john",
                $options: "i",
            },
        });

        expect(result).toHaveLength(1);
        expect(result[0].id).toBe(employeeId.toString());
        expect(result[0].employeeName).toBe("John Smith");
    });

    it("should return an empty array when no employees match", async () => {
        const toArray = vi.fn().mockResolvedValue([]);

        const find = vi.fn().mockReturnValue({
            toArray,
        });

        const collection = vi.fn().mockReturnValue({
            find,
        });

        const fakeDB = { collection };

        vi.mocked(getDB).mockReturnValue(fakeDB as unknown as ReturnType<typeof getDB>);

        const result = await queryEmployees({
            department: "Finance",
        });

        expect(find).toHaveBeenCalledWith({
            isDeleted: { $ne: true },
            department: "Finance",
        });

        expect(result).toEqual([]);
    });

    it("should escape special characters in employee name", async () => {
        const toArray = vi.fn().mockResolvedValue([]);

        const find = vi.fn().mockReturnValue({
            toArray,
        });

        const collection = vi.fn().mockReturnValue({
            find,
        });

        const fakeDB = { collection };

        vi.mocked(getDB).mockReturnValue(fakeDB as unknown as ReturnType<typeof getDB>);

        await queryEmployees({
            employeeName: "John.",
        });

        expect(find).toHaveBeenCalledWith({
            isDeleted: { $ne: true },
            employeeName: {
                $regex: "John\\.",
                $options: "i",
            },
        });
    });
});
