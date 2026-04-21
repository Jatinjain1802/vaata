//permission.model.js
const db = require("../config/db");

(async () => {
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS permissions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL UNIQUE,
        module VARCHAR(50) NOT NULL,
        action VARCHAR(50) NOT NULL,
        description TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    console.log("Permissions table ready");
  } catch (err) {
    console.error("Error creating permissions table:", err.message);
  }
})();

const Permission = {
  // Get all permissions
  getAll: async () => {
    const [rows] = await db.query("SELECT * FROM permissions");
    return rows;
  },

  // Get permission by ID
  getById: async (id) => {
    const [rows] = await db.query("SELECT * FROM permissions WHERE id = ?", [id]);
    return rows;
  },

  // Get permission by name
  getByName: async (name) => {
    const [rows] = await db.query("SELECT * FROM permissions WHERE name = ?", [name]);
    return rows;
  },

  // Get all permissions by module
  getByModule: async (module) => {
    const [rows] = await db.query("SELECT * FROM permissions WHERE module = ?", [module]);
    return rows;
  },

  // Get distinct modules (for dropdowns, grouping, etc.)
  getModules: async () => {
    const [rows] = await db.query("SELECT DISTINCT module FROM permissions");
    return rows.map((r) => r.module);
  },

  // Create new permission
  create: async (data) => {
    const [result] = await db.query(
      "INSERT INTO permissions (name, module, action, description) VALUES (?, ?, ?, ?)",
      [data.name, data.module, data.action, data.description || null]
    );
    return result;
  },

  // Update permission
  update: async (id, data) => {
    const [result] = await db.query(
      "UPDATE permissions SET name = ?, module = ?, action = ?, description = ?, updated_at = NOW() WHERE id = ?",
      [data.name, data.module, data.action, data.description || null, id]
    );
    return result;
  },

  // Delete permission
  delete: async (id) => {
    const [result] = await db.query("DELETE FROM permissions WHERE id = ?", [id]);
    return result;
  },
};

module.exports = Permission;











// //permission.model.js
// const db = require("../config/db");

// (async () => {
//   try {
//     await db.query(`
//       CREATE TABLE IF NOT EXISTS permissions (
//         id INT AUTO_INCREMENT PRIMARY KEY,
//         name VARCHAR(100) NOT NULL UNIQUE,
//         module VARCHAR(50) NOT NULL,
//         description TEXT,
//         created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
//         updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP
//       )
//     `);
//     console.log("Permissions table ready");
//   } catch (err) {
//     console.error("Error creating permissions table:", err.message);
//   }
// })();

// const Permission = {
//   // Get all permissions
//   getAll: async () => {
//     const [rows] = await db.query("SELECT * FROM permissions");
//     return rows;
//   },

//   // Get permission by ID
//   getById: async (id) => {
//     const [rows] = await db.query("SELECT * FROM permissions WHERE id = ?", [id]);
//     return rows;
//   },

//   // Get permission by name
//   getByName: async (name) => {
//     const [rows] = await db.query("SELECT * FROM permissions WHERE name = ?", [name]);
//     return rows;
//   },

//   // Get all permissions by module
//   getByModule: async (module) => {
//     const [rows] = await db.query("SELECT * FROM permissions WHERE module = ?", [module]);
//     return rows;
//   },

//   // Get distinct modules (for dropdowns, grouping, etc.)
//   getModules: async () => {
//     const [rows] = await db.query("SELECT DISTINCT module FROM permissions");
//     return rows.map((r) => r.module);
//   },

//   // Create new permission
//   create: async (data) => {
//     const [result] = await db.query(
//       "INSERT INTO permissions (name, module, description) VALUES (?, ?, ?)",
//       [data.name, data.module, data.description || null]
//     );
//     return result;
//   },

//   // Update permission
//   update: async (id, data) => {
//     const [result] = await db.query(
//       "UPDATE permissions SET name = ?, module = ?, description = ?, updated_at = NOW() WHERE id = ?",
//       [data.name, data.module, data.description || null, id]
//     );
//     return result;
//   },

//   // Delete permission
//   delete: async (id) => {
//     const [result] = await db.query("DELETE FROM permissions WHERE id = ?", [id]);
//     return result;
//   },
// };

// module.exports = Permission;
