const db = require("../config/db");

(async () => {
    try {
        await db.query(`
      CREATE TABLE IF NOT EXISTS sales_agent_feedback_to_customer_shop (
        id INT AUTO_INCREMENT PRIMARY KEY,
        employee_id VARCHAR(100) NOT NULL,
        shop_id INT NOT NULL,
        shop_name VARCHAR(255) DEFAULT NULL,
        visit_id INT DEFAULT NULL,
        purchase_frequency_score INT DEFAULT 0,
        marketing_upkeep_score INT DEFAULT 0,
        sales_effort_score INT DEFAULT 0,
        quantity_sold VARCHAR(50) DEFAULT NULL,
        conversion_rate_score INT DEFAULT 0,
        ordering_frequency_score INT DEFAULT 0,
        repeat_order_score INT DEFAULT 0,
        price_sensitivity_score INT DEFAULT 0,
        comments TEXT DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
        CONSTRAINT fk_shop_feedback_employee 
          FOREIGN KEY (employee_id) REFERENCES employees(id)
          ON DELETE CASCADE
          ON UPDATE CASCADE,
        CONSTRAINT fk_shop_feedback_shop
          FOREIGN KEY (shop_id) REFERENCES shops(id)
          ON DELETE CASCADE
          ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
    `);
        // Migration: Remove strict FK because shop_id can sometimes be a Lead ID (similar to shop_visits)
        try {
            await db.query(`ALTER TABLE sales_agent_feedback_to_customer_shop DROP FOREIGN KEY fk_shop_feedback_shop`);
            console.log("Dropped strict foreign key fk_shop_feedback_shop to allow Leads");
        } catch (err) { }

        // Add shop_name column if it doesn't exist
        try {
            await db.query(`ALTER TABLE sales_agent_feedback_to_customer_shop ADD COLUMN shop_name VARCHAR(255) DEFAULT NULL AFTER shop_id`);
        } catch (err) { }

        console.log("sales_agent_feedback_to_customer_shop table ready");
    } catch (err) {
        console.error("Error creating sales_agent_feedback_to_customer_shop table:", err.message);
    }
})();

const ShopFeedback = {
    create: async (data) => {
        try {
            const {
                employee_id,
                shop_id,
                shop_name,
                visit_id,
                purchase_frequency_score,
                marketing_upkeep_score,
                sales_effort_score,
                quantity_sold,
                conversion_rate_score,
                ordering_frequency_score,
                repeat_order_score,
                price_sensitivity_score,
                comments
            } = data;

            const sql = `
        INSERT INTO sales_agent_feedback_to_customer_shop 
        (
          employee_id, shop_id, shop_name, visit_id,
          purchase_frequency_score, marketing_upkeep_score, sales_effort_score, quantity_sold,
          conversion_rate_score, ordering_frequency_score, repeat_order_score, price_sensitivity_score,
          comments
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;

            const [result] = await db.query(sql, [
                employee_id,
                shop_id,
                shop_name || null,
                visit_id,
                purchase_frequency_score,
                marketing_upkeep_score,
                sales_effort_score,
                quantity_sold,
                conversion_rate_score,
                ordering_frequency_score,
                repeat_order_score,
                price_sensitivity_score,
                comments
            ]);

            return result.insertId;
        } catch (err) {
            throw err;
        }
    },

    getAll: async () => {
        try {
            const [rows] = await db.query(`
        SELECT 
          f.*,
          e.name AS employee_name,
          e.id AS employee_code,
          COALESCE(f.shop_name, s.shop_name, l.shop_name, 'Unknown Shop') AS shop_name,
          COALESCE(s.id, l.id) AS shop_code
        FROM sales_agent_feedback_to_customer_shop f
        LEFT JOIN employees e ON f.employee_id = e.id
        LEFT JOIN shops s ON f.shop_id = s.id
        LEFT JOIN leads l ON f.shop_id = l.id
        ORDER BY f.created_at DESC
      `);
            return rows;
        } catch (err) {
            throw err;
        }
    },

    getByShopId: async (shop_id) => {
        try {
            const [rows] = await db.query(`
        SELECT * FROM sales_agent_feedback_to_customer_shop 
        WHERE shop_id = ?
        ORDER BY created_at DESC
      `, [shop_id]);
            return rows;
        } catch (err) {
            throw err;
        }
    },

    getByVisitId: async (visit_id) => {
        try {
            const [rows] = await db.query(`
        SELECT * FROM sales_agent_feedback_to_customer_shop 
        WHERE visit_id = ?
        ORDER BY created_at DESC
        LIMIT 1
      `, [visit_id]);
            return rows.length > 0 ? rows[0] : null;
        } catch (err) {
            throw err;
        }
    }
};

module.exports = ShopFeedback;
