const { body, param } = require("express-validator");

// Validation for assigning a permission to a role
exports.assignPermissionValidation = [
  body("role_id")
    .notEmpty()
    .withMessage("Role ID is required")
    .isInt()
    .withMessage("Role ID must be an integer"),
  body("permission_id")
    .notEmpty()
    .withMessage("Permission ID is required")
    .isInt()
    .withMessage("Permission ID must be an integer"),
];

// Validation for removing a permission from a role
exports.removePermissionValidation = [
  body("role_id")
    .notEmpty()
    .withMessage("Role ID is required")
    .isInt()
    .withMessage("Role ID must be an integer"),
  body("permission_id")
    .notEmpty()
    .withMessage("Permission ID is required")
    .isInt()
    .withMessage("Permission ID must be an integer"),
];

// //  Validation for ID params (roleId, permissionId, mappingId)
// exports.idParamValidation = [
//   param("id").isInt().withMessage("ID must be an integer"),
// ];


//  Dynamic ID param validation
exports.idParamValidation = (paramName = "id") => [
  param(paramName)
    .isInt()
    .withMessage(`${paramName} must be an integer`),
];