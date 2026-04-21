//permission.controller.js
const Permission = require("../models/permissions.model.js");

// Get all permissions
const getAllPermissions = async (req, res) => {
  try {
    const results = await Permission.getAll();
    res.json(results);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Get permission by ID
const getPermissionById = async (req, res) => {
  try {
    const results = await Permission.getById(req.params.id);
    if (results.length === 0) {
      return res.status(404).json({ message: "Permission not found" });
    }
    res.json(results[0]);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Create new permission
const createPermission = async (req, res) => {
  try {
    const { name, module, description } = req.body;

    // Check if permission already exists
    const existing = await Permission.getByName(name);
    if (existing.length > 0) {
      return res.status(400).json({ message: "Permission already exists" });
    }

    const result = await Permission.create({ name, module, description });
    res
      .status(201)
      .json({ message: "Permission created", permissionId: result.insertId });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Update permission
const updatePermission = async (req, res) => {
  try {
    const { name, module, description } = req.body;
    const permissionId = req.params.id;

    // Check if another permission with same name exists
    const existing = await Permission.getByName(name);
    if (existing.length > 0 && existing[0].id != permissionId) {
      return res.status(400).json({ message: "Permission already exists" });
    }

    const result = await Permission.update(permissionId, {
      name,
      module,
      description,
    });

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Permission not found" });
    }

    res.json({ message: "Permission updated" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Delete permission
const deletePermission = async (req, res) => {
  try {
    const result = await Permission.delete(req.params.id);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Permission not found" });
    }
    res.json({ message: "Permission deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Get permissions by module
const getPermissionsByModule = async (req, res) => {
  try {
    const results = await Permission.getByModule(req.params.module);
    if (results.length === 0) {
      return res.status(404).json({ message: "No permissions found for this module" });
    }
    res.json(results);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Get all distinct modules
const getModules = async (req, res) => {
  try {
    const results = await Permission.getModules();
    res.json(results);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = {
  getAllPermissions,
  getPermissionById,
  createPermission,
  updatePermission,
  deletePermission,
  getPermissionsByModule,
  getModules,
};