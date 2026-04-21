const CollateralInventory = require("../models/collaterals_inventory.model.js");
const MarketingCollateral = require("../models/marketingcollaterals.model.js");

const createInventoryByUpdateQty = async (req, res, next) => {
  try {
    const { quantity, reference, notes } = req.body;
    const collateral_id = req.params.id;

    if (!collateral_id || quantity === undefined) {
      return res.status(400).json({ message: "collateral_id and quantity are required" });
    }

    const qty_adj = quantity;
    const safeReference = reference || null;
    const safeNotes = notes || null;

    // Get current stock
    const currentData = await MarketingCollateral.getByCode(collateral_id);
    if (!currentData) {
      return res.status(404).json({ message: "Collateral not found" });
    }

    const qty_before = currentData.quantity;
    const qty_after = qty_before + parseInt(qty_adj);

    // Prevent negative quantity
    if (qty_after < 0) {
      return res.status(400).json({
        message: `Insufficient quantity for collateral ${collateral_id}. Current: ${qty_before}`,
      });
    }

    const transaction_type = qty_adj >= 0 ? "IN" : "OUT";

    // Insert inventory record
    await CollateralInventory.create({
      collateral_id,
      transaction_type,
      qty_adj,
      qty_before,
      qty_after,
      reference: safeReference,
      notes: safeNotes,
    });

    // Update main table
    await MarketingCollateral.updateByCode(collateral_id, { quantity: qty_after });

    res.status(201).json({ message: "Collateral inventory updated successfully" });
  } catch (err) {
    console.error("Error creating collateral inventory:", err.message);
    res.status(500).json({ message: err.message });
  }
};

const getAllInventory = async (req, res) => {
  try {
    const limit = req.query.limit ? parseInt(req.query.limit) : null;
    const offset = req.query.offset ? parseInt(req.query.offset) : null;
    const logs = await CollateralInventory.getAll(limit, offset);
    res.status(200).json(logs);
  } catch (err) {
    console.error("Error fetching inventory logs:", err.message);
    res.status(500).json({ message: err.message });
  }
};

const getInventoryByCollateralId = async (req, res) => {
  try {
    const { id } = req.params;
    const logs = await CollateralInventory.getByCollateralId(id);
    res.status(200).json(logs);
  } catch (err) {
    console.error("Error fetching logs:", err.message);
    res.status(500).json({ message: err.message });
  }
};

const updateInventory = async (req, res) => {
  try {
    const { id } = req.params;
    const { reference, notes } = req.body;

    if (!reference && !notes) {
      return res.status(400).json({ message: "At least one field required" });
    }

    const affected = await CollateralInventory.update(id, { reference, notes });
    if (affected === 0) {
      return res.status(404).json({ message: "Record not found" });
    }

    res.status(200).json({ message: "Inventory updated successfully" });
  } catch (err) {
    console.error("Error updating inventory:", err.message);
    res.status(500).json({ message: err.message });
  }
};
const createDirectInventory = async (req, res) => {
  try {
    const { qty, reference, notes, type } = req.body;
    const collateral_id = req.params.id;

    if (!qty || !type) {
      return res.status(400).json({ message: "qty and type are required" });
    }

    // Convert qty based on IN / OUT
    const qty_adj = type === "OUT" ? -Math.abs(qty) : Math.abs(qty);

    // Current stock
    const currentData = await MarketingCollateral.getByCode(collateral_id);
    if (!currentData) {
      return res.status(404).json({ message: "Collateral not found" });
    }

    const qty_before = currentData.quantity;
    const qty_after = qty_before + qty_adj;

    if (qty_after < 0) {
      return res.status(400).json({
        message: "Not enough stock!",
      });
    }

    await CollateralInventory.create({
      collateral_id,
      transaction_type: type,
      qty_adj,
      qty_before,
      qty_after,
      reference: reference || null,
      notes: notes || null,
    });

    await MarketingCollateral.updateByCode(collateral_id, { quantity: qty_after });

    res.status(200).json({ message: "Stock updated successfully" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const deleteInventory = async (req, res) => {
  try {
    const { id } = req.params;
    const affected = await CollateralInventory.softDelete(id);
    if (affected === 0) {
      return res.status(404).json({ message: "Record not found" });
    }
    res.status(200).json({ message: "Inventory soft deleted" });
  } catch (err) {
    console.error("Error deleting inventory:", err.message);
    res.status(500).json({ message: err.message });
  }
};

module.exports = {
  createInventoryByUpdateQty,
  getAllInventory,
  getInventoryByCollateralId,
  updateInventory,
  deleteInventory,
  createDirectInventory
};
