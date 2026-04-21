// /validations/attendance.validation.js
const { body, param } = require("express-validator");

// ✅ Validate attendanceId param
exports.attendanceIdParamValidation = [
  param("id").isInt().withMessage("Attendance ID must be an integer"),
];

// ✅ Validate employeeId param
exports.employeeIdParamValidation = [
];

// ✅ Create attendance validation
exports.createAttendanceValidation = [
  body("employee_id"),
  body("date")
    .notEmpty().withMessage("date is required")
    .isISO8601().withMessage("date must be a valid date (YYYY-MM-DD)"),
  body("status")
    .optional()
    .isIn(["Present","Absent","Leave","Half day","Weekly Off"])
    .withMessage("status must be present, absent, leave, or half-day"),
]; 

// ✅ Update attendance validation
exports.updateAttendanceValidation = [
  param("id").isInt().withMessage("Attendance ID must be an integer"),
  body("date")
    .optional()
    .isISO8601().withMessage("date must be a valid date (YYYY-MM-DD)"),
  body("status")
    .optional()
    .isIn(["present", "absent", "leave", "half-day"]),
];

// ✅ Check-in validation
exports.checkInValidation = [
  body("date")
    .notEmpty().withMessage("date is required")
    .isISO8601().withMessage("date must be valid (YYYY-MM-DD)"),
  body("time")
    .notEmpty().withMessage("time is required")
    .matches(/^([01]\d|2[0-3]):([0-5]\d)$/)
    .withMessage("time must be in HH:MM format"),
];

// ✅ Check-out validation
exports.checkOutValidation = [
  body("date")
    .notEmpty().withMessage("date is required")
    .isISO8601().withMessage("date must be valid (YYYY-MM-DD)"),
  body("time")
    .notEmpty().withMessage("time is required")
    .matches(/^([01]\d|2[0-3]):([0-5]\d)$/)
    .withMessage("time must be in HH:MM format"),
  body("location")
    .optional()
    .isLength({ max: 255 }),
];

// ✅ Get status by date validation
exports.getStatusValidation = [
  param("date")
    .notEmpty().withMessage("date is required")
    .isISO8601().withMessage("date must be valid (YYYY-MM-DD)"),
];
