const PaymentRequest = require("../models/payment_request.model");
const PaymentCollection = require("../models/payment_collection.model");
const Orders = require("../models/orders.model");
const db = require("../config/db");

exports.createRequest = async (req, res) => {
    try {
        const { order_id, amount, payment_method, payment_date, notes } = req.body;

        const collected_by_id = req.user?.id || req.user?.employee_id;
        const collected_by_name = req.user?.name || req.user?.username;

        if (!collected_by_id) throw new Error("User not identified");

        const order = await Orders.getById(order_id);
        if (!order) return res.status(404).json({ success: false, message: "Order not found" });

        let payment_proof = null;
        if (req.file) payment_proof = req.file.path;

        const requestData = {
            order_id,
            customer_id: order.customer_id,
            amount,
            payment_method,
            payment_date: payment_date || new Date(),
            collected_by_id: String(collected_by_id),
            collected_by_name,
            payment_proof,
            notes
        };

        const result = await PaymentRequest.create(requestData);
        res.status(201).json({ success: true, message: "Payment request submitted successfully", id: result.insertId });

    } catch (error) {
        console.error("Error creating payment request:", error);
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.getAllRequests = async (req, res) => {
    try {
        const { page = 1, limit = 10, search, status, startDate, endDate, sortBy, sortOrder } = req.query;

        // Get employee_id and role from authenticated user
        const employeeId = req.user?.id || req.user?.employee_id;
        const userRole = req.user?.role?.toLowerCase() || '';

        if (!employeeId) {
            return res.status(401).json({ success: false, message: "Unauthorized" });
        }

        const isAdmin = userRole === 'super admin' || userRole === 'admin' || userRole.includes('admin');

        const result = await PaymentRequest.getFiltered({
            employeeId,
            isAdmin,
            search,
            status,
            startDate,
            endDate,
            page,
            limit,
            sortBy,
            sortOrder
        });

        res.status(200).json({
            success: true,
            data: result.data,
            pagination: result.pagination
        });
    } catch (error) {
        console.error("Error fetching payment requests:", error);
        res.status(500).json({ success: false, message: "Internal Server Error" });
    }
};

exports.approveRequest = async (req, res) => {
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        const { id } = req.params;

        const request = await PaymentRequest.getById(id);
        if (!request) throw new Error("Request not found");
        if (request.status !== 'PENDING') throw new Error("Request is not pending");

        // 1. Create Payment Collection
        const randomId = Math.floor(1000 + Math.random() * 9000);
        const paymentId = `PAY${randomId}`; // Or use logic to keep unique

        const paymentData = {
            payment_id: paymentId,
            order_id: request.order_id,
            customer_id: request.customer_id,
            amount: request.amount,
            payment_method: request.payment_method,
            payment_date: request.payment_date,
            collected_by_id: request.collected_by_id,
            collected_by_name: request.collected_by_name,
            payment_proof: request.payment_proof,
            notes: request.notes
        };

        await PaymentCollection.create(paymentData, connection);

        // 2. Update Order
        const order = await Orders.getById(request.order_id);
        const newPaidAmount = Number(order.paid_amount || 0) + Number(request.amount);
        let newPaymentStatus = 'PENDING';
        
        if (newPaidAmount >= Number(order.total)) {
            newPaymentStatus = 'PAID';
        } else if (newPaidAmount > 0) {
            newPaymentStatus = 'PARTIAL';
        }

        await connection.query(
            `UPDATE orders SET 
             collected_by_id = ?, 
             collected_by_name = ?,
             paid_amount = ?,
             payment_status = ?, 
             updated_at = NOW() 
             WHERE id = ?`,
            [request.collected_by_id, request.collected_by_name, newPaidAmount, newPaymentStatus, request.order_id]
        );

        // 3. Update Request Status
        await PaymentRequest.updateStatus(id, 'APPROVED', null, connection);

        await connection.commit();
        res.status(200).json({ success: true, message: "Request approved and payment collected" });

    } catch (error) {
        await connection.rollback();
        console.error("Error approving request:", error);
        res.status(500).json({ success: false, message: error.message });
    } finally {
        connection.release();
    }
};

exports.rejectRequest = async (req, res) => {
    try {
        const { id } = req.params;
        const { reason } = req.body;

        if (!reason) return res.status(400).json({ success: false, message: "Rejection reason is required" });

        await PaymentRequest.updateStatus(id, 'REJECTED', reason);
        res.status(200).json({ success: true, message: "Request rejected" });

    } catch (error) {
        console.error("Error rejecting request:", error);
        res.status(500).json({ success: false, message: "Internal Server Error" });
    }
};

exports.getRequestStats = async (req, res) => {
    try {
        const { search, status, startDate, endDate } = req.query;
        const employeeId = req.user?.id || req.user?.employee_id;
        const userRole = req.user?.role?.toLowerCase() || '';

        if (!employeeId) {
            return res.status(401).json({ success: false, message: "Unauthorized" });
        }

        const isAdmin = userRole === 'super admin' || userRole === 'admin' || userRole.includes('admin');

        const stats = await PaymentRequest.getStats({
            employeeId,
            isAdmin,
            search,
            status,
            startDate,
            endDate
        });

        res.status(200).json({
            success: true,
            data: stats
        });

    } catch (error) {
        console.error("Error getting payment request stats:", error);
        res.status(500).json({ success: false, message: "Internal Server Error" });
    }
};
