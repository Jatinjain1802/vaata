// /routes/customer.routes.js
const express = require("express");
const router = express.Router();

const {
  getAllCustomers,
  getCustomerById,
  saveCustomerAllData, // ✅ ADD THIS
  createCustomer,
  updateCustomer,
  deleteCustomer,
  restoreCustomer,
  getCustomersByEmployee,
  getCustomerStats,
  bulkCreateCustomer,
} = require("../controllers/customer.controller.js");



const validate = require("../middlewares/validation.middleware.js");
const {
  createCustomerValidation,
  updateCustomerValidation,
  idParamValidation,
} = require("../validations/customer.validation.js");

const {
  requireAuth,
  isSuperAdmin,
  requirePermission,
} = require("../middlewares/authentication.middleware.js");

// List all
router.get("/get", requireAuth, requirePermission("customer", "read"), getAllCustomers);

// Get one
router.get("/get/:id", requireAuth, requirePermission("customer", "read"), idParamValidation, validate, getCustomerById);

// Get by employee
router.get("/get_by_employee/:employeeId", requireAuth, getCustomersByEmployee);

// Get stats summary
router.get("/stats/summary", requireAuth, getCustomerStats);

// Create
router.post(
  "/create",
  requireAuth,
  requirePermission("customer", "create"),
  createCustomerValidation,
  validate,
  createCustomer
);

// Bulk Create (for bulk upload)
router.post(
  "/bulk-create",
  requireAuth,
  requirePermission("customer", "create"),
  bulkCreateCustomer
);

// Update
router.put(
  "/update/:id",
  requireAuth,
  requirePermission("customer", "update"),
  updateCustomerValidation,
  validate,
  updateCustomer
);

router.post(
  "/save-all",
  requireAuth,
  requirePermission("customer", "update"),
  saveCustomerAllData
);


// Delete
router.delete(
  "/delete/:id",
  requireAuth,
  requirePermission("customer", "delete"),
  idParamValidation,
  validate,
  deleteCustomer
);

router.put(
  "/restore/:id",
  idParamValidation,
  validate,
  restoreCustomer,
);

module.exports = router;
