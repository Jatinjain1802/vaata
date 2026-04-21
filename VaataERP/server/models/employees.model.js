// employees.model.js
const db = require("../config/db");

(async () => {
  try {
    await db.query(`
    CREATE TABLE IF NOT EXISTS employees (
      id VARCHAR(100) PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      email VARCHAR(100) NOT NULL UNIQUE,
      password VARCHAR(255) NOT NULL,        
      device_id VARCHAR(255),
      mobile VARCHAR(15) NOT NULL,
      role VARCHAR(100) NOT NULL,
      role_id INT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NULL DEFAULT NULL,
      otp VARCHAR(6),
      otp_expiry DATETIME,
      two_factor_enabled BOOLEAN NOT NULL DEFAULT FALSE,
      biometric_enabled BOOLEAN NOT NULL DEFAULT FALSE, 
      is_deleted TINYINT(1) NOT NULL DEFAULT 0,
      status TINYINT(1) NOT NULL DEFAULT 1,
      FOREIGN KEY (role) REFERENCES roles(name)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,
      FOREIGN KEY (role_id) REFERENCES roles(id)
    )
  `);

    // Drop trigger if exists
    await db.query(`
    DROP TRIGGER IF EXISTS before_insert_employees;
  `);

    // Create trigger
    await db.query(`
    CREATE TRIGGER before_insert_employees
    BEFORE INSERT ON employees
    FOR EACH ROW
    BEGIN
      DECLARE last_id INT DEFAULT 0;
      DECLARE role_initials VARCHAR(10);
      DECLARE role_value VARCHAR(100);
      -- Copy role into local variable
      SET role_value = NEW.role;
      -- Generate initials from role
      IF (LENGTH(role_value) - LENGTH(REPLACE(role_value, ' ', ''))) = 0 THEN
        -- One word -> first 2 letters
        SET role_initials = UPPER(LEFT(role_value, 2));
      ELSE
        -- Multiple words -> take first letter of each (max 5 words supported)
        SET role_initials = UPPER(
          REPLACE(
            SUBSTRING(
              (SELECT GROUP_CONCAT(SUBSTRING(word,1,1) SEPARATOR '')
               FROM (
                 SELECT SUBSTRING_INDEX(SUBSTRING_INDEX(role_value,' ',n.n), ' ', -1) AS word
                 FROM (SELECT 1 n UNION SELECT 2 UNION SELECT 3 UNION SELECT 4 UNION SELECT 5) n
                 WHERE n.n <= 1 + LENGTH(role_value) - LENGTH(REPLACE(role_value,' ','')) 
               ) x
              ),
            1, 10),
          ' ', '')
        );
      END IF;

      -- Get last numeric part for same initials
      SELECT IFNULL(MAX(CAST(SUBSTRING(id, LENGTH(role_initials) + 3 + 1) AS UNSIGNED)), 0)
      INTO last_id
      FROM employees
      WHERE SUBSTRING(id, 3, LENGTH(role_initials)) = role_initials;

      -- Final ID = EM + initials + number (001 se start hoga)
      SET NEW.id = CONCAT('EM', role_initials, LPAD(last_id + 1, 3, '0'));
    END;
  `);

    console.log("Employees table ready");
  } catch (err) {
    console.error("Error creating employees table:", err.message);
  }
})();

