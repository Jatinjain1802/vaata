// /routes/coupon.routes.js
const express = require("express");
const router = express.Router();

const validate = require("../middlewares/validation.middleware.js");
const {
  couponIdParamValidation,
  couponCodeParamValidation,
  createCouponValidation,
  updateCouponValidation,
} = require("../validations/coupons.validation.js");

const {
  requireAuth,
  isSuperAdmin,
  requirePermission,
} = require("../middlewares/authentication.middleware.js");

const {
  createCoupon,
  getAllCoupons,
  getCouponByCode,
  updateCoupon,
  deleteCoupon,
  updateCouponStatus
} = require("../controllers/coupons.controller.js");

// Create a new coupon
router.post(
  "/create",
  requireAuth,
  requirePermission("coupons", "create"),
  createCouponValidation,
  validate,
  createCoupon
);

// Get all coupons
router.get(
  "/get",
  requireAuth,
  requirePermission("coupons", "read"),
  validate,
  getAllCoupons
);

// Get coupon by code
router.get(
  "/get/code/:code",
  requireAuth,
  requirePermission("coupons", "read"),
  couponCodeParamValidation,
  validate,
  getCouponByCode
);

// Update coupon
router.put(
  "/update/:id",
  requireAuth,
  requirePermission("coupons", "update"),
  couponIdParamValidation,
  updateCouponValidation,
  validate,
  updateCoupon
);
router.put(
  "/update/status/:id",
  requireAuth,
  requirePermission("coupons", "update"),
  couponIdParamValidation,
  validate,
  updateCouponStatus
);

// Delete coupon
router.delete(
  "/delete/:id",
  requireAuth,
  requirePermission("coupons", "delete"),
  couponIdParamValidation,
  validate,
  deleteCoupon
);

module.exports = router;
