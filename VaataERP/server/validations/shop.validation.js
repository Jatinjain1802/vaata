const { body, param } = require("express-validator");

exports.customerIdParamValidation = [
  param("customerId").notEmpty().withMessage("customerId is required"),
];

exports.shopIdParamValidation = [
  param("id").isInt().withMessage("Shop ID must be an integer"),
];

// ---------------- CREATE SHOP VALIDATION ----------------
exports.createShopValidation = [
  body("shop_name")
    .notEmpty().withMessage("shop_name is required")
    .isLength({ max: 150 }).withMessage("shop_name must be at most 150 chars"),

  body("shop_address").optional().isLength({ max: 255 }),
  body("shop_city").optional().isLength({ max: 100 }),
  body("shop_state").optional().isLength({ max: 100 }),
  body("shop_postal_code").optional().isLength({ max: 20 }),

  body("incharge_name").optional().isLength({ max: 100 }),
  body("incharge_phone").optional().isLength({ max: 20 }),
  body("alternate_phone").optional().isLength({ max: 20 }),
  body("gstin").optional().isLength({ max: 50 }),

  // Added fields
  body("owner_name").optional().isLength({ max: 100 }),
  body("phone").optional().isLength({ max: 20 }),
  body("email").optional().isEmail().withMessage("Invalid email format"),
  body("country").optional().isLength({ max: 100 }),
  body("industry_type").optional().isLength({ max: 100 }),
  body("notes").optional().isLength({ max: 1000 }),

  body("status").optional().isIn(["active", "inactive"]),
];

// ---------------- UPDATE SHOP VALIDATION ----------------
exports.updateShopValidation = [
  param("id").isInt().withMessage("Shop ID must be an integer"),

  body("shop_name").optional().isLength({ max: 150 }),
  body("shop_address").optional().isLength({ max: 255 }),
  body("shop_city").optional().isLength({ max: 100 }),
  body("shop_state").optional().isLength({ max: 100 }),
  body("shop_postal_code").optional().isLength({ max: 20 }),

  body("incharge_name").optional().isLength({ max: 100 }),
  body("incharge_phone").optional().isLength({ max: 20 }),
  body("alternate_phone").optional().isLength({ max: 20 }),
  body("gstin").optional().isLength({ max: 50 }),

  // Added fields
  body("owner_name").optional().isLength({ max: 100 }),
  body("phone").optional().isLength({ max: 20 }),
  body("email").optional().isEmail().withMessage("Invalid email format"),
  body("country").optional().isLength({ max: 100 }),
  body("industry_type").optional().isLength({ max: 100 }),
  body("notes").optional().isLength({ max: 1000 }),

  body("status").optional().isIn(["active", "inactive"]),
];