const Employee = {
  // Get employee by email
  getByEmail: async (email) => {
    try {
      const [rows] = await db.query("SELECT * FROM employees WHERE email = ? AND is_deleted = 0", [
        email,
      ]);
      return rows;
    } catch (err) {
      throw err;
    }
  },

  // Create a new employee
  create: async (employeeData) => {
    const { name, email, password, mobile, role, role_id } = employeeData;
    try {
      // Just insert, trigger will handle the ID
      await db.query(
        `INSERT INTO employees (id, name, email, password, mobile, role, role_id)
       VALUES (NULL, ?, ?, ?, ?, ?, ?)`,
        [name, email, password, mobile, role, role_id]
      );

      const [rows] = await db.query(
        "SELECT id FROM employees WHERE email = ?",
        [email]
      );

      return rows[0];
    } catch (err) {
      throw err;
    }
  },

  // Get all employees
  getAll: async (limit, offset) => {
    try {
      let query = `SELECT id, name, email, mobile, role, role_id, created_at, updated_at, two_factor_enabled, biometric_enabled, status, is_deleted 
                   FROM employees WHERE is_deleted = 0`;

      const params = [];

      if (limit !== null && offset !== null) {
        query += " LIMIT ? OFFSET ?";
        params.push(limit, offset);
      }

      const [rows] = await db.query(query, params);
      return rows;
    } catch (err) {
      throw err;
    }
  },

  // Get employee by ID
  getById: async (id) => {
    try {
      const [rows] = await db.query("SELECT * FROM employees WHERE id = ? AND is_deleted = 0", [
        id,
      ]);
      return rows;
    } catch (err) {
      throw err;
    }
  },

  getByIdAsDetails: async (id) => {
    try {
      const [rows] = await db.query(
        `
      SELECT 
        id AS employee_id,
        name,
        mobile,
        email,
        device_id,
        role,
        status,
        is_deleted
      FROM employees 
      WHERE id = ? AND is_deleted = 0
      `,
        [id]
      );
      return rows;
    } catch (err) {
      throw err;
    }
  },

  // Soft Delete employee
  delete: async (id) => {
    try {
      const [result] = await db.query(
        "UPDATE employees SET is_deleted = 1, updated_at = NOW() WHERE id = ?",
        [id]
      );
      return result;
    } catch (err) {
      throw err;
    }
  },

  // Update employee device ID
  updateDeviceId: async (id, deviceId) => {
    try {
      await db.query(
        "UPDATE employees SET device_id = ?, updated_at = NOW() WHERE id = ? AND is_deleted = 0",
        [deviceId, id]
      );
    } catch (err) {
      throw err;
    }
  },

  // Update OTP
  updateOTP: async (id, otp, expiry) => {
    try {
      await db.query(
        "UPDATE employees SET otp = ?, otp_expiry = ? WHERE id = ? AND is_deleted = 0",
        [otp, expiry, id]
      );
    } catch (err) {
      throw err;
    }
  },

  // Clear OTP after use
  clearOTP: async (id) => {
    try {
      await db.query(
        "UPDATE employees SET otp = NULL, otp_expiry = NULL WHERE id = ? AND is_deleted = 0",
        [id]
      );
    } catch (err) {
      throw err;
    }
  },

  // Update password
  updatePassword: async (id, hashedPassword) => {
    try {
      await db.query(
        "UPDATE employees SET password = ?, updated_at = NOW() WHERE id = ? AND is_deleted = 0",
        [hashedPassword, id]
      );
    } catch (err) {
      throw err;
    }
  },

  // Generic update
  update: async (id, data) => {
    const fields = Object.keys(data)
      .map((key) => `${key} = ?`)
      .join(", ");
    const values = Object.values(data);
    values.push(id);
    try {
      await db.query(
        `UPDATE employees SET ${fields}, updated_at = NOW() WHERE id = ? AND is_deleted = 0`,
        values
      );
    } catch (err) {
      throw err;
    }
  },

  // Update 2FA status
  updateTwoFactor: async (id, status) => {
    try {
      await db.query(
        "UPDATE employees SET two_factor_enabled = ?, updated_at = NOW() WHERE id = ? AND is_deleted = 0",
        [status, id]
      );
    } catch (err) {
      throw err;
    }
  },

  // Update biometric status
  updateBiometric: async (id, status) => {
    try {
      await db.query(
        "UPDATE employees SET biometric_enabled = ?, updated_at = NOW() WHERE id = ? AND is_deleted = 0",
        [status, id]
      );
    } catch (err) {
      throw err;
    }
  },

  // Update employee active/inactive status
  updateStatus: async (id, status) => {
    try {
      await db.query(
        "UPDATE employees SET status = ?, updated_at = NOW() WHERE id = ? AND is_deleted = 0",
        [status, id]
      );
    } catch (err) {
      throw err;
    }
  }
};

module.exports = Employee;
