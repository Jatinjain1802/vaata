// /controllers/brandNewCustomer.controller.js
const db = require("../config/db.js");

/**
 * Get all brand new customers
 * Endpoint: GET /api/brand-new-customers/get
 */
const getAllBrandNewCustomers = async (req, res) => {
    try {
        const [rows] = await db.query(`SELECT * FROM brand_new_customers ORDER BY id DESC`);
        res.json({
            success: true,
            data: rows || []
        });
    } catch (error) {
        console.error("Error fetching brand new customers:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch brand new customers",
            error: error.message
        });
    }
};

module.exports = {
    getAllBrandNewCustomers
};
