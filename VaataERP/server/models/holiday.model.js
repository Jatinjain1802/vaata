const db = require("../config/db");

// Create table if not exists
(async () => {
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS holidays (
        id INT AUTO_INCREMENT PRIMARY KEY,
        date DATE NOT NULL UNIQUE,
        type ENUM('holiday','leave') NOT NULL,
        reason VARCHAR(255) NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    console.log("holidays table ready");
  } catch (err) {
    console.error("Error creating holidays table:", err.message);
  }
})();

const Holiday = {
  // Get all holidays
  getAll: async () => {
    const [rows] = await db.query(`
      SELECT id, date, type, reason,
             DATE_FORMAT(created_at, '%d-%m-%Y %H:%i:%s') AS created_at,
             DATE_FORMAT(updated_at, '%d-%m-%Y %H:%i:%s') AS updated_at
      FROM holidays
      ORDER BY date
    `);
    return rows;
  },

  // Get holidays for a specific month/year
  getByMonth: async (year, month) => {
    const [rows] = await db.query(
      `SELECT id, date, type, reason,
              DATE_FORMAT(created_at, '%d-%m-%Y %H:%i:%s') AS created_at,
              DATE_FORMAT(updated_at, '%d-%m-%Y %H:%i:%s') AS updated_at
       FROM holidays
       WHERE YEAR(date) = ? AND MONTH(date) = ?
       ORDER BY date`,
      [year, month]
    );
    return rows;
  },

  // Create a new holiday
  create: async (data) => {
    const [result] = await db.query(
      `INSERT INTO holidays (date, type, reason) VALUES (?, ?, ?)`,
      [data.date, data.type, data.reason || null]
    );
    return result.insertId;
  },

  // Update a holiday
  update: async (id, data) => {
    if (!data || Object.keys(data).length === 0) return 0;

    const fields = Object.keys(data).map(key => `${key} = ?`).join(", ");
    const values = Object.values(data);
    values.push(id);

    const [result] = await db.query(
      `UPDATE holidays SET ${fields}, updated_at = NOW() WHERE id = ?`,
      values
    );
    return result.affectedRows;
  },

  // Get holiday by id
  getById: async (id) => {
    const [rows] = await db.query(
      `SELECT id, date, type, reason FROM holidays WHERE id = ? LIMIT 1`,
      [id]
    );
    return rows[0];
  },

  // Delete a holiday
  delete: async (id) => {
    const [result] = await db.query(`DELETE FROM holidays WHERE id = ?`, [id]);
    return result.affectedRows;
  },

  // Upsert holiday by date (insert or update if already exists)
  upsert: async (date, type, reason) => {
    const [result] = await db.query(
      `INSERT INTO holidays (date, type, reason)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE type = VALUES(type), reason = VALUES(reason)`,
      [date, type, reason]
    );
    return result;
  },
};

module.exports = Holiday;
