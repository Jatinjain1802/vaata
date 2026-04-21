//shop.model.js
const db = require("../config/db");

(async () => {
    try {
        await db.query(`
            CREATE TABLE IF NOT EXISTS shops (
              id INT AUTO_INCREMENT PRIMARY KEY,
              customer_id VARCHAR(20) NOT NULL,
              shop_name VARCHAR(150) NOT NULL,
              shop_photo VARCHAR(150),
              shop_address VARCHAR(255),
              shop_city VARCHAR(100),
              shop_state VARCHAR(100),
              shop_postal_code VARCHAR(20),
              latitude DECIMAL(10,8),
              longitude DECIMAL(11,8),  
              alternate_phone VARCHAR(20),
              gstin VARCHAR(50),
              owner_name VARCHAR(100),
              phone VARCHAR(20),
              email VARCHAR(150),
              country VARCHAR(100),
              industry_type VARCHAR(100),
              notes TEXT,
              status ENUM('active','inactive') DEFAULT 'active',
              is_deleted TINYINT(1) DEFAULT 0,
              created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
              updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
              CONSTRAINT fk_shops_customer_code_new
                FOREIGN KEY (customer_id) REFERENCES customers(customer_code)
                ON DELETE CASCADE
                ON UPDATE CASCADE
            )
          `);

        console.log("Shops table ready");
    } catch (err) {
        console.error("Error creating shops table:", err.message);
    }
})();

const Shop = {
    // Create new shop
    create: async (data) => {
        try {
            const {
                customer_id,
                shop_name,
                shop_photo,
                shop_address,
                shop_city,
                shop_state,
                shop_postal_code,
                latitude,
                longitude,
                alternate_phone,
                gstin,
                owner_name,
                phone,
                email,
                country,
                industry_type,
                notes,
                status,
            } = data;

            // Make sure order and column count matches CREATE TABLE
            const query = `
            INSERT INTO shops (
              customer_id, shop_name, shop_photo, shop_address, shop_city, shop_state, shop_postal_code,
              latitude, longitude, alternate_phone, gstin,
              owner_name, phone, email, country, industry_type, notes, status
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `;

            const params = [
                customer_id,
                shop_name,
                shop_photo || null,
                shop_address || null,
                shop_city || null,
                shop_state || null,
                shop_postal_code || null,
                latitude || null,
                longitude || null,
                alternate_phone || null,
                gstin || null,
                owner_name || null,
                phone || null,
                email || null,
                country || null,
                industry_type || null,
                notes || null,
                status || 'active',
            ];
            // Sanity check: MySQL will throw error if param count mismatch
            if (params.length !== 18) {
                throw new Error(`Param count for shop insert wrong: got ${params.length}`);
            }
            // console.log("SHOP INSERT PARAMS: ", params.length, JSON.stringify(params));
            const [result] = await db.query(query, params);
            return result.insertId;
        } catch (err) {
            // Specific error log for debugging 500s
            console.error("Shop create error:", err.message, err);
            throw err;
        }
    },

    // Get all shops
    getAll: async (limit, offset) => {
        try {


            let query = `SELECT s.*, c.name AS customer_name, c.email AS customer_email
                    FROM shops s
                    LEFT JOIN customers c ON s.customer_id = c.customer_code
                    WHERE s.is_deleted = 0
                    ORDER BY s.created_at DESC`;

            const params = [];

            if (limit !== null && offset !== null) {
                query += " LIMIT ? OFFSET ?";
                params.push(limit, offset);
            }

            const [rows] = await db.query(query, params);
            return rows;

            return rows;
        } catch (err) {
            throw err;
        }
    },

    // Get shop by id
    getById: async (id) => {
        const [rows] = await db.query(
            `SELECT s.*, c.name AS customer_name, c.email AS customer_email
       FROM shops s
       LEFT JOIN customers c ON s.customer_id = c.customer_code
       WHERE s.id = ? AND s.is_deleted = 0`,
            [id]
        );
        return rows;
    },

    existsByGSTIN: async (gstin) => {
  if (!gstin) return false;

  const [rows] = await db.query(
    `SELECT id, customer_id FROM shops WHERE gstin = ? AND is_deleted = 0`,
    [gstin]
  );

  return rows.length > 0 ? rows[0] : null;
},


    // Get shops by customer_id
    getByCustomerId: async (customer_id) => {
        const [rows] = await db.query(
            `SELECT * FROM shops WHERE customer_id = ? AND is_deleted = 0 ORDER BY created_at DESC`,
            [customer_id]
        );
        return rows;
    },

    // Update shop by id
    updateById: async (id, data) => {
        const fields = Object.keys(data)
            .map((key) => `${key} = ?`)
            .join(", ");
        const values = Object.values(data);
        console.log(fields);

        await db.query(
            `UPDATE shops SET ${fields}, updated_at = NOW() WHERE id = ?`,
            // values
            [...values, id]
        );
    },

    // Delete shop by id
    deleteById: async (id) => {
        const [result] = await db.query(
            `UPDATE shops SET is_deleted = 1, deleted_at = NOW() WHERE id = ?`,
            [id]
        );
        return result;
    }

};

module.exports = Shop;
