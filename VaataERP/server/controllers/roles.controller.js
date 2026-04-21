// roles.controller.js
const Role = require("../models/roles.model.js");
const Permission = require("../models/permissions.model.js");
const RolePermission = require("../models/role_permissions.model.js");

const getAllRoles = async (req, res) => {
  try {
    const results = await Role.getAll();

    const filteredRoles = results.filter(
      (role) => role.name.toLowerCase() !== "super admin"
    );

    res.json(filteredRoles);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const getRoleById = async (req, res) => {
  try {
    const results = await Role.getById(req.params.id);

    if (results.length === 0) {
      return res.status(404).json({ message: "Role not found" });
    }

    if (results[0].name.toLowerCase() === "super admin") {
      return res.status(403).json({ message: "Access denied for Super Admin role" });
    }

    res.json(results[0]);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const createRole = async (req, res) => {
  try {
    const { name } = req.body;

    if (name.toLowerCase() === "super admin") {
      return res.status(403).json({ message: "Super Admin role cannot be created" });
    }

    const existingRole = await Role.getByName(name);
    if (existingRole && existingRole.length > 0) {
      return res.status(400).json({ message: "Role already exists" });
    }

    const result = await Role.create({ name });
    const newRoleId = result.insertId;

    // Assign default "read" permissions for all modules
    const readPermissions = await Permission.getAll(); // Get all permissions
    // Filter for action = 'read' (assuming getAll returns action column now)
    // Since getAll returns all columns, we can filter in JS or add a method in model.
    // Let's filter in JS for simplicity or use a query if performance matters.
    // Actually, let's just query directly or filter.
    // Wait, Permission.getAll() returns all rows.

    // Better: Get IDs of all 'read' permissions
    const allPermissions = await Permission.getAll();
    const readPermissionIds = allPermissions
      .filter(p => p.action === 'read')
      .map(p => p.id);

    if (readPermissionIds.length > 0) {
      await RolePermission.bulkAssign(newRoleId, readPermissionIds);
    }

    res.status(201).json({ message: "Role created with default read permissions", roleId: newRoleId });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const updateRole = async (req, res) => {
  try {
    const { name, status } = req.body;
    const roleId = req.params.id;

    const currentRole = await Role.getById(roleId);
    if (!currentRole || currentRole.length === 0) {
      return res.status(404).json({ message: "Role not found" });
    }

    if (currentRole[0].name.toLowerCase() === "super admin") {
      return res.status(403).json({ message: "Super Admin role cannot be updated" });
    }

    if (name && name.toLowerCase() === "super admin") {
      return res.status(403).json({ message: "Cannot rename role to Super Admin" });
    }

    if (name) {
      const existingRole = await Role.getByName(name);
      if (existingRole.length > 0 && existingRole[0].id != roleId) {
        return res.status(400).json({ message: "Role already exists" });
      }
    }

    // ✅ Pass both name + status to update query
    const updatedName = name || currentRole[0].name;
    const updatedStatus = status || currentRole[0].status;

    const result = await Role.update(roleId, {
      name: updatedName,
      status: updatedStatus,
    });

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Role not found" });
    }

    res.json({ message: "Role updated successfully" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const deleteRole = async (req, res) => {
  try {
    const roleId = req.params.id;

    const currentRole = await Role.getById(roleId);
    if (!currentRole || currentRole.length === 0) {
      return res.status(404).json({ message: "Role not found" });
    }

    if (currentRole[0].name.toLowerCase() === "super admin") {
      return res.status(403).json({ message: "Super Admin role cannot be deleted" });
    }

    const result = await Role.delete(roleId);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Role not found" });
    }
    res.json({ message: "Role deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = {
  getAllRoles,
  getRoleById,
  createRole,
  updateRole,
  deleteRole,
};
