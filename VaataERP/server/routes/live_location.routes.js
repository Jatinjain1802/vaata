// routes/live_location.routes.js
const express = require("express");
const router = express.Router();
const LiveLocation = require("../models/live_location.model");
const LocationHistory = require("../models/location_history.model");

/**
 * GET /api/live-locations
 * Get all active live locations
 */
router.get("/", async (req, res) => {
  try {
    const locations = await LiveLocation.getAll();
    res.json(locations);
  } catch (error) {
    console.error("❌ [API] Error fetching live locations:", error);
    res.status(500).json({ error: "Failed to fetch live locations" });
  }
});

/**
 * GET /api/live-locations/active
 * Get active employees (updated in last N minutes)
 */
router.get("/active", async (req, res) => {
  try {
    const minutes = parseInt(req.query.minutes) || 15;
    const locations = await LiveLocation.getActiveEmployees(minutes);
    res.json(locations);
  } catch (error) {
    console.error("❌ [API] Error fetching active locations:", error);
    res.status(500).json({ error: "Failed to fetch active locations" });
  }
});

/**
 * GET /api/live-locations/:employeeId
 * Get live location for specific employee
 */
router.get("/:employeeId", async (req, res) => {
  try {
    const { employeeId } = req.params;
    const locations = await LiveLocation.getAll();
    const location = locations.find(loc => loc.employee_id === employeeId);
    
    if (!location) {
      return res.status(404).json({ error: "Location not found" });
    }
    
    res.json(location);
  } catch (error) {
    console.error("❌ [API] Error fetching employee location:", error);
    res.status(500).json({ error: "Failed to fetch employee location" });
  }
});

/**
 * GET /api/live-locations/:employeeId/history
 * Get location history for an employee
 */
router.get("/:employeeId/history", async (req, res) => {
  try {
    const { employeeId } = req.params;
    const {
      startDate = null,
      endDate = null,
      limit = 1000,
      offset = 0
    } = req.query;

    const history = await LocationHistory.getHistory(employeeId, {
      startDate,
      endDate,
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    res.json(history);
  } catch (error) {
    console.error("❌ [API] Error fetching location history:", error);
    res.status(500).json({ error: "Failed to fetch location history" });
  }
});

/**
 * GET /api/live-locations/:employeeId/statistics
 * Get location statistics for an employee
 */
router.get("/:employeeId/statistics", async (req, res) => {
  try {
    const { employeeId } = req.params;
    const {
      startDate = null,
      endDate = null
    } = req.query;

    const statistics = await LocationHistory.getStatistics(employeeId, {
      startDate,
      endDate
    });

    res.json(statistics);
  } catch (error) {
    console.error("❌ [API] Error fetching location statistics:", error);
    res.status(500).json({ error: "Failed to fetch location statistics" });
  }
});

module.exports = router;

