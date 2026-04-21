const MarketingCollateral = require("../models/marketingcollaterals.model.js");

// Get All
exports.getAllCollaterals = async (req, res) => {
    try {
        const rows = await MarketingCollateral.getAll();
        res.json(rows);
    } catch (err) {
        console.error("Error fetching collaterals:", err);
        res.status(500).json({ error: "Internal Server Error" });
    }
};

// Get by ID
exports.getCollateralById = async (req, res) => {
    try {
        const id = req.params.id;
        const data = await MarketingCollateral.getById(id);
        if (!data) return res.status(404).json({ error: "Not found" });
        res.json(data);
    } catch (err) {
        res.status(500).json({ error: "Internal Server Error" });
    }
};

// Create
exports.createCollateral = async (req, res) => {
    try {
        const data = req.body;
        // const filePath = req.file ? req.file.path.replace(/\\/g, "/") : null;
        const filePath = req.files && req.files.MarketingCollateral
            ? req.files.MarketingCollateral[0].path.replace(/\\/g, "/") : null;

        const result = await MarketingCollateral.create(data, filePath);
        res.status(201).json({
            message: "Collateral created successfully",
            id: result.insertId,
            collateral_id: result.collateral_id,
            img: filePath,
        });
    } catch (err) {
        console.error("Error creating collateral:", err);
        res.status(500).json({ error: "Failed to create collateral" });
    }
};

// UPDATE
exports.updateCollateralById = async (req, res) => {
    try {
        const id = req.params.id;
        const data = req.body;
        // const filePath = req.file ? req.file.path.replace(/\\/g, "/") : null;
        const filePath =
            req.files && req.files.MarketingCollateral
                ? req.files.MarketingCollateral[0].path.replace(/\\/g, "/")
                : null;

        await MarketingCollateral.updateById(id, data, filePath);
        res.json({ message: "Collateral updated" });
    } catch (err) {
        console.error("Error updating collateral:", err);
        res.status(500).json({ error: "Failed to update collateral" });
    }
};

// Soft Delete
exports.softDeleteCollateral = async (req, res) => {
    try {
        const id = req.params.id;
        await MarketingCollateral.softDelete(id);
        res.json({ message: "Collateral deleted (soft)" });
    } catch (err) {
        res.status(500).json({ error: "Failed to delete collateral" });
    }
};

// Hard Delete
exports.deleteCollateral = async (req, res) => {
    try {
        const id = req.params.id;
        await MarketingCollateral.delete(id);
        res.json({ message: "Collateral permanently deleted" });
    } catch (err) {
        res.status(500).json({ error: "Failed to delete collateral" });
    }
};

// Toggle Status
exports.toggleCollateralStatus = async (req, res) => {
    try {
        const id = req.params.id;
        const { status } = req.body;
        await MarketingCollateral.toggleStatus(id, status);
        res.json({ message: `Status updated to ${status}` });
    } catch (err) {
        console.error("Error updating status:", err);
        res.status(500).json({ error: "Failed to update status" });
    }
};
