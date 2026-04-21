const express = require("express");
const router = express.Router();
const {
  getAllCollaterals,
  getCollateralById,
  createCollateral,
  updateCollateralById,
  softDeleteCollateral,
  deleteCollateral,
  toggleCollateralStatus,
} = require("../controllers/marketingcollaterals.controller.js");

const validate = require("../middlewares/validation.middleware.js");
const {
  createCollateralValidation,
  updateCollateralValidation,
} = require("../validations/marketingcollaterals.validation.js");
const upload = require("../middlewares/multer.middleware.js");
const { requireAuth, requirePermission } = require("../middlewares/authentication.middleware.js");

// Routes
router.get("/get", requireAuth, requirePermission("marketingcollaterals", "read"), getAllCollaterals);
router.get("/:id", requireAuth, requirePermission("marketingcollaterals", "read"), validate, getCollateralById);
router.post(
  "/create",
  upload.fields([{ name: "MarketingCollateral", maxCount: 5 }]),
  createCollateralValidation,
  validate,
  requireAuth,
  requirePermission("marketingcollaterals", "create"),
  createCollateral
);
router.put(
  "/update/:id",
  upload.fields([{ name: "MarketingCollateral", maxCount: 5 }]),
  updateCollateralValidation,
  validate,
  requireAuth,
  requirePermission("marketingcollaterals", "update"),
  updateCollateralById
);

router.delete("/delete/:id", validate, requireAuth, requirePermission("marketingcollaterals", "delete"), softDeleteCollateral);
router.delete("/delete/permanent/:id", validate, requireAuth, requirePermission("marketingcollaterals", "delete"), deleteCollateral);
router.put("/status/:id", requireAuth, requirePermission("marketingcollaterals", "update"), toggleCollateralStatus);

module.exports = router;
