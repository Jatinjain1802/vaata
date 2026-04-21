const db = require("../config/db");

// Migration: Create notifications table if it does not exist
(async () => {
    try {
        await db.query(`
      CREATE TABLE IF NOT EXISTS notifications (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        message TEXT NOT NULL,
        type VARCHAR(50) DEFAULT 'info',
        is_read BOOLEAN DEFAULT FALSE,
        entity_id VARCHAR(100) DEFAULT NULL,
        entity_type VARCHAR(50) DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
        console.log("Notifications table ready");
    } catch (err) {
        console.error("Error creating notifications table:", err.message);
    }

    try {
        await db.query("ALTER TABLE notifications ADD COLUMN IF NOT EXISTS entity_id VARCHAR(100) DEFAULT NULL");
        await db.query("ALTER TABLE notifications ADD COLUMN IF NOT EXISTS entity_type VARCHAR(50) DEFAULT NULL");
        console.log("Notifications table altered (if needed)");
    } catch (err) {
        console.error("Error altering notifications table:", err.message);
    }

    // New table for per-user read status
    try {
        await db.query(`
            CREATE TABLE IF NOT EXISTS notification_reads (
                id INT AUTO_INCREMENT PRIMARY KEY,
                notification_id INT NOT NULL,
                user_id VARCHAR(100) NOT NULL,
                read_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                UNIQUE KEY unique_user_notification (notification_id, user_id),
                CONSTRAINT fk_notif_read_notification FOREIGN KEY (notification_id) REFERENCES notifications(id) ON DELETE CASCADE
            )
        `);
        console.log("Notification Reads table ready");
    } catch (err) {
        console.error("Error creating notification_reads table:", err.message);
    }

    try {
        await db.query(`
      CREATE TABLE IF NOT EXISTS device_notifications (
        id INT AUTO_INCREMENT PRIMARY KEY,
        employee_id VARCHAR(100) NOT NULL,
        title VARCHAR(255) NOT NULL,
        message TEXT NOT NULL,
        type VARCHAR(50) DEFAULT 'info',
        is_read BOOLEAN DEFAULT FALSE,
        entity_id VARCHAR(100) DEFAULT NULL,
        entity_type VARCHAR(50) DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
        console.log("Device Notifications table ready");
    } catch (err) {
        console.error("Error creating device_notifications table:", err.message);
    }

    // FCM Tokens table
    try {
        await db.query(`
      CREATE TABLE IF NOT EXISTS fcm_tokens (
        id INT AUTO_INCREMENT PRIMARY KEY,
        employee_id VARCHAR(100) NOT NULL,
        fcm_token TEXT NOT NULL,
        platform VARCHAR(20) DEFAULT 'android',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY unique_employee_token (employee_id, fcm_token(255)),
        INDEX idx_employee_id (employee_id)
      )
    `);
        console.log("FCM Tokens table ready");
    } catch (err) {
        console.error("Error creating fcm_tokens table:", err.message);
    }
})();

const Notification = {
    // Create a new notification
    create: async (data) => {
        try {
            const [result] = await db.query(
                `INSERT INTO notifications (title, message, type, entity_id, entity_type) VALUES (?, ?, ?, ?, ?)`,
                [data.title, data.message, data.type || "info", data.entity_id || null, data.entity_type || null]
            );

            // Cleanup old notifications (keep only 3 days)
            await Notification.cleanupOldNotifications();

            return result;
        } catch (err) {
            throw err;
        }
    },

    // Get all notifications (with per-user read status)
    getAll: async (userId) => {
        try {
            // Join with notification_reads to check if THIS user has read it
            const query = `
                SELECT n.*, 
                       IF(nr.id IS NOT NULL, 1, 0) as is_read
                FROM notifications n
                LEFT JOIN notification_reads nr ON n.id = nr.notification_id AND nr.user_id = ?
                ORDER BY n.created_at DESC
            `;
            const [rows] = await db.query(query, [userId || 0]);
            // fallback userId=0 creates safe query if undefined, though controller should provide it
            return rows;
        } catch (err) {
            throw err;
        }
    },

    // Mark as read (for specific user)
    markAsRead: async (id, userId) => {
        try {
            if (!userId) throw new Error("User ID required to mark as read");

            // Insert into reads table
            await db.query(
                `INSERT IGNORE INTO notification_reads (notification_id, user_id) VALUES (?, ?)`,
                [id, userId]
            );
        } catch (err) {
            throw err;
        }
    },

    // Delete by Entity
    deleteByEntity: async (entityId, entityType) => {
        try {
            await db.query("DELETE FROM notifications WHERE entity_id = ? AND entity_type = ?", [
                entityId,
                entityType,
            ]);
        } catch (err) {
            throw err;
        }
    },

    // --- Device Notification Methods ---

    // Create a new device notification
    createDeviceNotification: async (data) => {
        try {
            const [result] = await db.query(
                `INSERT INTO device_notifications (employee_id, title, message, type, entity_id, entity_type) VALUES (?, ?, ?, ?, ?, ?)`,
                [data.employee_id, data.title, data.message, data.type || "info", data.entity_id || null, data.entity_type || null]
            );

            // Cleanup old notifications (keep only 3 days)
            await Notification.cleanupOldNotifications();

            return result;
        } catch (err) {
            throw err;
        }
    },

    // Get device notifications by employee_id
    getDeviceNotifications: async (employeeId) => {
        try {
            const [rows] = await db.query(
                "SELECT * FROM device_notifications WHERE employee_id = ? ORDER BY created_at DESC",
                [employeeId]
            );
            return rows;
        } catch (err) {
            throw err;
        }
    },

    // Get device notifications by employee_id with pagination
    // page = 1-based page number, limit = items per page
    getDeviceNotificationsPaginated: async (employeeId, page = 1, limit = 15) => {
        try {
            const offset = (page - 1) * limit;

            // Get total count for pagination info
            const [countResult] = await db.query(
                "SELECT COUNT(*) as totalCount FROM device_notifications WHERE employee_id = ?",
                [employeeId]
            );
            const totalCount = countResult[0].totalCount;
            const totalPages = Math.ceil(totalCount / limit);

            // Get paginated results
            const [rows] = await db.query(
                "SELECT * FROM device_notifications WHERE employee_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?",
                [employeeId, limit, offset]
            );

            return {
                notifications: rows,
                totalCount,
                page,
                limit,
                totalPages,
                hasNextPage: page < totalPages,
            };
        } catch (err) {
            throw err;
        }
    },

    // Mark device notification as read
    markDeviceNotificationAsRead: async (id) => {
        try {
            await db.query("UPDATE device_notifications SET is_read = TRUE WHERE id = ?", [
                id,
            ]);
        } catch (err) {
            throw err;
        }
    },

    // Mark ALL device notifications as read for an employee
    markAllDeviceNotificationsAsRead: async (employeeId) => {
        try {
            await db.query("UPDATE device_notifications SET is_read = TRUE WHERE employee_id = ?", [
                employeeId,
            ]);
        } catch (err) {
            throw err;
        }
    },

    // --- FCM Token Methods ---

    // Save or update FCM token for an employee
    saveFCMToken: async (employeeId, fcmToken, platform = 'android') => {
        try {
            // Use INSERT ... ON DUPLICATE KEY UPDATE to handle duplicates
            await db.query(
                `INSERT INTO fcm_tokens (employee_id, fcm_token, platform) 
                 VALUES (?, ?, ?) 
                 ON DUPLICATE KEY UPDATE 
                 fcm_token = VALUES(fcm_token), 
                 platform = VALUES(platform), 
                 updated_at = CURRENT_TIMESTAMP`,
                [employeeId, fcmToken, platform]
            );
            return true;
        } catch (err) {
            throw err;
        }
    },

    // Get FCM tokens for an employee
    getFCMTokens: async (employeeId) => {
        try {
            const [rows] = await db.query(
                "SELECT fcm_token, platform FROM fcm_tokens WHERE employee_id = ?",
                [employeeId]
            );
            return rows.map(row => row.fcm_token);
        } catch (err) {
            throw err;
        }
    },

    // Delete FCM token
    deleteFCMToken: async (fcmToken) => {
        try {
            await db.query("DELETE FROM fcm_tokens WHERE fcm_token = ?", [fcmToken]);
            return true;
        } catch (err) {
            throw err;
        }
    },

    // Delete all FCM tokens for an employee
    deleteAllFCMTokens: async (employee_id) => {
        try {
            await db.query("DELETE FROM fcm_tokens WHERE employee_id = ?", [employee_id]);
            return true;
        } catch (err) {
            throw err;
        }
    },

    // Cleanup old notifications and device notifications (older than 3 days)
    cleanupOldNotifications: async () => {
        try {
            await db.query("DELETE FROM notifications WHERE created_at < NOW() - INTERVAL 3 DAY");
            await db.query("DELETE FROM device_notifications WHERE created_at < NOW() - INTERVAL 3 DAY");
        } catch (err) {
            console.error("Error cleaning up old notifications:", err.message);
        }
    },
};

module.exports = Notification;
