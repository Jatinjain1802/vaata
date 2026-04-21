const express = require("express");
const router = express.Router();
const controller = require("../controllers/deliveryplans.controller");
const { requireAuth, requirePermission } = require("../middlewares/authentication.middleware.js");

router.post("/create", requireAuth, requirePermission("deliveryplans", "create"), controller.create);
router.get("/get", requireAuth, requirePermission("deliveryplans", "read"), controller.getAll);
router.get("/resources", requireAuth, requirePermission("deliveryplans", "read"), controller.getDeliveryResources);
router.get("/pending-orders", requireAuth, requirePermission("deliveryplans", "read"), controller.getPendingOrders);
router.post("/calculate-logistics", requireAuth, requirePermission("deliveryplans", "create"), controller.calculateLogistics);

router.get("/get/:id", requireAuth, requirePermission("deliveryplans", "read"), controller.getById);
router.put("/update/:id", requireAuth, requirePermission("deliveryplans", "update"), controller.update);
router.delete("/delete/:id", requireAuth, requirePermission("deliveryplans", "delete"), controller.delete);

module.exports = router;
 