// activity_logs.model.js
const db = require("../config/db");

(async () => {
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS activity_logs (
        id INT AUTO_INCREMENT PRIMARY KEY,
        employee_id VARCHAR(100) NOT NULL,
        activity_type VARCHAR(50) NOT NULL,
        title VARCHAR(255) NOT NULL,
        subtitle VARCHAR(500),
        icon VARCHAR(50) DEFAULT 'edit-2',
        metadata JSON,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_employee_id (employee_id),
        INDEX idx_created_at (created_at),
        FOREIGN KEY (employee_id) REFERENCES employees(id)
          ON DELETE CASCADE
          ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    console.log("Activity logs table ready");
  } catch (err) {
    console.error("Error creating activity_logs table:", err.message);
  }
})();

const ActivityLog = {
  // Create a new activity log and cleanup old ones (keep only 30)
  create: async (activityData) => {
    const { employee_id, activity_type, title, subtitle, icon, metadata } = activityData;
    try {
      // Insert new log
      const [result] = await db.query(
        `INSERT INTO activity_logs (employee_id, activity_type, title, subtitle, icon, metadata)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          employee_id,
          activity_type,
          title,
          subtitle || null,
          icon || 'edit-2',
          metadata ? JSON.stringify(metadata) : null
        ]
      );

      // Cleanup old logs - keep only 30 most recent
      await ActivityLog.cleanupOldLogs(employee_id);

      const [rows] = await db.query(
        "SELECT * FROM activity_logs WHERE id = ?",
        [result.insertId]
      );

      return rows[0];
    } catch (err) {
      throw err;
    }
  },

  // Get all activity logs for an employee (most recent first, max 30)
  getByEmployeeId: async (employee_id) => {
    try {
      const [rows] = await db.query(
        `SELECT 
          id,
          employee_id,
          activity_type,
          title,
          subtitle,
          icon,
          metadata,
          created_at
         FROM activity_logs
         WHERE employee_id = ?
         ORDER BY created_at DESC
         LIMIT 30`,
        [employee_id]
      );

      // Parse JSON metadata if exists
      return rows.map(row => ({
        ...row,
        metadata: row.metadata ? JSON.parse(row.metadata) : null
      }));
    } catch (err) {
      throw err;
    }
  },

  // Get activity log by ID
  getById: async (id) => {
    try {
      const [rows] = await db.query(
        "SELECT * FROM activity_logs WHERE id = ?",
        [id]
      );

      if (rows.length === 0) return null;

      const row = rows[0];
      return {
        ...row,
        metadata: row.metadata ? JSON.parse(row.metadata) : null
      };
    } catch (err) {
      throw err;
    }
  },

  // Delete old logs for an employee (keep only 30)
  cleanupOldLogs: async (employee_id) => {
    try {
      await db.query(
        `DELETE FROM activity_logs
         WHERE employee_id = ?
         AND id NOT IN (
           SELECT id FROM (
             SELECT id FROM activity_logs
             WHERE employee_id = ?
             ORDER BY created_at DESC
             LIMIT 30
           ) AS temp
         )`,
        [employee_id, employee_id]
      );
    } catch (err) {
      throw err;
    }
  },

  // Delete all logs for an employee
  deleteByEmployeeId: async (employee_id) => {
    try {
      const [result] = await db.query(
        "DELETE FROM activity_logs WHERE employee_id = ?",
        [employee_id]
      );
      return result;
    } catch (err) {
      throw err;
    }
  }
};

module.exports = ActivityLog;

