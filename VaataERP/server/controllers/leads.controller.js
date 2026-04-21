// controllers/leads.controller.js
const Leads = require("../models/leads.model");

// Create new lead
const createLead = async (req, res) => {
  try {
    // backend will always use employee_id for created_by
    const createdBy = req.user ? req.user.employee_id : null;
    const data = { ...req.body, created_by: createdBy };
    // console.log(data);
    await Leads.create(data, res, req);
  } catch (err) {
    console.error("Error in createLead controller:", err);
    res.status(500).json({ error: "Internal Server Error" });
  }
};

// Get all leads
const getAllLeads = async (req, res) => {
  try {
    await Leads.getAll(req, res);
  } catch (err) {
    console.error("Error in getAllLeads controller:", err);
    res.status(500).json({ error: "Internal Server Error" });
  }
};

// Get lead by ID
const getLeadById = async (req, res) => {
  try {
    await Leads.getById(req, res);
  } catch (err) {
    console.error("Error in getLeadById controller:", err);
    res.status(500).json({ error: "Internal Server Error" });
  }
};

// Update lead
const updateLead = async (req, res) => {
  try {
    await Leads.update(req, res);
  } catch (err) {
    console.error("Error in updateLead controller:", err);
    res.status(500).json({ error: "Internal Server Error" });
  }
};

// Delete lead
const deleteLead = async (req, res) => {
  try {
    await Leads.delete(req, res);
  } catch (err) {
    console.error("Error in deleteLead controller:", err);
    res.status(500).json({ error: "Internal Server Error" });
  }
};

// Update follow-up status
const updateFollowup = async (req, res) => {
  try {
    await Leads.updateFollowup(req, res);
  } catch (err) {
    console.error("Error in updateFollowup controller:", err);
    res.status(500).json({ error: "Internal Server Error" });
  }
};

// Get leads by employee ID
const getLeadsByEmployeeId = async (req, res) => {
  try {
    const { employeeId } = req.params;
    const {
      page = 1,
      limit = 10,
      search = '',
      sortBy = 'date',
      sortOrder = 'desc',
      startDate,
      endDate,
      status
    } = req.query;

    const offset = (parseInt(page) - 1) * parseInt(limit);
    const options = {
      limit: parseInt(limit),
      offset,
      search,
      sortBy,
      sortOrder,
      startDate,
      endDate,
      status
    };

    const leads = await Leads.getByEmployeeId(employeeId, options);

    res.status(200).json({
      success: true,
      data: leads,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        count: leads.length
      }
    });
  } catch (err) {
    console.error("Error in getLeadsByEmployeeId controller:", err);
    res.status(500).json({ error: "Internal Server Error" });
  }
};

// Get Lead Statistics
const getLeadStats = async (req, res) => {
  try {
    const { employee_id, search, startDate, endDate } = req.query;
    // If employee requests, force their ID unless admin or specific permission (simplifying to authenticated user for now)
    // The user ID comes from req.user usually, but here we might accept query param or use req.user.id
    // Previous code used req.params.employeeId for getLeads.
    // Let's use the one passed in query or fallback to req.user.id if available
    const targetEmployeeId = employee_id || (req.user ? req.user.id : null);

    // Note: If request comes from 'getLeadsByEmployeeId' route pattern, we use param. 
    // Here it's a separate stats route.

    const options = {
      search,
      startDate,
      endDate
    };

    const stats = await Leads.getStats(targetEmployeeId, options);

    res.status(200).json({
      success: true,
      data: stats,
    });
  } catch (error) {
    console.error("Error getting lead stats:", error);
    res.status(500).json({
      success: false,
      message: "Failed to get statistics",
      error: error.message,
    });
  }
};

module.exports = {
  createLead,
  getAllLeads,
  getLeadById,
  updateLead,
  deleteLead,
  updateFollowup,
  getLeadsByEmployeeId,
  getLeadStats,
};
