//role_permission.routes.js
const express = require("express");
const router = express.Router();

const {
  getAllRolePermissions,
  assignPermission,
  removePermission,
  getPermissionsByRole,
  getRolesByPermission,
  checkRolePermission,
  bulkAssignPermissions,
} = require("../controllers/role_permissions.controller.js");

const validate = require("../middlewares/validation.middleware.js");
const {
  assignPermissionValidation,
  removePermissionValidation,
  idParamValidation,
} = require("../validations/role_permissions.validation.js");

const { requireAuth, isSuperAdmin, requirePermission } = require("../middlewares/authentication.middleware.js");

// Get all role-permission mappings
router.get("/", requireAuth, requirePermission("roles", "read"), getAllRolePermissions);

// Get permissions by role
router.get(
  "/role/:roleId",
  idParamValidation("roleId"),
  validate,
  requireAuth,
  requirePermission("roles", "read"),
  getPermissionsByRole
);

// Get roles by permission
router.get(
  "/permission/:permissionId",
  idParamValidation("permissionId"),
  validate,
  requireAuth,
  requirePermission("roles", "read"),
  getRolesByPermission
);

// Assign a permission to a role
router.post(
  "/assign",
  assignPermissionValidation,
  validate,
  requireAuth,
  requirePermission("roles", "update"),
  assignPermission
);

// Remove a permission from a role
router.delete(
  "/remove",
  removePermissionValidation,
  validate,
  requireAuth,
  requirePermission("roles", "update"),
  removePermission
);

// Check if a role has a specific permission
router.post(
  "/check",
  assignPermissionValidation,
  validate,
  requireAuth,
  requirePermission("roles", "read"),
  checkRolePermission
);

// Bulk assign permissions to a role
router.post(
  "/bulk-assign",
  validate,
  requireAuth,
  requirePermission("roles", "update"),
  bulkAssignPermissions
);

module.exports = router;
