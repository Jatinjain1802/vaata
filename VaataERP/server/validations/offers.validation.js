// /validations/offer.validation.js
const { body, param } = require("express-validator");

// Validate :id param
exports.offerIdParamValidation = [
  param("id").isInt().withMessage("Offer ID must be an integer"),
];

// Create Offer validation
exports.createOfferValidation = [
  body("title")
    .notEmpty().withMessage("title is required")
    .isLength({ max: 150 }).withMessage("title must be at most 150 chars"),

  body("offer_type")
    .notEmpty().withMessage("offer_type is required")
    .isIn(["product","category", "territory", "referral", "bundle"])
    .withMessage("offer_type must be one of: product, territory, referral, bundle"),

  body("discount_type")
    .notEmpty().withMessage("discount_type is required")
    .isIn(["percentage", "fixed"])
    .withMessage("discount_type must be either percentage or fixed"),

  body("discount_value")
    .notEmpty().withMessage("discount_value is required")
    .isFloat({ min: 0 }).withMessage("discount_value must be >= 0"),

  body("max_discount")
    .optional()
    .isFloat({ min: 0 }).withMessage("max_discount must be >= 0"),

  body("product_code")
    .optional()
    .isString().withMessage("product_code must be a string"),

  body("territory")
    .optional()
    .isString().withMessage("territory must be a string"),

  body("referral_code")
    .optional()
    .isString().withMessage("referral_code must be a string"),

  body("min_order_value")
    .optional()
    .isFloat({ min: 0 }).withMessage("min_order_value must be >= 0"),

  body("usage_limit")
    .optional()
    .isInt({ min: 1 }).withMessage("usage_limit must be at least 1"),

  body("start_date")
    .notEmpty().withMessage("start_date is required")
    .isISO8601().withMessage("start_date must be a valid date"),

  body("end_date")
    .notEmpty().withMessage("end_date is required")
    .isISO8601().withMessage("end_date must be a valid date"),

  body("status")
    .optional()
    .isIn(["Active", "Inactive"])
    .withMessage("status must be active or inactive"),
];

// Update Offer validation
exports.updateOfferValidation = [
  param("id").isInt().withMessage("Offer ID must be an integer"),

  body("offer_name").optional().isLength({ max: 150 }),

  body("offer_type")
    .optional()
    .isIn(["product","category", "territory", "referral", "bundle"]),

  body("discount_type")
    .optional()
    .isIn(["percentage", "fixed"]),

  body("discount_value")
    .optional()
    .isFloat({ min: 0 }),

  body("max_discount")
    .optional()
    .isFloat({ min: 0 }),

  body("product_code").optional().isString(),
  body("territory").optional().isString(),
  body("referral_code").optional().isString(),
  body("min_order_value").optional().isFloat({ min: 0 }),
  body("usage_limit").optional().isInt({ min: 1 }),
  body("start_date").optional().isISO8601(),
  body("end_date").optional().isISO8601(),
  body("status").optional().isIn(["Active", "Inactive"]),
];
