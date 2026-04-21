// /controllers/attendance.controller.js
const Attendance = require("../models/attendance.model.js");
const Leave = require("../models/leave.model.js");
const Notification = require("../models/notification.model.js");
const { getAllHolidaysData } = require("../controllers/holiday.controller");
const path = require("path");
const fs = require("fs");


// ✅ Helper to extract HH:MM:SS from ISO string
const extractTime = (isoString) => {
  if (!isoString) return null;
  if (typeof isoString === 'string' && isoString.includes('T')) {
    return isoString.split('T')[1].substring(0, 8); // Extracts HH:MM:SS
  }
  return isoString;
};

// ✅ Get all attendance (with pagination)
const getAllAttendance = async (req, res) => {
  try {
    const limit = req.query.limit ? parseInt(req.query.limit) : null;
    const offset = req.query.offset ? parseInt(req.query.offset) : null;

    const results = await Attendance.getAll(limit, offset);
    res.json(results);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// controllers/attendance.controller.js
const getTodayAttendance = async (req, res) => {
  try {
    const results = await Attendance.getToday();
    res.json(results);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ✅ Get today's attendance for a specific employee (mobile app login check)
// Route: GET /api/attendance/today?employee_id=:id
const getMyTodayAttendance = async (req, res) => {
  try {
    const employeeId = req.query.employee_id;

    if (!employeeId) {
      return res.status(400).json({ message: 'employee_id query param is required' });
    }

    const record = await Attendance.getTodayByEmployee(employeeId);

    if (!record) {
      // No attendance record today → popup should show
      return res.status(200).json({ hasCheckedIn: false, record: null });
    }

    // Record exists; check_in_time tells us if they have actually checked in
    return res.status(200).json({
      hasCheckedIn: !!record.check_in_time,
      record,
    });
  } catch (err) {
    console.error('Error in getMyTodayAttendance:', err.message);
    res.status(500).json({ message: err.message });
  }
};

// ✅ Get attendance by ID
const getAttendanceById = async (req, res) => {
  try {
    const attendance = await Attendance.getById(req.params.id);
    if (!attendance) {
      return res.status(404).json({ message: "Attendance record not found" });
    }
    res.json(attendance);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ✅ Get all attendance by employee
const getAttendanceByEmployee = async (req, res) => {
  try {
    const employeeId = req.params.employeeId;
    const limit = req.query.limit ? parseInt(req.query.limit) : null;
    const offset = req.query.offset ? parseInt(req.query.offset) : null;

    const results = await Attendance.getByEmployee(employeeId, limit, offset);
    res.json(results);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ✅ Create / Upsert attendance
const createAttendance = async (req, res) => {
  try {
    const jsonData = { ...req.body };

    console.log("json", jsonData);

    // Ensure latitude, longitude, and batteryPercentage are captured
    if (req.body.latitude) jsonData.latitude = req.body.latitude;
    if (req.body.longitude) jsonData.longitude = req.body.longitude;
    // Handle potential typo from client side if necessary, otherwise expect correct key
    if (req.body.battery_percentage) jsonData.battery_percentage = req.body.battery_percentage;

    // Fix time format
    if (jsonData.check_in_time) jsonData.check_in_time = extractTime(jsonData.check_in_time);
    if (jsonData.check_out_time) jsonData.check_out_time = extractTime(jsonData.check_out_time);

    if (req.files?.selfi_pic) {
      jsonData.selfi_pic = req.files.selfi_pic[0].filename;
    }
    // console.log(jsonData);

    if (!jsonData.employee_id || !jsonData.date) {
      return res.status(400).json({ message: "Missing required fields: employee_id, date" });
    }

    const insertId = await Attendance.create(jsonData);

    // Create Notification and Broadcast
    // Use req.user.name if available, otherwise fallback to employee_id
    const employeeName = req.user?.name || jsonData.employee_id;

    // Use server time for notification to ensure accuracy of "when received"
    // and avoid issues with client-sent time formats/timezones.
    const now = new Date();
    const displayTime = now.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });

    const notificationData = {
      title: "Attendance Update",
      message: `${employeeName} has marked attendance (${jsonData.status || 'Present'}) for ${jsonData.date} at ${displayTime}`,
      type: "info",
      entity_id: insertId,
      entity_type: "attendance",
    };

    await Notification.create(notificationData);

    if (req.io) {
      req.io.emit("new_attendance", notificationData);
    }

    res.status(201).json({ message: "Attendance record created/updated", attendanceId: insertId });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ✅ Update attendance
const updateAttendance = async (req, res) => {
  try {
    const id = req.params.id;

    // 1️⃣ Get the current record
    const current = await Attendance.getById(id);
    if (!current || current.length === 0) {
      return res.status(404).json({ message: "Attendance record not found" });
    }

    const updates = { ...req.body };

    // Fix time format
    if (updates.check_in_time) updates.check_in_time = extractTime(updates.check_in_time);
    if (updates.check_out_time) updates.check_out_time = extractTime(updates.check_out_time);

    if (req.files?.selfi_pic && req.files.selfi_pic[0]) {
      updates.selfi_pic = req.files.selfi_pic[0].filename;

      const oldSelfie = current[0]?.selfi_pic;
      if (oldSelfie) {
        const oldPicPath = path.join(__dirname, "..", "uploads", "attendance_selfi", oldSelfie);

        fs.unlink(oldPicPath, (err) => {
          if (err) {
            console.error("Error deleting old attendance selfie:", err);
          } else {
            console.log("Old attendance selfie deleted:", oldPicPath);
          }
        });
      } else {
        console.warn("Old attendance selfie not found:", oldPicPath);
      }
    }

    await Attendance.update(id, updates);

    // ✅ Notification Logic for Check-Out (if check_out_time is updated)
    if (updates.check_out_time) {
      try {
        const employeeName = req.user?.name || current[0]?.employee_id || "Employee";

        const now = new Date();
        const displayTime = now.toLocaleTimeString('en-US', {
          hour: 'numeric',
          minute: '2-digit',
          hour12: true
        });

        const notificationData = {
          title: "Attendance Check-Out",
          message: `${employeeName} has checked out at ${displayTime}`,
          type: "info",
          entity_id: id,
          entity_type: "attendance", // Keep entity_type as attendance so CRM filters it correctly
        };

        await Notification.create(notificationData);

        if (req.io) {
          req.io.emit("new_attendance", notificationData);
        }
      } catch (notifErr) {
        console.error("Error sending check-out notification:", notifErr);
        // Don't block the response if notification fails
      }
    }

    res.json({ message: "Attendance record updated successfully" });

  } catch (err) {
    console.error("Error updating attendance:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

// ✅ Delete attendance
const deleteAttendance = async (req, res) => {
  try {
    const id = req.params.id;
    const current = await Attendance.getById(id);

    if (!current) {
      return res.status(404).json({ message: "Attendance record not found" });
    }

    const affected = await Attendance.delete(id);
    if (affected === 0) {
      return res.status(404).json({ message: "Attendance record not found" });
    }

    res.json({ message: "Attendance record deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ✅ Get attendance status by date
const getStatusByDate = async (req, res) => {
  try {
    const { employeeId, date } = req.params;

    if (!employeeId || !date) {
      return res.status(400).json({ message: "Missing required parameters: employeeId, date" });
    }

    const status = await Attendance.getStatusByDate(employeeId, date);
    if (!status) {
      return res.status(404).json({ message: "No attendance record found for given date" });
    }

    res.json(status);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const getEmployeeSummary = async (req, res) => {
  try {
    const employeeId = req.params.employeeId;
    const monthParam = req.query.month; // e.g. '2025-10'

    if (!employeeId) {
      return res.status(400).json({ message: "Employee ID is required" });
    }

    const now = new Date();
    // Accept either "month=YYYY-MM" OR separate "year" & "month"
    let year, month;
    if (req.query.month && req.query.month.includes("-")) {
      // monthParam like "2025-05"
      [year, month] = req.query.month.split("-").map(Number);
    } else {
      // separate year & month query params
      year = parseInt(req.query.year) || now.getFullYear();
      month = parseInt(req.query.month) || now.getMonth() + 1;
    }

    // Ensure month is valid
    if (!year || !month) {
      return res.status(400).json({ message: "Invalid year or month" });
    }

    const monthStr = `${year}-${month.toString().padStart(2, "0")}`;

    // ✅ Get counts
    const attendanceCounts = await Attendance.getAttendanceCount(employeeId, monthStr);
    const leaveCount = await Leave.getLeaveCount(employeeId, monthStr);
    const pendingLeaves = await Leave.getPendingLeavesByEmployee(employeeId, monthStr);
    const pendingLeaveCount = pendingLeaves.length;


    // ✅ Get total holidays using your holiday controller logic
    const holidays = await getAllHolidaysData(year, month);

    // Deduplicate holidays by date to avoid double counting (e.g. Holiday on Sunday)
    const uniqueHolidayDates = new Set(holidays.map(h => {
      let d = h.date;
      if (d instanceof Date) {
        // Convert Date object to YYYY-MM-DD string
        const pad = n => (n < 10 ? `0${n}` : `${n}`);
        return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
      }
      return d; // Already a string (from generateSundays)
    }));
    const holidayCount = uniqueHolidayDates.size;

    // ✅ Calculate total days and working days
    // CRM Logic: Total Days - Holidays (Sundays included in holidayCount). Leaves are NOT subtracted.
    const totalDaysInMonth = new Date(year, month, 0).getDate();
    const workingDays = totalDaysInMonth - holidayCount;

    res.json({
      employeeId,
      month: monthStr,
      presentCount: attendanceCounts.presentCount,
      absentCount: attendanceCounts.absentCount,
      halfDayCount: attendanceCounts.halfDayCount,
      leaveCount,
      holidayCount,
      totalDaysInMonth,
      workingDays,
      pendingLeaveCount,
    });
  } catch (err) {
    console.error("Error in getEmployeeSummary:", err.message);
    res.status(500).json({ message: err.message });
  }
};


module.exports = {
  getAllAttendance,
  getAttendanceById,
  getAttendanceByEmployee,
  getEmployeeSummary,
  createAttendance,
  updateAttendance,
  deleteAttendance,
  getStatusByDate,
  getTodayAttendance,
  getMyTodayAttendance,
};
