// models/report_issue.model.js
const db = require("../config/db");

// ================= CREATE TABLE IF NOT EXISTS =================
(async () => {
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS report_issues (
        id INT AUTO_INCREMENT PRIMARY KEY,
        issue_type ENUM('appRelated','salesAgent','customerRelated','other') NOT NULL,
        subject VARCHAR(255) NOT NULL,
        description TEXT DEFAULT NULL,
        images JSON DEFAULT NULL,

        created_by VARCHAR(50) DEFAULT NULL,

        status ENUM('pending','reviewed') DEFAULT 'pending',

        reviewed_by varchar(50)	 DEFAULT NULL,
        reviewed_by_role VARCHAR(100) DEFAULT NULL,
        reviewed_date DATETIME DEFAULT NULL,

        is_deleted TINYINT(1) DEFAULT 0,

        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    console.log("Report Issues table ready");
  } catch (err) {
    console.error("Error creating report_issues table:", err.message);
  }
})();


// ================= MODEL FUNCTIONS =================
const ReportIssue = {

  // Get all active issues
  getAll: async () => {
    const [rows] = await db.query(
      "SELECT * FROM report_issues WHERE is_deleted = 0 ORDER BY id DESC"
    );
    return rows;
  },

  // Get issues created by specific employee
  getByCreator: async (employeeId) => {
    const [rows] = await db.query(
      `SELECT * FROM report_issues 
       WHERE is_deleted = 0 AND created_by = ?
       ORDER BY id DESC`,
      [employeeId]
    );
    return rows;
  },

  // Get issue by id (only active)
  getById: async (id) => {
    const [rows] = await db.query(
      "SELECT * FROM report_issues WHERE id = ? AND is_deleted = 0",
      [id]
    );
    return rows[0];
  },

  // Get issue by id including deleted ones
  getByIdIncludingDeleted: async (id) => {
    const [rows] = await db.query(
      "SELECT * FROM report_issues WHERE id = ?",
      [id]
    );
    return rows[0];
  },

  // Create issue
  create: async (data) => {
    const [result] = await db.query(
      `INSERT INTO report_issues 
        (issue_type, subject, description, images, created_by) 
       VALUES (?, ?, ?, ?, ?)
      `,
      [
        data.issue_type,
        data.subject,
        data.description || null,
        JSON.stringify(data.images || []),
        data.created_by || null,
      ]
    );

    return result;
  },

  // Update issue
  update: async (id, data) => {
    const fields = [
      "issue_type",
      "subject",
      "description",
      "images",
      "status",
      "reviewed_by",
      "reviewed_by_role",
      "reviewed_date",
    ];

    const setClauses = [];
    const values = [];

    fields.forEach((field) => {
      if (data[field] !== undefined) {
        if (field === "images") {
          setClauses.push(`images = ?`);
          values.push(JSON.stringify(data.images || []));
        } else {
          setClauses.push(`${field} = ?`);
          values.push(data[field]);
        }
      }
    });

    setClauses.push("updated_at = NOW()");

    const sql = `UPDATE report_issues SET ${setClauses.join(", ")} WHERE id = ?`;
    values.push(id);

    const [result] = await db.query(sql, values);
    return result;
  },

  // Soft delete issue
  delete: async (id) => {
    const [result] = await db.query(
      "UPDATE report_issues SET is_deleted = 1, updated_at = NOW() WHERE id = ?",
      [id]
    );
    return result;
  },

  // Permanently delete issue
  hardDelete: async (id) => {
    const [result] = await db.query(
      "DELETE FROM report_issues WHERE id = ?",
      [id]
    );
    return result;
  },

  // Search issues
  search: async (keyword) => {
    const like = `%${keyword}%`;
    const [rows] = await db.query(
      `SELECT * FROM report_issues
       WHERE is_deleted = 0
       AND (issue_type LIKE ?
        OR subject LIKE ?
        OR description LIKE ?
        OR status LIKE ?)`,
      [like, like, like, like]
    );

    return rows;
  },

  // Filter using status / reviewer / type etc
  filter: async (filters) => {
    let sql = "SELECT * FROM report_issues WHERE is_deleted = 0";
    const values = [];

    if (filters.status) {
      sql += " AND status = ?";
      values.push(filters.status);
    }

    if (filters.issue_type) {
      sql += " AND issue_type = ?";
      values.push(filters.issue_type);
    }

    if (filters.reviewed_by) {
      sql += " AND reviewed_by = ?";
      values.push(filters.reviewed_by);
    }

    const [rows] = await db.query(sql, values);
    return rows;
  },

  // Restore deleted issue
  restore: async (id) => {
    const [result] = await db.query(
      `UPDATE report_issues 
       SET is_deleted = 0,
           updated_at = NOW()
       WHERE id = ?`,
      [id]
    );
    return result;
  },

};

module.exports = ReportIssue;
