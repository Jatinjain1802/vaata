const EmployeeRole = require("../models/employee_roles.model.js");

const getAllEmployeeRoles = async (req, res) => {
  try { 
    const results = await EmployeeRole.getAll();
    res.json(results);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const getEmployeeRoleById = async (req, res) => {
  try {
    const results = await EmployeeRole.getById(req.params.id);
    if (results.length === 0) {
      return res.status(404).json({ message: "Employee-Role mapping not found" });
    }
    res.json(results[0]);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const assignRoleToEmployee = async (req, res) => {
  try {
    const { employee_id, role_id } = req.body;

    // Prevent duplicates
    const existing = await EmployeeRole.checkExists(employee_id, role_id);
    if (existing.length > 0) {
      return res.status(400).json({ message: "Role already assigned to employee" });
    }

    const result = await EmployeeRole.assignRole(employee_id, role_id);
    res.status(201).json({
      message: "Role assigned to employee",
      id: result.insertId,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const removeRoleFromEmployee = async (req, res) => {
  try {
    const { employee_id, role_id } = req.body;

    const result = await EmployeeRole.removeRole(employee_id, role_id);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Mapping not found" });
    }
    res.json({ message: "Role removed from employee" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const deleteEmployeeRoleById = async (req, res) => {
  try {
    const result = await EmployeeRole.deleteById(req.params.id);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Mapping not found" });
    }
    res.json({ message: "Employee-Role mapping deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const getRolesByEmployee = async (req, res) => {
  try {
    const results = await EmployeeRole.getByEmployeeId(req.params.employeeId);
    res.json(results);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const getEmployeesByRole = async (req, res) => {
  try {
    const results = await EmployeeRole.getByRoleId(req.params.roleId);
    res.json(results);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = {
  getAllEmployeeRoles,
  getEmployeeRoleById,
  assignRoleToEmployee,
  removeRoleFromEmployee,
  deleteEmployeeRoleById,
  getRolesByEmployee,
  getEmployeesByRole,
};
