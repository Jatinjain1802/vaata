const DemoProductHandover = require("../models/demo_product_handover.model");

// Create a new handover
exports.createHandover = async (req, res) => {
    try {
        const {
            shop_name,
            owner_name,
            mobile_no,
            address,
            products,
            notes,
            handover_date
        } = req.body;

        const employee_id = req.user.id;

        // Validation
        if (!shop_name || !owner_name || !mobile_no || !address || !products || !handover_date) {
            return res.status(400).json({
                success: false,
                message: "All required fields must be provided",
            });
        }

        if (!Array.isArray(products) || products.length === 0) {
            return res.status(400).json({
                success: false,
                message: "At least one product must be added",
            });
        }

        // Calculate total quantity
        const total_quantity = products.reduce((sum, product) => sum + parseInt(product.quantity || 0), 0);

        const handoverId = await DemoProductHandover.create({
            employee_id,
            shop_name,
            owner_name,
            mobile_no,
            address,
            products,
            total_quantity,
            notes,
            handover_date
        });

        res.status(201).json({
            success: true,
            message: "Demo product handover created successfully",
            data: { id: handoverId },
        });
    } catch (error) {
        console.error("Error creating handover:", error);
        res.status(500).json({
            success: false,
            message: "Failed to create handover",
            error: error.message,
        });
    }
};

// Get all handovers for the logged-in employee
exports.getMyHandovers = async (req, res) => {
    try {
        const employee_id = req.user.id;
        const {
            page = 1,
            limit = 10,
            search = '',
            sortBy = 'date',
            sortOrder = 'desc',
            startDate,
            endDate,
            status
        } = req.query;

        const offset = (parseInt(page) - 1) * parseInt(limit);
        const options = {
            limit: parseInt(limit),
            offset,
            search,
            sortBy,
            sortOrder,
            startDate,
            endDate,
            status
        };

        const handovers = await DemoProductHandover.getByEmployee(employee_id, options);

        // Parse JSON products for each handover
        const parsedHandovers = handovers.map(handover => ({
            ...handover,
            products: typeof handover.products === 'string'
                ? JSON.parse(handover.products)
                : handover.products
        }));

        res.status(200).json({
            success: true,
            data: parsedHandovers,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                count: parsedHandovers.length
            }
        });
    } catch (error) {
        console.error("Error fetching my handovers:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch handovers",
            error: error.message,
        });
    }
};

// Get all handovers (Admin/CRM)
exports.getAllHandovers = async (req, res) => {
    try {
        const filters = req.query;
        const handovers = await DemoProductHandover.getAll(filters);

        const parsedHandovers = handovers.map(handover => ({
            ...handover,
            products: typeof handover.products === 'string'
                ? JSON.parse(handover.products)
                : handover.products
        }));

        res.status(200).json({
            success: true,
            data: parsedHandovers,
        });
    } catch (error) {
        console.error("Error fetching all handovers:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch all handovers",
            error: error.message,
        });
    }
};

// Get single handover by ID
exports.getHandoverById = async (req, res) => {
    try {
        const { id } = req.params;
        const handover = await DemoProductHandover.getById(id);

        if (!handover) {
            return res.status(404).json({
                success: false,
                message: "Handover record not found",
            });
        }

        // Parse JSON products
        handover.products = typeof handover.products === 'string'
            ? JSON.parse(handover.products)
            : handover.products;

        res.status(200).json({
            success: true,
            data: handover,
        });
    } catch (error) {
        console.error("Error fetching handover:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch handover",
            error: error.message,
        });
    }
};

// Update status
exports.updateHandoverStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!['Active', 'Returned', 'Sold'].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid status provided",
            });
        }

        const success = await DemoProductHandover.updateStatus(id, status);

        if (!success) {
            return res.status(404).json({
                success: false,
                message: "Handover record not found or update failed",
            });
        }

        res.status(200).json({
            success: true,
            message: "Status updated successfully",
        });
    } catch (error) {
        console.error("Error updating status:", error);
        res.status(500).json({
            success: false,
            message: "Failed to update status",
            error: error.message,
        });
    }
};

// Delete handover (soft delete)
exports.deleteHandover = async (req, res) => {
    try {
        const { id } = req.params;
        const success = await DemoProductHandover.deleteById(id);

        if (!success) {
            return res.status(404).json({
                success: false,
                message: "Handover record not found",
            });
        }

        res.status(200).json({
            success: true,
            message: "Handover deleted successfully",
        });
    } catch (error) {
        console.error("Error deleting handover:", error);
        res.status(500).json({
            success: false,
            message: "Failed to delete handover",
            error: error.message,
        });
    }
};

// Get Statistics
exports.getHandoverStats = async (req, res) => {
    try {
        const { employee_id, search, startDate, endDate } = req.query;
        // If employee requests, force their ID unless admin
        const targetEmployeeId = req.user.role === 'Admin' ? employee_id : req.user.id;

        const options = {
            search,
            startDate,
            endDate
        };

        const stats = await DemoProductHandover.getStats(targetEmployeeId, options);

        res.status(200).json({
            success: true,
            data: stats,
        });
    } catch (error) {
        console.error("Error getting stats:", error);
        res.status(500).json({
            success: false,
            message: "Failed to get statistics",
            error: error.message,
        });
    }
};
