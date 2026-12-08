import { ObjectId } from "mongodb";
import type { Employee } from "../models/employee.model.js";
import { getDB } from "../config/db.js";
import cache from "../utils/cache.js";
import logger from "../utils/logger.js";

// MongoDB document structure (without the API id)
type EmployeeDocument = Omit<Employee, "id">;


//Helper function to map MongoDB document to Employee interface
// Convert MongoDB document into our API Employee object
const mapEmployee = (document: EmployeeDocument & { _id: ObjectId }): Employee => {
    const { _id, ...employeeData } = document;

    return {
        id: _id.toString(),
        ...employeeData
    };
};



// Get employees collection
const getEmployeeCollection = () => {
    return getDB().collection<EmployeeDocument>("employees");
};



// CREATE: Add a new employee
export const createEmployee = async (
    employeeData: Omit<Employee, "id" | "isDeleted" | "deletedAt">
): Promise<Employee> => {

    const employeeDocument = {
        ...employeeData,
        isDeleted: false
    };

    const result = await getEmployeeCollection().insertOne(employeeDocument);

    const newEmployee = mapEmployee({
        ...employeeDocument,
        _id: result.insertedId
    });

    cache.del("employees:all");

    return newEmployee;
};



// READ: Retrieve all employees
export const getAllEmployees = async (): Promise<Employee[]> => {

    const cachedEmployees = cache.get<Employee[]>("employees:all");

    if (cachedEmployees) {
        logger.info("Employee data retrieved from cache");
        return cachedEmployees;
    }

    logger.info("Cache miss: fetching employees from MongoDB");

    const employees = await getEmployeeCollection()
        .find({ isDeleted: { $ne: true } })
        .toArray();

    const mappedEmployees = employees.map(mapEmployee);

    cache.set("employees:all", mappedEmployees);

    return mappedEmployees;
};

// READ: Retrieve an employee by ID
export const getEmployeeById = async (
    id: string
): Promise<Employee | undefined> => {

    if (!ObjectId.isValid(id)) {
        return undefined;
    }

    const employee = await getEmployeeCollection().findOne({
        _id: new ObjectId(id),
        isDeleted: { $ne: true }
    });

    return employee ? mapEmployee(employee) : undefined;
};


// UPDATE: Update an existing employee
export const updateEmployee = async (
    id: string,
    employeeData: Omit<
        Employee,
        "id" | "createdBy" | "isDeleted" | "deletedAt"
    >,
    userId: string,
    role: "USER" | "ADMIN"
): Promise<Employee | undefined> => {

    if (!ObjectId.isValid(id)) {
        return undefined;
    }

    // ADMIN can update any active employee.
    // USER can update only their own active employees.
    const filter = role === "ADMIN"
        ? {
            _id: new ObjectId(id),
            isDeleted: { $ne: true }
        }
        : {
            _id: new ObjectId(id),
            createdBy: new ObjectId(userId),
            isDeleted: { $ne: true }
        };

    const result = await getEmployeeCollection().updateOne(
        filter,
        { $set: employeeData }
    );

    if (result.matchedCount === 0) {
        return undefined;
    }

    cache.del("employees:all");

    const updatedEmployee = await getEmployeeCollection().findOne(filter);

    return updatedEmployee ? mapEmployee(updatedEmployee) : undefined;
};


// DELETE: Remove an employee
export const deleteEmployee = async (
    id: string
): Promise<boolean> => {

    if (!ObjectId.isValid(id)) {
        return false;
    }

    const result = await getEmployeeCollection().updateOne(
        {
            _id: new ObjectId(id),
            isDeleted: { $ne: true }
        },
        {
            $set: {
                isDeleted: true,
                deletedAt: new Date()
            }
        }
    );

    if (result.modifiedCount === 0) {
        return false;
    }

    cache.del("employees:all");

    return true;
};

// RESTORE: Restore a soft-deleted employee
export const restoreEmployee = async (
    id: string
): Promise<boolean> => {

    if (!ObjectId.isValid(id)) {
        return false;
    }

    const result = await getEmployeeCollection().updateOne(
        {
            _id: new ObjectId(id),
            isDeleted: true
        },
        {
            $set: {
                isDeleted: false
            },
            $unset: {
                deletedAt: ""
            }
        }
    );

    if (result.modifiedCount === 0) {
        return false;
    }

    cache.del("employees:all");

    return true;
};

// HARD DELETE: Permanently remove a soft-deleted employee
export const permanentlyDeleteEmployee = async (
    id: string
): Promise<boolean> => {

    if (!ObjectId.isValid(id)) {
        return false;
    }

    const result = await getEmployeeCollection().deleteOne({
        _id: new ObjectId(id),
        isDeleted: true
    });

    if (result.deletedCount === 0) {
        return false;
    }

    cache.del("employees:all");

    return true;
};  

// QUERY: Search employees using request criteria
export const queryEmployees = async (criteria: {
    employeeName?: string;
    department?: string;
}): Promise<Employee[]> => {

    const mongoFilter = {
        isDeleted: { $ne: true },

        ...(criteria.department
            ? { department: criteria.department }
            : {}),

        ...(criteria.employeeName
            ? {
                employeeName: {
                    $regex: criteria.employeeName.replace(
                        /[.*+?^${}()|[\]\\]/g,
                        "\\$&"
                    ),
                    $options: "i"
                }
            }
            : {})
    };

    const employees = await getEmployeeCollection()
        .find(mongoFilter)
        .toArray();

    return employees.map(mapEmployee);
};