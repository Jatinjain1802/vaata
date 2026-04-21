// /routes/brandNewCustomer.routes.js
const express = require("express");
const router = express.Router();

const {
    getAllBrandNewCustomers
} = require("../controllers/brandNewCustomer.controller.js");

const { requireAuth } = require("../middlewares/authentication.middleware.js");

// ✅ ONLY ONE ROUTE (Option 2)
router.get("/get", requireAuth, getAllBrandNewCustomers);

module.exports = router;
