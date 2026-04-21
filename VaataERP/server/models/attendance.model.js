//models/attendance.model.js
const db = require("../config/db");
const { param } = require("../routes/attendance.routes");

(async () => {
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS attendance (
    id INT AUTO_INCREMENT PRIMARY KEY,
    employee_id VARCHAR(100) NOT NULL,  -- same as employees.id
    date DATE NOT NULL,
    status ENUM('Present','Absent','Leave','Half day','Weekly Off') DEFAULT 'Present',
    work_type ENUM('Field Work','Office Sitting') DEFAULT 'Field Work' NULL,        
    day_remarks VARCHAR(255) NULL,
    selfi_pic VARCHAR(255) NULL,
    leave_id INT NULL,  -- changed from INT → VARCHAR(100),
    check_in_time TIME NULL,     
    check_out_time TIME NULL,
    latitude VARCHAR(100) NULL,
    longitude VARCHAR(100) NULL,
    battery_percentage VARCHAR(20) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,

    -- foreign keys
    CONSTRAINT fk_attendance_employee FOREIGN KEY (employee_id) REFERENCES employees(id)
      ON DELETE CASCADE
      ON UPDATE CASCADE,
    CONSTRAINT fk_attendance_leave FOREIGN KEY (leave_id) REFERENCES leaves(id)
      ON DELETE SET NULL
      ON UPDATE CASCADE,

    -- unique constraint for one record per employee per date
    UNIQUE KEY uniq_employee_date (employee_id, date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

      `);
    console.log("Attendance table ready");
  } catch (err) {
    console.error("Error creating attendance table:", err.message);
  }
})();

const Attendance = {
  // Create new attendance record
  create: async (data) => {
    const query = `
      INSERT INTO attendance 
      (employee_id, date, status, work_type, day_remarks, selfi_pic, leave_id, check_in_time, check_out_time, latitude, longitude, battery_percentage)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE 
        status = VALUES(status),
        work_type = VALUES(work_type),
        day_remarks = VALUES(day_remarks),
        selfi_pic = VALUES(selfi_pic),
        leave_id = VALUES(leave_id),
        check_in_time = VALUES(check_in_time),
        check_out_time = VALUES(check_out_time),
        latitude = VALUES(latitude),
        longitude = VALUES(longitude),
        battery_percentage = VALUES(battery_percentage),
        updated_at = NOW()
    `;
    const params = [
      data.employee_id,
      data.date,
      data.status || "Present",
      data.work_type,
      data.day_remarks || null,
      data.selfi_pic || null,
      data.leave_id || null,
      data.check_in_time || null,
      data.check_out_time || null,
      data.latitude || null,
      data.longitude || null,
      data.battery_percentage || data.batteryPercentage || null,
    ];

    const [result] = await db.query(query, params);
    // console.log(query, params);
    return result.insertId;
  },

  // models/attendance.model.js
  getToday: async () => {
    const query = `
    SELECT 
      a.id,
      a.employee_id,
      e.name AS name,
      DATE_FORMAT(a.date, '%Y-%m-%d') AS date,
      a.status,
      a.work_type,
      a.day_remarks,
      a.selfi_pic,
      a.leave_id,
      a.check_in_time,
      a.check_out_time,
      a.latitude,
      a.longitude,
      a.battery_percentage
    FROM attendance a
    JOIN employees e ON a.employee_id = e.id
    WHERE a.date = CURDATE()
    ORDER BY e.name ASC
  `;
    const [rows] = await db.query(query);
    return rows;
  },

  // ✅ Get today's attendance for a SPECIFIC employee (used for popup check at login)
  getTodayByEmployee: async (employeeId) => {
    const query = `
    SELECT 
      a.id,
      a.employee_id,
      DATE_FORMAT(a.date, '%Y-%m-%d') AS date,
      a.status,
      a.check_in_time,
      a.check_out_time
    FROM attendance a
    WHERE a.employee_id = ? AND a.date = CURDATE()
    LIMIT 1
  `;
    const [rows] = await db.query(query, [employeeId]);
    return rows[0] || null; // null if no record found
  },

  // ✅ Get attendance by ID
  getById: async (id) => {
    const [rows] = await db.query("SELECT * FROM attendance WHERE id = ?", [id]);
    return rows[0] || null;
  },

  getAll: async (limit, offset) => {
    let query = `
    SELECT 
      a.id,
      a.employee_id,
      e.name AS name,
      DATE_FORMAT(a.date, '%Y-%m-%d') AS date,
      a.status,
      a.work_type,
      a.day_remarks,
      a.selfi_pic,
      a.leave_id,
      a.check_in_time,
      a.check_out_time,
      a.latitude,
      a.longitude,
      a.battery_percentage
    FROM attendance a
    JOIN employees e ON a.employee_id = e.id
    ORDER BY a.created_at DESC
  `;

    let params = [];

    if (limit !== null && offset !== null) {
      query += ` LIMIT ? OFFSET ?`;
      params.push(limit, offset);
    }

    const [rows] = await db.query(query, params);
    return rows;
  },




  // ✅ Get all attendance for a specific employee
  getByEmployee: async (employeeId, limit = null, offset = null) => {
    let query = `SELECT * FROM attendance WHERE employee_id = ? ORDER BY date DESC`;
    let params = [employeeId];

    if (limit !== null && offset !== null) {
      query += ` LIMIT ? OFFSET ?`;
      params.push(limit, offset);
    }

    const [rows] = await db.query(query, params);
    return rows;
  },

  // ✅ Update details
  update: async (id, data) => {
    const fields = Object.keys(data)
      .map((key) => `${key} = ?`)
      .join(", ");
    const values = Object.values(data);
    values.push(id);

    try {
      await db.query(
        `UPDATE attendance SET ${fields}, updated_at = NOW() WHERE id = ?`,
        values
      );
    } catch (err) {
      throw err;
    }
  },

  // ✅ Delete attendance record
  delete: async (id) => {
    const [result] = await db.query("DELETE FROM attendance WHERE id = ?", [id]);
    return result.affectedRows;
  },

  // ✅ Get attendance status by date & employee
  getStatusByDate: async (employeeId, date) => {
    const [rows] = await db.query(
      `SELECT status FROM attendance WHERE employee_id = ? AND date = ?`,
      [employeeId, date]
    );
    return rows[0] || null;
  },
  // ✅ Get attendance summary for an employee
  getAttendanceCount: async (employeeId, month = null) => {

    let query = `
    SELECT
      IFNULL(SUM(CASE WHEN status = 'Present' THEN 1 ELSE 0 END), 0) AS presentCount,
      IFNULL(SUM(CASE WHEN status = 'Absent' THEN 1 ELSE 0 END), 0) AS absentCount,
      IFNULL(SUM(CASE WHEN status = 'Half day' THEN 1 ELSE 0 END), 0) AS halfDayCount
    FROM attendance
    WHERE employee_id = ?
  `;
    const params = [employeeId];

    if (month) {
      // month format: 'YYYY-MM'
      query += " AND DATE_FORMAT(date, '%Y-%m') = ?";
      params.push(month);
    }

    const [rows] = await db.query(query, params);
    return rows[0]; // { presentCount: X, absentCount: Y, halfDayCount: Z }
  },
};

module.exports = Attendance;
