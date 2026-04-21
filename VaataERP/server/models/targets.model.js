const db = require("../config/db");

(async () => {
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS targets (
        id INT AUTO_INCREMENT PRIMARY KEY,
        target_code VARCHAR(50) NOT NULL UNIQUE,
        employee_id VARCHAR(50) NOT NULL,
        month VARCHAR(7) NOT NULL,
        target_visits INT DEFAULT 0,
        notes TEXT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
        status ENUM('Active','Inactive') DEFAULT 'Active',
        is_deleted TINYINT(1) DEFAULT 0
      )
    `);
    console.log("Targets table ready");
  } catch (err) {
    console.error("Error creating targets table:", err.message);
  }
})();

const Targets = {
  getAll: async (filters = {}) => {
    let sql = `SELECT * FROM targets WHERE is_deleted = 0`;
    const params = [];
    if (filters.employee_id) {
      sql += ` AND employee_id = ?`;
      params.push(filters.employee_id);
    }
    if (filters.month) {
      sql += ` AND month = ?`;
      params.push(filters.month);
    }
    sql += ` ORDER BY created_at DESC`;
    const [rows] = await db.query(sql, params);
    return rows;
  },

  getById: async (id) => {
    const [rows] = await db.query(
      `SELECT * FROM targets WHERE id = ? AND is_deleted = 0`,
      [id]
    );
    return rows[0];
  },

  getByCode: async (code) => {
    const [rows] = await db.query(
      `SELECT * FROM targets WHERE target_code = ? AND is_deleted = 0`,
      [code]
    );
    return rows[0];
  },

  create: async (data) => {
    // generate target_code similar to COLL pattern
    const [lastRow] = await db.query(`SELECT target_code FROM targets ORDER BY id DESC LIMIT 1`);
    let nextNumber = 1;
    if (lastRow.length > 0) {
      const match = lastRow[0].target_code && lastRow[0].target_code.match(/\d+$/);
      if (match) nextNumber = parseInt(match[0]) + 1;
    }
    const code = "TGT" + nextNumber.toString().padStart(4, "0");

    const [result] = await db.query(
      `INSERT INTO targets (target_code, employee_id, month, target_visits, notes, status)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        code,
        data.employee_id,
        data.month,
        data.target_visits || 0,
        data.notes || null,
        data.status || "Active",
      ]
    );
    return { insertId: result.insertId, target_code: code };
  },

  // models/targets.model.js (only updateById shown)
  updateById: async (id, data) => {
    // whitelist fields that can be updated
    const allowed = ["employee_id", "month", "target_visits", "notes", "status"];
    const keys = Object.keys(data).filter((k) => allowed.includes(k));

    if (keys.length === 0) {
      // nothing to update
      return { affectedRows: 0, warning: "no_updatable_fields" };
    }

    const fields = keys.map((k) => `${k} = ?`).join(", ");
    const values = keys.map((k) => data[k]);

    // DO NOT include id/target_code in SET
    values.push(id);

    const sql = `UPDATE targets SET ${fields}, updated_at = NOW() WHERE id = ?`;
    const [result] = await db.query(sql, values);
    return result; // contains affectedRows
  },


  softDelete: async (id) => {
    const [result] = await db.query(
      `UPDATE targets SET is_deleted = 1 WHERE id = ?`,
      [id]
    );
    return result;
  },

  delete: async (id) => {
    const [result] = await db.query(
      `DELETE FROM targets WHERE id = ?`,
      [id]
    );
    return result;
  },
};

module.exports = Targets;
