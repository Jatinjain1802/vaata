const db = require("../config/db");

// Auto-create table if not exists
(async () => {
    try {
        await db.query(`
            CREATE TABLE IF NOT EXISTS delivery_plan_visits (
                id INT AUTO_INCREMENT PRIMARY KEY,
                order_id INT NOT NULL,
                plan_id INT NOT NULL,
                employee_id VARCHAR(100) NOT NULL,
                check_in_time DATETIME NOT NULL,
                check_out_time DATETIME DEFAULT NULL,
                check_in_pic VARCHAR(255) DEFAULT NULL,
                battery_percent INT DEFAULT NULL,
                latitude VARCHAR(50) DEFAULT NULL,
                longitude VARCHAR(50) DEFAULT NULL,
                checkout_reason VARCHAR(255) DEFAULT NULL,
                status ENUM('IN_PROGRESS', 'COMPLETED', 'ON_HOLD') DEFAULT 'IN_PROGRESS',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
                FOREIGN KEY (plan_id) REFERENCES delivery_plans(id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
        `);
        // Ensure employee_id is VARCHAR to handle non-numeric IDs if table existed as INT
        try {
            await db.query(`ALTER TABLE delivery_plan_visits MODIFY employee_id VARCHAR(100) NOT NULL`);
        } catch (err) {
            // Might fail if column doesn't exist yet or already correct, ignore
        }
        console.log("delivery_plan_visits table ready");
    } catch (err) {
        console.error("Error creating delivery_plan_visits table:", err.message);
    }
})();

const DeliveryPlanVisit = {
    create: async (data) => {
        const { order_id, plan_id, employee_id, check_in_time, check_in_pic, battery_percent, latitude, longitude } = data;
        const [result] = await db.query(
            `INSERT INTO delivery_plan_visits 
            (order_id, plan_id, employee_id, check_in_time, check_in_pic, battery_percent, latitude, longitude, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'IN_PROGRESS')`,
            [order_id, plan_id, employee_id, check_in_time, check_in_pic, battery_percent, latitude, longitude]
        );
        return result.insertId;
    },

    checkOut: async (id, data) => {
        const { check_out_time, checkout_reason, status = 'COMPLETED' } = data;
        const [result] = await db.query(
            `UPDATE delivery_plan_visits SET 
            check_out_time = ?, 
            checkout_reason = ?, 
            status = ? 
            WHERE id = ?`,
            [check_out_time, checkout_reason, status, id]
        );
        return result;
    },

    getById: async (id) => {
        const [rows] = await db.query(`SELECT * FROM delivery_plan_visits WHERE id = ?`, [id]);
        return rows[0];
    },

    getByOrderId: async (orderId) => {
        const [rows] = await db.query(
            `SELECT * FROM delivery_plan_visits WHERE order_id = ? ORDER BY created_at DESC LIMIT 1`,
            [orderId]
        );
        return rows[0];
    },

    getByOrderAndPlan: async (orderId, planId) => {
        const [rows] = await db.query(
            `SELECT * FROM delivery_plan_visits 
             WHERE order_id = ? AND plan_id = ? 
             ORDER BY created_at DESC LIMIT 1`,
            [orderId, planId]
        );
        return rows[0];
    },
    
    // Get all visits for a specific plan
    getByPlanId: async (planId) => {
        const [rows] = await db.query(
            `SELECT v.*, e.name as agent_name, o.order_uid 
             FROM delivery_plan_visits v
             JOIN employees e ON v.employee_id = e.id
             JOIN orders o ON v.order_id = o.id
             WHERE v.plan_id = ?`,
            [planId]
        );
        return rows;
    }
};

module.exports = DeliveryPlanVisit;
