
import type { NextFunction, Request, Response } from "express";
import { ObjectId } from "mongodb";
import {
    createEmployee,
    getAllEmployees,
    getEmployeeById,
    updateEmployee,
    deleteEmployee,
    queryEmployees
} from "../services/employee.service.js";
import { AppError } from "../utils/app-error.js";
import {
    restoreEmployee,
    permanentlyDeleteEmployee
} from "../services/employee.service.js";

/// CREATE employee
export const addEmployee = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    const requestLogger = res.locals.logger;
    try {
        const auth = res.locals.auth as { sub?: string };

        if (!auth?.sub || !ObjectId.isValid(auth.sub)) {
            throw new AppError("Invalid authentication context", 401);
        }

        const { employeeName, email, department, age } = req.body;

        const newEmployee = await createEmployee({
            employeeName,
            email,
            department,
            age,
            createdBy: new ObjectId(auth.sub)
        });
        requestLogger.info(
            { employeeId: newEmployee.id },
            "Employee created successfully"
        );

        res.status(201).json({
            message: "Employee created successfully",
            data: newEmployee
        });

    } catch (error) {
        next(error);
    }
};


// READ all employees
export const fetchEmployees = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const employees = await getAllEmployees();

        res.status(200).json({
            message: "Employees retrieved successfully",
            data: employees
        });

    } catch (error) {
        next(error);
    }

};


// READ employee by ID
export const fetchEmployeeById = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {

    try {
        const requestLogger = res.locals.logger;
        requestLogger.debug(
            { employeeId: req.params.id },
            "Fetching employee by ID"
        );
        const employeeId = String(req.params.id);

        // Check whether the ID is valid
        if (!ObjectId.isValid(employeeId)) {
            throw new AppError("Invalid employee ID", 400);
        }

        const employee = await getEmployeeById(employeeId);

        // Check whether the employee exists
        if (!employee) {
            throw new AppError("Employee not found", 404);
        }

        requestLogger.debug(
            { employeeId },
            "Employee found successfully"
        );
        res.status(200).json({
            message: "Employee retrieved successfully",
            data: employee
        });

    } catch (error) {
        next(error);
    }
};


// UPDATE employee
export const editEmployee = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const employeeId = String(req.params.id);

        if (!ObjectId.isValid(employeeId)) {
            throw new AppError("Invalid employee ID", 400);
        }

        const auth = res.locals.auth as {
            sub?: string;
            role?: "USER" | "ADMIN";
        };

        if (
            !auth?.sub ||
            !ObjectId.isValid(auth.sub) ||
            (auth.role !== "USER" && auth.role !== "ADMIN")
        ) {
            throw new AppError("Invalid authentication context", 401);
        }

        const { employeeName, email, department, age } = req.body;

        const updatedEmployee = await updateEmployee(
            employeeId,
            { employeeName, email, department, age },
            auth.sub,
            auth.role
        );

        if (!updatedEmployee) {
            throw new AppError("Employee not found", 404);
        }

        res.status(200).json({
            message: "Employee updated successfully",
            data: updatedEmployee
        });

    } catch (error) {
        next(error);
    }
};



// DELETE employee
export const removeEmployee = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const employeeId = String(req.params.id);

        // Validate employee ID
        if (!ObjectId.isValid(employeeId)) {
            throw new AppError("Invalid employee ID", 400);
        }

        const isDeleted = await deleteEmployee(employeeId);

        if (!isDeleted) {
            throw new AppError("Employee not found", 404);
        }

        res.status(200).json({
            message: "Employee deleted successfully"
        });

    } catch (error) {
        next(error);
    }
};

// RESTORE: Restore a soft-deleted employee
export const restoreEmployeeController = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const id = req.params.id;

        if (typeof id !== "string") {
            throw new AppError("Invalid employee ID", 400);
        }

        const restored = await restoreEmployee(id);
        if (!restored) {
            throw new AppError(
                "Employee not found or is not deleted",
                404
            );
        }

        res.status(200).json({
            success: true,
            message: "Employee restored successfully"
        });
    } catch (error) {
        next(error);
    }
};


// HARD DELETE: Permanently delete a soft-deleted employee
export const permanentlyDeleteEmployeeController = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const id = req.params.id;

        if (typeof id !== "string") {
            throw new AppError("Invalid employee ID", 400);
        }

        const deleted = await permanentlyDeleteEmployee(id);
        if (!deleted) {
            throw new AppError(
                "Employee not found or is not soft-deleted",
                404
            );
        }

        res.status(200).json({
            success: true,
            message: "Employee permanently deleted"
        });
    } catch (error) {
        next(error);
    }
};


// QUERY: Search employees using request body
export const queryEmployeesController = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        if (req.method !== "QUERY") {
            res.setHeader("Allow", "QUERY");

            return res.status(405).json({
                success: false,
                message: "Only QUERY method is allowed"
            });
        }

        const body = req.body;

        if (!body || typeof body !== "object" || Array.isArray(body)) {
            return res.status(400).json({
                success: false,
                message: "Query body must be a JSON object"
            });
        }

        const { employeeName, department } =
            body as Record<string, unknown>;

        if (
            employeeName !== undefined &&
            typeof employeeName !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "employeeName must be a string"
            });
        }

        if (
            department !== undefined &&
            typeof department !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "department must be a string"
            });
        }

        const employees = await queryEmployees({
            ...(typeof employeeName === "string" && employeeName.trim()
                ? { employeeName: employeeName.trim() }
                : {}),

            ...(typeof department === "string" && department.trim()
                ? { department: department.trim() }
                : {})
        });

        return res.status(200).json({
            success: true,
            message: "Employee query completed successfully",
            data: employees
        });

    } catch (error) {
        next(error);
    }
};