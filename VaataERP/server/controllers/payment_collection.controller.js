const PaymentCollection = require("../models/payment_collection.model");
const Orders = require("../models/orders.model");
const db = require("../config/db");

exports.createPayment = async (req, res) => {
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();

        const { order_id, amount, payment_method, payment_date, notes } = req.body;

        // Validate required fields
        if (!order_id) {
            return res.status(400).json({ success: false, message: "Order ID is required" });
        }
        if (!amount || parseFloat(amount) <= 0) {
            return res.status(400).json({ success: false, message: "Valid amount is required" });
        }
        if (!payment_method) {
            return res.status(400).json({ success: false, message: "Payment method is required" });
        }

        let payment_proof = null;
        if (req.file) {
            // Store relative path allowing for static serving
            // Assuming uploads are in 'uploads/' directory at root
            payment_proof = req.file.path;
        }

        // Get collected_by from logged-in user (req.user set by authentication middleware)
        // Adjust field names based on your user object structure
        const collected_by_id = req.user?.id || req.user?.employee_id;
        const collected_by_name = req.user?.name || req.user?.username;

        if (!collected_by_id) {
            throw new Error("Unable to identify the collecting agent. Please log in again.");
        }

        // 1. Verify Order Exists & Get Info
        const order = await Orders.getById(order_id);
        if (!order) {
            return res.status(404).json({ success: false, message: "Order not found" });
        }

        // 2. Generate Payment ID (PAY + Random)
        const randomId = Math.floor(1000 + Math.random() * 9000);
        const paymentId = `PAY${randomId}`;

        // 3. Create Payment Record
        // Format payment_date properly
        let formattedDate = payment_date;
        if (!formattedDate) {
            formattedDate = new Date().toISOString().split('T')[0];
        } else if (formattedDate instanceof Date) {
            formattedDate = formattedDate.toISOString().split('T')[0];
        } else if (typeof formattedDate === 'string' && formattedDate.includes('T')) {
            formattedDate = formattedDate.split('T')[0];
        }

        const paymentData = {
            payment_id: paymentId,
            order_id: parseInt(order_id),
            customer_id: order.customer_id || order.customer_code, // Get customer_id from order
            amount: parseFloat(amount),
            payment_method: payment_method,
            payment_date: formattedDate,
            collected_by_id: String(collected_by_id),
            collected_by_name: collected_by_name,
            payment_proof: payment_proof,
            notes: notes || null
        };

        await PaymentCollection.create(paymentData, connection);

        // 4. Update Order with collected_by info AND update payment status/amount
        const newPaidAmount = Number(order.paid_amount || 0) + Number(amount);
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
            [String(collected_by_id), collected_by_name, newPaidAmount, newPaymentStatus, order_id]
        );

        await connection.commit();

        res.status(201).json({
            success: true,
            message: "Payment collected successfully",
            data: { ...paymentData }
        });

    } catch (error) {
        await connection.rollback();
        console.error("Error collecting payment:", error);
        res.status(500).json({ success: false, message: error.message || "Internal Server Error" });
    } finally {
        connection.release();
    }
};

exports.getAllPayments = async (req, res) => {
    try {
        // Get employee_id and role from authenticated user
        const employeeId = req.user?.id || req.user?.employee_id;
        const userRole = req.user?.role?.toLowerCase() || '';

        if (!employeeId) {
            return res.status(401).json({ success: false, message: "Unauthorized" });
        }

        // If user is admin or super admin, return ALL payments
        // Otherwise, return only payments collected by this employee
        const isAdmin = userRole === 'super admin' || userRole === 'admin' || userRole.includes('admin');

        const payments = isAdmin
            ? await PaymentCollection.getAll()
            : await PaymentCollection.getByEmployee(employeeId);

        res.status(200).json({ success: true, data: payments });
    } catch (error) {
        console.error("Error fetching payments:", error);
        res.status(500).json({ success: false, message: "Internal Server Error" });
    }
};

exports.deletePayment = async (req, res) => {
    try {
        const { id } = req.params;
        await PaymentCollection.delete(id);
        res.status(200).json({ success: true, message: "Payment deleted successfully" });
    } catch (error) {
        console.error("Error deleting payment:", error);
        res.status(500).json({ success: false, message: "Internal Server Error" });
    }
};
