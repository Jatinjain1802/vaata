// /controllers/leaveRequest.controller.js
const LeaveRequest = require("../models/leave.model.js");
const Attendance = require("../models/attendance.model.js");
const Notification = require("../models/notification.model.js");
const Employee = require("../models/employees.model.js");
const Holiday = require("../models/holiday.model.js");
const { request } = require("express");
// const Holiday = require("../models/holiday.model.js");
// Get all leaves (with pagination)
const getAllLeaves = async (req, res) => {
  try {
    const limit = req.query.limit ? parseInt(req.query.limit) : null;
    const offset = req.query.offset ? parseInt(req.query.offset) : null;

    const results = await LeaveRequest.getAll(limit, offset);
    res.json(results);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Get leave by ID
const getLeaveById = async (req, res) => {
  try {
    const leave = await LeaveRequest.getById(req.params.id);
    if (!leave) {
      return res.status(404).json({ message: "Leave request not found" });
    }
    res.json(leave);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Get all leaves by employee
const getLeavesByEmployee = async (req, res) => {
  try {
    const results = await LeaveRequest.getByEmployeeId(req.params.employeeId);
    res.json(results);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Get all leaves by status
const getLeavesByStatus = async (req, res) => {
  try {
    const status = req.params.status;
    const results = await LeaveRequest.getByStatus(status);
    res.json(results);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Create leave request
const createLeave = async (req, res) => {
  try {
    // Destructure half_day directly from body, allow legacy half_day_type if needed
    let { employee_id, type, start_date, end_date, reason, remarks, half_day, half_day_type } = req.body;

    if (!employee_id || !type || !start_date || !end_date) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    // Handle Half Day logic
    // If frontend sends type='half-day', map it to 'Other' for DB compatibility
    // but ensure 'half_day' column is set correctly.
    if (type === "half-day" || type === "Half Day") {
      type = "Other";
      // If half_day is not provided but half_day_type is (legacy support)
      if (!half_day && half_day_type) {
        if (half_day_type === "first_half") half_day = "First";
        else if (half_day_type === "second_half") half_day = "Second";
      }
    }

    // Default half_day to None if not set
    if (!half_day) half_day = "None";

    const insertId = await LeaveRequest.create({
      employee_id,
      type,
      start_date,
      end_date,
      reason,
      remarks,
      half_day,
      status: "Pending",
      approved_by: null,
      rejected_by: null,
    });

    // --- Create CRM Notification ---
    try {
      const emp = await Employee.getById(employee_id);
      const empName = emp && emp.length > 0 ? emp[0].name : "Unknown Employee";

      const notifData = {
        title: "New Leave Request",
        message: `New leave request from ${empName} (${employee_id}) - ${type} (${half_day !== 'None' ? half_day + ' Half' : 'Full Day'})`,
        type: "info", // or 'warning', 'primary', etc.
        entity_id: insertId,
        entity_type: "leave",
      };

      await Notification.create(notifData);

      if (req.io) {
        req.io.emit("new_leave_request", notifData);
      }
    } catch (notifError) {
      console.error("Error creating leave notification:", notifError);
      // Don't fail the request if notification fails
    }

    res.status(201).json({ message: "Leave request created", leaveId: insertId });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Update leave request
const updateLeave = async (req, res) => {
  try {
    const id = req.params.id;
    const current = await LeaveRequest.getById(id);

    if (!current) {
      return res.status(404).json({ message: "Leave request not found" });
    }

    // Prepare incoming data
    let incomingData = { ...req.body };

    // Map type if needed
    if (incomingData.type === "half-day" || incomingData.type === "Half Day") {
      incomingData.type = "Other";
    }

    // Ensure half_day is handled if present
    // If legacy half_day_type is present and half_day is missing
    if (!incomingData.half_day && incomingData.half_day_type) {
      if (incomingData.half_day_type === "first_half") incomingData.half_day = "First";
      else if (incomingData.half_day_type === "second_half") incomingData.half_day = "Second";
    }

    const mergedData = { ...current, ...incomingData };

    const affected = await LeaveRequest.update(id, mergedData);
    if (affected === 0) {
      return res.status(404).json({ message: "Leave request not found" });
    }

    res.json({ message: "Leave request updated" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Delete leave request
const deleteLeave = async (req, res) => {
  try {
    const id = req.params.id;
    const current = await LeaveRequest.getById(id);

    if (!current) {
      return res.status(404).json({ message: "Leave request not found" });
    }

    const affected = await LeaveRequest.delete(id);
    if (affected === 0) {
      return res.status(404).json({ message: "Leave request not found" });
    }

    res.json({ message: "Leave request deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Approve / Reject leave request
const changeLeaveStatus = async (req, res) => {
  try {
    const id = req.params.id;
    const approver_id = req.user?.id;
    const { status, remarks } = req.body;

    console.log("🔍 Debug Info:");
    console.log("- Leave ID:", id);
    console.log("- Approver ID:", approver_id);
    console.log("- Status:", status);
    console.log("- Remarks:", remarks);
    console.log("- User object:", req.user);

    if (!["Approved", "Rejected"].includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }

    // 1. Get leave request
    const leave = await LeaveRequest.getById(id);
    if (!leave) {
      return res.status(404).json({ message: "Leave request not found" });
    }

    // 2. Update status in leaves table
    const approvedBy = status === "Approved" ? approver_id : null;
    const rejectedBy = status === "Rejected" ? approver_id : null;

    console.log("🔍 Update Values:");
    console.log("- approvedBy:", approvedBy);
    console.log("- rejectedBy:", rejectedBy);

    const affected = await LeaveRequest.changeStatus(id, status, approvedBy, rejectedBy, remarks);
    if (affected === 0) {
      return res.status(404).json({ message: "Leave request not found" });
    }

    // 3. If approved → create attendance records for each day in range
    if (status === "Approved") {
      const start = new Date(leave.start_date);
      const end = new Date(leave.end_date);

      // Fetch all holidays to check against
      // Optimization: In a real large-scale app, we'd fetch only for the range using a custom query,
      // but provided the holiday table is small (yearly holidays), getAll is acceptable.

      const holidays = await Holiday.getAll();

      // iterate all dates between start and end
      for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        // 1. Skip Sundays
        if (d.getDay() === 0) {
          console.log(`Skipping Sunday: ${d.toISOString()}`);
          continue;
        }

        const dateStr = d.toISOString().split("T")[0]; // yyyy-mm-dd

        // 2. Skip Company Holidays
        const isCompanyHoliday = holidays.some(h => {
          // ensure loose comparison or consistent formatting
          const hDate = new Date(h.date).toISOString().split("T")[0];
          return hDate === dateStr;
        });

        if (isCompanyHoliday) {
          console.log(`Skipping Holiday: ${dateStr}`);
          continue;
        }

        let work_type = null;
        if (leave.half_day === "First") work_type = "Half Day - First";
        else if (leave.half_day === "Second") work_type = "Half Day - Second";
        else work_type = "Leave";

        await Attendance.create({
          employee_id: leave.employee_id,
          date: dateStr,
          status: work_type,
          work_type: work_type,
          day_remarks: leave.reason,
          leave_id: id,
        });
      }
    }

    // --- Send Device Notification to Employee ---
    try {
      const statusText = status; // "Approved" or "Rejected"
      const approverName = req.user?.name || "Manager";

      const deviceNotifData = {
        employee_id: leave.employee_id,
        title: `Leave Request ${statusText}`,
        message: `Your leave request from ${leave.start_date} to ${leave.end_date} has been ${statusText} by ${approverName}.${remarks ? ` Remarks: ${remarks}` : ""}`,
        type: status === "Approved" ? "success" : "danger",
        entity_id: id,
        entity_type: "leave",
      };

      // Save notification to database
      await Notification.createDeviceNotification(deviceNotifData);

      // Send Socket.IO notification (for app in foreground)
      if (req.io) {
        req.io.emit(`device_notification_${leave.employee_id}`, deviceNotifData);
      }

      // Send FCM push notification (works when app is closed/background)
      try {
        const fcmService = require("../services/fcmService");
        const fcmTokens = await Notification.getFCMTokens(leave.employee_id);

        console.log(`📱 [LEAVE] FCM Tokens for employee ${leave.employee_id}:`, fcmTokens?.length || 0);

        if (fcmTokens && fcmTokens.length > 0) {
          console.log(`📱 [LEAVE] Sending FCM notification to ${fcmTokens.length} device(s)`);

          const fcmResult = await fcmService.sendMulticastNotification(
            fcmTokens,
            {
              title: deviceNotifData.title,
              body: deviceNotifData.message,
            },
            {
              entity_type: "leave",
              entity_id: String(id),
              notification_id: String(deviceNotifData.id || ''),
              type: deviceNotifData.type,
            }
          );

          console.log(`📱 [LEAVE] FCM Result:`, {
            success: fcmResult.success,
            successCount: fcmResult.successCount,
            failureCount: fcmResult.failureCount,
            invalidTokens: fcmResult.invalidTokens?.length || 0
          });

          // Remove invalid tokens if any
          if (fcmResult.invalidTokens && fcmResult.invalidTokens.length > 0) {
            console.log(`⚠️ [LEAVE] Removing ${fcmResult.invalidTokens.length} invalid FCM tokens`);
            for (const token of fcmResult.invalidTokens) {
              await Notification.deleteFCMToken(token);
            }
          }
        } else {
          console.log(`⚠️ [LEAVE] No FCM tokens found for employee ${leave.employee_id}. User may not be logged in on mobile app.`);
        }
      } catch (fcmErr) {
        console.error("❌ [LEAVE] Error sending FCM notification:", fcmErr);
        console.error("❌ [LEAVE] Error stack:", fcmErr.stack);
        // Don't fail the request if FCM fails
      }
    } catch (notifErr) {
      console.error("Error creating device notification for leave:", notifErr);
    }

    res.json({ message: `Leave request ${status.toLowerCase()}` });
  } catch (err) {
    console.error("❌ Error in changeLeaveStatus:", err);
    res.status(500).json({ message: err.message });
  }
};


module.exports = {
  getAllLeaves,
  getLeaveById,
  getLeavesByEmployee,
  getLeavesByStatus,
  createLeave,
  updateLeave,
  deleteLeave,
  changeLeaveStatus,
};
