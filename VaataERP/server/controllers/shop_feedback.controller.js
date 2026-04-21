const ShopFeedback = require("../models/shop_feedback.model");

// Create new feedback
const createFeedback = async (req, res) => {
    try {
        const {
            employee_id,
            shop_id,
            shop_name,
            visit_id,
            shopRatings,
            areaRatings,
            comments
        } = req.body;

        if (!employee_id || !shop_id) {
            return res.status(400).json({ message: "Missing required fields (employee_id, shop_id)" });
        }

        // Default values if not present
        const purchase_frequency_score = shopRatings?.purchaseFrequencyScore || 0;
        const marketing_upkeep_score = shopRatings?.marketingUpkeepScore || 0;
        const sales_effort_score = shopRatings?.salesEffortScore || 0;
        const quantity_sold = shopRatings?.quantitySold || null;

        const conversion_rate_score = areaRatings?.conversionRateScore || 0;
        const ordering_frequency_score = areaRatings?.orderingFrequencyScore || 0;
        const repeat_order_score = areaRatings?.repeatOrderScore || 0;
        const price_sensitivity_score = areaRatings?.priceSensitivityScore || 0;

        const result = await ShopFeedback.create({
            employee_id,
            shop_id,
            shop_name,
            visit_id: visit_id || null,
            purchase_frequency_score,
            marketing_upkeep_score,
            sales_effort_score,
            quantity_sold,
            conversion_rate_score,
            ordering_frequency_score,
            repeat_order_score,
            price_sensitivity_score,
            comments
        });

        res.status(201).json({ success: true, id: result, message: "Feedback submitted successfully" });
    } catch (err) {
        console.error("Error creating shop feedback:", err);
        res.status(500).json({ message: err.message });
    }
};

// Get all feedback
const getAllFeedback = async (req, res) => {
    try {
        const data = await ShopFeedback.getAll();
        res.status(200).json(data);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// Get feedback by shop ID
const getFeedbackByShop = async (req, res) => {
    try {
        const { shopId } = req.params;
        const data = await ShopFeedback.getByShopId(shopId);
        res.status(200).json(data);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// Get feedback by visit ID
const getFeedbackByVisit = async (req, res) => {
    try {
        const { visitId } = req.params;
        const data = await ShopFeedback.getByVisitId(visitId);
        if (!data) {
            return res.status(404).json({ message: "No feedback found for this visit" });
        }
        res.status(200).json({ success: true, data });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

module.exports = {
    createFeedback,
    getAllFeedback,
    getFeedbackByShop,
    getFeedbackByVisit
};
