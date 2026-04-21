//roles.routes.js
const express = require("express");
const router = express.Router();

const { getAllRoles, getRoleById, updateRole, deleteRole, createRole } = require("../controllers/roles.controller.js");
const validate = require("../middlewares/validation.middleware.js");
const {
  createRoleValidation,
  updateRoleValidation,
  idParamValidation,
} = require("../validations/roles.validation.js");

const { requireAuth, isSuperAdmin, requirePermission } = require("../middlewares/authentication.middleware.js");

//Get All roles
router.get("/",
  requireAuth,
  requirePermission("roles", "read"),
  getAllRoles);

//Get signle Role by id
router.get("/:id",
  idParamValidation,
  validate,
  requireAuth,
  requirePermission("roles", "read"),
  getRoleById);

//Create role
router.post("/create",
  createRoleValidation,
  validate,
  requireAuth,
  requirePermission("roles", "create"),
  createRole);

//update role by id
router.put("/:id",
  updateRoleValidation,
  validate,
  requireAuth,
  requirePermission("roles", "update"),
  updateRole);

//Delte role by id
router.delete("/:id",
  idParamValidation,
  validate,
  requireAuth,
  requirePermission("roles", "delete"),
  deleteRole);

module.exports = router;
