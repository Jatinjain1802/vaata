// controllers/inventory.controller.js
const Inventory = require("../models/inventory.model.js");
const Product = require("../models/product.model.js");
const { createProductHistory } = require("./product_history.controller.js");

const createInventory = async (req, res, id) => {
    try {
        const jsonData = await Product.getById(id);
        console.log(jsonData);


        if (!jsonData.product_code || jsonData.stock_quantity === undefined) {
            return res.status(400).json({ message: "product_code and stock_quantity are required" });
        }

        const stock_qty_adj = 0;

        const { notes, reference } = req.body

        // If reference or notes not provided → set null
        const safeReference = reference ? reference : null;
        const safeNotes = notes ? notes : null;

        // Get current stock
        const stock_before = 0;


        // Calculate stock_after
        const stock_after = jsonData.stock_quantity

        // // Prevent negative stock
        if (stock_after < 0) {
            return res.status(400).json({
                message: `Insufficient stock for product ${jsonData.product_code}. Current stock: ${stock_before}`,
            });
        }

        // Determine transaction_type automatically
        const transaction_type = stock_qty_adj >= 0 ? "IN" : "OUT";
        
        // Insert record
        const insertId = await Inventory.create({
            product_code: jsonData.product_code,
            transaction_type,
            stock_qty_adj,
            stock_before,
            stock_after,
            reference: safeReference,
            notes: safeNotes,
        });
        return;
    } catch (err) {
        console.error("Error creating inventory record:", err.message);
        res.status(500).json({ message: err.message });
    }
}

const createInventoryByUpdateStock = async (req, res, next) => {
    try {
        const { stock_quantity, reference, notes } = req.body;
        const product_code = req.params.code;

        if (!product_code || stock_quantity === undefined) {
            return res
                .status(400)
                .json({ message: "product_code and stock_quantity are required" });
        }

        const stock_qty_adj = stock_quantity;

        // If reference or notes not provided → set null
        const safeReference = reference ? reference : null;
        const safeNotes = notes ? notes : null;

        // Get current stock
        // const stock_before = await Inventory.getCurrentStock(product_code);
        const productData = await Product.getByCode(product_code);
        const stock_before = productData[0].stock_quantity;

        // Calculate stock_after
        const stock_after = stock_before + parseInt(stock_qty_adj);

        // Prevent negative stock
        if (stock_after < 0) {
            return res.status(400).json({
                message: `Insufficient stock for product ${product_code}. Current stock: ${stock_before}`,
            });
        }

        // Determine transaction_type automatically
        const transaction_type = stock_qty_adj >= 0 ? "IN" : "OUT";

        const dataForUpdate = {
            transaction_type,
            stock_qty_adj,
            stock_before,
            stock_after,
            reference: safeReference,
            notes: safeNotes,
        }

        // Insert record into inventory
        const insertId = await Inventory.updateInventory(product_code,dataForUpdate);

        // Fetch product details for history log
        const product = await Product.getByCode(product_code);

        // Call Product History log
        await createProductHistory(
            {
                body: {
                    reference: safeReference,
                    notes: safeNotes,
                    stock_qty_adj,
                    stock_before,
                    stock_after,
                    transaction_type,
                },
            },
            null,
            product[0],
            "STOCK_UPDATE",
        );

        const updateStockInProduct = await Product.updateByCode(product_code, { "stock_quantity": stock_after })

        next();
    } catch (err) {
        console.error("Error creating inventory record:", err.message);
        res.status(500).json({ message: err.message });
    }
};

const getAllInventory = async (req, res) => {
    try {

        const limit = req.query.limit ? parseInt(req.query.limit) : null;
        const offset = req.query.offset ? parseInt(req.query.offset) : null;

        const logs = await Inventory.getAll(limit, offset);
        res.status(200).json(logs);
    } catch (err) {
        console.error("Error fetching inventory logs:", err.message);
        res.status(500).json({ message: err.message });
    }
}

// Get logs for a specific product
const getInventoryByProductCode = async (req, res) => {
    try {
        const { code } = req.params;
        const logs = await Inventory.getByProductCode(code);
        res.status(200).json(logs);
    } catch (err) {
        console.error("Error fetching inventory by code:", err.message);
        res.status(500).json({ message: err.message });
    }
}

// Get current stock for a product
const getInventoryCurrentStock = async (req, res) => {
    try {
        const { product_code } = req.params;
        const stock = await Inventory.getCurrentStock(product_code);
        res.status(200).json({ product_code, current_stock: stock });
    } catch (err) {
        console.error("Error fetching current stock:", err.message);
        res.status(500).json({ message: err.message });
    }
}
// Update inventory record (only notes/reference allowed)
const updateInventory = async (req, res) => {
    try {
        const { id } = req.params;
        const { reference, notes } = req.body;

        if (!reference && !notes) {
            return res.status(400).json({ message: "At least one field (reference or notes) required" });
        }

        const affected = await Inventory.update(id, { reference, notes });
        if (affected === 0) {
            return res.status(404).json({ message: "Inventory record not found" });
        }

        res.status(200).json({ message: "Inventory updated successfully" });
    } catch (err) {
        console.error("Error updating inventory:", err.message);
        res.status(500).json({ message: err.message });
    }
};

// Soft Delete inventory record
const deleteInventory = async (req, res) => {
    try {
        const { id } = req.params;

        const affected = await Inventory.softDelete(id);
        if (affected === 0) {
            return res.status(404).json({ message: "Inventory record not found" });
        }

        res.status(200).json({ message: "Inventory hidden (soft deleted)" });
    } catch (err) {
        console.error("Error deleting inventory:", err.message);
        res.status(500).json({ message: err.message });
    }
};

module.exports = {
    createInventory,
    createInventoryByUpdateStock,
    getAllInventory,
    getInventoryByProductCode,
    getInventoryCurrentStock,
    updateInventory,
    deleteInventory,
};