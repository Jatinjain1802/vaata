const DeliveryPlanVisit = require("../models/delivery_plan_visits.model");
const Orders = require("../models/orders.model");
const db = require("../config/db");

exports.createVisit = async (req, res) => {
    try {
        let { order_id, plan_id, employee_id, check_in_time, battery_percent, latitude, longitude } = req.body;

        // Fallback: If employee_id is missing or 'N/A' from frontend, use req.user.id from token
        if (!employee_id || employee_id === 'N/A' || employee_id === 'undefined') {
            employee_id = req.user?.id || req.user?.userId;
        }

        console.log(`[Backend Check-In] Order: ${order_id}, Plan: ${plan_id}, Emp: ${employee_id}`);

        if (!order_id || !plan_id || !employee_id || !check_in_time) {
            console.error("[Backend Check-In] Missing fields:", { order_id, plan_id, employee_id, check_in_time });
            return res.status(400).json({ message: "Missing required fields (Order, Plan, Employee, or Time)" });
        }

        let check_in_pic = null;
        if (req.files && req.files.emp_selfie_pic) {
            check_in_pic = req.files.emp_selfie_pic[0].filename;
        }

        const id = await DeliveryPlanVisit.create({
            order_id: Number(order_id),
            plan_id: Number(plan_id),
            employee_id: String(employee_id),
            check_in_time,
            check_in_pic,
            battery_percent,
            latitude,
            longitude
        });

        // Also update order status to 'In Progress'
        // Use a safe numeric fallback if possible for the orders table which might be INT
        const numericEmpId = isNaN(employee_id) ? null : Number(employee_id);
        await Orders.updateDeliveryStatus(order_id, 'In Progress', numericEmpId);

        res.status(201).json({ success: true, id, message: "Checked in successfully" });
    } catch (err) {
        console.error("Error creating delivery visit:", err);
        res.status(500).json({ message: err.message });
    }
};

exports.checkOut = async (req, res) => {
    try {
        const { id } = req.params;
        const { check_out_time, checkout_reason, order_id } = req.body;

        if (!check_out_time) {
            return res.status(400).json({ message: "Check-out time required" });
        }

        const visit = await DeliveryPlanVisit.getById(id);
        if (!visit) {
            return res.status(404).json({ message: "Visit not found" });
        }

        let finalStatus = 'COMPLETED';
        let orderDeliveryStatus = 'Completed';

        if (checkout_reason && checkout_reason !== 'Normal') {
            finalStatus = 'ON_HOLD';
            orderDeliveryStatus = 'On Hold';
        }

        await DeliveryPlanVisit.checkOut(id, {
            check_out_time,
            checkout_reason,
            status: finalStatus
        });

        // Update Order Status
        const oid = order_id || visit.order_id;
        if (oid) {
            await Orders.updateDeliveryStatus(oid, orderDeliveryStatus);
        }

        res.status(200).json({ success: true, message: "Checked out successfully" });
    } catch (err) {
        console.error("Error during checkout:", err);
        res.status(500).json({ message: err.message });
    }
};

exports.getVisitByOrder = async (req, res) => {
    try {
        const { orderId } = req.params;
        const { planId } = req.query;

        let visit;
        if (planId) {
            visit = await DeliveryPlanVisit.getByOrderAndPlan(orderId, planId);
        } else {
            visit = await DeliveryPlanVisit.getByOrderId(orderId);
        }

        res.status(200).json(visit || null);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.getAllVisitLogs = async (req, res) => {
    try {
        const { date, agent_id } = req.query;
        let query = `
            SELECT v.*, 
                   e.name as agent_name, 
                   o.order_uid, 
                   o.wa_phone,
                   dp.plan_id as plan_uid,
                   COALESCE(s.shop_name, l.shop_name) as shop_name
            FROM delivery_plan_visits v
            LEFT JOIN employees e ON v.employee_id = e.id
            LEFT JOIN orders o ON v.order_id = o.id
            LEFT JOIN delivery_plans dp ON v.plan_id = dp.id
            LEFT JOIN shops s ON o.shopid = s.id
            LEFT JOIN leads l ON o.customer_id = l.customer_id
            WHERE 1=1
        `;
        const params = [];
        if (date) {
            query += " AND DATE(v.check_in_time) = DATE(?)";
            params.push(date);
        }
        if (agent_id) {
            query += " AND v.employee_id = ?";
            params.push(agent_id);
        }
        query += " ORDER BY v.check_in_time DESC LIMIT 500";

        const [rows] = await db.query(query, params);
        res.status(200).json(rows);
    } catch (err) {
        console.error("Error fetching visit logs:", err);
        res.status(500).json({ message: err.message });
    }
};
