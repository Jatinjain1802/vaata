// /routes/address.routes.js
const express = require("express");
const router = express.Router();

const validate = require("../middlewares/validation.middleware.js");
const {
  customerIdParamValidation,
  addressIdParamValidation,
  createAddressValidation,
  updateAddressValidation,
} = require("../validations/address.validation.js");

const {
  requireAuth,
  isSuperAdmin,
  isAgent,
  isManager,
  requirePermission,
} = require("../middlewares/authentication.middleware.js");

const {
  getAddressesForCustomer,
  createAddressForCustomer,
  getAddressById,
  getAllAddress,
  updateAddress,
  deleteAddress,
} = require("../controllers/address.controller.js");


router.post(
  "/create/:customerId",
  customerIdParamValidation,
  createAddressValidation,
  validate,
  requireAuth,
  requirePermission("address", "create"),
  createAddressForCustomer
);


router.get(
  "/get/customer/id/:customerId/",
  customerIdParamValidation,
  validate,
  requireAuth,
  requirePermission("address", "read"),
  getAddressesForCustomer
);

// Single address - GET/UPDATE/DELETE
router.get(
  "/get/:id",
  addressIdParamValidation,
  validate,
  requireAuth,
  requirePermission("address", "read"),
  getAddressById
);

router.get(
  "/get",
  validate,
  requireAuth,
  requirePermission("address", "read"),
  getAllAddress
);

router.put(
  "/update/:id",
  updateAddressValidation,
  validate,
  requireAuth,
  requirePermission("address", "update"),
  updateAddress
);

router.delete(
  "/delete/:id",
  addressIdParamValidation,
  validate,
  requireAuth,
  requirePermission("address", "delete"),
  deleteAddress
);

module.exports = router;
