const { body } = require("express-validator");

exports.createEmployeeDetailsValidation = [
  body("employee_id")
    .notEmpty()
    .withMessage("employee_id is required")
    .bail(),

  body("date_of_birth")
    .optional({ checkFalsy: true })
    .isDate().withMessage("Invalid date format (YYYY-MM-DD)"),

  body("address").notEmpty().withMessage("Address is required"),
  // body("country").notEmpty().withMessage("Country is required"),
  body("state").notEmpty().withMessage("State is required"),
  body("city").notEmpty().withMessage("City is required"),

  body("pin_code")
    .notEmpty().withMessage("Pin code is required"),
  // .matches(/^[0-9]{6}$/).withMessage("Pin code must be 6 digits"),

  body("driving_license")
    .optional({ checkFalsy: true }),
  // .matches(/^[A-Z0-9]{10,16}$/i)
  // .withMessage("Driving license must be 10–16 characters"),

  body("pan_card_no")
    .optional({ checkFalsy: true })
    .matches(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/).withMessage("Invalid PAN card format"),

  body("aadhar_no")
    .optional({ checkFalsy: true })
    .matches(/^[0-9]{12}$/).withMessage("Aadhar number must be 12 digits"),

  body("account_number")
    .optional({ checkFalsy: true })
    .matches(/^[0-9]{9,18}$/).withMessage("Account number must be 9–18 digits"),

  body("ifsc_code")
    .optional({ checkFalsy: true })
    .matches(/^[A-Z]{4}0[A-Z0-9]{6}$/).withMessage("Invalid IFSC code format"),

  body("ac_holder_name").optional({ checkFalsy: true }),

  body("bank_name")
    .optional({ checkFalsy: true })
    .isString()
    .withMessage("Bank name must be a valid text"),
];

exports.updateEmployeeDetailsValidation = [
  body("employee_id").optional(),

  body("mobile").optional({ checkFalsy: true })
    .matches(/^[0-9]{10,15}$/).withMessage("Mobile must be 10–15 digits"),

  body("date_of_birth").optional(),

  body("pin_code").optional({ checkFalsy: true })
    .matches(/^[0-9]{6}$/).withMessage("Pin code must be 6 digits"),

  body("pan_card_no").optional({ checkFalsy: true })
    .matches(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/).withMessage("Invalid PAN card format"),

  body("aadhar_no").optional({ checkFalsy: true })
    .matches(/^[0-9]{12}$/).withMessage("Aadhar must be 12 digits"),

  body("account_number").optional({ checkFalsy: true })
    .matches(/^[0-9]{9,18}$/).withMessage("Account number must be 9–18 digits"),

  body("ifsc_code").optional({ checkFalsy: true })
    .matches(/^[A-Z]{4}0[A-Z0-9]{6}$/).withMessage("Invalid IFSC code format"),


  // other fields → only optional existence checks
  body("address").optional(),
  body("country").optional(),
  body("state").optional(),
  body("city").optional(),
  // body("driving_license").optional(),
  body("driving_license").optional({ checkFalsy: true })
    .matches(/^[A-Z0-9]{10,16}$/i)
    .withMessage("Driving license must be 10–16 characters"),

  body("ac_holder_name").optional(),

  body("bank_name").optional().isString().withMessage("Bank name must be text"),
];
