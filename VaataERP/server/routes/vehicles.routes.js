//routes/vehicles.route.js
const express = require("express");
const router = express.Router();

const {
  getAllVehicles,
  getVehicleById,
  getVehicleByNumber,
  createVehicle,
  updateVehicle,
  deleteVehicle,
  searchVehicles,
  filterVehicles,
  getAvailableVehicles
} = require("../controllers/vehicles.controller.js");

const validate = require("../middlewares/validation.middleware.js");
const {
  createVehicleValidation,
  updateVehicleValidation,
  idParamValidation,
  vehicleNumberParamValidation,
} = require("../validations/vehicles.validation.js");

const { requireAuth, isSuperAdmin, requirePermission } = require("../middlewares/authentication.middleware.js");

// ✅ Available vehicles route
router.get("/available", requireAuth, requirePermission("vehicles", "read"), getAvailableVehicles);

//  Search vehicles by filters
router.get("/search", requireAuth, requirePermission("vehicles", "read"), searchVehicles);

// Get all vehicles
router.get("/get", requireAuth, requirePermission("vehicles", "read"), getAllVehicles);

// Get single vehicle by ID
router.get("/get/:id", idParamValidation, validate, requireAuth, requirePermission("vehicles", "read"), getVehicleById);

// Get vehicle by number (registration no.)
router.get(
  "/get/number/:number",
  vehicleNumberParamValidation,
  validate,
  requireAuth,
  requirePermission("vehicles", "read"),
  // isSuperAdmin,
  getVehicleByNumber
);

// Create new vehicle
router.post("/create", createVehicleValidation, validate, requireAuth, requirePermission("vehicles", "create"), createVehicle);

// Update vehicle by ID
router.put("/update/:id", updateVehicleValidation, validate, requireAuth, requirePermission("vehicles", "update"), updateVehicle);

// Delete vehicle by ID
router.delete("/delete/:id", idParamValidation, validate, requireAuth, requirePermission("vehicles", "delete"), deleteVehicle);

// Filter vehicles by type or status
router.get("/filter", requireAuth, requirePermission("vehicles", "read"), filterVehicles);


module.exports = router;
