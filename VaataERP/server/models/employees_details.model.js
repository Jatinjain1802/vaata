const db = require("../config/db");

(async () => {
  try {
    await db.query(`
    CREATE TABLE IF NOT EXISTS employee_details (
  id INT AUTO_INCREMENT PRIMARY KEY,
  employee_id VARCHAR(100) NOT NULL UNIQUE,
  profile_pic VARCHAR(100), 
  date_of_birth DATE,        
  address TEXT,              
  country VARCHAR(100),      
  state VARCHAR(100),
  city VARCHAR(100),
  pin_code VARCHAR(10),
  home_lat DECIMAL(10,8) NULL,
  home_long DECIMAL(11,8) NULL,
  emergency_contact VARCHAR(15),
  driving_license VARCHAR(50),
  pan_card_no VARCHAR(20),
  aadhar_no VARCHAR(20),
  account_number VARCHAR(30),
  ifsc_code VARCHAR(15),
  ac_holder_name VARCHAR(100),
  bank_name VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT NULL,
  FOREIGN KEY (employee_id) REFERENCES employees(id)
    ON DELETE CASCADE
    ON UPDATE CASCADE
);
    `);
    console.log("Employee_Details table ready");
  } catch (err) {
    console.error("Error creating employee_details table:", err.message);
  }
})();

const EmployeeDetails = {
  // Get details by employee_id
  getDetailsByEmployeeId: async (employeeId) => {
    try {
      const [rows] = await db.query(
        `SELECT d.* FROM employee_details d
         INNER JOIN employees e ON d.employee_id = e.id
         WHERE d.employee_id = ? AND e.is_deleted = 0`,
        [employeeId]
      );
      return rows;
    } catch (err) {
      throw err;
    }
  },

  // Create new details
  create: async (data) => {
    try {
      // always include employee_id
      const payload = { ...data };

      const fields = Object.keys(payload).join(", ");
      const placeholders = Object.keys(payload).map(() => "?").join(", ");
      const values = Object.values(payload);

      const sql = `INSERT INTO employee_details (${fields}) VALUES (${placeholders})`;

      const [result] = await db.query(sql, values);
      return result;
    } catch (err) {
      console.error("❌ Error in create employee_details:", err.message);
      throw err;
    }
  },

  // Get all details (only for non-deleted employees)
  getAll: async () => {
    try {
      const [rows] = await db.query(`
        SELECT d.* FROM employee_details d
        INNER JOIN employees e ON d.employee_id = e.id
        WHERE e.is_deleted = 0
      `);
      return rows;
    } catch (err) {
      throw err;
    }
  },

  // Get details by ID (only for non-deleted employees)
  getById: async (id) => {
    try {
      const [rows] = await db.query(
        `SELECT d.* FROM employee_details d
         INNER JOIN employees e ON d.employee_id = e.id
         WHERE d.id = ? AND e.is_deleted = 0`,
        [id]
      );
      return rows;
    } catch (err) {
      throw err;
    }
  },

  getAllEmployeeWithDetails: async (limit, offset) => {
    let query = `
    SELECT 
      e.id AS employee_id,
      e.name,
      e.email,
      e.mobile,
      e.device_id,
      e.role,
      e.status,
      e.two_factor_enabled,
      d.profile_pic,
      d.date_of_birth,
      d.address,
      d.country,
      d.state,
      d.city,
      d.pin_code,
      d.home_lat,
      d.home_long,
      d.emergency_contact,
      d.driving_license,
      d.pan_card_no,
      d.aadhar_no,
      d.account_number,
      d.ifsc_code,
      d.ac_holder_name,
      d.bank_name,
      d.created_at,
      d.updated_at
    FROM employees e
    LEFT JOIN employee_details d ON e.id = d.employee_id
    WHERE e.is_deleted = 0
    ORDER BY e.created_at DESC
  `;

    const params = [];
    if (limit !== null && offset !== null) {
      query += " LIMIT ? OFFSET ?";
      params.push(limit, offset);
    }

    const [rows] = await db.query(query, params);
    return rows;
  },

  getByEmployeeId: async (employeeId) => {
    try {
      const [rows] = await db.query(
        `
      SELECT 
        e.id AS employee_id,
        e.name,
        e.email,
        e.mobile,
        e.device_id,
        e.role,
        e.two_factor_enabled,
        d.profile_pic,
        d.date_of_birth,
        d.address,
        d.country,
        d.state,
        d.city,
        d.pin_code,
        d.home_lat,
        d.home_long,
        d.emergency_contact,
        d.driving_license,
        d.pan_card_no,
        d.aadhar_no,
        d.account_number,
        d.ifsc_code,
        d.ac_holder_name,
        d.bank_name,
        d.created_at,
        d.updated_at
      FROM employees e
      LEFT JOIN employee_details d ON e.id = d.employee_id
      WHERE d.employee_id = ? AND e.is_deleted = 0
      ORDER BY e.created_at DESC
      `,
        [employeeId]
      );
      return rows;
    } catch (err) {
      throw err;
    }
  },

  // Delete details
  delete: async (id) => {
    try {
      await db.query("DELETE FROM employee_details WHERE employee_id = ?", [id]);
    } catch (err) {
      throw err;
    }
  },

  // Update details (partial update)
  update: async (id, data) => {
    const fields = Object.keys(data)
      .map((key) => `${key} = ?`)
      .join(", ");
    const values = Object.values(data);
    values.push(id);
    console.log(data);

    try {
      const result = await db.query(
        `UPDATE employee_details SET ${fields}, updated_at = NOW() WHERE employee_id = ?`,
        values
      );
      return result;
    } catch (err) {
      console.log(err);
      throw err;
    }
  },


  updateByEmployeeId: async (employee_id, data) => {
    const fields = Object.keys(data)
      .map((key) => `${key} = ?`)
      .join(", ");
    const values = [...Object.values(data), employee_id]; // add employee_id at end

    try {
      await db.query(
        `UPDATE employee_details 
       SET ${fields}, updated_at = NOW() 
       WHERE employee_id = ?`,
        values
      );
      console.log(`✅ Updated employee_id: ${employee_id}`, data);
    } catch (err) {
      console.error(employee_id);
      return { success: false, error: err.message };
    }
  },


};

module.exports = EmployeeDetails;
