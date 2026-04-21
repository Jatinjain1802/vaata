// activity_logs.controller.js
const ActivityLog = require("../models/activity_logs.model");
const { requireAuth } = require("../middlewares/authentication.middleware");

// Create a new activity log
const createActivityLog = async (req, res) => {
  try {
    const { activity_type, title, subtitle, icon, metadata } = req.body;
    const employee_id = req.user?.id || req.body.employee_id;

    if (!employee_id) {
      return res.status(400).json({ message: "Employee ID is required" });
    }

    if (!activity_type || !title) {
      return res.status(400).json({ message: "Activity type and title are required" });
    }

    const activityLog = await ActivityLog.create({
      employee_id,
      activity_type,
      title,
      subtitle,
      icon,
      metadata
    });

    res.status(201).json({
      success: true,
      data: activityLog,
      message: "Activity log created successfully"
    });
  } catch (error) {
    console.error("Error creating activity log:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message
    });
  }
};

// Get activity logs for current employee
const getMyActivityLogs = async (req, res) => {
  try {
    const employee_id = req.user?.id;

    if (!employee_id) {
      return res.status(401).json({ message: "Unauthorized: No user found" });
    }

    const logs = await ActivityLog.getByEmployeeId(employee_id);

    // Format time for display (e.g., "2 hours ago")
    const formattedLogs = logs.map(log => ({
      id: log.id,
      icon: log.icon,
      title: log.title,
      subtitle: log.subtitle,
      time: formatTimeAgo(log.created_at),
      created_at: log.created_at ? new Date(log.created_at).toISOString() : null,
      activity_type: log.activity_type,
      metadata: log.metadata
    }));

    res.status(200).json({
      success: true,
      data: formattedLogs,
      count: formattedLogs.length
    });
  } catch (error) {
    console.error("Error fetching activity logs:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message
    });
  }
};

// Get activity logs for a specific employee (admin/manager only)
const getEmployeeActivityLogs = async (req, res) => {
  try {
    const { employee_id } = req.params;

    if (!employee_id) {
      return res.status(400).json({ message: "Employee ID is required" });
    }

    const logs = await ActivityLog.getByEmployeeId(employee_id);

    const formattedLogs = logs.map(log => ({
      id: log.id,
      icon: log.icon,
      title: log.title,
      subtitle: log.subtitle,
      time: formatTimeAgo(log.created_at),
      created_at: log.created_at ? new Date(log.created_at).toISOString() : null,
      activity_type: log.activity_type,
      metadata: log.metadata
    }));

    res.status(200).json({
      success: true,
      data: formattedLogs,
      count: formattedLogs.length
    });
  } catch (error) {
    console.error("Error fetching employee activity logs:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message
    });
  }
};

// Helper function to format time ago
function formatTimeAgo(dateString) {
  const now = new Date();
  const date = new Date(dateString);
  const diffInSeconds = Math.floor((now - date) / 1000);

  if (diffInSeconds < 60) {
    return "Just now";
  }

  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) {
    return `${diffInMinutes} ${diffInMinutes === 1 ? 'minute' : 'minutes'} ago`;
  }

  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) {
    return `${diffInHours} ${diffInHours === 1 ? 'hour' : 'hours'} ago`;
  }

  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 7) {
    return `${diffInDays} ${diffInDays === 1 ? 'day' : 'days'} ago`;
  }

  const diffInWeeks = Math.floor(diffInDays / 7);
  if (diffInWeeks < 4) {
    return `${diffInWeeks} ${diffInWeeks === 1 ? 'week' : 'weeks'} ago`;
  }

  const diffInMonths = Math.floor(diffInDays / 30);
  return `${diffInMonths} ${diffInMonths === 1 ? 'month' : 'months'} ago`;
}

module.exports = {
  createActivityLog,
  getMyActivityLogs,
  getEmployeeActivityLogs
};

