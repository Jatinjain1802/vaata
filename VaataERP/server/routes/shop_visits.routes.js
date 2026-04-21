//route/shop_visits.route.js
const express = require("express");
const multer = require("multer");
const router = express.Router();
const controller = require("../controllers/shop_visits.controller");
const upload = require("../middlewares/multer.middleware.js");
const compressImageMiddleware = require("../middlewares/compressImage.middleware.js");
const { requireAuth, requirePermission } = require("../middlewares/authentication.middleware.js");

// Create new visit (Check-in)
router.post("/create",
    upload.fields([{ name: "emp_selfie_pic", maxCount: 5 }]),
    compressImageMiddleware,
    requireAuth,
    requirePermission("shop_visits", "create"),
    controller.createVisit);

// Update visit (Check-out)
router.put("/checkout/:id", requireAuth, requirePermission("shop_visits", "update"), controller.checkOut);

// Get all visits
router.get("/get", requireAuth, requirePermission("shop_visits", "read"), controller.getAllVisits);

// Get by employee_id
router.get("/employee/:employee_id", requireAuth, requirePermission("shop_visits", "read"), controller.getByEmployeeId);

// Delete visit
router.delete("/:id", requireAuth, requirePermission("shop_visits", "delete"), controller.deleteVisit);

module.exports = router;
