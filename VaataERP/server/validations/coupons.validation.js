const { body, param } = require("express-validator");

// param validations
exports.couponIdParamValidation = [
  param("id").isInt().withMessage("Coupon ID must be an integer"),
];

exports.couponCodeParamValidation = [
  param("code").isString().notEmpty().withMessage("Coupon code is required"),
];

// create validations
exports.createCouponValidation = [
  body("code")
    .notEmpty().withMessage("Coupon code is required")
    .isLength({ max: 50 }).withMessage("Coupon code must be at most 50 chars"),

  body("discount_type")
    .notEmpty().withMessage("Discount type is required")
    .isIn(["FLAT", "PERCENTAGE"]).withMessage("Invalid discount type"),

  body("discount_value")
    .notEmpty().withMessage("Discount value is required")
    .isFloat({ min: 0 }).withMessage("Discount value must be a positive number"),

  body("min_order_value")
    .optional()
    .isFloat({ min: 0 }).withMessage("Min order value must be a positive number"),

  body("usage_limit")
    .optional()
    .isInt().withMessage("Usage limit should be an integer"),

  body("per_user_limit")
    .optional()
    .isInt({ min: 1 }).withMessage("Per user limit must be at least 1"),

  body("start_date")
    .optional()
    .isISO8601().withMessage("Start date must be a valid date"),

  body("end_date")
    .optional()
    .isISO8601().withMessage("End date must be a valid date"),

  body("status")
    .optional()
    .isIn(["ACTIVE", "INACTIVE"]).withMessage("Status must be ACTIVE or INACTIVE"),
];

// update validations
exports.updateCouponValidation = [
  param("id").isInt().withMessage("Coupon ID must be an integer"),
  body("code").optional().isLength({ max: 50 }).withMessage("Code must be at most 50 chars"),
  body("discount_type").optional().isIn(["FLAT", "PERCENTAGE"]).withMessage("Invalid discount type"),
  body("discount_value").optional().isFloat({ min: 0 }).withMessage("Discount value must be positive"),
  body("min_order_value").optional().isFloat({ min: 0 }).withMessage("Min order value must be positive"),
  body("usage_limit").optional().isInt().withMessage("Usage limit should be an integer"),
  body("per_user_limit").optional().isInt({ min: 1 }).withMessage("Per user limit must be at least 1"),
  body("start_date").optional().isISO8601().withMessage("Start date must be a valid date"),
  body("end_date").optional().isISO8601().withMessage("End date must be a valid date"),
  body("status").optional().isIn(["ACTIVE", "INACTIVE"]).withMessage("Status must be ACTIVE or INACTIVE"),
];
