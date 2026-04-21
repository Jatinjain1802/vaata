// JATIN CODE BELOW THIS LINE
// Jatin
const express = require("express");
const router = express.Router();
const {
  servePaymentPage,
  handlePaymentWebhook,
  verifyPaymentManually,
} = require("../controllers/payment.controller.js");
const { requireAuth, requirePermission } = require("../middlewares/authentication.middleware.js");

// Payment page endpoint
router.get("/page", servePaymentPage);

// Razorpay webhook endpoint
router.post("/webhook", handlePaymentWebhook);

// Manual payment verification endpoint
router.post("/verify", verifyPaymentManually);

module.exports = router;
