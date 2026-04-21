// validations/leads.validation.js
const { body } = require("express-validator");

// Allowed enums
const allowedStatus = ["New", "Contacted", "Converted", "Lost"];
const allowedFollowup = ["Pending", "Done"];

exports.createLeadValidation = [
  body("shop_name")
    .notEmpty().withMessage("Shop name is required")
    .isLength({ max: 255 }).withMessage("Shop name too long"),

  body("person_name")
    .notEmpty().withMessage("Person name is required")
    .isLength({ max: 255 }).withMessage("Person name too long"),

  body("phone")
    .notEmpty().withMessage("Phone is required")
    .isMobilePhone().withMessage("Invalid phone number"),

  body("email")
    .optional({ checkFalsy: true })
    .isEmail().withMessage("Invalid email"), 

  body("status")
    .optional()
    .isIn(allowedStatus).withMessage(`Status must be one of: ${allowedStatus.join(", ")}`),

  body("source")
    .optional()
    .isLength({ max: 100 }).withMessage("Source too long"),

  body("industry_type")
    .optional()
    .isLength({ max: 100 }).withMessage("Industry type too long"),

  body("next_followup_date")
    .optional()
    .isISO8601().withMessage("Next follow-up date must be valid YYYY-MM-DD"),

  body("followup_status")
    .optional()
    .isIn(allowedFollowup).withMessage(`Follow-up status must be one of: ${allowedFollowup.join(", ")}`),

  body("notes")
    .optional()
    .isLength({ max: 500 }).withMessage("Notes too long"),

  body("created_by")
    .notEmpty().withMessage("Created by is required")
    .isInt().withMessage("Created by must be an employee ID"),

];

// Separate validation for updating follow-up
exports.updateFollowupValidation = [
  body("followup_status")
    .notEmpty().withMessage("Follow-up status is required")
    .isIn(allowedFollowup).withMessage(`Must be one of: ${allowedFollowup.join(", ")}`),

  body("next_followup_date")
    .notEmpty().withMessage("Next follow-up date required")
    .isISO8601().withMessage("Must be valid YYYY-MM-DD"),
];

