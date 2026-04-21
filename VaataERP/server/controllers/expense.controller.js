// /controllers/expense.controller.js
const Expense = require("../models/expense.model.js");
const Notification = require("../models/notification.model.js");
const db = require("../config/db");
const fs = require("fs");
const path = require("path");

const getMyExpenses = async (req, res) => {
  try {
    const agent_id = req.params.agentId;
    const filter = req.query.filter || "all";
    const results = await Expense.getByAgent(agent_id, filter);
    res.json(results);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const getExpenseById = async (req, res) => {
  try {
    const id = req.params.id;
    const results = await Expense.getById(id);
    if (results.length === 0) return res.status(404).json({ message: "Expense not found" });
    console.log(results);
    res.json(results);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const createExpense = async (req, res) => {
  try {
    const agent_id = req.user?.employee_id;

    const jsonData = { ...req.body };

    // Handle multiple uploaded receipts
    if (req.files?.receipt_image_urls) {
      jsonData.receipt_image_urls = req.files.receipt_image_urls.map(file => file.filename);
    }

    const data = { status: "pending" };
    const finalData = { ...jsonData, ...data, agent_id };

    const result = await Expense.create(finalData);

    // Create Notification and Broadcast to Socket
    const agent_name = req.user?.name;
    const notificationData = {
      title: "Expense Claim",
      message: `A new expense claim has been submitted by agent ID ${agent_id}${agent_name ? `(${agent_name})` : ""}`,
      type: "info",
      entity_id: result.insertId,
      entity_type: "expense",
    };

    await Notification.create(notificationData);

    if (req.io) {
      req.io.emit("new_expense", notificationData);
    }

    res.status(201).json({ message: "Expense created", expenseId: result.insertId });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};


const updateExpense = async (req, res) => {
  try {
    const id = req.params.id;
    // const agent_id = req.body.agent_id;
    const agent_id = parseInt(req.body.agent_id, 10);

    // console.log(agent_id);
    //console.log(id);

    //console.log("data :",req.body);

    const current = await Expense.getById(id);
    //console.log(current);

    if (current.length === 0) return res.status(404).json({ message: "Expense not found" });

    // Only owner can edit and only when pending
    // let agent_id = req.user?.employee_id;
    // if (!agent_id) {
    //   const [rows] = await db.query("SELECT employee_id FROM employees WHERE user_id = ?", [req.user.id]);
    //   agent_id = rows?.[0]?.employee_id;
    // }
    console.log(typeof (current.agent_id));
    console.log(typeof (current.status));
    if (current.agent_id !== agent_id) return res.status(403).json({ message: "Forbidden" });
    if (current.status !== "pending") return res.status(400).json({ message: "Cannot edit after approval/rejection" });

    const updatedData = { ...current[0], ...req.body };
    const result = await Expense.update(id, updatedData);

    //console.log("updating");

    if (result.affectedRows === 0) return res.status(404).json({ message: "Expense not found" });

    res.json({ message: "Expense updated" });

    // Notification for update
    const updaterName = req.user?.name;
    const notificationData = {
      title: "Expense Claim Updated",
      message: `Expense claim has been updated by ${updaterName || "User"} (ID: ${req.user?.employee_id || req.user?.id})`,
      type: "info",
      entity_id: id,
      entity_type: "expense",
    };
    await Notification.create(notificationData);
    if (req.io) {
      req.io.emit("new_expense", notificationData);
    }
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const approveExpense = async (req, res) => {
  try {
    const id = req.params.id;
    const { approved, rejection_reason } = req.body;
    let approver = req.user.employee_id;

    const current = await Expense.getById(id);
    console.log(current);
    if (!current) return res.status(404).json({ message: "Expense not found" });
    if (current.status !== "pending") return res.status(400).json({ message: "Already processed" });

    // Manager's employee id
    if (!approver) {
      const [rows] = await db.query("SELECT employee_id FROM employees WHERE user_id = ?", [req.user.id]);
      approver = rows?.[0]?.employee_id;
    }

    await Expense.approve(id, approver, approved, rejection_reason || null);

    // Send Device Notification to Agent (Non-blocking)
    try {
      if (current) {
        const item = current;
        const statusText = approved ? "Approved" : "Rejected";

        // Get approver name (Manager)
        const approverName = req.user?.name || "Manager";

        const deviceNotifData = {
          employee_id: item.agent_id,
          title: `Expense Claim ${statusText}`,
          message: `Your expense claim ${item.expense_code} has been ${statusText} by ${approver} (${approverName}). ${!approved && rejection_reason ? `Reason: ${rejection_reason}` : ""}`,
          type: approved ? "success" : "danger",
          entity_id: id,
          entity_type: "expense",
        };

        // Save notification to database
        await Notification.createDeviceNotification(deviceNotifData);

        // Send Socket.IO notification (for app in foreground)
        if (req.io) {
          req.io.emit(`device_notification_${item.agent_id}`, deviceNotifData);
        }

        // Send FCM push notification (works when app is closed/background)
        try {
          const fcmService = require("../services/fcmService");
          const fcmTokens = await Notification.getFCMTokens(item.agent_id);

          if (fcmTokens && fcmTokens.length > 0) {
            const fcmResult = await fcmService.sendMulticastNotification(
              fcmTokens,
              {
                title: deviceNotifData.title,
                body: deviceNotifData.message,
              },
              {
                entity_type: "expense",
                entity_id: String(id),
                notification_id: String(deviceNotifData.id || ''),
                type: deviceNotifData.type,
              }
            );

            // Remove invalid tokens if any
            if (fcmResult.invalidTokens && fcmResult.invalidTokens.length > 0) {
              for (const token of fcmResult.invalidTokens) {
                await Notification.deleteFCMToken(token);
              }
            }
          }
        } catch (fcmErr) {
          console.error("Error sending FCM notification:", fcmErr);
          // Don't fail the request if FCM fails
        }
      }
    } catch (notifErr) {
      console.error("Error creating device notification:", notifErr);
      // Suppress error so approval still succeeds
    }

    res.json({ message: approved ? "Expense approved" : "Expense rejected" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const getAllExpenses = async (req, res) => {
  try {
    // Manager view: optionally accept filters (you can extend later)
    const results = await Expense.getAll();
    res.json(results);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const deleteExpense = async (req, res) => {
  try {
    const { id } = req.params;

    // Fetch expense to get images
    const expense = await Expense.getById(id); // Make sure this returns the row including receipt_image_urls
    if (!expense) {
      return res.status(404).json({ message: "Expense not found" });
    }

    // Parse image URLs and delete files
    if (expense.receipt_image_urls) {
      let images = [];
      try {
        images = JSON.parse(expense.receipt_image_urls); // Convert string to array
      } catch (err) {
        console.warn("Error parsing receipt_image_urls:", err);
      }

      for (const img of images) {
        const filePath = path.join(__dirname, "../uploads/expenses", img);
        try {
          if (fs.existsSync(filePath)) {
            // Check if it's a file before deleting
            const stats = fs.statSync(filePath);
            if (stats.isFile()) {
              fs.unlinkSync(filePath);
            }
          }
        } catch (err) {
          console.error(`Failed to delete file ${filePath}:`, err.message);
          // Continue with other images and record deletion
        }
      }
    }

    // Delete the expense record
    const result = await Expense.delete(id);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Expense not found" });
    }

    // Delete associated notification
    await Notification.deleteByEntity(id, "expense");

    if (req.io) {
      req.io.emit("notification_update", { action: "delete", entity_id: id, entity_type: "expense" });
    }

    res.json({ message: "Expense and associated images deleted successfully" });
  } catch (error) {
    console.error("Error deleting expense:", error);
    res.status(500).json({ message: "Something went wrong while deleting the expense" });
  }
};

const getEmployersWithExpenses = async (req, res) => {
  try {
    const filter = req.query.filter || "all";
    const results = await Expense.getEmployersWithExpenses(filter);
    res.json(results);
  } catch (err) {
    console.error("Error fetching employers with expenses:", err);
    res.status(500).json({ message: err.message });
  }
};

const getAgentExpenses = async (req, res) => {
  try {
    const { agentId } = req.params;
    let { startDate, endDate, search, status, page, limit, sortBy, sortOrder } = req.query;

    // Ignore empty strings
    startDate = startDate?.trim() || undefined;
    endDate = endDate?.trim() || undefined;

    // Optional: validate format YYYY-MM-DD
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (startDate && !dateRegex.test(startDate)) startDate = undefined;
    if (endDate && !dateRegex.test(endDate)) endDate = undefined;

    const result = await Expense.getByAgentWithDate({
      agent_id: agentId,
      startDate,
      endDate,
      search: search?.trim(),
      status: status?.trim(),
      page: parseInt(page) || 1,
      limit: parseInt(limit) || 10,
      sortBy: sortBy || 'date',
      sortOrder: sortOrder || 'desc'
    });

    res.status(200).json(result);
  } catch (err) {
    console.error("Error fetching agent expenses:", err);
    res.status(500).json({ message: "Server error" });
  }
};


const updateExpenseForReactNative = async (req, res) => {
  try {
    const expenseId = req.params.id;
    const agentId = req.user?.employee_id;

    const currentExpense = await Expense.getById(expenseId);
    if (!currentExpense) return res.status(404).json({ message: "Expense not found" });
    if (currentExpense.agent_id !== agentId)
      return res.status(403).json({ message: "Forbidden" });
    if (currentExpense.status !== "pending")
      return res.status(400).json({ message: "Cannot edit after approval/rejection" });

    let existingReceipts = [];
    try {
      existingReceipts = typeof currentExpense.receipt_image_urls === "string"
        ? JSON.parse(currentExpense.receipt_image_urls)
        : currentExpense.receipt_image_urls || [];
    } catch (e) {
      existingReceipts = [];
    }

    // For upload.fields(), req.files is an object keyed by field name
    const newReceipts = req.files?.receipt_image_urls?.map(file => file.filename) || [];

    let finalReceipts = req.body.receipt_image_urls || [];
    if (typeof finalReceipts === "string") {
      try { finalReceipts = JSON.parse(finalReceipts); } catch { }
    }

    // Identify removed files
    const removedFiles = existingReceipts.filter(f => !finalReceipts.includes(f));
    removedFiles.forEach(file => {
      const filePath = path.join(__dirname, "../uploads/expenses", file);
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    });

    // Merge old files that are kept + new uploads
    const updatedReceipts = [
      ...finalReceipts.filter(f => existingReceipts.includes(f)), // old kept images
      ...newReceipts // newly uploaded images
    ];

    const updatedData = {
      category: req.body.category,
      amount: parseFloat(req.body.amount),
      description: req.body.description,
      expense_date: req.body.expense_date,
      from_location: req.body.from_location,
      to_location: req.body.to_location,
      distance_km: req.body.distance_km,
      receipt_image_urls: updatedReceipts
    };

    await Expense.updateReactNative(expenseId, updatedData);

    // Notification for update
    const agent_name = req.user?.name;
    const notificationData = {
      title: "Expense Claim Updated",
      message: `Expense claim has been updated by agent ID ${agentId}${agent_name ? `(${agent_name})` : ""}`,
      type: "info",
      entity_id: expenseId,
      entity_type: "expense",
    };
    await Notification.create(notificationData);
    if (req.io) {
      req.io.emit("new_expense", notificationData);
    }

    res.status(200).json({ message: "Expense updated successfully" });
  } catch (err) {
    console.error("Error updating expense:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
};


module.exports = {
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
};
