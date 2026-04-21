// controllers/productHistory.controller.js
const ProductHistory = require("../models/product_history.model.js"); // actually productHistory model
const Product = require("../models/product.model.js"); // your main Product model

// ✅ Create product history log (used inside createInventory / updateInventory)
const createProductHistory = async (req, res, product, action) => {
  try {

    if (!product) {
      const { code } = req.params;
      product = await Product.getByCode(code);
    }

    if (!product) {
      return res
        ? res.status(400).json({ message: "Product not found for history log" })
        : null;
    }

    // 🔹 Extract reference & notes from request
    const { reference, notes } = req.body;

    // 🔹 stock details come from inventory calculation
    const {
      stock_qty_adj = 0,
      stock_before = 0,
      stock_after = product.stock_quantity,
      transaction_type = stock_qty_adj >= 0 ? "IN" : "OUT",
    } = req.body;

    // 🔹 Insert product history record
    console.log(product);
    const insertId = await ProductHistory.create({
      product_code: product.product_code,
      product_name: product.product_name,
      brand_name: product.brand_name || null,
      stock_quantity: product.stock_quantity,
      transaction_type,
      stock_qty_adj,
      stock_before,
      stock_after,
      reference: reference || null,
      notes: notes || null,
      action: action || "UPDATED", // CREATED / UPDATED / DELETED / STOCK_IN / STOCK_OUT
    });

    return insertId;
  } catch (err) {
    console.error("Error creating product history:", err.message);
    if (res) res.status(500).json({ message: err.message });
  } 
}; 

// ✅ Get all history logs
const getAllProductHistory = async (req, res) => {
  try {
    const limit = req.query.limit ? parseInt(req.query.limit) : null;
    const offset = req.query.offset ? parseInt(req.query.offset) : null;

    const logs = await ProductHistory.getAll(limit, offset);
    res.status(200).json(logs);
  } catch (err) {
    console.error("Error fetching product history:", err.message);
    res.status(500).json({ message: err.message });
  }
};

// ✅ Get history for a specific product
const getProductHistoryByCode = async (req, res) => {
  try {
    const { code } = req.params;
    const logs = await ProductHistory.getByProductCode(code);
    res.status(200).json(logs);
  } catch (err) {
    console.error("Error fetching product history by code:", err.message);
    res.status(500).json({ message: err.message });
  }
};

module.exports = {
  createProductHistory,
  getAllProductHistory,
  getProductHistoryByCode,
};
