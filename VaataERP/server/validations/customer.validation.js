// /validations/customer.validation.js
const { body, param } = require("express-validator");

exports.createCustomerValidation = [
  body("name")
    .notEmpty().withMessage("Customer name is required")
    .isLength({ max: 100 }).withMessage("Name must be at most 100 characters"),
  body("email")
    .notEmpty().withMessage("Email is required")
    .isEmail().withMessage("Invalid email")
    .isLength({ max: 100 }).withMessage("Email must be at most 100 characters"),
  body("phone")
    .optional()
    .isLength({ max: 20 }).withMessage("Phone must be at most 20 characters"),
  body("address")
    .optional()
    .isLength({ max: 255 }).withMessage("Address must be at most 255 characters"),
  body("state")
    .optional()
    .isLength({ max: 100 }).withMessage("State must be at most 100 characters"),
  body("city")
    .optional()
    .isLength({ max: 100 }).withMessage("City must be at most 100 characters"),
  body("refer_by")
    .optional()
    .isLength({ max: 50 }).withMessage("Refer By must be at most 50 characters"),
];

exports.updateCustomerValidation = [
  body("name")
    .optional()
    .isLength({ max: 100 }).withMessage("Name must be at most 100 characters"),
  body("email")
    .optional()
    .isEmail().withMessage("Invalid email")
    .isLength({ max: 100 }).withMessage("Email must be at most 100 characters"),
  body("phone")
    .optional()
    .isLength({ max: 20 }).withMessage("Phone must be at most 20 characters"),
  body("address")
    .optional()
    .isLength({ max: 255 }).withMessage("Address must be at most 255 characters"),
  body("state")
    .optional()
    .isLength({ max: 100 }).withMessage("State must be at most 100 characters"),
  body("city")
    .optional()
    .isLength({ max: 100 }).withMessage("City must be at most 100 characters"),
  body("refer_by")
    .optional()
    .isLength({ max: 50 }).withMessage("Refer By must be at most 50 characters"),
];

exports.idParamValidation = [
  param("id")
    .notEmpty().withMessage("ID is required")
  // Remove .isInt() to allow string IDs like "CUS001"
  //.isInt().withMessage("ID must be an integer"),
];
