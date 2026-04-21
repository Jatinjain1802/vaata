const express = require("express");
const router = express.Router();
const controller = require("../controllers/shop_feedback.controller");
const { requireAuth } = require("../middlewares/authentication.middleware");

router.post("/create", requireAuth, controller.createFeedback);
router.get("/all", requireAuth, controller.getAllFeedback);
router.get("/shop/:shopId", requireAuth, controller.getFeedbackByShop);
router.get("/visit/:visitId", requireAuth, controller.getFeedbackByVisit);

module.exports = router;
