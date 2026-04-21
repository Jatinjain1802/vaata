const express = require("express");
const router = express.Router();
const salesPerformanceController = require("../controllers/salesPerformance.controller");
const { requireAuth } = require("../middlewares/authentication.middleware");

// GET /api/sales-performance/get?agentId=...&timeframe=...
router.get("/get", requireAuth, salesPerformanceController.getSalesPerformance);

module.exports = router;
