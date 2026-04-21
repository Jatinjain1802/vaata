const db = require("../config/db");

(async () => {
    try {
        await db.query(`
      CREATE TABLE IF NOT EXISTS mid_day_plan_requests (
        id INT AUTO_INCREMENT PRIMARY KEY,
        employee_id VARCHAR(100) NOT NULL,
        request_type ENUM('Add Shop', 'Remove Shop', 'Urgent Task', 'Other') NOT NULL,
        description TEXT NOT NULL,
        status ENUM('Pending', 'Approved', 'Rejected') DEFAULT 'Pending',
        plan_date DATE NOT NULL,
        reviewed_by VARCHAR(100) NULL,
        reviewed_at TIMESTAMP NULL,
        rejection_reason TEXT NULL,
        is_deleted TINYINT(1) DEFAULT 0,
        deleted_at TIMESTAMP NULL DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
        CONSTRAINT fk_midday_request_employee FOREIGN KEY (employee_id) REFERENCES employees(id)
          ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT fk_midday_request_reviewer FOREIGN KEY (reviewed_by) REFERENCES employees(id)
          ON DELETE SET NULL ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
    `);
        console.log("✅ mid_day_plan_requests table ready");
    } catch (err) {
        console.error("❌ Error creating mid_day_plan_requests table:", err.message);
    }
})();

const MidDayPlanRequest = {
    // Create a new request
    create: async (data) => {
        const { employee_id, request_type, description, plan_date } = data;

        const [result] = await db.query(
            `INSERT INTO mid_day_plan_requests (employee_id, request_type, description, plan_date)
       VALUES (?, ?, ?, ?)`,
            [employee_id, request_type, description, plan_date]
        );

        return result.insertId;
    },

    // Get requests by employee
    getByEmployee: async (employee_id, limit = 30) => {
        const [rows] = await db.query(
            `SELECT 
        mpr.*,
        r.name as reviewer_name
       FROM mid_day_plan_requests mpr
       LEFT JOIN employees r ON mpr.reviewed_by = r.id
       WHERE mpr.employee_id = ? AND mpr.is_deleted = 0
       ORDER BY mpr.created_at DESC
       LIMIT ?`,
            [employee_id, limit]
        );
        return rows;
    },

    // Get all pending requests (for admin/CRM)
    getAllPending: async () => {
        const [rows] = await db.query(
            `SELECT 
        mpr.*,
        e.name as employee_name,
        e.mobile as employee_phone
       FROM mid_day_plan_requests mpr
       LEFT JOIN employees e ON mpr.employee_id = e.id
       WHERE mpr.status = 'Pending' AND mpr.is_deleted = 0
       ORDER BY mpr.created_at DESC`
        );
        return rows;
    },

    // Get all requests (for admin/CRM)
    getAll: async (filters = {}) => {
        let query = `
      SELECT 
        mpr.*,
        e.name as employee_name,
        e.mobile as employee_phone,
        r.name as reviewer_name
       FROM mid_day_plan_requests mpr
       LEFT JOIN employees e ON mpr.employee_id = e.id
       LEFT JOIN employees r ON mpr.reviewed_by = r.id
       WHERE mpr.is_deleted = 0
    `;

        const params = [];

        if (filters.status) {
            query += ` AND mpr.status = ?`;
            params.push(filters.status);
        }

        if (filters.employee_id) {
            query += ` AND mpr.employee_id = ?`;
            params.push(filters.employee_id);
        }

        if (filters.plan_date) {
            query += ` AND mpr.plan_date = ?`;
            params.push(filters.plan_date);
        }

        query += ` ORDER BY mpr.created_at DESC`;

        const [rows] = await db.query(query, params);
        return rows;
    },

    // Update request status (approve/reject)
    updateStatus: async (id, status, reviewed_by, rejection_reason = null) => {
        const [result] = await db.query(
            `UPDATE mid_day_plan_requests 
       SET status = ?, reviewed_by = ?, reviewed_at = NOW(), rejection_reason = ?, updated_at = NOW()
       WHERE id = ? AND is_deleted = 0`,
            [status, reviewed_by, rejection_reason, id]
        );
        return result;
    },

    // Get request by ID
    getById: async (id) => {
        const [rows] = await db.query(
            `SELECT 
        mpr.*,
        e.name as employee_name,
        e.mobile as employee_phone,
        r.name as reviewer_name
       FROM mid_day_plan_requests mpr
       LEFT JOIN employees e ON mpr.employee_id = e.id
       LEFT JOIN employees r ON mpr.reviewed_by = r.id
       WHERE mpr.id = ? AND mpr.is_deleted = 0`,
            [id]
        );
        return rows[0];
    },

    // Soft delete
    deleteById: async (id) => {
        const [result] = await db.query(
            `UPDATE mid_day_plan_requests 
       SET is_deleted = 1, deleted_at = NOW() 
       WHERE id = ? AND is_deleted = 0`,
            [id]
        );
        return result;
    },
};

module.exports = MidDayPlanRequest;
