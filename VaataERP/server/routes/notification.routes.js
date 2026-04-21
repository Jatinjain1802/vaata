const express = require("express");
const router = express.Router();
const { getAllNotifications, markAsRead, getDeviceNotifications, getDeviceNotificationsPaginated, markDeviceNotificationAsRead, markAllDeviceNotificationsAsRead, saveFCMToken, getOrderDeliveryNotifications, sendCustomNotification, getCustomAlerts } = require("../controllers/notification.controller");
const { requireAuth } = require("../middlewares/authentication.middleware");

// Get all notifications
router.get("/", requireAuth, getAllNotifications);

// Mark as read
router.put("/:id/read", requireAuth, markAsRead);

// Device routes
router.get("/device/:employeeId", requireAuth, getDeviceNotifications);
router.get("/device/paginated/:employeeId", requireAuth, getDeviceNotificationsPaginated);
router.put("/device/:id/read", requireAuth, markDeviceNotificationAsRead);
router.put("/device/all/read/:employeeId", requireAuth, markAllDeviceNotificationsAsRead);

// FCM Token route
router.post("/fcm-token", requireAuth, saveFCMToken);

// Order delivery notifications route
router.get("/order-delivery", requireAuth, getOrderDeliveryNotifications);

// Custom notifications routes
router.post("/custom", requireAuth, sendCustomNotification);
router.get("/custom", requireAuth, getCustomAlerts);

module.exports = router;

