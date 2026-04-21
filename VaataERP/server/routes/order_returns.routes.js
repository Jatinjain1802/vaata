const express = require("express");
const router = express.Router();
const controller = require("../controllers/order_returns.controller");
const { requireAuth } = require("../middlewares/authentication.middleware");

router.post("/create", requireAuth, controller.createReturn);
router.get("/", requireAuth, controller.getAllReturns);
router.get("/order/:order_id", requireAuth, controller.getReturnsByOrder);

module.exports = router;
