
//inventory.route.js
const express = require("express");
const router = express.Router();

const {
  getAllProductHistory,
  getProductHistoryByCode,
} = require("../controllers/product_history.controller.js");

const {
  requireAuth,
  isSuperAdmin,
  requirePermission,
} = require("../middlewares/authentication.middleware.js");



// Get all inventory logs
router.get("/get", requireAuth, requirePermission("product_history", "read"), getAllProductHistory);

// Get ProductHistory logs for a specific product
router.get("/get/:code", requireAuth, requirePermission("product_history", "read"), getProductHistoryByCode);

module.exports = router;
