const express = require("express");
const router = express.Router();
const midDayPlanRequestController = require("../controllers/mid_day_plan_request.controller");
const { requireAuth } = require("../middlewares/authentication.middleware");

// Employee routes
router.post("/", requireAuth, midDayPlanRequestController.createRequest);
router.get("/my-requests", requireAuth, midDayPlanRequestController.getMyRequests);

// Admin/CRM routes
router.get("/all", requireAuth, midDayPlanRequestController.getAllRequests);
router.get("/pending", requireAuth, midDayPlanRequestController.getPendingRequests);
router.get("/:id", requireAuth, midDayPlanRequestController.getRequestById);
router.put("/:id/status", requireAuth, midDayPlanRequestController.updateRequestStatus);
router.delete("/:id", requireAuth, midDayPlanRequestController.deleteRequest);

module.exports = router;
