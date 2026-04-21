// /routes/expense.routes.js
const express = require("express");
const router = express.Router();
const checkAttendance = require("../middlewares/checkAttendance.middleware.js");
const checkLeave = require("../middlewares/checkLeave.middleware.js");

const {
  getMyExpenses,
  getExpenseById,
  createExpense,
  updateExpense,
  approveExpense,
  getAllExpenses,
  deleteExpense,
  getEmployersWithExpenses,
  getAgentExpenses,
  updateExpenseForReactNative
} = require("../controllers/expense.controller.js");

const validate = require("../middlewares/validation.middleware.js");

const {
  createExpenseValidation,
  updateExpenseValidation,
  idParamValidation,
  approveValidation,
} = require("../validations/expense.validation.js");


const {
  requireAuth,
  isAgent,
  isManager,
  requirePermission,
} = require("../middlewares/authentication.middleware.js");

const upload = require("../middlewares/multer.middleware.js");
const compressImageMiddleware = require("../middlewares/compressImage.middleware.js");


const check = async (req, res, next) => {
  try {
    console.log("------ BODY ------");

    next(); // important, otherwise request will hang
  } catch (error) {
    console.error("Error in check middleware:", error);
    res.status(500).json({ message: "Something went wrong in check middleware" });
  }
};

// Agent endpoints
router.post(
  "/create",
  check,
  upload.fields([
    { name: "receipt_image_urls", maxCount: 5 },
  ]),
  compressImageMiddleware,
  createExpenseValidation,
  validate,
  requireAuth,
  checkLeave,
  checkAttendance,
  requirePermission("expense", "create"),
  createExpense,
);


router.get("/my/:agentId",
  requireAuth,
  requirePermission("expense", "read"),
  //  isAgent,
  getMyExpenses
);

router.get("/getby/:id", idParamValidation,
  validate,
  requireAuth,
  requirePermission("expense", "read"),
  getExpenseById)
  ;
// router.get("/agent/:id", getExpensesByAgent);

router.put(
  "/:id",
  updateExpenseValidation,
  validate,
  requireAuth,
  requirePermission("expense", "update"),
  // isAgent,
  updateExpense
);

// Manager endpoints
router.get(
  "/",
  requireAuth,
  requirePermission("expense", "read"),
  // isManager,
  getAllExpenses
);

router.post(
  "/:id/approve",
  approveValidation,
  validate,
  requireAuth,
  requirePermission("expense", "update"),
  // isManager,
  approveExpense
);

// DELETE an expense by ID
router.delete(
  "/:id",
  idParamValidation, // validate ID param
  validate,
  requireAuth,
  requirePermission("expense", "delete"),
  // isAgent or isManager depending on your rules
  deleteExpense
);

router.get(
  "/unique-employers",
  requireAuth,
  requirePermission("expense", "read"),
  // isManager,
  getEmployersWithExpenses
);

router.get("/agent/:agentId", requireAuth, requirePermission("expense", "read"), getAgentExpenses);


router.put(
  "/:id/updateReactNative",
  requireAuth,
  requirePermission("expense", "update"),
  upload.fields([{ name: "receipt_image_urls", maxCount: 5 }]),
  compressImageMiddleware,
  updateExpenseForReactNative
);


module.exports = router;