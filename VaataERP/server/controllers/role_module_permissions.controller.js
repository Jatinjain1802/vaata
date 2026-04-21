// role_module_permissions.controller.js
const RoleModulePermission = require("../models/role_module_permissions.model");

const upsertRoleModulePermission = async (req, res) => {
  try {
    const { role_id, module, can_create, can_read, can_update, can_delete } = req.body;
    if (!role_id || !module) {
      return res.status(400).json({ message: "role_id and module are required" });
    }
    const result = await RoleModulePermission.upsert({
      role_id,
      module: module.toLowerCase(),
      can_create,
      can_read,
      can_update,
      can_delete,
    });
    return res.status(200).json({
      message: "Permissions saved",
      affectedRows: result.affectedRows,
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

const getRoleModulePermissions = async (req, res) => {
  try {
    const { roleId } = req.params;
    const rows = await RoleModulePermission.getByRole(roleId);
    return res.json(rows);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

const deleteRoleModulePermission = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await RoleModulePermission.delete(id);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Permission mapping not found" });
    }
    return res.json({ message: "Permission mapping deleted" });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

module.exports = {
  upsertRoleModulePermission,
  getRoleModulePermissions,
  deleteRoleModulePermission,
};


