const db = require("../config/db");

(async () => {
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS collaterals_inventory (
        id INT AUTO_INCREMENT PRIMARY KEY,
        collateral_id VARCHAR(50) NOT NULL,
        transaction_type ENUM('IN', 'OUT') NOT NULL,
        qty_adj INT NOT NULL,
        qty_before INT NOT NULL,
        qty_after INT NOT NULL,
        reference VARCHAR(100),
        notes VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        is_deleted TINYINT(1) DEFAULT 0,
        FOREIGN KEY (collateral_id) REFERENCES marketing_collaterals(collateral_id)
          ON DELETE CASCADE
          ON UPDATE CASCADE
      )
    `);
    console.log(" collaterals_inventory table ready");
  } catch (err) {
    console.error("Error creating collaterals_inventory table:", err.message);
  }
})();

const CollateralInventory = {
  // Create new transaction
  create: async (data) => {
    const {
      collateral_id,
      transaction_type,
      qty_adj,
      qty_before,
      qty_after,
      reference,
      notes,
    } = data;

    const [result] = await db.query(
      `INSERT INTO collaterals_inventory 
      (collateral_id, transaction_type, qty_adj, qty_before, qty_after, reference, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [collateral_id, transaction_type, qty_adj, qty_before, qty_after, reference, notes]
    );

    return result.insertId;
  },

  // Get all collaterals with latest inventory info (including 0-transaction items)
  getAll: async (limit, offset) => {
    let query = `
    SELECT 
      c.collateral_id,
      c.collateral_name,
      c.type,
      c.status,
      c.quantity AS qty_after, -- current stock from main table
      COALESCE(i.qty_adj, 0) AS qty_adj,
      COALESCE(i.qty_before, 0) AS qty_before,
      i.transaction_type,
      i.reference,
      i.notes,
      i.created_at
    FROM marketing_collaterals c
    LEFT JOIN (
      SELECT 
        ci1.*
      FROM collaterals_inventory ci1
      INNER JOIN (
        SELECT collateral_id, MAX(id) AS last_id
        FROM collaterals_inventory
        WHERE is_deleted = 0
        GROUP BY collateral_id
      ) ci2 ON ci1.id = ci2.last_id
    ) i ON c.collateral_id = i.collateral_id
    WHERE c.is_deleted = 0
    ORDER BY c.created_at DESC
  `;
    const params = [];
    if (limit !== null && offset !== null) {
      query += " LIMIT ? OFFSET ?";
      params.push(limit, offset);
    }
    const [rows] = await db.query(query, params);
    return rows;
  },

  getByCollateralId: async (collateral_id) => {
    const [rows] = await db.query(
      `SELECT i.*, c.collateral_name, c.type 
       FROM collaterals_inventory i
       LEFT JOIN marketing_collaterals c ON i.collateral_id = c.collateral_id
       WHERE i.collateral_id = ? AND i.is_deleted = 0
       ORDER BY i.created_at DESC`,
      [collateral_id]
    );
    return rows;
  },

  // Get current quantity
  getCurrentQuantity: async (collateral_id) => {
    const [rows] = await db.query(
      `SELECT quantity FROM marketing_collaterals WHERE collateral_id = ? LIMIT 1`,
      [collateral_id]
    );
    return rows.length ? rows[0].quantity : 0;
  },

  // Soft delete
  softDelete: async (id) => {
    const [result] = await db.query(
      `UPDATE collaterals_inventory SET is_deleted = 1 WHERE id = ?`,
      [id]
    );
    return result.affectedRows;
  },

  // Update reference/notes
  update: async (id, data) => {
    const { reference, notes } = data;
    const [result] = await db.query(
      `UPDATE collaterals_inventory SET reference = ?, notes = ? WHERE id = ?`,
      [reference, notes, id]
    );
    return result.affectedRows;
  },
};

module.exports = CollateralInventory;
