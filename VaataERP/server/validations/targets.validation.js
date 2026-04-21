const { body, param, query } = require("express-validator");

exports.createTargetValidation = [
   body("month")
    .notEmpty()
    .withMessage("month is required")
    .matches(/^\d{4}-\d{2}$/)
    .withMessage("month must be in YYYY-MM format"),
  body("target_visits")
    .optional()
    .isInt({ min: 0 })
    .withMessage("target_visits must be positive integer"),
  body("notes").optional().isString(),
  body("status")
    .optional()
    .isIn(["Active", "Inactive"])
    .withMessage("Invalid status"),
];

exports.updateTargetValidation = [
  param("id").notEmpty().withMessage("ID is required").isInt().withMessage("id must be integer"),
  body("month").optional().matches(/^\d{4}-\d{2}$/).withMessage("month must be YYYY-MM"),
  body("target_visits").optional().isInt({ min: 0 }).withMessage("target_visits must be positive integer"),
  body("notes").optional().isString(),
  body("status").optional().isIn(["Active", "Inactive"]).withMessage("Invalid status"),
];

exports.idParamValidation = [param("id").notEmpty().withMessage("ID is required").isInt().withMessage("id must be integer")];

exports.monthlyReportValidation = [
  query("month")
    .notEmpty()
    .withMessage("month is required")
    .matches(/^\d{4}-\d{2}$/)
    .withMessage("month must be in YYYY-MM format"),
];

exports.previousMonthsReportValidation = [
  query("month")
    .notEmpty()
    .withMessage("month is required")
    .matches(/^\d{4}-\d{2}$/)
    .withMessage("month must be in YYYY-MM format"),
  query("employee_id")
    .notEmpty()
    .withMessage("employee_id is required")
];