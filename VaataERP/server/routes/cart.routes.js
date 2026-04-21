// /routes/cart.routes.js
const express = require("express");
const router = express.Router();

const {
  requireAuth,
  requirePermission,
} = require("../middlewares/authentication.middleware.js");

const {
  getApplicableOffers,
  getApplicableCoupons,
  calculateCartTotal,
} = require("../controllers/cart.controller.js");

// Get applicable offers for cart
router.get(
  "/offers",
  requireAuth,
  getApplicableOffers
);

// Get applicable coupons for cart
router.get(
  "/coupons",
  requireAuth,
  getApplicableCoupons
);

// Calculate cart total with offers and coupons
router.post(
  "/calculate",
  requireAuth,
  calculateCartTotal
);

module.exports = router;

