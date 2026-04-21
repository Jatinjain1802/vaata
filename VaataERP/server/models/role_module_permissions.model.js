// role_module_permissions.model.js
const db = require("../config/db");

(async () => {
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS role_module_permissions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        role_id INT NOT NULL,
        module VARCHAR(50) NOT NULL,
        can_create TINYINT(1) NOT NULL DEFAULT 0,
        can_read TINYINT(1) NOT NULL DEFAULT 0,
        can_update TINYINT(1) NOT NULL DEFAULT 0,
        can_delete TINYINT(1) NOT NULL DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE(role_id, module),
        FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE
      )
    `);
    console.log("Role Module Permissions table ready");
  } catch (err) {
    console.error("Error creating role_module_permissions table:", err.message);
  }
})();

const RoleModulePermission = {
  upsert: async ({ role_id, module, can_create = 0, can_read = 0, can_update = 0, can_delete = 0 }) => {
    const [result] = await db.query(
      `INSERT INTO role_module_permissions (role_id, module, can_create, can_read, can_update, can_delete)
       VALUES (?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         can_create = VALUES(can_create),
         can_read = VALUES(can_read),
         can_update = VALUES(can_update),
         can_delete = VALUES(can_delete),
         updated_at = NOW()`,
      [role_id, module, can_create ? 1 : 0, can_read ? 1 : 0, can_update ? 1 : 0, can_delete ? 1 : 0]
    );
    return result;
  },

  getByRole: async (role_id) => {
    const [rows] = await db.query(
      `SELECT id, role_id, module, can_create, can_read, can_update, can_delete FROM role_module_permissions WHERE role_id = ?`,
      [role_id]
    );
    return rows;
  },

  getOne: async (role_id, module) => {
    const [rows] = await db.query(
      `SELECT id, role_id, module, can_create, can_read, can_update, can_delete FROM role_module_permissions WHERE role_id = ? AND module = ?`,
      [role_id, module]
    );
    return rows[0];
  },

  delete: async (id) => {
    const [result] = await db.query(`DELETE FROM role_module_permissions WHERE id = ?`, [id]);
    return result;
  },
};

module.exports = RoleModulePermission;


