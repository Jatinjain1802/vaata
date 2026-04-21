// /routes/dashboard.routes.js
// Separate route file for dashboard endpoints - does NOT affect existing routes
const express = require("express");
const router = express.Router();

const {
    getEmployeeReportStats,
    getEmployeeDetailedPerformance,
    getAgentPerformance,
    getProductPerformanceByEmployee
} = require("../controllers/dashboard.controller.js");
const { requireAuth } = require("../middlewares/authentication.middleware.js");

// GET /api/dashboard/employee-report-stats
// Protected route - requires authentication
router.get("/employee-report-stats", requireAuth, getEmployeeReportStats);

// GET /api/dashboard/employee-performance/:employeeId
// Get detailed performance stats for a specific employee
router.get("/employee-performance/:employeeId", requireAuth, getEmployeeDetailedPerformance);

// GET /api/dashboard/agent-performance
// Get performance metrics for all Sales & Delivery agents
router.get("/agent-performance", requireAuth, getAgentPerformance);

// GET /api/dashboard/product-performance-by-employee
// Get product sales/delivery stats grouped by employee
router.get("/product-performance-by-employee", requireAuth, getProductPerformanceByEmployee);

module.exports = router;

