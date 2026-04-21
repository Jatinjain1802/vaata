const express = require("express");
const router = express.Router();

const {
  createEmployeeDetails,
  getAllEmployeeDetails,
  getEmployeeDetailsById,
  getDetailsByEmployeeId,
  updateEmployeeDetails,
  deleteEmployeeDetails,
  getAllEmployeesAllDetails,
  getEmployeeAllDetailsByEmployeeId,
  updateHomeLocation,
  updateProfileImage,
  deleteProfileImage
} = require("../controllers/employees_details.controller.js");

const validate = require("../middlewares/validation.middleware.js");
const {
  createEmployeeDetailsValidation,
  updateEmployeeDetailsValidation
} = require("../validations/employees_details.validation.js");

const { requireAuth, isSuperAdmin, requirePermission } = require("../middlewares/authentication.middleware.js");
const upload = require("../middlewares/multer.middleware.js");
const compressImageMiddleware = require("../middlewares/compressImage.middleware.js");

// Create employee details
router.post("/create",
  upload.fields([
    { name: "profile_pic", maxCount: 1 },
  ]),
  compressImageMiddleware,
  createEmployeeDetailsValidation,
  requireAuth,
  requirePermission("employees_details", "create"),
  isSuperAdmin,
  validate,
  createEmployeeDetails);

// Get all employee details
router.get("/get", requireAuth, requirePermission("employees_details", "read"), getAllEmployeeDetails);

// Get employee details by table primary ID
router.get("/get/:id", requireAuth, requirePermission("employees_details", "read"), getDetailsByEmployeeId);

// get all employees all details by employee id
router.get("/allemployees", requireAuth, requirePermission("employees_details", "read"), getAllEmployeesAllDetails);
// router.get("/all",requireAuth, getAllEmployeesAllDetailsBy);

// get employee all details by employee id
router.get("/employeealldetails/:id", requireAuth, requirePermission("employees_details", "read"), getEmployeeAllDetailsByEmployeeId);
// router.get("/allEmployees/:id",requireAuth, getEmployeeAllDetailsByEmployeeId);

// Update employee details by table primary ID
router.put(
  "/update/:id",
  upload.fields([{ name: "profile_pic", maxCount: 1 }]),
  compressImageMiddleware,
  // updateEmployeeDetailsValidation,
  // validate,
  updateEmployeeDetailsValidation,
  validate,
  requireAuth,
  requirePermission("employees_details", "update"),
  updateEmployeeDetails
);

// Update profile picture specific route
router.put(
  "/update-profile-pic/:id",
  upload.fields([{ name: "profile_pic", maxCount: 1 }]),
  compressImageMiddleware,
  requireAuth,
  requirePermission("employees_details", "update"),
  updateProfileImage
);

// Delete profile picture specific route
router.delete(
  "/delete-profile-pic/:id",
  requireAuth,
  requirePermission("employees_details", "delete"),
  deleteProfileImage
);


// Delete employee details by table primary ID
router.delete("/delete/:id", requireAuth, requirePermission("employees_details", "delete"), deleteEmployeeDetails);

router.post(
  "/update-location",
  requireAuth,
  requirePermission("employees_details", "update"),
  updateHomeLocation
);
module.exports = router;
