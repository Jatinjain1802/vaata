//permission.routes.js
const express = require("express");
const router = express.Router();

const {
  getAllPermissions,
  getPermissionById,
  createPermission,
  updatePermission,
  deletePermission,
  getPermissionsByModule,
  getModules,
} = require("../controllers/permissions.controller.js");

const validate = require("../middlewares/validation.middleware.js");
const {
  createPermissionValidation,
  updatePermissionValidation,
  idParamValidation,
  moduleParamValidation,
} = require("../validations/permissions.validation.js");

const { requireAuth, isSuperAdmin } = require("../middlewares/authentication.middleware.js");
const { requirePermission } = require("../middlewares/authentication.middleware.js");

// Get all permissions
router.get("/get",
  requireAuth,
  requirePermission("permissions", "read"),
  getAllPermissions);

// Get a single permission by ID
router.get("/get/:id",
  idParamValidation,
  validate,
  requireAuth,
  requirePermission("permissions", "read"),
  getPermissionById);

// Create permission
router.post("/create",
  createPermissionValidation,
  validate,
  requireAuth,
  requirePermission("permissions", "create"),
  createPermission);

// Update permission by ID
router.put("/update/:id",
  updatePermissionValidation,
  validate,
  requireAuth,
  requirePermission("permissions", "update"),
  updatePermission);

// Delete permission by ID
router.delete("/delete/:id",
  idParamValidation,
  validate,
  requireAuth,
  requirePermission("permissions", "delete"),
  deletePermission);

// Get permissions by module
router.get("/get/module/:module",
  moduleParamValidation,
  validate,
  requireAuth,
  requirePermission("permissions", "read"),
  getPermissionsByModule);

// Get all distinct modules
router.get("/get/modules/list",
  requireAuth,
  requirePermission("permissions", "read"),
  getModules);

module.exports = router;
