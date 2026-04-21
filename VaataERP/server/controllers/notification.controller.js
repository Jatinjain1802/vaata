
const Notification = require("../models/notification.model");
const CustomNotification = require("../models/custom_notification.model");
const Orders = require("../models/orders.model");
const db = require("../config/db");
const { sendMulticastNotification } = require("../services/fcmService");

// Get all notifications
const getAllNotifications = async (req, res) => {
    try {
        const userId = req.user.id || 0;
        const notifications = await Notification.getAll(userId);
        res.json(notifications);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// Save FCM token
const saveFCMToken = async (req, res) => {
    try {
        const { fcm_token, employee_id, platform } = req.body;
        const userId = req.user?.id;

        if (!fcm_token || !employee_id) {
            return res.status(400).json({ message: "FCM token and employee_id are required" });
        }

        // Verify that the employee_id matches the logged-in user
        // You may need to adjust this based on your user model structure
        await Notification.saveFCMToken(employee_id, fcm_token, platform || 'android');

        res.json({ message: "FCM token saved successfully" });
    } catch (err) {
        console.error("Error saving FCM token:", err);
        res.status(500).json({ message: err.message });
    }
};

// Mark as read
const markAsRead = async (req, res) => {
    try {
        const id = req.params.id;
        const userId = req.user.id;

        await Notification.markAsRead(id, userId);

        // Notify just the user who read it, or everyone? 
        // If "is_read" is now personalized, emitting "notification_update" generically 
        // will trigger refetch. Since frontend fetches on this event, it's fine.
        if (req.io) {
            req.io.emit("notification_update", { id, action: "read", userId });
        }
        res.json({ message: "Marked as read" });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// Get device notifications
const getDeviceNotifications = async (req, res) => {
    try {
        const employeeId = req.params.employeeId;
        const notifications = await Notification.getDeviceNotifications(employeeId);
        res.json(notifications);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// Get device notifications with pagination
// Query params: ?page=1&limit=15
const getDeviceNotificationsPaginated = async (req, res) => {
    try {
        const employeeId = req.params.employeeId;
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 15;

        const result = await Notification.getDeviceNotificationsPaginated(employeeId, page, limit);
        res.json(result);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// Mark device notification as read
const markDeviceNotificationAsRead = async (req, res) => {
    try {
        const id = req.params.id;
        await Notification.markDeviceNotificationAsRead(id);
        res.json({ message: "Marked as read" });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// Mark ALL device notifications as read
const markAllDeviceNotificationsAsRead = async (req, res) => {
    try {
        const employeeId = req.params.employeeId;
        await Notification.markAllDeviceNotificationsAsRead(employeeId);
        res.json({ message: "All marked as read" });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// Get order delivery notifications
const getOrderDeliveryNotifications = async (req, res) => {
    try {
        const userId = req.user.id || 0;

        // Get all notifications with entity_type = "order" and include read status
        const [notifications] = await db.query(
            `SELECT n.*, 
                    o.order_uid,
                    o.total,
                    o.delivery_status,
                    o.processing_status,
                    COALESCE(l.person_name, bnc.name, 'Unknown') as customer_name,
                    IF(nr.id IS NOT NULL, 1, 0) as is_read
             FROM notifications n
             LEFT JOIN orders o ON n.entity_id = CAST(o.id AS CHAR)
             LEFT JOIN leads l ON o.customer_id = l.customer_id
             LEFT JOIN brand_new_customers bnc ON o.customer_id = bnc.customer_code
             LEFT JOIN notification_reads nr ON n.id = nr.notification_id AND nr.user_id = ?
             WHERE n.entity_type = 'order'
             ORDER BY n.created_at DESC`,
            [userId]
        );

        // Format notifications for OrderDelivery component
        const formattedNotifications = notifications.map(n => {
            // Determine type based on delivery_status or default to "Delivery"
            let type = "Delivery";
            let trigger = "Order Created";

            if (n.delivery_status === "DELIVERED") {
                type = "Delivery";
                trigger = "Order Delivered";
            } else if (n.delivery_status === "DELAYED" || n.delivery_status === "OUT_FOR_DELIVERY") {
                type = "Delay";
                trigger = n.delivery_status === "DELAYED" ? "Delivery Delayed" : "Out for Delivery";
            } else if (n.delivery_status === "ATTEMPTED") {
                type = "Attempt";
                trigger = "Delivery Attempted";
            }

            return {
                id: n.id,
                customer_name: n.customer_name || "Unknown Customer",
                type: type,
                trigger: trigger,
                message: n.message,
                details: n.order_uid ? `Order ID: ${n.order_uid}, Total: ₹${Number(n.total || 0).toFixed(2)}` : n.message,
                created_at: n.created_at,
                order_uid: n.order_uid,
                total: n.total,
                delivery_status: n.delivery_status,
                processing_status: n.processing_status,
                is_read: n.is_read === 1 || n.is_read === true, // Ensure boolean value
            };
        });

        res.json(formattedNotifications);
    } catch (err) {
        console.error("Error fetching order delivery notifications:", err);
        res.status(500).json({ message: err.message });
    }
};

// Send custom notification to selected employees
const sendCustomNotification = async (req, res) => {
    try {
        const { title, message, employee_ids, type = "custom" } = req.body;
        const sentBy = req.user?.id || 'unknown';

        if (!title || !message) {
            return res.status(400).json({ message: "Title and message are required" });
        }

        if (!employee_ids || !Array.isArray(employee_ids) || employee_ids.length === 0) {
            return res.status(400).json({ message: "At least one employee must be selected" });
        }

        // Get FCM tokens and employee names for all selected employees
        const [fcmTokenRows] = await db.query(
            `SELECT DISTINCT ft.fcm_token, ft.employee_id, e.name as employee_name 
             FROM fcm_tokens ft
             LEFT JOIN employees e ON ft.employee_id = e.id
             WHERE ft.employee_id IN (?)`,
            [employee_ids]
        );

        if (fcmTokenRows.length === 0) {
            return res.status(400).json({
                message: "No FCM tokens found for selected employees. Make sure they have the app installed and logged in."
            });
        }

        const fcmTokens = fcmTokenRows.map(row => row.fcm_token);

        // Get all employee names for history
        const [employeeNames] = await db.query(
            `SELECT id, name FROM employees WHERE id IN (?)`,
            [employee_ids]
        );
        const recipientsList = employeeNames.map(e => ({ id: e.id, name: e.name }));

        // Create device notifications for each employee and emit socket events
        const notificationPromises = employee_ids.map(async (employeeId) => {
            const result = await Notification.createDeviceNotification({
                employee_id: employeeId,
                title,
                message,
                type,
                entity_type: "custom_alert"
            });

            // Emit socket event for real-time notification (when app is open/foreground)
            if (req.io) {
                const deviceNotifData = {
                    id: result.insertId,
                    employee_id: employeeId,
                    title,
                    message,
                    type,
                    entity_type: "custom_alert",
                    is_read: false,
                    created_at: new Date().toISOString()
                };
                req.io.emit(`device_notification_${employeeId}`, deviceNotifData);
                console.log(`📡 Socket emitted for employee: ${employeeId}`);
            }

            return result;
        });

        await Promise.all(notificationPromises);

        // Send FCM push notifications
        const fcmResult = await sendMulticastNotification(
            fcmTokens,
            { title, body: message },
            {
                type,
                entity_type: "custom_alert",
                click_action: "FLUTTER_NOTIFICATION_CLICK"
            }
        );

        // Save to custom_notifications history table
        await CustomNotification.create({
            title,
            message,
            sent_by: sentBy,
            recipients: recipientsList,
            fcm_success_count: fcmResult.successCount || 0,
            fcm_failure_count: fcmResult.failureCount || 0
        });

        console.log(`✅ Custom notification sent to ${employee_ids.length} employees by ${sentBy}`);

        res.json({
            success: true,
            message: `Notification sent to ${employee_ids.length} employee(s)`,
            fcmResult: {
                successCount: fcmResult.successCount || 0,
                failureCount: fcmResult.failureCount || 0,
                tokensUsed: fcmTokens.length
            }
        });
    } catch (err) {
        console.error("Error sending custom notification:", err);
        res.status(500).json({ message: err.message });
    }
};

// Get all custom alerts sent (history)
const getCustomAlerts = async (req, res) => {
    try {
        const alerts = await CustomNotification.getAll(100);
        res.json(alerts);
    } catch (err) {
        console.error("Error fetching custom alerts:", err);
        res.status(500).json({ message: err.message });
    }
};

module.exports = {
    getAllNotifications,
    markAsRead,
    getDeviceNotifications,
    getDeviceNotificationsPaginated,
    markDeviceNotificationAsRead,
    markAllDeviceNotificationsAsRead,
    saveFCMToken,
    getOrderDeliveryNotifications,
    sendCustomNotification,
    getCustomAlerts
};
