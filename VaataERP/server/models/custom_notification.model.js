const db = require("../config/db");

// Create custom_notifications table
(async () => {
    try {
        await db.query(`
            CREATE TABLE IF NOT EXISTS custom_notifications (
                id INT AUTO_INCREMENT PRIMARY KEY,
                title VARCHAR(255) NOT NULL,
                message TEXT NOT NULL,
                sent_by VARCHAR(100) NOT NULL,
                recipient_count INT DEFAULT 0,
                recipients JSON,
                fcm_success_count INT DEFAULT 0,
                fcm_failure_count INT DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                INDEX idx_sent_by (sent_by),
                INDEX idx_created_at (created_at)
            )
        `);
        console.log("Custom Notifications table ready");
    } catch (err) {
        console.error("Error creating custom_notifications table:", err.message);
    }
})();

const CustomNotification = {
    // Create a new custom notification record
    create: async (data) => {
        try {
            const { title, message, sent_by, recipients, fcm_success_count, fcm_failure_count } = data;
            const [result] = await db.query(
                `INSERT INTO custom_notifications 
                (title, message, sent_by, recipient_count, recipients, fcm_success_count, fcm_failure_count) 
                VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [
                    title,
                    message,
                    sent_by,
                    recipients.length,
                    JSON.stringify(recipients),
                    fcm_success_count || 0,
                    fcm_failure_count || 0
                ]
            );
            return result;
        } catch (err) {
            throw err;
        }
    },

    // Get all custom notifications with sender info
    getAll: async (limit = 100) => {
        try {
            const [rows] = await db.query(
                `SELECT 
                    cn.*,
                    e.name as sender_name
                FROM custom_notifications cn
                LEFT JOIN employees e ON cn.sent_by = e.id
                ORDER BY cn.created_at DESC
                LIMIT ?`,
                [limit]
            );
            return rows;
        } catch (err) {
            throw err;
        }
    },

    // Get by ID
    getById: async (id) => {
        try {
            const [rows] = await db.query(
                `SELECT 
                    cn.*,
                    e.name as sender_name
                FROM custom_notifications cn
                LEFT JOIN employees e ON cn.sent_by = e.id
                WHERE cn.id = ?`,
                [id]
            );
            return rows[0];
        } catch (err) {
            throw err;
        }
    }
};

module.exports = CustomNotification;
