const express = require("express");
const router = express.Router();

const {
  getAllOrders,
  getOrderById,
  getOrdersByPhone,
  getOrderByPhoneAndId,
  updateOrderStatus,
  updateDeliveryStatus,
  updateProcessingStatus,
  getOrdersByEmployee,
  getOrdersStatsByEmployee,
  getOrdersByDeliveryPlan,
  sendDeliveryOTP,
  verifyDeliveryOTP,
} = require("../controllers/orders.controller.js");

const {
  requireAuth,
  isSuperAdmin,
  requirePermission,
} = require("../middlewares/authentication.middleware.js");

const upload = require("../middlewares/multer.middleware.js");

// Get all orders (with optional filters)
router.get("/", getAllOrders);

// Get order stats by employee
router.get("/stats/summary", requireAuth, getOrdersStatsByEmployee);

// Get order by ID with items
router.get("/:id", requireAuth, requirePermission("orders", "read"), getOrderById);

// Get orders by phone number
router.get("/phone/:phone", requireAuth, requirePermission("orders", "read"), getOrdersByPhone);

// Get specific order by phone and ID
router.get("/phone/:phone/order/:id", requireAuth, requirePermission("orders", "read"), getOrderByPhoneAndId);

// Update order status
router.patch("/:id/status", requireAuth, requirePermission("orders", "update"), updateOrderStatus);

// Update delivery status
router.patch("/:id/delivery", requireAuth, requirePermission("orders", "update"), upload.fields([{ name: 'pod_image', maxCount: 1 }]), updateDeliveryStatus);

// Update processing status
router.patch("/:id/processing-status", requireAuth, requirePermission("orders", "update"), updateProcessingStatus);

// Get orders by employee (referred_by) - with pagination, search, filters
router.post("/by-employee", requireAuth, getOrdersByEmployee);

// Get orders by delivery plan
router.get("/by-delivery-plan/:planId", requireAuth, getOrdersByDeliveryPlan);

// Delivery OTP
router.post("/delivery/send-otp/:id", requireAuth, requirePermission("orders", "update"), sendDeliveryOTP);
router.post("/delivery/verify-otp/:id", requireAuth, requirePermission("orders", "update"), verifyDeliveryOTP);

module.exports = router;
// JATIN CODE ABOVE THIS LINE
