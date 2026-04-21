const { body, param } = require('express-validator');

exports.createRoleValidation = [
  body('name')
    .notEmpty().withMessage('Role name is required')
    .isLength({ max: 50 }).withMessage('Role name must be at most 50 characters')
];

exports.updateRoleValidation = [
  param('id').isInt().withMessage('Role ID must be an integer'),
  body('name')
    .notEmpty().withMessage('Role name is required')
    .isLength({ max: 25 }).withMessage('Role name must be at most 25 characters')
];

exports.idParamValidation = [
  param('id').isInt().withMessage('Role ID must be an integer')
];
