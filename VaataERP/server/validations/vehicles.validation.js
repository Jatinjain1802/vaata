const { body, param } = require("express-validator");

// Validation for creating a vehicle
exports.createVehicleValidation = [
  body("vehicle_number")
    .notEmpty().withMessage("Vehicle number is required")
    .isLength({ max: 50 }).withMessage("Vehicle number must be at most 50 characters"),

  body("vehicle_type")
    .notEmpty().withMessage("Vehicle type is required")
    .isIn(["Car", "Bike", "Scooty","Van", "Truck", "Other"])
    .withMessage("Invalid vehicle type"), 

  body("brand")
    .optional()
    .isLength({ max: 100 }).withMessage("Brand name must be at most 100 characters"),

  body("model")
    .optional()
    .isLength({ max: 100 }).withMessage("Model name must be at most 100 characters"),

  body("year")
    .optional()
    .isInt({ min: 1900, max: new Date().getFullYear() + 1 })
    .withMessage("Invalid year"),

  body("assigned_to")
    .optional()
    .isInt().withMessage("Assigned_to must be a valid employee ID (integer)"),

  body("assigned_date")
    .optional()
    .isISO8601().withMessage("Assigned date must be a valid date"),

  body("insurance_expiry")
    .optional()
    .isISO8601().withMessage("Insurance expiry must be a valid date"),

  body("status")
    .optional()
    .isIn(["active", "inactive", "under_maintenance"])
    .withMessage("Invalid status value"),
];

// Validation for updating a vehicle
exports.updateVehicleValidation = [
  param("id").isInt().withMessage("Vehicle ID must be an integer"),

  body("vehicle_number")
    .optional()
    .isLength({ max: 50 }).withMessage("Vehicle number must be at most 50 characters"),

  body("vehicle_type")
    .optional()
    .isIn(["Car", "Bike", "Scooty","Van", "Truck", "Other"])
    .withMessage("Invalid vehicle type"),

  body("brand")
    .optional()
    .isLength({ max: 100 }).withMessage("Brand name must be at most 100 characters"),

  body("model")
    .optional()
    .isLength({ max: 100 }).withMessage("Model name must be at most 100 characters"),

  body("year")
    .optional()
    .isInt({ min: 1900, max: new Date().getFullYear() + 1 })
    .withMessage("Invalid year"),

  body("assigned_to")
    .optional()
    .isInt().withMessage("Assigned_to must be a valid employee ID (integer)"),

  body("assigned_date")
    .optional()
    .isISO8601().withMessage("Assigned date must be a valid date"),

  body("insurance_expiry")
    .optional()
    .isISO8601().withMessage("Insurance expiry must be a valid date"),

  body("status")
    .optional()
    .isIn(["active", "inactive", "under_maintenance"])
    .withMessage("Invalid status value"),
];

// Validation for :id param
exports.idParamValidation = [
  param("id").isInt().withMessage("Vehicle ID must be an integer"),
];

// Validation for :number param (vehicle_number lookup)
exports.vehicleNumberParamValidation = [
  param("number")
    .notEmpty().withMessage("Vehicle number param is required")
    .isLength({ max: 50 }).withMessage("Vehicle number must be at most 50 characters"),
];
