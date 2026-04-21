//route
const express = require("express");
const router = express.Router();

const {
  createRequest,
  getRequests,
  getStats,
  updateRequestStatus,
  deleteRequest
} = require("../controllers/collateral_inventory_requests.controller.js");

const { requireAuth, requirePermission } = require("../middlewares/authentication.middleware.js");

router.post("/create", requireAuth, requirePermission("collateral_inventory_requests", "create"), createRequest);
router.get("/get", requireAuth, requirePermission("collateral_inventory_requests", "read"), getRequests);
router.get("/stats/summary", requireAuth, requirePermission("collateral_inventory_requests", "read"), getStats);
router.put("/status/:id", requireAuth, requirePermission("collateral_inventory_requests", "update"), updateRequestStatus);
router.delete("/delete/:id", requireAuth, requirePermission("collateral_inventory_requests", "delete"), deleteRequest);

module.exports = router;
