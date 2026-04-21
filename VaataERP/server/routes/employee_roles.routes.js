const express = require("express");
const router = express.Router();

const {
  getAllEmployeeRoles,
  getEmployeeRoleById,
  assignRoleToEmployee,
  removeRoleFromEmployee,
  deleteEmployeeRoleById,
  getRolesByEmployee,
  getEmployeesByRole,
} = require("../controllers/employee_roles.controller.js");

const validate = require("../middlewares/validation.middleware.js");
const {
  createEmployeeRoleValidation,
  updateEmployeeRoleValidation,
  idParamValidation,
  employeeIdParamValidation,
  roleIdParamValidation,
} = require("../validations/employee_roles.validation.js");

const { requireAuth, isSuperAdmin, requirePermission } = require("../middlewares/authentication.middleware.js");

// Get all mappings
router.get("/get", requireAuth, requirePermission("employee_roles", "read"), getAllEmployeeRoles);

// Get single mapping by ID
router.get("/get/:id", requireAuth, requirePermission("employee_roles", "read"), idParamValidation, validate, getEmployeeRoleById);

// Assign role to employee
router.post("/create", requireAuth, requirePermission("employee_roles", "create"), createEmployeeRoleValidation, validate, assignRoleToEmployee);

// Remove role from employee (by employee_id + role_id)
router.delete("/delete", requireAuth, requirePermission("employee_roles", "delete"), updateEmployeeRoleValidation, validate, removeRoleFromEmployee);

// Delete mapping by ID
router.delete("/delete/:id", requireAuth, requirePermission("employee_roles", "delete"), idParamValidation, validate, deleteEmployeeRoleById);

// Get roles of an employee
router.get("/get/employee/:employeeId", requireAuth, requirePermission("employee_roles", "read"), employeeIdParamValidation, validate, getRolesByEmployee);

// Get employees by role
router.get("/get/role/:roleId", requireAuth, requirePermission("employee_roles", "read"), roleIdParamValidation, validate, getEmployeesByRole);

module.exports = router;
