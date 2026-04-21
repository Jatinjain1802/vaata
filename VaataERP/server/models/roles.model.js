// roles.model.js
const db = require("../config/db");

(async () => {
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS roles (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(50) NOT NULL UNIQUE,
        status ENUM('Active','Inactive') DEFAULT 'Active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NULL DEFAULT NULL
      )
    `);
    console.log("Roles table ready");
  } catch (err) {
    console.error("Error creating roles table:", err.message);
  }
})();

const Role = {
  getAll: async () => {
    const [rows] = await db.query("SELECT * FROM roles");
    return rows;
  },

  getById: async (id) => {
    const [rows] = await db.query("SELECT * FROM roles WHERE id = ?", [id]);
    return rows;
  },

  getByName: async (name) => {
    const [rows] = await db.query("SELECT * FROM roles WHERE name = ?", [name]);
    return rows;
  },

  create: async (data) => {
    try {
      const [result] = await db.query("INSERT INTO roles (name) VALUES (?)", [
        data.name,
      ]);
      return result;
    } catch (error) {
      console.log(error);
      throw error;
    }
  },

  update: async (id, data) => {
    const [result] = await db.query(
      "UPDATE roles SET name = ?, status = ?, updated_at = NOW() WHERE id = ?",
      [data.name, data.status, id]
    );
    return result;
  },

  delete: async (id) => {
    const [result] = await db.query("DELETE FROM roles WHERE id = ?", [id]);
    return result;
  },
};

module.exports = Role;
