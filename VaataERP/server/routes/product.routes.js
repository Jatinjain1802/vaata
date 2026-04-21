

// /routes/product.routes.js
const express = require("express");
const router = express.Router();

const {
  getAllProducts,
  getDemoProducts,
  getProductsExcludingDemo,
  getProductById,
  getProductByCode,
  createProduct,
  updateByProductCode,
  deleteProduct,
  deleteProductByCode,
  recalcSellingPrice,
  addStockByCode,
  toggleProductStatus,

} = require("../controllers/product.controller.js");
const { createInventory, createInventoryByUpdateStock } = require("../controllers/inventory.controller.js");
const { createProductHistory } = require("../controllers/product_history.controller.js");
const validate = require("../middlewares/validation.middleware.js");
const compressImageMiddleware = require("../middlewares/compressImage.middleware.js");

const {
  createProductValidation,
  updateProductValidation,
} = require("../validations/product.validation.js");

const upload = require("../middlewares/multer.middleware.js");

const {
  requireAuth,
  isSuperAdmin,
  requirePermission,
} = require("../middlewares/authentication.middleware.js");

router.get("/get", getAllProducts);
router.get("/get-demo", getDemoProducts);
router.get("/get-excluding-demo", getProductsExcludingDemo);

router.get("/:id", requireAuth, requirePermission("product", "read"), validate, getProductById);

router.get("/get/:code", requireAuth, requirePermission("product", "read"), getProductByCode);

router.post(
  "/create",
  upload.fields([{ name: "product_images", maxCount: 5 }]),
  compressImageMiddleware,
  createProductValidation,
  validate,
  requireAuth,
  requirePermission("product", "create"),
  createProduct
);

router.put(
  "/update/:code",
  upload.fields([{ name: "product_images", maxCount: 5 }]),
  compressImageMiddleware,
  updateProductValidation,
  validate,
  requireAuth,
  requirePermission("product", "update"),
  updateByProductCode,
);

router.delete(
  "/delete/:id",
  validate,
  requireAuth,
  requirePermission("product", "delete"),
  deleteProduct
);

router.delete(
  "/delete/code/:code",
  requireAuth,
  requirePermission("product", "delete"),
  deleteProductByCode
);

router.put(
  "/recalc/:id",
  validate,
  requireAuth,
  requirePermission("product", "update"),
  recalcSellingPrice
);

router.put(
  "/update/stock/:code",
  validate,
  requireAuth,
  requirePermission("product", "update"),
  createInventoryByUpdateStock,
  createProductHistory,
  addStockByCode,
);

router.put("/status/:id", requireAuth, requirePermission("product", "update"), toggleProductStatus);

module.exports = router;
