const { body, param } = require('express-validator');

exports.createCategoryValidation = [
  body('name')
    .notEmpty().withMessage('Category name is required')
    .isLength({ max: 50 }).withMessage('Category name must be at most 50 characters')
];

exports.updateCategoryValidation = [
  param('id').isInt().withMessage('Category ID must be an integer'),
  body('name')
    .optional()
    .trim()
    .notEmpty().withMessage('Category name is required')
    .isLength({ max: 50 }).withMessage('Category name must be at most 50 characters'),
  body('is_active')
    .optional()
    .isIn([0, 1, '0', '1', true, false]).withMessage('Invalid status value')
];

exports.idParamValidation = [
  param('id').isInt().withMessage('Category ID must be an integer')
];
