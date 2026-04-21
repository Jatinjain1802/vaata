//routes/attendance.route.js
const express = require("express");
const router = express.Router();

const validate = require("../middlewares/validation.middleware.js");
const {
  attendanceIdParamValidation,
  employeeIdParamValidation,
  createAttendanceValidation,
  updateAttendanceValidation,
} = require("../validations/attendance.validation.js");

const upload = require("../middlewares/multer.middleware.js");


const {
  requireAuth,
  isSuperAdmin,
  requirePermission,
} = require("../middlewares/authentication.middleware.js");

const {
  getAllAttendance,
  getAttendanceById,
  getAttendanceByEmployee,
  createAttendance,
  updateAttendance,
  deleteAttendance,
  getTodayAttendance,
  getMyTodayAttendance,
  getEmployeeSummary,
} = require("../controllers/attendance.controller.js");


// ✅ Create new attendance
router.post(
  "/create",
  requireAuth,
  requirePermission("attendance", "create"),
  upload.fields([{ name: "selfi_pic", maxCount: 1 }]),
  createAttendanceValidation,
  validate,
  createAttendance
);

// ✅ GET today's attendance for a SPECIFIC employee (mobile app — popup check at login)
// Query param: ?employee_id=:id
// Auth required (token is set in AsyncStorage right after login)
router.get(
  "/today",
  requireAuth,
  validate,
  getMyTodayAttendance
);

// ✅ GET all employees' attendance today (CRM dashboard use only)
router.get(
  "/today/all",
  requireAuth,
  requirePermission("attendance", "read"),
  validate,
  getTodayAttendance
);

// ✅ Get all attendance (with optional pagination / filters)
router.get(
  "/get",
  requireAuth,
  requirePermission("attendance", "read"),
  validate,
  getAllAttendance
);

// ✅ Get attendance by ID
router.get(
  "/get/:id",
  requireAuth,
  requirePermission("attendance", "read"),
  attendanceIdParamValidation,
  validate,
  getAttendanceById
);

// ✅ Get all attendance for specific employee
router.get(
  "/employee/:employeeId",
  requireAuth,
  requirePermission("attendance", "read"),
  employeeIdParamValidation,
  validate,
  getAttendanceByEmployee
);

// ✅ Update attendance by ID
router.put(
  "/update/:id",
  requireAuth,
  requirePermission("attendance", "update"),
  attendanceIdParamValidation,
  updateAttendanceValidation,
  validate,
  updateAttendance
);

// ✅ Delete attendance by ID
router.delete(
  "/delete/:id",
  requireAuth,
  requirePermission("attendance", "delete"),
  attendanceIdParamValidation,
  validate,
  deleteAttendance
);
router.get(
  "/employee/:employeeId/summary",
  //employeeIdParamValidation,
  //validate,
  getEmployeeSummary
);
module.exports = router;
