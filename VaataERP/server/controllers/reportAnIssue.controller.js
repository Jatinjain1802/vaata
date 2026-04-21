// /controllers/reportAnIssue.controller.js
const ReportIssue = require("../models/reportAnIssue.model.js");
const fs = require("fs");
const path = require("path");
const Notification = require("../models/notification.model.js");
const Employee = require("../models/employees.model.js");

// Get all issues
const getAllIssues = async (req, res) => {
  try {
    const results = await ReportIssue.getAll();
    res.json(results);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Get issues by creator (employee id)
const getIssuesByCreator = async (req, res) => {
  try {
    const employeeId = req.params.employeeId;

    if (!employeeId) {
      return res.status(400).json({ message: "Employee ID is required" });
    }

    const issues = await ReportIssue.getByCreator(employeeId);
    res.json(issues);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Get issue by ID
const getIssueById = async (req, res) => {
  try {
    const id = req.params.id;
    const issue = await ReportIssue.getById(id);

    if (!issue) {
      return res.status(404).json({ message: "Issue not found" });
    }

    res.json(issue);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

//create issue
const createIssue = async (req, res) => {
  try {
    const { issue_type, subject, description, created_by } = req.body;

    // Validate required fields
    if (!issue_type || !subject) {
      return res.status(400).json({
        message: "Missing required fields: issue_type and subject are required"
      });
    }

    // Handle image uploads (max 3)
    let images = [];
    if (req.files?.issue_images) {
      if (req.files.issue_images.length > 3) {
        // Delete uploaded files if more than 3
        req.files.issue_images.forEach(file => {
          const filePath = path.join(__dirname, "../uploads/report_issues", file.filename);
          if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
          }
        });
        return res.status(400).json({
          message: "Maximum 3 images allowed"
        });
      }
      images = req.files.issue_images.map(file => file.filename);
    }

    const data = {
      issue_type,
      subject,
      description: description || null,
      images: images,
      created_by: created_by?.trim() || null,
    };

    const result = await ReportIssue.create(data);

    // Create Notification and Broadcast to Socket
    try {
      let reporterName = data.created_by || "Employee";

      // If created_by looks like an ID (not "Employee"), try to fetch name
      if (data.created_by) {
        try {
          // We imported Employee at top of file
          const emp = await Employee.getById(data.created_by);
          if (emp && emp.length > 0) {
            reporterName = `${emp[0].name} (${emp[0].id})`;
          }
        } catch (e) {
          console.warn("Could not fetch reporter name:", e.message);
        }
      }

      const notificationData = {
        title: "Issue Reported",
        message: `New issue reported by ${reporterName}`,
        type: "danger",
        entity_id: result.insertId,
        entity_type: "issue",
      };

      await Notification.create(notificationData);

      if (req.io) {
        req.io.emit("new_issue_report", notificationData);
      }
    } catch (notifErr) {
      console.error("Error creating issue notification:", notifErr);
    }

    res.status(201).json({
      message: "Issue reported successfully",
      issueId: result.insertId
    });

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Update issue
const updateIssue = async (req, res) => {
  try {
    const id = req.params.id;

    // Check if issue exists
    const current = await ReportIssue.getById(id);
    if (!current) {
      return res.status(404).json({ message: "Issue not found" });
    }

    const updates = { ...req.body };

    // Handle image uploads (max 3)
    let existingImages = [];
    try {
      existingImages = typeof current.images === "string"
        ? JSON.parse(current.images)
        : current.images || [];
    } catch (e) {
      existingImages = [];
    }

    // Get new uploaded images
    const newImages = req.files?.issue_images?.map(file => file.filename) || [];

    // Get images to keep from request body
    let imagesToKeep = req.body.images || [];
    if (typeof imagesToKeep === "string") {
      try {
        imagesToKeep = JSON.parse(imagesToKeep);
      } catch (e) {
        imagesToKeep = [];
      }
    }

    // Validate total images (existing kept + new) should not exceed 3
    const totalImages = imagesToKeep.length + newImages.length;
    if (totalImages > 3) {
      // Delete newly uploaded files
      newImages.forEach(file => {
        const filePath = path.join(__dirname, "../uploads/report_issues", file);
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      });
      return res.status(400).json({
        message: "Maximum 3 images allowed. Total images (existing + new) cannot exceed 3"
      });
    }

    // Delete removed images
    const removedImages = existingImages.filter(img => !imagesToKeep.includes(img));
    removedImages.forEach(img => {
      const filePath = path.join(__dirname, "../uploads/report_issues", img);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    });

    // Combine kept images and new images
    const finalImages = [
      ...imagesToKeep.filter(img => existingImages.includes(img)), // existing images to keep
      ...newImages // newly uploaded images
    ];

    updates.images = finalImages;

    // Handle reviewed_by, reviewed_by_role, reviewed_date if provided
    if (updates.status === 'reviewed' && !updates.reviewed_date) {
      updates.reviewed_date = new Date();
    }

    const result = await ReportIssue.update(id, updates);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Issue not found" });
    }

    if (req.io) {
      req.io.emit("issue_update", { entity_id: id, status: updates.status || "updated" });
    }

    res.json({ message: "Issue updated successfully" });
  } catch (err) {
    console.error("Error updating issue:", err);
    res.status(500).json({ message: err.message });
  }
};

// Approve pending issue
const approveIssue = async (req, res) => {
  try {
    const id = req.params.id;
    const reviewed_by = req.user.name;
    const reviewed_by_role = req.user.role;

    if (!id) {
      return res.status(400).json({ message: "Issue ID is required" });
    }

    const issue = await ReportIssue.getById(id);
    if (!issue) {
      return res.status(404).json({ message: "Issue not found" });
    }

    if (issue.status !== "pending") {
      return res.status(400).json({ message: "Only pending issues can be approved" });
    }

    const reviewedDate = new Date();
    const updates = {
      status: "reviewed",
      reviewed_by: reviewed_by || null,
      reviewed_by_role: reviewed_by_role || null,
      reviewed_date: reviewedDate,
    };

    await ReportIssue.update(id, updates);

    if (req.io) {
      req.io.emit("issue_update", { entity_id: id, status: "reviewed" });
    }

    // Send Device Notification to Agent (Non-blocking)
    try {
      if (issue && issue.created_by) {
        const employeeId = issue.created_by;

        const deviceNotifData = {
          employee_id: employeeId,
          title: "Issue Reviewed",
          message: `Your reported issue (Subject: ${issue.subject}) has been reviewed by ${reviewed_by} (${reviewed_by_role}).`,
          type: "success",
          entity_id: id,
          entity_type: "issue",
        };

        await Notification.createDeviceNotification(deviceNotifData);

        if (req.io) {
          req.io.emit(`device_notification_${employeeId}`, deviceNotifData);
        }
      }
    } catch (notifErr) {
      console.error("Error creating device notification for issue review:", notifErr);
    }

    res.json({
      message: "Issue approved successfully",
      approvedAt: reviewedDate,
    });
  } catch (err) {
    console.error("Error approving issue:", err);
    res.status(500).json({ message: err.message });
  }
};

// Delete issue (soft delete)
const deleteIssue = async (req, res) => {
  try {
    const id = req.params.id;

    // Check if issue exists
    const issue = await ReportIssue.getById(id);
    if (!issue) {
      return res.status(404).json({ message: "Issue not found" });
    }

    // Delete associated images
    if (issue.images) {
      let images = [];
      try {
        images = typeof issue.images === "string"
          ? JSON.parse(issue.images)
          : issue.images || [];
      } catch (err) {
        console.warn("Error parsing images:", err);
      }

      images.forEach((img) => {
        const filePath = path.join(__dirname, "../uploads/report_issues", img);
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      });
    }

    // Soft delete the issue
    const result = await ReportIssue.delete(id);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Issue not found" });
    }

    // Delete associated notification
    await Notification.deleteByEntity(id, "issue");

    if (req.io) {
      req.io.emit("notification_update", { entity_id: id, type: "issue_deleted" });
    }

    res.json({ message: "Issue deleted successfully" });
  } catch (err) {
    console.error("Error deleting issue:", err);
    res.status(500).json({ message: err.message });
  }
};

// Permanently delete issue when status is pending
const permanentDeleteIssue = async (req, res) => {
  try {
    const id = req.params.id;

    if (!id) {
      return res.status(400).json({ message: "Issue ID is required" });
    }

    const issue = await ReportIssue.getByIdIncludingDeleted(id);

    if (!issue) {
      return res.status(404).json({ message: "Issue not found" });
    }

    if (issue.status !== "pending") {
      return res.status(400).json({
        message: "Only issues with status 'pending' can be permanently deleted",
      });
    }

    // Delete associated images if any
    if (issue.images) {
      let images = [];
      try {
        images = typeof issue.images === "string"
          ? JSON.parse(issue.images)
          : issue.images || [];
      } catch (err) {
        console.warn("Error parsing images:", err);
        images = [];
      }

      images.forEach((img) => {
        const filePath = path.join(__dirname, "../uploads/report_issues", img);
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      });
    }

    const result = await ReportIssue.hardDelete(id);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Issue not found" });
    }

    // Delete associated notification
    await Notification.deleteByEntity(id, "issue");

    if (req.io) {
      req.io.emit("notification_update", { entity_id: id, type: "issue_deleted" });
    }

    res.json({ message: "Issue permanently deleted successfully" });
  } catch (err) {
    console.error("Error permanently deleting issue:", err);
    res.status(500).json({ message: err.message });
  }
};

// Search issues
const searchIssues = async (req, res) => {
  try {
    const keyword = req.query.keyword || req.query.q;

    if (!keyword) {
      return res.status(400).json({ message: "Search keyword is required" });
    }

    const results = await ReportIssue.search(keyword);
    res.json(results);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Filter issues
const filterIssues = async (req, res) => {
  try {
    const filters = {
      status: req.query.status,
      issue_type: req.query.issue_type,
      reviewed_by: req.query.reviewed_by,
    };

    const results = await ReportIssue.filter(filters);
    res.json(results);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Restore deleted issue
const restoreIssue = async (req, res) => {
  try {
    const id = req.params.id;

    const result = await ReportIssue.restore(id);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Issue not found" });
    }

    res.json({ message: "Issue restored successfully" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = {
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
};

