// /models/leave.model.js
const db = require("../config/db");

// Create table if not exists
(async () => {
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS leaves (
        id INT AUTO_INCREMENT PRIMARY KEY,
        employee_id VARCHAR(100) NOT NULL, 
        type ENUM('Casual','Sick','Other','half-day') NOT NULL,
        start_date DATE NOT NULL,
        end_date DATE NOT NULL,
        reason TEXT,
        status ENUM('Pending','Approved','Rejected') DEFAULT 'Pending',
        approved_by VARCHAR(100) NULL,
        rejected_by VARCHAR(100) NULL,
        remarks TEXT NULL,
        half_day ENUM('None','First','Second') DEFAULT 'None',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        CONSTRAINT fk_leave_employee FOREIGN KEY (employee_id) REFERENCES employees(id),
        CONSTRAINT fk_leave_approver FOREIGN KEY (approved_by) REFERENCES employees(id),
        CONSTRAINT fk_leave_rejecter FOREIGN KEY (rejected_by) REFERENCES employees(id),
        UNIQUE KEY uniq_employee_date (employee_id, start_date)
      )
    `);
    console.log("leaves table ready");
  } catch (err) {
    console.error("Error creating leaves table:", err.message);
  }
})();

const LeaveRequest = {
  // Get all leave requests (with optional pagination)
  getAll: async (limit, offset) => {
    let query = `
        SELECT 
          l.id,
          l.employee_id,
          e.name AS employee_name,
          l.type,
          DATE_FORMAT(l.start_date, '%d-%m-%Y') AS start_date,
          DATE_FORMAT(l.end_date, '%d-%m-%Y') AS end_date,
          l.reason,
          l.status,
          l.remarks,
          l.approved_by,
          l.rejected_by,
          approver.name AS approver_name,
          rejecter.name AS rejecter_name
        FROM leaves l
        INNER JOIN employees e ON l.employee_id = e.id
        LEFT JOIN employees approver ON l.approved_by = approver.id
        LEFT JOIN employees rejecter ON l.rejected_by = rejecter.id
        ORDER BY l.created_at DESC
      `;
    const params = [];

    if (limit != null && offset != null) {
      query += " LIMIT ? OFFSET ?";
      params.push(limit, offset);
    }

    const [rows] = await db.query(query, params);
    return rows;
  },

  // Get leave by ID
  getById: async (id) => {
    const [rows] = await db.query(`
      SELECT 
        l.*,
        e.name AS employee_name,
        approver.name AS approver_name,
        rejecter.name AS rejecter_name
      FROM leaves l
      INNER JOIN employees e ON l.employee_id = e.id
      LEFT JOIN employees approver ON l.approved_by = approver.id
      LEFT JOIN employees rejecter ON l.rejected_by = rejecter.id
      WHERE l.id = ?
    `, [id]);
    return rows[0] || null;
  },

  // Get all leaves by employee
  getByEmployeeId: async (employeeId) => {
    const [rows] = await db.query(`
      SELECT 
        l.*,
        e.name AS employee_name,
        approver.name AS approver_name,
        rejecter.name AS rejecter_name
      FROM leaves l
      INNER JOIN employees e ON l.employee_id = e.id
      LEFT JOIN employees approver ON l.approved_by = approver.id
      LEFT JOIN employees rejecter ON l.rejected_by = rejecter.id
      WHERE l.employee_id = ? 
      ORDER BY l.start_date DESC
    `, [employeeId]);
    return rows;
  },

  // Get all leaves by status (Pending/Approved/Rejected)
  // getByStatus: async (status) => {
  //   const [rows] = await db.query(
  //     "SELECT * FROM leaves WHERE status = ? ORDER BY created_at DESC",
  //     [status]
  //   );
  //   return rows;
  // },
  getByStatus: async (status) => {
    const [rows] = await db.query(
      `
      SELECT 
         l.id,
         l.employee_id,
         e.name AS employee_name,
         ed.profile_pic,
         l.type,
         DATE_FORMAT(l.start_date, '%d-%m-%Y') AS startDate,
         DATE_FORMAT(l.end_date, '%d-%m-%Y') AS endDate,
         l.reason,
         l.status,
         l.remarks,
         l.half_day,
         l.approved_by,
         l.rejected_by,
         CASE 
           WHEN l.status = 'Approved' THEN a.name
           ELSE NULL
         END AS approver_name,
         CASE 
           WHEN l.status = 'Rejected' THEN r.name
           ELSE NULL
         END AS rejecter_name
      FROM leaves l
      INNER JOIN employees e ON l.employee_id = e.id
      LEFT JOIN employee_details ed ON l.employee_id = ed.employee_id
      LEFT JOIN employees a ON l.approved_by = a.id
      LEFT JOIN employees r ON l.rejected_by = r.id
      WHERE l.status = ?
      ORDER BY l.created_at DESC
    `,
      [status]
    );
    return rows;
  },

  // Create new leave request
  create: async (data) => {
    const [result] = await db.query(
      `INSERT INTO leaves 
        (employee_id, type, start_date, end_date, reason, status, approved_by, rejected_by, remarks, half_day) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.employee_id,
        data.type,
        data.start_date,
        data.end_date,
        data.reason || null,
        data.status || "Pending",
        data.approved_by || null,
        data.rejected_by || null,
        data.remarks || null,
        data.half_day || "None",
      ]
    );
    return result.insertId;
  },

  // Update leave request
  update: async (id, data) => {
    if (!data || Object.keys(data).length === 0) {
      return 0; // nothing to update
    }
    const fields = Object.keys(data)
      .map((key) => `${key} = ?`)
      .join(", ");
    const values = Object.values(data);
    values.push(id);

    const [result] = await db.query(
      `UPDATE leaves SET ${fields}, updated_at = NOW() WHERE id = ?`,
      values
    );
    return result.affectedRows;
  },

  // Delete leave request
  delete: async (id) => {
    const [result] = await db.query(
      "DELETE FROM leaves WHERE id = ?",
      [id]
    );
    return result.affectedRows;
  },

  // Approve / Reject helper
  changeStatus: async (id, status, approvedBy = null, rejectedBy = null, remarks = null) => {
    console.log("🔍 Model Debug - changeStatus:");
    console.log("- ID:", id);
    console.log("- Status:", status);
    console.log("- approvedBy:", approvedBy);
    console.log("- rejectedBy:", rejectedBy);
    console.log("- remarks:", remarks);

    const query = "UPDATE leaves SET status = ?, remarks = ?, approved_by = ?, rejected_by = ?, updated_at = NOW() WHERE id = ?";
    const params = [status, remarks, approvedBy, rejectedBy, id];

    console.log("🔍 SQL Query:", query);
    console.log("🔍 Parameters:", params);

    const [result] = await db.query(query, params);

    console.log("🔍 Query Result:", result);
    console.log("🔍 Affected Rows:", result.affectedRows);

    return result.affectedRows;
  },
  //get leave count by employee id and month filter
  getLeaveCount: async (employeeId, month = null) => {
    let query = `SELECT COUNT(*) as leaveCount FROM leaves WHERE employee_id = ?`;
    const params = [employeeId];

    if (month) {
      // month = 'YYYY-MM'
      query += " AND DATE_FORMAT(start_date, '%Y-%m') = ?";  // ✅ use start_date
      params.push(month);
    }

    const [rows] = await db.query(query, params);
    return rows[0].leaveCount;
  }
  ,
  getPendingLeavesByEmployee: async (employeeId, month = null) => {
    let query = `
    SELECT 
      l.id,
      l.employee_id,
      e.name AS employee_name,
      l.type,
      DATE_FORMAT(l.start_date, '%d-%m-%Y') AS startDate,
      DATE_FORMAT(l.end_date, '%d-%m-%Y') AS endDate,
      l.reason,
      l.status,
      l.remarks,
      l.approved_by,
      l.rejected_by
    FROM leaves l
    INNER JOIN employees e ON l.employee_id = e.id
    WHERE l.employee_id = ? AND l.status = 'Pending'
  `;

    const params = [employeeId];

    if (month) {
      query += " AND DATE_FORMAT(l.start_date, '%Y-%m') = ?";
      params.push(month);
    }

    query += " ORDER BY l.start_date DESC";

    const [rows] = await db.query(query, params);
    return rows;
  }

};


module.exports = LeaveRequest;
