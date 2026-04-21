const { body, param } = require("express-validator");

exports.createOrderValidation = [
  body("order_no").notEmpty().withMessage("Order no required"),
  body("customer_name").notEmpty().withMessage("Customer name required"),
  body("employee_id").isInt().withMessage("Invalid employee id")
];

exports.updateOrderValidation = [
  param("id").isInt().withMessage("Order ID must be integer")
];

exports.updateProcessingStatusValidation = [
  param("id").isInt().withMessage("Order ID must be integer"),
  body("processing_status")
    .isIn(['Received', 'In Process', 'Under Development', 'Out of Stock', 'Ready to Ship', 'On Hold', 'Cancelled'])
    .withMessage("Invalid processing status")
];
