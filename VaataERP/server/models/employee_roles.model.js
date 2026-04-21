const db = require("../config/db");

(async () => {
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS employee_roles (
        id INT AUTO_INCREMENT PRIMARY KEY,
        employee_id VARCHAR(100) NOT NULL,
        role_id INT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(employee_id, role_id),
        FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE,
        FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE
      )
    `);
    console.log("Employee_Roles table ready");
  } catch (err) {
    console.error("Error creating employee_roles table:", err.message);
  }
})();

const EmployeeRole = {
  // ✅ Get all mappings
  getAll: async () => {
    const [rows] = await db.query("SELECT * FROM employee_roles");
    return rows;
  },

  // ✅ Get mapping by ID
  getById: async (id) => {
    const [rows] = await db.query("SELECT * FROM employee_roles WHERE id = ?", [id]);
    return rows;
  },

  // ✅ Get all roles of a specific employee
  getByEmployeeId: async (employeeId) => {
    const [rows] = await db.query(
      `SELECT er.*, r.name as role_name
       FROM employee_roles er
       JOIN roles r ON er.role_id = r.id
       WHERE er.employee_id = ?`,
      [employeeId]
    );
    return rows;
  },

  // ✅ Get all employees assigned to a specific role
  getByRoleId: async (roleId) => {
    const [rows] = await db.query(
      `SELECT er.*, e.name as employee_name
       FROM employee_roles er
       JOIN employees e ON er.employee_id = e.id
       WHERE er.role_id = ?`,
      [roleId]
    );
    return rows;
  },

  // ✅ Assign role to employee
  assignRole: async (employeeId, roleId) => {
    const [result] = await db.query(
      "INSERT INTO employee_roles (employee_id, role_id) VALUES (?, ?)",
      [employeeId, roleId]
    );
    return result;
  },

  // ✅ Remove role from employee
  removeRole: async (employeeId, roleId) => {
    const [result] = await db.query(
      "DELETE FROM employee_roles WHERE employee_id = ? AND role_id = ?",
      [employeeId, roleId]
    );
    return result;
  },

  // ✅ Delete by mapping id
  deleteById: async (id) => {
    const [result] = await db.query("DELETE FROM employee_roles WHERE id = ?", [id]);
    return result;
  },

  // ✅ Check if employee already has a specific role
  checkExists: async (employeeId, roleId) => {
    const [rows] = await db.query(
      "SELECT * FROM employee_roles WHERE employee_id = ? AND role_id = ?",
      [employeeId, roleId]
    );
    return rows;
  },
};

module.exports = EmployeeRole;
