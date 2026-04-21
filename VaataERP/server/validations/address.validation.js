// /validations/address.validation.js
const { body, param } = require("express-validator");

exports.customerIdParamValidation = [
  param("customerId").isInt().withMessage("customerId must be an integer"),
];

exports.addressIdParamValidation = [
  param("id").isInt().withMessage("Address ID must be an integer"),
];

exports.createAddressValidation = [
  body("address_line1")
    .notEmpty().withMessage("address_line1 is required")
    .isLength({ max: 255 }).withMessage("address_line1 must be at most 255 chars"),
  body("address_line2").optional().isLength({ max: 255 }),
  body("city").optional().isLength({ max: 100 }),
  body("state").optional().isLength({ max: 100 }),
  body("postal_code").optional().isLength({ max: 20 }),
  body("country").optional().isLength({ max: 100 }),
  body("address_type").optional().isIn(["billing", "shipping", "other"]),
  body("is_default").optional().isBoolean().withMessage("is_default must be boolean"),
];

exports.updateAddressValidation = [
  param("id").isInt().withMessage("Address ID must be an integer"),
  body("address_line1").optional().isLength({ max: 255 }),
  body("address_line2").optional().isLength({ max: 255 }),
  body("city").optional().isLength({ max: 100 }),
  body("state").optional().isLength({ max: 100 }),
  body("postal_code").optional().isLength({ max: 20 }),
  body("country").optional().isLength({ max: 100 }),
  body("address_type").optional().isIn(["billing", "shipping", "other"]),
  body("is_default").optional().isBoolean(),
];
