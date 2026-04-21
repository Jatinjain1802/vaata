//role_permission.controller.js
const RolePermission = require("../models/role_permissions.model.js");

//  Get all role-permission mappings
const getAllRolePermissions = async (req, res) => {
  try {
    const results = await RolePermission.getAll();
    res.json(results);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Assign a permission to a role
const assignPermission = async (req, res) => {
  try {
    const { role_id, permission_id } = req.body;

    // Check if already assigned
    const exists = await RolePermission.hasPermission(role_id, permission_id);
    if (exists) {
      return res.status(400).json({ message: "Permission already assigned to role" });
    }

    const result = await RolePermission.assign(role_id, permission_id);
    res.status(201).json({
      message: "Permission assigned to role",
      id: result.insertId,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

//  Remove a permission from a role
const removePermission = async (req, res) => {
  try {
    const { role_id, permission_id } = req.body;

    const result = await RolePermission.remove(role_id, permission_id);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Mapping not found" });
    }

    res.json({ message: "Permission removed from role" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

//  Get all permissions for a role
const getPermissionsByRole = async (req, res) => {
  try {
    const roleId = req.params.roleId;
    const results = await RolePermission.getPermissionsByRole(roleId);
    res.json(results);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

//  Get all roles for a permission
const getRolesByPermission = async (req, res) => {
  try {
    const permissionId = req.params.permissionId;
    const results = await RolePermission.getRolesByPermission(permissionId);
    res.json(results);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

//  Check if a role has a specific permission
const checkRolePermission = async (req, res) => {
  try {
    const { role_id, permission_id } = req.body;

    const hasPermission = await RolePermission.hasPermission(role_id, permission_id);
    res.json({ role_id, permission_id, hasPermission });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Bulk assign permissions
const bulkAssignPermissions = async (req, res) => {
  try {
    const { role_id, permission_ids } = req.body;

    if (!role_id || !Array.isArray(permission_ids)) {
      return res.status(400).json({ message: "Invalid input" });
    }

    await RolePermission.bulkAssign(role_id, permission_ids);
    res.json({ message: "Permissions updated successfully" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = {
  getAllRolePermissions,
  assignPermission,
  removePermission,
  getPermissionsByRole,
  getRolesByPermission,
  checkRolePermission,
  bulkAssignPermissions,
};
