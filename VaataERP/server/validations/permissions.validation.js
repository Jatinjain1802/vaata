const { body, param } = require("express-validator");

exports.createPermissionValidation = [
  body("name")
    .notEmpty().withMessage("Permission name is required")
    .isLength({ max: 100 }).withMessage("Permission name must be at most 100 characters"),

  body("module")
    .notEmpty().withMessage("Module is required")
    .isLength({ max: 50 }).withMessage("Module name must be at most 50 characters"),
];

exports.updatePermissionValidation = [
  param("id").isInt().withMessage("Permission ID must be an integer"),

  body("name")
    .notEmpty().withMessage("Permission name is required")
    .isLength({ max: 100 }).withMessage("Permission name must be at most 100 characters"),

  body("module")
    .notEmpty().withMessage("Module is required")
    .isLength({ max: 50 }).withMessage("Module name must be at most 50 characters"),
];

exports.idParamValidation = [
  param("id").isInt().withMessage("Permission ID must be an integer"),
];

exports.moduleParamValidation = [
  param("module")
    .notEmpty().withMessage("Module name is required")
    .isLength({ max: 50 }).withMessage("Module name must be at most 50 characters"),
];
