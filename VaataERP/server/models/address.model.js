// /models/address.model.js
const db = require("../config/db");

(async () => {
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS addresses (
        id INT AUTO_INCREMENT PRIMARY KEY,
        customer_id VARCHAR(20) NOT NULL,
        address_line1 VARCHAR(255) NOT NULL,
        address_line2 VARCHAR(255),
        city VARCHAR(100),
        state VARCHAR(100),
        postal_code VARCHAR(20),
        country VARCHAR(100) DEFAULT 'India',
        address_type ENUM('billing','shipping','other') DEFAULT 'other',
        is_default TINYINT(1) DEFAULT 0,
        is_deleted TINYINT(1) DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
        CONSTRAINT fk_addresses_customer_code_new
          FOREIGN KEY (customer_id) REFERENCES customers(customer_code)
          ON DELETE CASCADE ON UPDATE CASCADE
      )
    `);

    // Ensure is_deleted column exists for existing tables
    try {
      await db.query(`ALTER TABLE addresses ADD COLUMN is_deleted TINYINT(1) DEFAULT 0`);
    } catch (err) {
      // Column likely exists
    }

    console.log("Addresses table ready");
  } catch (err) {
    console.error("Error creating addresses table:", err.message);
  }
})();

const Address = {
  getAllByCustomer: async (customerId) => {
    const [rows] = await db.query(
      `SELECT * FROM addresses
       WHERE customer_id = ? AND is_deleted = 0
       ORDER BY is_default DESC, created_at DESC`,
      [customerId]
    );
    return rows;
  },

  getAll: async (limit, offset) => {

    let query = `SELECT * FROM addresses WHERE is_deleted = 0`;
    let params = [];
    if (limit !== null && offset !== null) {
      query += ` LIMIT ? OFFSET ?`;
      params.push(limit);
      params.push(offset);
    }
    console.log("comes");
    const rows = await db.query(query, params);
    return rows;
  },

  getById: async (id) => {
    const [rows] = await db.query(`SELECT * FROM addresses WHERE id = ? AND is_deleted = 0`, [id]);
    return rows;
  },

  // ensure single default per customer (if requested)
  _clearDefaultForCustomer: async (customerId) => {
    await db.query(`UPDATE addresses SET is_default = 0 WHERE customer_id = ?`, [customerId]);
  },

  create: async (data) => {
    if (data.is_default) {
      await Address._clearDefaultForCustomer(data.customer_id);
    }
    const [result] = await db.query(
      `INSERT INTO addresses
        (customer_id, address_line1, address_line2, city, state, postal_code, country, address_type, is_default)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.customer_id,
        data.address_line1,
        data.address_line2 || null,
        data.city || null,
        data.state || null,
        data.postal_code || null,
        data.country || "India",
        data.address_type || "other",
        data.is_default ? 1 : 0,
      ]
    );
    return result;
  },

  update: async (id, data) => {
    if (data.is_default) {
      // We need the customer_id to clear others; fetch it
      const [rows] = await db.query(`SELECT customer_id FROM addresses WHERE id = ?`, [id]);
      if (rows.length > 0) {
        await Address._clearDefaultForCustomer(rows[0].customer_id);
      }
    }
    const [result] = await db.query(
      `UPDATE addresses SET
         address_line1 = ?,
         address_line2 = ?,
         city = ?,
         state = ?,
         postal_code = ?,
         country = ?,
         address_type = ?,
         is_default = ?,
         updated_at = NOW()
       WHERE id = ?`,
      [
        data.address_line1,
        data.address_line2 || null,
        data.city || null,
        data.state || null,
        data.postal_code || null,
        data.country || "India",
        data.address_type || "other",
        data.is_default ? 1 : 0,
        id,
      ]
    );
    return result;
  },

  delete: async (id) => {
    const [result] = await db.query(
      `UPDATE addresses SET is_deleted = 1, deleted_at = NOW() WHERE id = ?`,
      [id]
    );
    return result;
  }

};

module.exports = Address;
