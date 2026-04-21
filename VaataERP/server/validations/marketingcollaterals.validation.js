const { body, param } = require("express-validator");

exports.createCollateralValidation = [
    body("collateral_name")
        .notEmpty()
        .withMessage("Collateral name is required")
        .isLength({ max: 150 })
        .withMessage("Collateral name must be max 150 chars"),

    body("type").notEmpty().withMessage("Type is required"),

    body("description").optional().isString(),

    body("language").optional().isString(),

    body("status")
        .optional()
        .isIn(["Active", "Inactive", "Archived", "Draft"])
        .withMessage("Invalid status"),
];

exports.updateCollateralValidation = [
    param("id").notEmpty().withMessage("ID is required"),

    body("collateral_name")
        .optional()
        .isLength({ max: 150 })
        .withMessage("Collateral name max 150 chars"),

    body("type").optional().isString(),

    body("language").optional().isString(),

    body("status")
        .optional()
        .isIn(["Active", "Inactive", "Archived", "Draft"])
        .withMessage("Invalid status"),
];
