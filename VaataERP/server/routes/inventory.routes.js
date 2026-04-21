//inventory.route.js
const express = require("express");
const router = express.Router();

const {
  createInventory,
  createInventoryByUpdateStock,
  getAllInventory,
  getInventoryByProductCode,
  updateInventory,
  deleteInventory,
} = require("../controllers/inventory.controller.js");

const {
  requireAuth,
  isSuperAdmin,
  requirePermission,
} = require("../middlewares/authentication.middleware.js");


// Create new inventory log (generic)
router.post("/create/:id", requireAuth, requirePermission("inventory", "create"), createInventory);

// Create inventory log when updating stock
router.post("/create-by-stock/:code", requireAuth, requirePermission("inventory", "create"), createInventoryByUpdateStock, (req, res) => {
  res.status(201).json({ message: "Inventory log created successfully" });
});

// Get all inventory logs
router.get("/get", requireAuth, requirePermission("inventory", "read"), getAllInventory);

// Get inventory logs for a specific product
router.get("/get/:code", requireAuth, requirePermission("inventory", "read"), getInventoryByProductCode);

// Update inventory record
router.put("/update/:id", requireAuth, requirePermission("inventory", "update"), updateInventory);

// Delete inventory record
router.delete("/delete/:id", requireAuth, requirePermission("inventory", "delete"), deleteInventory);

module.exports = router;
