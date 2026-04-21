const express = require("express");
const router = express.Router();

const {
  createCustomerDetails,
  getAllCustomerDetails,
  getCustomerDetailsById,
  getDetailsByCustomerId,
  updateCustomerDetails,
  deleteCustomerDetails,
  getAllCustomersAllDetails,
  getCustomerAllDetailsByCustomerId
} = require("../controllers/customer_details.controller.js");

const validate = require("../middlewares/validation.middleware.js");
const {
  createCustomerDetailsValidation,
  updateCustomerDetailsValidation
} = require("../validations/customer_details.validation.js");

const { requireAuth, isSuperAdmin, requirePermission } = require("../middlewares/authentication.middleware.js");
const upload = require("../middlewares/multer.middleware.js");

// Debug check middleware (optional)
const check = async (req, res, next) => {
  try {
    console.log("------ BODY ------");
    next();
  } catch (error) {
    console.error("Error in check middleware:", error);
    res.status(500).json({ message: "Something went wrong in check middleware" });
  }
};

// Create customer details
router.post(
  "/create",
  upload.fields([{ name: "profile_pic", maxCount: 1 }]),
  requireAuth,
  requirePermission("customer_details", "create"),
  // createCustomerDetailsValidation,
  // validate,
  createCustomerDetails
);

// Get all customer details
router.get("/get", requireAuth, requirePermission("customer_details", "read"), getAllCustomerDetails);

// Get customer details by table primary ID
router.get("/get/:id", requireAuth, requirePermission("customer_details", "read"), getCustomerDetailsById);

// Get all customers all details
router.get("/allcustomers", requireAuth, requirePermission("customer_details", "read"), getAllCustomersAllDetails);

// Get all details by customer_id
router.get("/allcustomers/:id", requireAuth, requirePermission("customer_details", "read"), getCustomerAllDetailsByCustomerId);

// Update customer details by table primary ID
router.put(
  "/update/:id",
  upload.fields([{ name: "profile_pic", maxCount: 1 }]),
  requireAuth,
  requirePermission("customer_details", "update"),
  // updateCustomerDetailsValidation,
  // validate,
  updateCustomerDetails
);

// Delete customer details by table primary ID
router.delete("/delete/:id", requireAuth, requirePermission("customer_details", "delete"), deleteCustomerDetails);

module.exports = router;
