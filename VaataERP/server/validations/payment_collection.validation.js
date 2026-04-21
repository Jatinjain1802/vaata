const { body } = require("express-validator");

exports.createPaymentValidation = [
    body("order_id")
        .notEmpty()
        .withMessage("Order ID is required")
        .isInt()
        .withMessage("Order ID must be a valid integer"),

    body("amount")
        .notEmpty()
        .withMessage("Amount is required")
        .isFloat({ min: 0.01 })
        .withMessage("Amount must be a positive number"),

    body("payment_method")
        .notEmpty()
        .withMessage("Payment method is required"),

    body("payment_date")
        .optional()
        .isISO8601()
        .withMessage("Payment date must be a valid date"),

    body("notes")
        .optional()
        .isLength({ max: 500 })
        .withMessage("Notes cannot exceed 500 characters")
];
