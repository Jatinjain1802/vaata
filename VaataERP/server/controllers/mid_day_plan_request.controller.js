const MidDayPlanRequest = require("../models/mid_day_plan_request.model");
const Employee = require("../models/employees.model");

// Create a new mid-day plan request
exports.createRequest = async (req, res) => {
    try {
        const { request_type, description, plan_date } = req.body;
        const employee_id = req.user.id;

        if (!request_type || !description || !plan_date) {
            return res.status(400).json({
                success: false,
                message: "Request type, description, and plan date are required",
            });
        }

        const requestId = await MidDayPlanRequest.create({
            employee_id,
            request_type,
            description,
            plan_date,
        });

        // --- Create Notification ---
        try {
            const Notification = require("../models/notification.model");
            const [employee] = await Employee.getById(employee_id);

            const notifData = {
                title: "Mid-Day Plan Request",
                message: `${employee?.name || employee_id} has submitted a ${request_type} request for ${plan_date}`,
                type: "info",
                entity_id: requestId.toString(),
                entity_type: "mid_day_plan_request"
            };

            await Notification.create(notifData);

            if (req.io) {
                req.io.emit("new_mid_day_plan_request", notifData);
            }
        } catch (notifErr) {
            console.error("Error creating mid-day plan request notification:", notifErr);
        }
        // ---------------------------

        res.status(201).json({
            success: true,
            message: "Request submitted successfully",
            data: { id: requestId },
        });
    } catch (error) {
        console.error("Error creating mid-day plan request:", error);
        res.status(500).json({
            success: false,
            message: "Failed to create request",
            error: error.message,
        });
    }
};

// Get all requests for the logged-in employee
exports.getMyRequests = async (req, res) => {
    try {
        const employee_id = req.user.id;
        const limit = parseInt(req.query.limit) || 30;

        const requests = await MidDayPlanRequest.getByEmployee(employee_id, limit);

        res.status(200).json({
            success: true,
            data: requests,
        });
    } catch (error) {
        console.error("Error fetching requests:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch requests",
            error: error.message,
        });
    }
};

// Get all requests (Admin/CRM)
exports.getAllRequests = async (req, res) => {
    try {
        const filters = {
            status: req.query.status,
            employee_id: req.query.employee_id,
            plan_date: req.query.plan_date,
        };

        const requests = await MidDayPlanRequest.getAll(filters);

        res.status(200).json({
            success: true,
            data: requests,
        });
    } catch (error) {
        console.error("Error fetching all requests:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch requests",
            error: error.message,
        });
    }
};

// Get pending requests (Admin/CRM)
exports.getPendingRequests = async (req, res) => {
    try {
        const requests = await MidDayPlanRequest.getAllPending();

        res.status(200).json({
            success: true,
            data: requests,
        });
    } catch (error) {
        console.error("Error fetching pending requests:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch pending requests",
            error: error.message,
        });
    }
};

// Update request status (Approve/Reject)
exports.updateRequestStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status, rejection_reason } = req.body;
        const reviewed_by = req.user.id;

        if (!["Approved", "Rejected"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Status must be either 'Approved' or 'Rejected'",
            });
        }

        if (status === "Rejected" && !rejection_reason) {
            return res.status(400).json({
                success: false,
                message: "Rejection reason is required when rejecting a request",
            });
        }

        // Get request details before updating
        const request = await MidDayPlanRequest.getById(id);
        if (!request) {
            return res.status(404).json({
                success: false,
                message: "Request not found",
            });
        }

        await MidDayPlanRequest.updateStatus(id, status, reviewed_by, rejection_reason);

        // --- Send Device Notification to Employee ---
        try {
            const Notification = require("../models/notification.model");

            // Fetch reviewer name
            let reviewerName = "Admin";
            try {
                const [reviewer] = await Employee.getById(reviewed_by);
                if (reviewer) reviewerName = reviewer.name;
            } catch (e) {
                console.error("Error fetching reviewer name:", e);
            }

            const notifData = {
                employee_id: request.employee_id,
                title: status === "Approved" ? "Mid-Day Plan Request Approved" : "Mid-Day Plan Request Rejected",
                message: status === "Approved"
                    ? `Your ${request.request_type} request for ${request.plan_date} has been approved by ${reviewerName}.`
                    : `Your ${request.request_type} request for ${request.plan_date} has been rejected by ${reviewerName}. Reason: ${rejection_reason}`,
                type: status === "Approved" ? "mid_day_plan_approved" : "mid_day_plan_rejected",
                entity_id: id.toString(),
                entity_type: "mid_day_plan_request"
            };

            // Save to DB
            await Notification.createDeviceNotification(notifData);

            // Emit Socket Event to specific employee
            if (req.io) {
                req.io.emit(`device_notification_${request.employee_id}`, notifData);
            }
        } catch (notifErr) {
            console.error("Error sending mid-day plan request notification:", notifErr);
        }
        // ---------------------------------------------

        res.status(200).json({
            success: true,
            message: `Request ${status.toLowerCase()} successfully`,
        });
    } catch (error) {
        console.error("Error updating request status:", error);
        res.status(500).json({
            success: false,
            message: "Failed to update request status",
            error: error.message,
        });
    }
};

// Get request by ID
exports.getRequestById = async (req, res) => {
    try {
        const { id } = req.params;
        const request = await MidDayPlanRequest.getById(id);

        if (!request) {
            return res.status(404).json({
                success: false,
                message: "Request not found",
            });
        }

        res.status(200).json({
            success: true,
            data: request,
        });
    } catch (error) {
        console.error("Error fetching request:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch request",
            error: error.message,
        });
    }
};

// Delete request
exports.deleteRequest = async (req, res) => {
    try {
        const { id } = req.params;

        // Delete the request
        await MidDayPlanRequest.deleteById(id);

        // Delete associated CRM notification
        try {
            const Notification = require("../models/notification.model");
            await Notification.deleteByEntity(id.toString(), "mid_day_plan_request");

            // Emit socket event to update CRM in real-time
            if (req.io) {
                req.io.emit("notification_update", {
                    action: "delete",
                    entity_id: id.toString(),
                    entity_type: "mid_day_plan_request"
                });
            }
        } catch (notifErr) {
            console.error("Error deleting notification:", notifErr);
        }

        res.status(200).json({
            success: true,
            message: "Request deleted successfully",
        });
    } catch (error) {
        console.error("Error deleting request:", error);
        res.status(500).json({
            success: false,
            message: "Failed to delete request",
            error: error.message,
        });
    }
};
