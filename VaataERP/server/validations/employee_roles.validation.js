const { body, param } = require("express-validator");

// Create validation (assign role to employee)
exports.createEmployeeRoleValidation = [
  body("employee_id")
    .notEmpty().withMessage("Employee ID is required"),
  body("role_id")
    .notEmpty().withMessage("Role ID is required")
    .isInt().withMessage("Role ID must be an integer"),
];

// Update validation (remove by employee_id + role_id)
exports.updateEmployeeRoleValidation = [
  body("employee_id")
    .notEmpty().withMessage("Employee ID is required"),
  body("role_id")
    .notEmpty().withMessage("Role ID is required")
    .isInt().withMessage("Role ID must be an integer"),
];

// ID param validation (for /:id routes)
exports.idParamValidation = [
  param("id").isInt().withMessage("ID must be an integer"),
];

// Employee ID param validation (for /employee/:employeeId)
exports.employeeIdParamValidation = [
  param("employeeId").isInt().withMessage("Employee ID must be an integer"),
];

// Role ID param validation (for /role/:roleId)
exports.roleIdParamValidation = [
  param("roleId").isInt().withMessage("Role ID must be an integer"),
];
