//routes/employees.route
const express = require("express");
const router = express.Router();

const {
  switchStatus,
  createEmployee,
  loginEmployee,
  logoutEmployee,
  OTPSender,
  resetPassword,
  verifyOTP,
  verifyTwoFactorOTP,
  getAllEmployees,
  getEmployeeById,
  updateById,
  updateTwoFactorStatus,
  deleteById,
  CredentialSender,
  twoFAOTPSender,
  biometricStatus,
  changePassword,
  removeDeviceId
} = require("../controllers/employees.controller.js");

const validate = require("../middlewares/validation.middleware.js");
const {
  createEmployeeValidation,
  loginEmployeeValidation,
  ForgotPasswordEmployeeValidation,
  verifyOTPEmployeeValidation,
  ResetOTPEmployeeValidation,
  validateTwoFactor,
  changePasswordValidation
} = require("../validations/employees.validation.js");

const { requireAuth, isSuperAdmin, requirePermission } = require("../middlewares/authentication.middleware.js");
// const { check } = require("express-validator");

//router.patch("/:id/status", switchStatus);
// Switch employee Active / Inactive
router.patch("/status/:id", requireAuth, requirePermission("employees", "update"), switchStatus);


//create a new employee
router.post("/create", createEmployeeValidation, validate, requireAuth, requirePermission("employees", "create"), createEmployee);

//login employee
router.post("/login", loginEmployeeValidation, validate, loginEmployee);

// Login for Sales Agent Only
router.post("/login/sa", loginEmployeeValidation, validate, (req, res, next) => {
  req.restrict_role = "sales agent";
  next();
}, loginEmployee);

// Login for Delivery Agent Only
router.post("/login/da", loginEmployeeValidation, validate, (req, res, next) => {
  req.restrict_role = "delivery agent";
  next();
}, loginEmployee);

//logout employee {only for web app not react native}
router.post('/logout', logoutEmployee);

// Forgot Password,  - Send OTP
router.post('/forgot-password', ForgotPasswordEmployeeValidation, validate, OTPSender);

// Forgot password ResendOTP
router.post('/resend-otp', ForgotPasswordEmployeeValidation, validate, OTPSender);

//verify fogot password otp
router.post('/verify-otp', verifyOTPEmployeeValidation, validate, verifyOTP);
//reset password
router.post('/reset-password', ResetOTPEmployeeValidation, validate, resetPassword);

//change password
router.post('/change-password', changePasswordValidation, validate, changePassword);

//2FA otp send
router.post('/2fa-send', ResetOTPEmployeeValidation, validate, twoFAOTPSender);

//verify Two Factor OTP
router.post("/verify-2fa", verifyOTPEmployeeValidation, validate, verifyTwoFactorOTP);

//update Two Factor Status
router.put("/two-factor", validateTwoFactor, validate, requireAuth, updateTwoFactorStatus);

//update biometric Status
router.put("/biometric", validateTwoFactor, validate, requireAuth, biometricStatus);

router.get("/get/:id", requireAuth, requirePermission("employees", "read"), getEmployeeById);

router.get("/get", requireAuth, requirePermission("employees", "read"), getAllEmployees);
// router.get("/all", requireAuth ,getAllEmployees);

router.put("/update/:id", requireAuth, requirePermission("employees", "update"), updateById);

router.delete("/device-id/:id", requireAuth, removeDeviceId);

router.post("/send-credentials", CredentialSender);


router.delete("/delete/:id",
  requireAuth,
  requirePermission("employees", "delete"),
  deleteById);

module.exports = router;
