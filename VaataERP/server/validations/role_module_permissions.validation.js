const { body, param } = require("express-validator");

exports.upsertValidation = [
  body("role_id").isInt().withMessage("role_id must be an integer"),
  body("module").isString().notEmpty().isLength({ max: 50 }),
  body("can_create").optional().isBoolean(),
  body("can_read").optional().isBoolean(),
  body("can_update").optional().isBoolean(),
  body("can_delete").optional().isBoolean(),
];

exports.idParamValidation = (name = "id") => [
  param(name).isInt().withMessage(`${name} must be an integer`),
];


