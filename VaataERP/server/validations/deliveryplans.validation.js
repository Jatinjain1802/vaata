const express = require("express");
const router = express.Router();
const controller = require("../controllers/deliveryplans.controller");

router.post("/create", controller.create);
router.get("/get", controller.getAll);
router.get("/get/:id", controller.getById);
router.put("/update/:id", controller.update);
router.delete("/delete/:id", controller.delete);

module.exports = router;
