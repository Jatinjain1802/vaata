// /models/proof.model.js
const db = require("../config/db");

(async () => {
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS proofs (
        id INT AUTO_INCREMENT PRIMARY KEY,
        order_id VARCHAR(50) NOT NULL UNIQUE,
        customer VARCHAR(150) NOT NULL,
        delivery_agent VARCHAR(150) NOT NULL,
        proof_uploaded TINYINT(1) DEFAULT 0,
        proof_url VARCHAR(500) DEFAULT NULL,
        remarks TEXT,
        status ENUM('Pending','Approved','Rejected') DEFAULT 'Pending',
        is_deleted TINYINT(1) DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    console.log("Proofs table ready");
  } catch (err) {
    console.error("Error creating proofs table:", err.message);
  }
})();

const Proof = {
  getAll: async () => {
    const [rows] = await db.query(
      `SELECT * FROM proofs WHERE is_deleted = 0 ORDER BY created_at DESC`
    );
    return rows;
  },

  getById: async (id) => {
    const [rows] = await db.query(`SELECT * FROM proofs WHERE id = ? AND is_deleted = 0`, [id]);
    return rows.length > 0 ? rows[0] : null;
  },

  getByOrderId: async (orderId) => {
    const [rows] = await db.query(
      `SELECT * FROM proofs WHERE order_id = ? AND is_deleted = 0`,
      [orderId]
    );
    return rows;
  },

  create: async (data) => {
    const [result] = await db.query(
      `INSERT INTO proofs (order_id, customer, delivery_agent, proof_uploaded, proof_url, remarks, status)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        data.order_id,
        data.customer,
        data.delivery_agent,
        data.proof_uploaded ? 1 : 0,
        data.proof_url || null,
        data.remarks || null,
        data.status || "Pending",
      ]
    );
    return result;
  },

  update: async (id, data) => {
    const [result] = await db.query(
      `UPDATE proofs SET
         customer = ?,
         delivery_agent = ?,
         proof_uploaded = ?,
         proof_url = ?,
         remarks = ?,
         status = ?,
         updated_at = NOW()
       WHERE id = ? AND is_deleted = 0`,
      [
        data.customer,
        data.delivery_agent,
        data.proof_uploaded ? 1 : 0,
        data.proof_url || null,
        data.remarks || null,
        data.status || "Pending",
        id,
      ]
    );
    return result;
  },

  delete: async (id) => {
    const [result] = await db.query(
      `UPDATE proofs SET is_deleted = 1, updated_at = NOW() WHERE id = ?`,
      [id]
    );
    return result;
  },
};

module.exports = Proof;
