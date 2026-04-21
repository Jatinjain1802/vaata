// activity_logs.routes.js
const express = require("express");
const router = express.Router();
const {
  createActivityLog,
  getMyActivityLogs,
  getEmployeeActivityLogs
} = require("../controllers/activity_logs.controller");
const { requireAuth } = require("../middlewares/authentication.middleware");

// All routes require authentication
router.use(requireAuth);

// Create a new activity log
router.post("/create", createActivityLog);

// Get current user's activity logs
router.get("/my", getMyActivityLogs);

// Get activity logs for a specific employee (for admin/manager)
router.get("/employee/:employee_id", getEmployeeActivityLogs);

module.exports = router;

