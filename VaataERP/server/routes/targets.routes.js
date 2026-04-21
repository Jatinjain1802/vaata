const express = require("express");
const router = express.Router();

const {
  getAllTargets,
  getTargetById,
  createTarget,
  updateTarget,
  softDeleteTarget,
  deleteTarget,
  getMonthlyReport,
  getWeeklyReport,
  getPreviousMonthsReport
} = require("../controllers/targets.controller");

const validate = require("../middlewares/validation.middleware");
const {
  createTargetValidation,
  updateTargetValidation,
  idParamValidation,
  monthlyReportValidation,
  previousMonthsReportValidation

} = require("../validations/targets.validation");
const { requireAuth, requirePermission } = require("../middlewares/authentication.middleware.js");

// routes
router.get("/get", requireAuth, requirePermission("targets", "read"), getAllTargets);
router.get("/:id", idParamValidation, validate, requireAuth, requirePermission("targets", "read"), getTargetById);
router.post("/create", createTargetValidation, validate, requireAuth, requirePermission("targets", "create"), createTarget);
router.put("/update/:id", idParamValidation, updateTargetValidation, validate, requireAuth, requirePermission("targets", "update"), updateTarget);
router.delete("/delete/:id", idParamValidation, validate, requireAuth, requirePermission("targets", "delete"), softDeleteTarget);
router.delete("/delete/permanent/:id", idParamValidation, validate, requireAuth, requirePermission("targets", "delete"), deleteTarget);
router.get("/report/weekly", requireAuth, requirePermission("targets", "read"), getWeeklyReport);

// report
router.get("/report/previous-months", previousMonthsReportValidation, validate, getPreviousMonthsReport);
router.get("/report/monthly", monthlyReportValidation, validate, requireAuth, requirePermission("targets", "read"), getMonthlyReport);

module.exports = router;
