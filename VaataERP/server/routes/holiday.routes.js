const express = require("express");
const router = express.Router();
const {
  addOrUpdateHoliday,
  getAllHolidays,
  deleteHoliday,
} = require("../controllers/holiday.controller");

const { requireAuth, isSuperAdmin, requirePermission } = require("../middlewares/authentication.middleware.js");

// Create or update a holiday
router.post("/create", requireAuth, requirePermission("holiday", "create"), addOrUpdateHoliday);

// Get all holidays
router.get("/get", requireAuth, requirePermission("holiday", "read"), getAllHolidays);

// Delete holiday
router.delete("/delete/:id", requireAuth, requirePermission("holiday", "delete"), deleteHoliday);

module.exports = router;
