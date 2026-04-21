// /validations/leave_request.validation.js
const { body, param } = require("express-validator");

// Validation for creating a leave request
exports.createLeaveValidation = [
  body("employee_id")
    .notEmpty().withMessage("Employee ID is required"),

  body("type")
    .notEmpty().withMessage("Leave type is required")
    .isIn(["Casual", "Sick", "Other", "Half Day"])
    .withMessage("Leave type must be one of: Casual, Sick, Other, Half Day"),

  body("start_date")
    .notEmpty().withMessage("Start date is required")
    .isISO8601().withMessage("Start date must be a valid date"),

  body("end_date")
    .notEmpty().withMessage("End date is required")
    .isISO8601().withMessage("End date must be a valid date"),

  body("reason")
    .optional()
    .isLength({ max: 500 }).withMessage("Reason must be at most 500 characters"),
];

// Validation for updating a leave request
exports.updateLeaveValidation = [
  param("id")
    .isInt().withMessage("Leave request ID must be an integer"),

  body("type")
    .optional()
    .isIn(["Casual", "Sick", "Other"]).withMessage("Leave type must be one of: Casual, Sick, Other"),

  body("start_date")
    .optional()
    .isISO8601().withMessage("Start date must be a valid date"),

  body("end_date")
    .optional()
    .isISO8601().withMessage("End date must be a valid date"),

  body("reason")
    .optional()
    .isLength({ max: 500 }).withMessage("Reason must be at most 500 characters"),

  body("status")
    .optional()
    .isIn(["Pending", "Approved", "Rejected"]).withMessage("Status must be one of: Pending, Approved, Rejected"),

  body("approved_by")
    .optional()
    .isInt().withMessage("Approved by must be an integer"),
];

// Validate ID parameter
exports.idParamValidation = [
  param("id")
    .isInt().withMessage("Leave request ID must be an integer"),
];
