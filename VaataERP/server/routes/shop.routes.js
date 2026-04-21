
// /routes/shop.routes.js
const express = require("express");
const router = express.Router();
const upload = require("../middlewares/multer.middleware.js");

const validate = require("../middlewares/validation.middleware.js");
const {
  customerIdParamValidation,
  shopIdParamValidation,
  createShopValidation,
  updateShopValidation,
} = require("../validations/shop.validation.js");

const {
  requireAuth,
  isSuperAdmin,
  requirePermission,
} = require("../middlewares/authentication.middleware.js");

const {
  createShopForCustomer,
  getShopsForCustomer,
  getShopById,
  getAllShops,
  updateShop,
  deleteShop,
  bulkCreateShops,
} = require("../controllers/shop.controller.js");

// Bulk create shops for customer
router.post(
  "/bulk-create/:customerId",
  requireAuth,
  requirePermission("shop", "create"),
  bulkCreateShops
);

// Create shop for customer
router.post(
  "/create/:customerId",
  upload.fields([
    { name: "shop_photo", maxCount: 1 },
  ]),
  customerIdParamValidation,
  createShopValidation,
  validate,
  requireAuth,
  requirePermission("shop", "create"),
  createShopForCustomer
);

// Get all shops for a customer
router.get(
  "/get/customer/id/:customerId",
  customerIdParamValidation,
  validate,
  requireAuth,
  requirePermission("shop", "read"),
  getShopsForCustomer
);

// Single shop - GET/UPDATE/DELETE
router.get(
  "/get/:id",
  shopIdParamValidation,
  validate,
  requireAuth,
  requirePermission("shop", "read"),
  getShopById
);

router.get(
  "/get",
  validate,
  requireAuth,
  requirePermission("shop", "read"),
  getAllShops
);

router.put(
  "/update/:id",
  shopIdParamValidation,
  updateShopValidation,
  validate,
  requireAuth,
  requirePermission("shop", "update"),
  updateShop
);

router.delete(
  "/delete/:id",
  shopIdParamValidation,
  validate,
  requireAuth,
  requirePermission("shop", "delete"),
  deleteShop
);

module.exports = router;
