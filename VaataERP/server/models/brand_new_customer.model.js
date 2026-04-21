// server/models/brand_new_customer.model.js
const db = require("../config/db");

(async () => {
    try {
        await db.query(`
            CREATE TABLE IF NOT EXISTS brand_new_customers (
                id INT AUTO_INCREMENT PRIMARY KEY,
                customer_code VARCHAR(20) UNIQUE,
                name VARCHAR(100) NOT NULL,
                phone VARCHAR(20) UNIQUE NOT NULL,
                address TEXT,
                city VARCHAR(100),
                state VARCHAR(100),
                pincode VARCHAR(20) DEFAULT NULL,
                email VARCHAR(150) DEFAULT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP
            )
        `);

        // Check if pincode column exists, if not add it
        const [columns] = await db.query(`SHOW COLUMNS FROM brand_new_customers LIKE 'pincode'`);
        if (columns.length === 0) {
            await db.query(`ALTER TABLE brand_new_customers ADD COLUMN pincode VARCHAR(20) DEFAULT NULL AFTER state`);
            console.log("Added pincode column to brand_new_customers table");
        }

        console.log("Brand New Customers table ready");
    } catch (err) {
        console.error("Error creating/updating brand_new_customers table:", err.message);
    }
})();

const BrandNewCustomer = {
    // Create new customer and generate BN code
    create: async (data) => {
        try {
            // 1. Insert with temp code or null (if not unique constraint on code yet? schema says unique. let's insert without code first if allow null, or generate placeholder)
            // schema says unique, let's assuming auto-increment works best if we insert then update? 
            // Better strategy: Insert, getAllLastID? No, concurrency.
            // Transaction approach:
            // For simplicity in this environment: Insert with UUID or temp, then update.
            // OR: Standard approach: Just insert, then use ID to make code.
            // But code must be unique. Let's make it nullable initially or give a random unique string.
            // WAIT: I defined customer_code as UNIQUE. If I insert NULL, it works (multiple NULLs allowed in MySQL usually, but let's be safe).

            // Actually, let's just insert with a temporary unique placeholder
            const tempCode = `TEMP_${Date.now()}_${Math.floor(Math.random() * 1000)}`;

            const [result] = await db.query(
                `INSERT INTO brand_new_customers (customer_code, name, phone, address, city, state, pincode, email) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    tempCode,
                    data.name,
                    data.phone,
                    data.address,
                    data.city,
                    data.state,
                    data.pincode || null,
                    data.email || null
                ]
            );

            const newId = result.insertId;
            const finalCode = `BN${100 + newId}`;

            await db.query(`UPDATE brand_new_customers SET customer_code = ? WHERE id = ?`, [finalCode, newId]);

            return { id: newId, customer_code: finalCode, ...data };

        } catch (err) {
            console.error("Error creating brand new customer:", err.message);
            throw err;
        }
    },

    getByPhone: async (phone) => {
        const [rows] = await db.query(
            `SELECT * FROM brand_new_customers WHERE phone = ?`,
            [phone]
        );
        return rows;
    },

    getByCode: async (code) => {
        const [rows] = await db.query(
            `SELECT * FROM brand_new_customers WHERE customer_code = ?`,
            [code]
        );
        return rows;
    }
};

module.exports = BrandNewCustomer;
