// role_module_permissions.routes.js
const express = require("express");
const router = express.Router();

const {
  upsertRoleModulePermission,
  getRoleModulePermissions,
  deleteRoleModulePermission,
} = require("../controllers/role_module_permissions.controller.js");

const validate = require("../middlewares/validation.middleware.js");
const { upsertValidation, idParamValidation } = require("../validations/role_module_permissions.validation.js");

const { requireAuth, isSuperAdmin, requirePermission } = require("../middlewares/authentication.middleware.js");

router.get(
  "/role/:roleId",
  idParamValidation("roleId"),
  validate,
  requireAuth,
  requirePermission("roles", "read"),
  getRoleModulePermissions
);

router.post(
  "/upsert",
  upsertValidation,
  validate,
  requireAuth,
  requirePermission("roles", "update"),
  upsertRoleModulePermission
);

router.delete(
  "/:id",
  idParamValidation("id"),
  validate,
  requireAuth,
  requirePermission("roles", "update"),
  deleteRoleModulePermission
);

module.exports = router;