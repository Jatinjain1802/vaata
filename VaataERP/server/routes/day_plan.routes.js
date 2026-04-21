const express = require("express");
const router = express.Router();
const controller = require("../controllers/day_plan.controller");
const { requireAuth, isSuperAdmin, requirePermission } = require("../middlewares/authentication.middleware");

// Create day plan (only Super Admin)
router.post("/create", requireAuth, requirePermission("day_plan", "create"), controller.createPlan);

router.post("/create_multiple",
     requireAuth,
     requirePermission("day_plan", "create"),
     //  isSuperAdmin,
     controller.createMultiplePlans);

// Get all plans (for admin)
router.get("/get", requireAuth, requirePermission("day_plan", "read"), controller.getAllPlans);

// Get plans by employee
router.get("/employee/:employee_id", requireAuth, requirePermission("day_plan", "read"), controller.getPlansByEmployee);

// Update plan
router.put("/update/:id", requireAuth, requirePermission("day_plan", "update"), controller.updatePlan);

// Add lead to existing plan
router.post("/add-lead", requireAuth, requirePermission("day_plan", "update"), controller.addLeadToDayPlan);

// Soft delete plan
router.delete("/delete/:id", requireAuth, requirePermission("day_plan", "delete"), controller.deletePlan);

router.get("/assigned", requireAuth, requirePermission("day_plan", "read"), controller.getAssignedData);


router.get("/get_all", requireAuth, requirePermission("day_plan", "read"), controller.getAllDayPlansForEmployee);

router.get("/get_with_details", requireAuth, requirePermission("day_plan", "read"), controller.getPlansWithDetails);

router.get("/lead-details/:leadId", requireAuth, requirePermission("day_plan", "read"), controller.getDayPlanLeadDetails);

module.exports = router;
