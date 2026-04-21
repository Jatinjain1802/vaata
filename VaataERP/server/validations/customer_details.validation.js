const { body } = require("express-validator");

exports.createCustomerDetailsValidation = [
  body("customer_id")
    .notEmpty()
    .withMessage("customer_id is required")
    .bail(),

  body("dob")
    .notEmpty().withMessage("Date of birth is required")
    .isDate().withMessage("Invalid date format (YYYY-MM-DD)"),

  body("gender")
    .notEmpty().withMessage("Gender is required")
    .isIn(["male", "female", "other"]).withMessage("Invalid gender"),

  body("kyc_status")
    .optional()
    .isIn(["pending", "verified", "rejected"])
    .withMessage("Invalid KYC status"),

  body("aadhaar_no")
    .notEmpty().withMessage("Aadhaar number is required")
    .matches(/^[0-9]{12}$/).withMessage("Aadhaar number must be 12 digits"),

  body("pan_card_no")
    .notEmpty().withMessage("PAN card number is required")
    .matches(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/).withMessage("Invalid PAN card format"),

  body("gstin")
    .optional()
    .matches(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/)
    .withMessage("Invalid GSTIN format"),

  body("account_no")
    .notEmpty().withMessage("Account number is required")
    .matches(/^[0-9]{9,18}$/).withMessage("Account number must be 9–18 digits"),

  body("ifsc_code")
    .notEmpty().withMessage("IFSC code is required")
    .matches(/^[A-Z]{4}0[A-Z0-9]{6}$/).withMessage("Invalid IFSC code format"),

  body("account_holder_name")
    .notEmpty().withMessage("Account holder name is required"),

  body("membership_level")
    .optional()
    .isIn(["normal", "prime", "gold", "platinum"])
    .withMessage("Invalid membership level"),
];

exports.updateCustomerDetailsValidation = [
  body("customer_id").optional(),
  body("dob").optional().isDate(),

  body("gender").optional().isIn(["male", "female", "other"]),

  body("kyc_status").optional().isIn(["pending", "verified", "rejected"]),

  body("aadhaar_no")
    .optional()
    .matches(/^[0-9]{12}$/).withMessage("Aadhaar number must be 12 digits"),

  body("pan_card_no")
    .optional()
    .matches(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/).withMessage("Invalid PAN card format"),

  body("gstin")
    .optional()
    .matches(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/)
    .withMessage("Invalid GSTIN format"),

  body("account_no")
    .optional()
    .matches(/^[0-9]{9,18}$/).withMessage("Account number must be 9–18 digits"),

  body("ifsc_code")
    .optional()
    .matches(/^[A-Z]{4}0[A-Z0-9]{6}$/).withMessage("Invalid IFSC code format"),

  body("account_holder_name").optional(),

  body("membership_level")
    .optional()
    .isIn(["normal", "prime", "gold", "platinum"]),
];
