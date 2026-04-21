const Coupon = require("../models/coupons.model.js");
const db = require("../config/db");

// Create a new coupon
const createCoupon = async (req, res) => {
    try {
        const jsonData = { ...req.body };

        // Check for duplicate code
        const coupon = await Coupon.getByCode(jsonData.code);
        if (coupon) {
            return res.status(400).json({ message: "Coupon code already exists" });
        }

        // Default status if not provided
        jsonData.status = jsonData.status || "ACTIVE";

        const result = await Coupon.create(jsonData);
        res.status(201).json({ message: "Coupon created successfully", couponId: result.id });
    } catch (err) {
        if (err && err.code === "ER_DUP_ENTRY") {
            return res.status(400).json({ message: "Coupon code already exists" });
        }
        res.status(500).json({ message: err.message });
    }
    // MAX 5 never-expire coupons rule
    if (jsonData.is_never_expire == 1) {
        const [rows] = await db.query(
            "SELECT COUNT(*) AS count FROM coupons WHERE is_never_expire = 1"
        );
        if (rows[0].count >= 5) {
            return res.status(400).json({
                message: "Only 5 never-expire coupons can be created.",
            });
        }
    }

};

// Check coupons and automatically mark inactive if expired or not yet started
const checkAndInactiveCoupons = async () => {
    try {
        const [coupons] = await db.query(`
            SELECT id, code, start_date, end_date, status
            FROM coupons
            WHERE is_deleted = 0
        `);

        const today = new Date();
        let updatedCount = 0;

        for (const coupon of coupons) {
            const startDate = coupon.start_date ? new Date(coupon.start_date) : null;
            const endDate = coupon.end_date ? new Date(coupon.end_date) : null;
            let newStatus = coupon.status;

            // Expired or not yet active coupons → INACTIVE
            if ((endDate && endDate < today) || (startDate && startDate > today)) {
                if (coupon.status === "ACTIVE") {
                    newStatus = "INACTIVE";
                }
            }

            if (newStatus !== coupon.status) {
                await db.query(
                    `UPDATE coupons SET status = ?, updated_at = NOW() WHERE id = ?`,
                    [newStatus, coupon.id]
                );
                updatedCount++;
            }
            // ⭐ Skip expiry check for never-expire coupons
            if (coupon.is_never_expire === 1) {
                continue;
            }

        }

        return { message: `${updatedCount} coupon(s) updated` };
    } catch (err) {
        console.error("Error checking coupon statuses:", err.message);
        throw err;
    }
};

// Get all coupons
const getAllCoupons = async (req, res) => {
    await checkAndInactiveCoupons();
    try {
        const limit = req.query.limit ? parseInt(req.query.limit) : null;
        const offset = req.query.offset ? parseInt(req.query.offset) : null;

        const rows = await Coupon.getAll(limit, offset);
        if (!rows.length) {
            return res.status(404).json({ message: "No coupons found" });
        }
        res.json(rows);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// Get coupon by code
const getCouponByCode = async (req, res) => {
    await checkAndInactiveCoupons();
    try {
        const code = req.params.code;
        const row = await Coupon.getByCode(code);
        if (!row) {
            return res.status(404).json({ message: "Coupon not found" });
        }
        res.json(row);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// Update coupon
const updateCoupon = async (req, res) => {
    await checkAndInactiveCoupons();
    try {
        const id = req.params.id;
        const jsonData = req.body;

        // ⭐ Prevent more than 5 never-expire coupons (Check BEFORE update)
        if (jsonData.is_never_expire == 1) {
            const [rows] = await db.query(
                "SELECT COUNT(*) AS count FROM coupons WHERE is_never_expire = 1 AND id != ?",
                [id]
            );

            if (rows[0].count >= 5) {
                return res.status(400).json({
                    message: "Only 5 never-expire coupons are allowed.",
                });
            }
        }

        const result = await Coupon.updateById(id, jsonData);
        if (!result || !result.id) {
            return res.status(404).json({ message: "Coupon not found" });
        }

        res.json({ message: "Coupon updated successfully" });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }

};

// Soft delete coupon
const deleteCoupon = async (req, res) => {
    await checkAndInactiveCoupons();
    try {
        const id = req.params.id;

        const result = await Coupon.delete(id);
        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "Coupon not found" });
        }

        res.json({ message: "Coupon deleted successfully" });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};
const updateCouponStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body; // expect "ACTIVE" or "INACTIVE"

        if (!["ACTIVE", "INACTIVE"].includes(status)) {
            return res.status(400).json({ message: "Status must be either 'ACTIVE' or 'INACTIVE'" });
        }

        // Validate if permissible to set to ACTIVE
        if (status === "ACTIVE") {
            const coupon = await Coupon.getById(id);
            if (!coupon) {
                return res.status(404).json({ message: "Coupon not found" });
            }

            if (!coupon.is_never_expire) {
                const today = new Date();
                const startDate = coupon.start_date ? new Date(coupon.start_date) : null;
                const endDate = coupon.end_date ? new Date(coupon.end_date) : null;

                if (endDate && endDate < today) {
                    return res.status(400).json({ message: "Cannot activate coupon: Expiration date has passed." });
                }
                if (startDate && startDate > today) {
                    return res.status(400).json({ message: "Cannot activate coupon: Start date is in the future." });
                }
            }
        }

        const affectedRows = await Coupon.changeStatus(id, status);
        if (affectedRows === 0) {
            return res.status(404).json({ message: "Coupon not found" });
        }

        res.status(200).json({
            message: `Coupon ${status.toLowerCase()} successfully`,
        });
    } catch (err) {
        console.error("Error updating coupon status:", err.message);
        res.status(500).json({ message: err.message });
    }
};


module.exports = {
    createCoupon,
    getAllCoupons,
    getCouponByCode,
    updateCoupon,
    deleteCoupon,
    updateCouponStatus
};
