const express = require("express");
const router = express.Router();
const controller = require("../controllers/delivery_plan_visits.controller");
const upload = require("../middlewares/multer.middleware.js");
const { requireAuth } = require("../middlewares/authentication.middleware.js");

// Check-in (Uses same multer setup as shop visits for selfie)
router.post("/check-in",
    upload.fields([{ name: "emp_selfie_pic", maxCount: 1 }]),
    requireAuth,
    controller.createVisit
);

// Check-out
router.put("/check-out/:id", requireAuth, controller.checkOut);

// Get context
router.get("/order/:orderId", requireAuth, controller.getVisitByOrder);

// Get All Logs
router.get("/visits", requireAuth, controller.getAllVisitLogs);

module.exports = router;
