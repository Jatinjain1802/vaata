const db = require("../config/db");

// Ensure table exists and has payment_proof
(async () => {
    try {
        await db.query(`
            CREATE TABLE IF NOT EXISTS payment_collections (
                id INT AUTO_INCREMENT PRIMARY KEY,
                payment_id VARCHAR(50) NOT NULL UNIQUE,
                order_id INT NOT NULL,
                customer_id VARCHAR(50) NOT NULL,
                amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
                payment_method VARCHAR(50) NOT NULL,
                payment_date DATE NOT NULL,
                collected_by_id VARCHAR(50) NOT NULL,
                collected_by_name VARCHAR(100) NOT NULL,
                payment_proof VARCHAR(255) NULL, 
                notes TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
            )
        `);

        // Add column if not exists
        try {
            await db.query(`ALTER TABLE payment_collections ADD COLUMN payment_proof VARCHAR(255) NULL`);
        } catch (e) {
            // ignore if exists
        }

        console.log("Payment Collections table ready");
    } catch (err) {
        console.error("Error creating payment_collections table:", err.message);
    }
})();

const PaymentCollection = {
    create: async (data, connection) => {
        const query = `
            INSERT INTO payment_collections 
            (payment_id, order_id, customer_id, amount, payment_method, payment_date, collected_by_id, collected_by_name, payment_proof, notes)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;
        const params = [
            data.payment_id,
            data.order_id,
            data.customer_id,
            data.amount,
            data.payment_method,
            data.payment_date,
            data.collected_by_id,
            data.collected_by_name,
            data.payment_proof || null,
            data.notes || null
        ];

        // Use transaction connection if provided, else default pool
        const dbConn = connection || db;
        const [result] = await dbConn.query(query, params);
        return result;
    },

    getAll: async () => {
        const [rows] = await db.query(`
            SELECT 
                pc.*,
                COALESCE(l.person_name, bnc.name, 'Unknown') as customer_name,
                COALESCE(l.phone, bnc.phone, o.wa_phone) as customer_phone,
                o.total as order_total,
                o.status as order_status,
                o.payment_status
            FROM payment_collections pc
            LEFT JOIN orders o ON pc.order_id = o.id
            LEFT JOIN leads l ON pc.customer_id = l.customer_id
            LEFT JOIN brand_new_customers bnc ON pc.customer_id = bnc.customer_code
            ORDER BY pc.created_at DESC
        `);
        return rows;
    },

    getByEmployee: async (employeeId) => {
        const [rows] = await db.query(`
            SELECT 
                pc.*,
                COALESCE(l.person_name, bnc.name, 'Unknown') as customer_name,
                COALESCE(l.phone, bnc.phone, o.wa_phone) as customer_phone,
                o.total as order_total,
                o.status as order_status,
                o.payment_status
            FROM payment_collections pc
            LEFT JOIN orders o ON pc.order_id = o.id
            LEFT JOIN leads l ON pc.customer_id = l.customer_id
            LEFT JOIN brand_new_customers bnc ON pc.customer_id = bnc.customer_code
            WHERE pc.collected_by_id = ?
            ORDER BY pc.created_at DESC
        `, [String(employeeId)]);
        return rows;
    },

    getById: async (id) => {
        const [rows] = await db.query(`SELECT * FROM payment_collections WHERE id = ?`, [id]);
        return rows[0];
    },

    delete: async (id) => {
        const [result] = await db.query(`DELETE FROM payment_collections WHERE id = ?`, [id]);
        return result;
    }
};

module.exports = PaymentCollection;
