const express = require("express");
const router = express.Router();

const {
  createInventoryByUpdateQty,
  getAllInventory,
  getInventoryByCollateralId,
  updateInventory,
  deleteInventory,
  createDirectInventory
} = require("../controllers/collaterals_inventory.controller.js");
const { requireAuth, requirePermission } = require("../middlewares/authentication.middleware.js");

// Create new inventory log when updating quantity
router.post("/create-by-qty/:id", requireAuth, requirePermission("collaterals_inventory", "create"), createInventoryByUpdateQty);

// Get all inventory logs
router.get("/get", requireAuth, requirePermission("collaterals_inventory", "read"), getAllInventory);

// Get logs for specific collateral
router.get("/get/:id", requireAuth, requirePermission("collaterals_inventory", "read"), getInventoryByCollateralId);

router.post("/direct/:id", requireAuth, requirePermission("collaterals_inventory", "create"), createDirectInventory);

// Update reference/notes
router.put("/update/:id", requireAuth, requirePermission("collaterals_inventory", "update"), updateInventory);

// Soft delete
router.delete("/delete/:id", requireAuth, requirePermission("collaterals_inventory", "delete"), deleteInventory);

module.exports = router;
