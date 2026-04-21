// /validations/product.validation.js
const { body, param } = require("express-validator");

exports.createProductValidation = [
  body("product_name")
    .notEmpty()
    .withMessage("Product name is required")
    .isLength({ max: 255 })
    .withMessage("Product name must be at most 100 characters"),

  body("product_images")
    .optional()
    .isLength({ max: 500 })
    .withMessage("Product images URL(s) must be at most 500 characters"),

  body("brand_name")
    .optional()
    .isLength({ max: 150 })
    .withMessage("Brand name must be at most 100 characters"),

  body("stock_quantity")
    .notEmpty()
    .withMessage("Stock quantity is required")
    .isInt({ min: 0 })
    .withMessage("Stock quantity must be a non-negative integer"),

  body("category_id")
    .optional()
    .isLength({ max: 50 })
    .withMessage("Category ID must be at most 50 characters"),

  body("description").optional(),

  body("original_price")
    .notEmpty()
    .withMessage("Original price is required")
    .isFloat({ min: 0 })
    .withMessage("Original price must be a positive number"),

  body("discount_percentage")
    .optional()
    .isInt({ min: 0, max: 100 })
    .withMessage("Discount percentage must be between 0 and 100"),

  body("selling_price")
    .optional()
    .isFloat({ min: 0 })
    .withMessage("Selling price must be a positive number"),
];

exports.updateProductValidation = [
  body("product_name")
    .optional()
    .isLength({ max: 100 })
    .withMessage("Product name must be at most 100 characters"),

  body("product_images")
    .optional()
    .isLength({ max: 500 })
    .withMessage("Product images URL(s) must be at most 500 characters"),

  body("brand_name")
    .optional()
    .isLength({ max: 100 })
    .withMessage("Brand name must be at most 100 characters"),

  body("stock_quantity")
    .optional()
    .isInt({ min: 0 })
    .withMessage("Stock quantity must be a non-negative integer"),

  body("category_id")
    .optional()
    .isLength({ max: 50 })
    .withMessage("Category ID must be at most 50 characters"),

  body("description").optional(),

  body("original_price")
    .optional()
    .isFloat({ min: 0 })
    .withMessage("Original price must be a positive number"),

  body("discount_percentage")
    .optional()
    .isInt({ min: 0, max: 100 })
    .withMessage("Discount percentage must be between 0 and 100"),

  body("selling_price")
    .optional()
    .isFloat({ min: 0 })
    .withMessage("Selling price must be a positive number"),
];

