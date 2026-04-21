//controller
// const { v4: uuidv4 } = require("uuid"); // Removed as per new requirement
const db = require("../config/db");
const CollateralInventoryRequest = require("../models/collateral_inventory_requests.model.js");
const CollateralInventory = require("../models/collaterals_inventory.model.js");
const MarketingCollateral = require("../models/marketingcollaterals.model.js");

const createRequest = async (req, res) => {
  const connection = await db.getConnection();
  await connection.beginTransaction();

  try {
    // requests: array of { collateral_id, qty, ... }
    // notes: global notes for transaction
    // date: transaction date
    const { requests, notes, date } = req.body;
    const sales_agent_id = req.user ? req.user.employee_id : null;

    if (!Array.isArray(requests) || !requests.length) {
      return res.status(400).json({ message: "Requests array required" });
    }

    const transaction_id = `MCR_${Math.floor(10000 + Math.random() * 90000)}`;
    const transaction_date = date || new Date();

    // 1. Create Transaction Header
    await CollateralInventoryRequest.createTransaction(
      connection,
      transaction_id,
      sales_agent_id,
      transaction_date,
      notes
    );

    // 2. Prepare Items
    const itemsPayload = requests.map(r => [
      transaction_id,
      r.collateral_id,
      parseInt(r.qty),
      r.transaction_type || 'OUT'
    ]);

    // 3. Insert Items
    await CollateralInventoryRequest.insertItems(connection, itemsPayload);

    // 4. Create Notification
    try {
      const Notification = require("../models/notification.model");
      const employeeName = req.user ? (req.user.name || req.user.employee_id) : "Unknown Employee";
      const notifData = {
        title: "New Marketing Collateral Request",
        message: `Employee ${employeeName} has submitted a new marketing collateral request (${transaction_id})`,
        type: "info",
        entity_id: transaction_id,
        entity_type: "collateral"
      };

      // Save to DB
      await Notification.create(notifData);

      // Emit to CRM via Socket
      if (req.io) {
        req.io.emit("new_notification", notifData);
      }
    } catch (notifErr) {
      console.error("Error sending collateral request notification:", notifErr);
    }

    await connection.commit();
    res.status(201).json({ message: "Request Created", transaction_id });

  } catch (err) {
    await connection.rollback();
    console.error("Create Request Error:", err.message);
    res.status(500).json({ message: err.message });
  } finally {
    connection.release();
  }
};

