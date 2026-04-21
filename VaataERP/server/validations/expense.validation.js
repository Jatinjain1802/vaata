// /validations/expense.validation.js
const { body, param, query } = require("express-validator");

exports.createExpenseValidation = [
  body("expense_date").notEmpty().isISO8601().withMessage("Valid date required"),
  body("category").notEmpty().isIn(["fuel","travel","food","others"]).withMessage("Invalid category"),
  body("amount").notEmpty().isFloat({ min: 0.01 }).withMessage("Amount must be positive"),
  body("description").optional(),
  body("receipt_image_urls").optional().isArray().withMessage("receipt_image_urls must be an array"),
  body("from_location").optional().isString(),
  body("to_location").optional().isString(),
  body("distance_km").optional().isFloat({ min: 0 }).withMessage("distance_km must be a positive number"),
];

exports.updateExpenseValidation = [
  param("id").isInt().withMessage("Expense ID must be an integer"),
  body("expense_date").optional().isISO8601(),
  body("category").optional().isIn(["fuel","travel","food","others"]),
  body("amount").optional().isFloat({ min: 0.01 }),
  body("receipt_image_urls").optional().isArray(),
];

exports.idParamValidation = [ param("id").isInt().withMessage("Expense ID must be an integer") ];

exports.approveValidation = [
  param("id").isInt().withMessage("Expense ID must be an integer"),
  body("approved").isBoolean().withMessage("approved (true/false) is required"),
  body("rejection_reason").optional().isString(),
];
