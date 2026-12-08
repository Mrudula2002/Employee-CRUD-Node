
import { Router } from "express";
import {
    addEmployee,
    fetchEmployees,
    fetchEmployeeById,
    editEmployee,
    removeEmployee,
    restoreEmployeeController,
    permanentlyDeleteEmployeeController,
    queryEmployeesController
} from "../controllers/employee.controller.js";
import { validateEmployee } from "../middlewares/validate-employee.js";
import authorizeRoles from "../middlewares/authorize-roles.js";

const router = Router();

// CREATE employee
router.post("/add", validateEmployee, addEmployee);

// READ all employees
router.get("/", fetchEmployees);

// READ employee by ID
router.get("/:id", fetchEmployeeById);

// UPDATE employee by ID
router.put("/:id", validateEmployee, editEmployee);

// DELETE employee by ID
router.delete(
    "/:id",
    authorizeRoles("ADMIN"),
    removeEmployee
);
// Restore a soft-deleted employee — ADMIN only
router.patch(
    "/:id/restore",
    authorizeRoles("ADMIN"),
    restoreEmployeeController
);

// Permanently delete a soft-deleted employee — ADMIN only
router.delete(
    "/:id/permanent",
    authorizeRoles("ADMIN"),
    permanentlyDeleteEmployeeController
);


router.all("/search", queryEmployeesController);
export default router;
