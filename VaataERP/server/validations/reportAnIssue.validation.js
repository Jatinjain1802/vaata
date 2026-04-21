// /validations/reportAnIssue.validation.js
const { body, param, query } = require("express-validator");

exports.createIssueValidation = [
  body("issue_type")
    .notEmpty()
    .isIn(["appRelated", "salesAgent", "customerRelated", "other"])
    .withMessage("issue_type is required and must be one of: appRelated, salesAgent, customerRelated, other"),
  body("subject")
    .notEmpty()
    .isString()
    .trim()
    .isLength({ min: 1, max: 255 })
    .withMessage("subject is required and must be between 1 and 255 characters"),
  body("description")
    .optional()
    .isString()
    .trim()
    .withMessage("description must be a string"),
];

exports.updateIssueValidation = [
  param("id").isInt().withMessage("Issue ID must be an integer"),
  body("issue_type")
    .optional()
    .isIn(["appRelated", "salesAgent", "customerRelated", "other"])
    .withMessage("issue_type must be one of: appRelated, salesAgent, customerRelated, other"),
  body("subject")
    .optional()
    .isString()
    .trim()
    .isLength({ min: 1, max: 255 })
    .withMessage("subject must be between 1 and 255 characters"),
  body("description")
    .optional()
    .isString()
    .trim()
    .withMessage("description must be a string"),
  body("status")
    .optional()
    .isIn(["pending", "reviewed"])
    .withMessage("status must be one of: pending, reviewed"),
  body("images")
    .optional()
    .isArray()
    .withMessage("images must be an array"),
];

exports.idParamValidation = [
  param("id").isInt().withMessage("Issue ID must be an integer")
];

