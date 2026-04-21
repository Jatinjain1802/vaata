// routes/leads.routes.js
const express = require("express");
const router = express.Router();
const validate = require("../middlewares/validation.middleware.js");
const {
    createLead,
    getAllLeads,
    getLeadById,
    updateLead,
    deleteLead,
    updateFollowup,
    getLeadsByEmployeeId,
    getLeadStats,
} = require("../controllers/leads.controller.js");

const {
    createLeadValidation,
    updateFollowupValidation,
} = require("../validations/leads.validation.js");

const {
    requireAuth,
    isSuperAdmin,
    requirePermission,
} = require("../middlewares/authentication.middleware.js");


// CRUD
router.post("/create",
    requireAuth,
    requirePermission("leads", "create"),
    validate,
    createLeadValidation,
    createLead
);
router.get("/get",
    requireAuth,
    requirePermission("leads", "read"),
    validate,
    getAllLeads
);

router.get("/get/stats/summary",
    requireAuth,
    // requirePermission("leads", "read"), // Optional: Check permission
    validate,
    getLeadStats
);

router.get("/get/id/:id",
    requireAuth,
    requirePermission("leads", "read"),
    validate,
    getLeadById
);
router.put("/update/:id",
    requireAuth,
    requirePermission("leads", "update"),
    validate,
    createLeadValidation,
    updateLead
);
router.delete("/delete/:id",
    requireAuth,
    requirePermission("leads", "delete"),
    validate,
    deleteLead
);

router.put("/followup/:id",
    validate,
    updateFollowup
);

router.get("/get/employee/:employeeId",
    requireAuth,
    requirePermission("leads", "read"),
    validate,
    getLeadsByEmployeeId
);

module.exports = router;
