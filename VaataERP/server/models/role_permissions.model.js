//roles_permission.model.js
const db = require("../config/db");

(async () => {
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS role_permissions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        role_id INT NOT NULL,
        permission_id INT NOT NULL,
        permission_name VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE,
        UNIQUE(role_id, permission_id)
      )
    `);
    console.log("Role_Permissions table ready");
  } catch (err) {
    console.error("Error creating role_permissions table:", err.message);
  }
})();

const RolePermission = {
  //  Assign a permission to a role
  assign: async (roleId, permissionId) => {
    // pehle permission ka name lao
    const [permRows] = await db.query(
      "SELECT name FROM permissions WHERE id = ?",
      [permissionId]
    );
    if (permRows.length === 0) {
      throw new Error("Permission not found");
    }
    const permissionName = permRows[0].name;

    // fir insert karo role_permissions me
    const [result] = await db.query(
      "INSERT INTO role_permissions (role_id, permission_id, permission_name) VALUES (?, ?, ?)",
      [roleId, permissionId, permissionName]
    );
    return result;
  },

  // Remove a permission from a role
  remove: async (roleId, permissionId) => {
    const [result] = await db.query(
      "DELETE FROM role_permissions WHERE role_id = ? AND permission_id = ?",
      [roleId, permissionId]
    );
    return result;
  },

  // Get all permissions assigned to a role
  getPermissionsByRole: async (roleId) => {
    const [rows] = await db.query(
      `SELECT p.* 
       FROM role_permissions rp
       JOIN permissions p ON rp.permission_id = p.id
       WHERE rp.role_id = ?`,
      [roleId]
    );
    return rows;
  },

  // Get all roles that have a specific permission
  getRolesByPermission: async (permissionId) => {
    const [rows] = await db.query(
      `SELECT r.* 
       FROM role_permissions rp
       JOIN roles r ON rp.role_id = r.id
       WHERE rp.permission_id = ?`,
      [permissionId]
    );
    return rows;
  },

  // Check if a role has a specific permission
  hasPermission: async (roleId, permissionId) => {
    const [rows] = await db.query(
      "SELECT * FROM role_permissions WHERE role_id = ? AND permission_id = ?",
      [roleId, permissionId]
    );
    return rows.length > 0;
  },

  // Get all role-permission mappings
  getAll: async () => {
    const [rows] = await db.query(
      `SELECT rp.id, r.name as role, p.name as permission, p.module
       FROM role_permissions rp
       JOIN roles r ON rp.role_id = r.id
       JOIN permissions p ON rp.permission_id = p.id`
    );
    return rows;
  },

  // Bulk assign permissions to a role
  bulkAssign: async (roleId, permissionIds) => {
    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();

      // 1. Delete all existing permissions for this role in both tables
      await connection.query("DELETE FROM role_permissions WHERE role_id = ?", [roleId]);
      await connection.query("DELETE FROM role_module_permissions WHERE role_id = ?", [roleId]);

      // 2. Insert new permissions if any
      if (permissionIds && permissionIds.length > 0) {
        // Get permission details (module, action) for the IDs
        const [permRows] = await connection.query(
          "SELECT id, name, module, action FROM permissions WHERE id IN (?)",
          [permissionIds]
        );

        if (permRows.length > 0) {
          // A. Insert into role_permissions
          const rpValues = permRows.map((perm) => [roleId, perm.id, perm.name]);
          await connection.query(
            "INSERT INTO role_permissions (role_id, permission_id, permission_name) VALUES ?",
            [rpValues]
          );

          // B. Prepare data for role_module_permissions
          const moduleMap = {};

          permRows.forEach((perm) => {
            if (!moduleMap[perm.module]) {
              moduleMap[perm.module] = {
                can_create: 0,
                can_read: 0,
                can_update: 0,
                can_delete: 0,
              };
            }
            const actionKey = `can_${perm.action.toLowerCase()}`;
            if (moduleMap[perm.module].hasOwnProperty(actionKey)) {
              moduleMap[perm.module][actionKey] = 1;
            }
          });

          // C. Insert into role_module_permissions
          const rmpValues = Object.keys(moduleMap).map((mod) => [
            roleId,
            mod,
            moduleMap[mod].can_create,
            moduleMap[mod].can_read,
            moduleMap[mod].can_update,
            moduleMap[mod].can_delete,
          ]);

          if (rmpValues.length > 0) {
            await connection.query(
              `INSERT INTO role_module_permissions 
               (role_id, module, can_create, can_read, can_update, can_delete) 
               VALUES ?`,
              [rmpValues]
            );
          }
        }
      }

      await connection.commit();
      return { message: "Permissions updated successfully" };
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  },

  // Get accessible modules for a role
  getModulesByRole: async (roleId) => {
    const [rows] = await db.query(
      "SELECT module FROM role_module_permissions WHERE role_id = ? AND can_read = 1",
      [roleId]
    );
    return rows.map((row) => row.module);
  },

  // Get accessible modules with permissions for a role
  getModulesWithPermissionsByRole: async (roleId) => {
    const [rows] = await db.query(
      "SELECT module, can_create, can_read, can_update, can_delete FROM role_module_permissions WHERE role_id = ? AND can_read = 1",
      [roleId]
    );
    return rows;
  },
};

module.exports = RolePermission;
