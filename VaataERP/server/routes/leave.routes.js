// /routes/leaveRequest.routes.js
const express = require("express");
const router = express.Router();

const {
  getAllLeaves,
  getLeaveById,
  getLeavesByEmployee,
  getLeavesByStatus,
  createLeave,
  updateLeave,
  deleteLeave,
  changeLeaveStatus,
} = require("../controllers/leave.controller.js");

const validate = require("../middlewares/validation.middleware.js");
const {
  createLeaveValidation,
  updateLeaveValidation,
  idParamValidation,
} = require("../validations/leave.validation.js");

const {
  requireAuth,
  isSuperAdmin,
  requirePermission,
} = require("../middlewares/authentication.middleware.js");

// ✅ Get all leave requests (with optional pagination: ?limit= &offset=)
router.get("/get", requireAuth, requirePermission("leave", "read"), getAllLeaves);

// ✅ Get leave request by ID
router.get("/get/:id", requireAuth, requirePermission("leave", "read"), idParamValidation, validate, getLeaveById);

// ✅ Get all leaves by employee ID
router.get("/employee/:employeeId", requireAuth, requirePermission("leave", "read"), getLeavesByEmployee); //1

// ✅ Get all leaves by status
router.get("/status/:status", requireAuth, requirePermission("leave", "read"), getLeavesByStatus);


// ✅ Create a new leave request
router.post(
  "/create",
  createLeaveValidation,
  // validate,
  requireAuth,
  requirePermission("leave", "create"),
  createLeave
);

// ✅ Update leave request by ID
router.put(
  "/update/:id",
  updateLeaveValidation,
  validate,
  requireAuth,
  requirePermission("leave", "update"),
  updateLeave
);

// ✅ Delete leave request by ID
router.delete(
  "/delete/:id",
  idParamValidation,
  validate,
  requireAuth,
  requirePermission("leave", "delete"),
  isSuperAdmin,
  deleteLeave
);

// ✅ Approve / Reject leave request
router.put(
  "/:id/status",
  idParamValidation,
  validate,
  requireAuth,
  requirePermission("leave", "update"),
  isSuperAdmin,
  changeLeaveStatus
);

module.exports = router;
