// /routes/reportAnIssue.routes.js
const express = require("express");
const router = express.Router();

const {
  getAllIssues,
  getIssuesByCreator,
  getIssueById,
  createIssue,
  updateIssue,
  approveIssue,
  deleteIssue,
  permanentDeleteIssue,
  searchIssues,
  filterIssues,
  restoreIssue,
} = require("../controllers/reportAnIssue.controller.js");

const upload = require("../middlewares/multer.middleware.js");
const compressImageMiddleware = require("../middlewares/compressImage.middleware.js");
const validate = require("../middlewares/validation.middleware.js");
const multer = require("multer");
const { requireAuth, requirePermission } = require("../middlewares/authentication.middleware.js");
const {
  createIssueValidation,
  updateIssueValidation,
  idParamValidation,
} = require("../validations/reportAnIssue.validation.js");

// Multer error handler middleware
const handleMulterError = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_UNEXPECTED_FILE") {
      return res.status(400).json({
        error: `Unexpected field: ${err.field}. Please use 'issue_images' as the field name for file uploads.`
      });
    }
    if (err.code === "LIMIT_FILE_COUNT") {
      return res.status(400).json({
        error: "Too many files. Maximum 3 images allowed."
      });
    }
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({
        error: "File too large. Maximum file size is 5MB."
      });
    }
    return res.status(400).json({ error: err.message });
  }
  if (err) {
    return res.status(500).json({ error: err.message });
  }
  next();
};

// Get all issues
router.get("/get", requireAuth, requirePermission("reportAnIssue", "read"), getAllIssues);

// Get issues by employee (created_by)
router.get("/employee/:employeeId", requireAuth, requirePermission("reportAnIssue", "read"), getIssuesByCreator);

// Get issue by ID
router.get("/get/:id", requireAuth, requirePermission("reportAnIssue", "read"), getIssueById);

// Search issues
router.get("/search", requireAuth, requirePermission("reportAnIssue", "read"), searchIssues);

// Filter issues
router.get("/filter", requireAuth, requirePermission("reportAnIssue", "read"), filterIssues);

// Create new issue (with image upload - max 3)
router.post(
  "/create",
  upload.fields([{ name: "issue_images", maxCount: 3 }]),
  handleMulterError,
  compressImageMiddleware,
  createIssueValidation,
  validate,
  requireAuth,
  requirePermission("reportAnIssue", "create"),
  createIssue
);

// Update issue (with image upload - max 3)
router.put(
  "/update/:id",
  upload.fields([{ name: "issue_images", maxCount: 3 }]),
  handleMulterError,
  compressImageMiddleware,
  requireAuth,
  requirePermission("reportAnIssue", "update"),
  updateIssue
);

// Approve pending issue
router.put("/approve/:id", requireAuth, requirePermission("reportAnIssue", "update"), approveIssue);

// Delete issue (soft delete)
router.delete("/delete/:id", requireAuth, requirePermission("reportAnIssue", "delete"), deleteIssue);

// Permanent delete issue (only when pending)
router.delete("/delete/permanent/:id", requireAuth, requirePermission("reportAnIssue", "delete"), permanentDeleteIssue);

// Restore deleted issue
router.put("/restore/:id", requireAuth, requirePermission("reportAnIssue", "update"), restoreIssue);

module.exports = router;

