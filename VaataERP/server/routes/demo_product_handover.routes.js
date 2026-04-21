const express = require("express");
const router = express.Router();
const demoHandoverController = require("../controllers/demo_product_handover.controller");
const { requireAuth } = require("../middlewares/authentication.middleware");

// Create new handover
router.post("/", requireAuth, demoHandoverController.createHandover);

// Get my handovers
router.get("/my-handovers", requireAuth, demoHandoverController.getMyHandovers);

// Get all handovers (admin/CRM)
router.get("/all", requireAuth, demoHandoverController.getAllHandovers);

// Get handover by ID
router.get("/:id", requireAuth, demoHandoverController.getHandoverById);

// Update handover status
router.put("/:id/status", requireAuth, demoHandoverController.updateHandoverStatus);

// Delete handover
router.delete("/:id", requireAuth, demoHandoverController.deleteHandover);

// Get statistics
router.get("/stats/summary", requireAuth, demoHandoverController.getHandoverStats);

module.exports = router;
    