const getRequests = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      search = '',
      sortBy = 'date',
      sortOrder = 'desc',
      startDate,
      endDate,
      status, // 'PENDING', 'APPROVED', 'REJECTED' or 'All'
      sales_agent_id // Optional: filter by agent if provided (Admin view)
    } = req.query;

    // Use current user's ID if not admin
    const targetAgentId = req.user.role === 'Admin' ? sales_agent_id : req.user.id;

    const offset = (parseInt(page) - 1) * parseInt(limit);
    const options = {
      limit: parseInt(limit),
      offset,
      search,
      sortBy,
      sortOrder,
      startDate,
      endDate,
      status
    };

    const requests = await CollateralInventoryRequest.getByEmployee(targetAgentId, options);

    res.status(200).json({
      success: true,
      data: requests,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        count: requests.length
      }
    });
  } catch (err) {
    console.error("Error fetching requests:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

const getStats = async (req, res) => {
  try {
    const { sales_agent_id, search, startDate, endDate } = req.query;
    const targetAgentId = req.user.role === 'Admin' ? sales_agent_id : req.user.id;

    const options = {
      search,
      startDate,
      endDate
    };

    const stats = await CollateralInventoryRequest.getStats(targetAgentId, options);

    res.status(200).json({
      success: true,
      data: stats
    });
  } catch (err) {
    console.error("Error getting stats:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

const getRequestDetails = async (req, res) => {
  try {
    const { id } = req.params; // transaction_id
    const details = await CollateralInventoryRequest.getTransactionDetails(id);
    res.status(200).json(details);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const updateRequestStatus = async (req, res) => {
  const connection = await db.getConnection();
  await connection.beginTransaction();

  try {
    const { id } = req.params; // transaction_id
    const { status, reject_reason } = req.body;
    const processed_by = req.user ? req.user.employee_id : 'ADMIN';

    // Get Transaction
    const transaction = await CollateralInventoryRequest.getTransactionById(id);
    if (!transaction) return res.status(404).json({ message: "Request not found" });

    if (transaction.status !== 'PENDING') {
      return res.status(400).json({ message: "Request already processed" });
    }

    // Normalize status to handle both 'REJECTED'/'Rejected' and 'APPROVED'/'Approved'
    if (!status) {
      return res.status(400).json({ message: "Status is required" });
    }
    const normalizedStatus = status.toUpperCase();

    if (normalizedStatus === 'REJECTED') {
      if (!reject_reason) return res.status(400).json({ message: "Reject reason required" });

      await CollateralInventoryRequest.updateStatus(id, 'REJECTED', processed_by, reject_reason);

      // Device Notification for Rejection
      try {
        const Notification = require("../models/notification.model");
        const processorName = req.user ? (req.user.name || "Admin") : "Admin";
        const deviceNotifData = {
          employee_id: transaction.sales_agent_id,
          title: "Collateral Request Rejected",
          message: `Your marketing collateral request ${id} has been rejected by ${processed_by} (${processorName}). Reason: ${reject_reason}`,
          type: "danger",
          entity_id: id,
          entity_type: "collateral"
        };
        await Notification.createDeviceNotification(deviceNotifData);
        if (req.io) {
          req.io.emit(`device_notification_${transaction.sales_agent_id}`, deviceNotifData);
          req.io.emit("notification_update", deviceNotifData);
          req.io.emit("collateral_update", { transaction_id: id, status: 'REJECTED' });
        }
      } catch (notifErr) {
        console.error("Error sending rejection device notification:", notifErr);
      }

      await connection.commit();
      return res.json({ message: "Request Rejected" });
    }

    if (normalizedStatus === 'APPROVED') {
      // ... inventory update logic ...
      const items = await CollateralInventoryRequest.getTransactionDetails(id);

      for (const item of items) {
        const collateral = await MarketingCollateral.getByCode(item.collateral_id);
        if (!collateral) throw new Error(`Collateral ${item.collateral_id} not found`);

        let qty_adj = 0;
        if (item.transaction_type === 'IN') {
          qty_adj = item.qty;
        } else {
          qty_adj = -item.qty; // Default to OUT logic
        }

        const qty_after = collateral.quantity + qty_adj;

        // Check Stock for OUT only
        if (item.transaction_type !== 'IN' && qty_after < 0) {
          throw new Error(`Insufficient stock for ${collateral.collateral_name} (Requested: ${item.qty}, Available: ${collateral.quantity})`);
        }

        // Update Inventory Log
        await CollateralInventory.create({
          requested_by: transaction.sales_agent_id,
          collateral_id: item.collateral_id,
          transaction_type: item.transaction_type || 'OUT',
          qty_adj,
          qty_before: collateral.quantity,
          qty_after,
          reference: transaction.transaction_id,
          notes: transaction.notes
        });

        // Update Stock Master
        await MarketingCollateral.updateByCode(item.collateral_id, { quantity: qty_after });
      }

      await CollateralInventoryRequest.updateStatus(id, 'APPROVED', processed_by);

      // Device Notification for Approval
      try {
        const Notification = require("../models/notification.model");
        const processorName = req.user ? (req.user.name || "Admin") : "Admin";
        const deviceNotifData = {
          employee_id: transaction.sales_agent_id,
          title: "Collateral Request Approved",
          message: `Your marketing collateral request ${id} has been approved by ${processed_by} (${processorName}).`,
          type: "success",
          entity_id: id,
          entity_type: "collateral"
        };
        await Notification.createDeviceNotification(deviceNotifData);
        if (req.io) {
          req.io.emit(`device_notification_${transaction.sales_agent_id}`, deviceNotifData);
          req.io.emit("notification_update", deviceNotifData);
          req.io.emit("collateral_update", { transaction_id: id, status: 'APPROVED' });
        }
      } catch (notifErr) {
        console.error("Error sending approval device notification:", notifErr);
      }

      await connection.commit();
      return res.json({ message: "Request Approved" });
    }

    res.status(400).json({ message: "Invalid Status" });

  } catch (err) {
    await connection.rollback();
    console.error("Update Status Error:", err.message);
    res.status(500).json({ message: err.message });
  } finally {
    connection.release();
  }
};

const deleteRequest = async (req, res) => {
  try {
    const { id } = req.params; // transaction_id
    await CollateralInventoryRequest.deleteTransaction(id);
    res.status(200).json({ message: "Request deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = {
  createRequest,
  getRequests,
  getStats,
  getRequestDetails,
  updateRequestStatus,
  deleteRequest
};
