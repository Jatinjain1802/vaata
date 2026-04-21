// Jatin
// WHATSAPP ROUTES
const express = require("express");
const router = express.Router();
const { requireAuth, requirePermission } = require("../middlewares/authentication.middleware.js");

const {
  verifyWebhook,
  handleWebhook,
} = require("../controllers/whatsapp.controller.js");

router.get("/webhook", verifyWebhook);
router.post("/webhook", handleWebhook);

module.exports = router;
// JATIN CODE ABOVE THIS LINE
