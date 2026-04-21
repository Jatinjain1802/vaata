
// stocks.controller.js
const db = require("../config/db");
// const { v4: uuidv4 } = require("uuid"); // Removed as per new requirement
const Stocks = require("../models/stocks.model.js");
const Product = require("../models/product.model.js");
const ProductHistory = require("../models/product_history.model.js");
const Employee = require("../models/employees.model");

// ---------------------- CREATE STOCK (PENDING) ----------------------
exports.createStock = async (req, res) => {
  const connection = await db.getConnection();
  await connection.beginTransaction();

  try {
    const { stocks, sales_agent_id, date, type } = req.body;

    if (!sales_agent_id || !date) {
      return res.status(400).json({
        success: false,
        message: "sales_agent_id and date are required",
      });
    }

    if (!stocks || !Array.isArray(stocks) || stocks.length === 0) {
      return res.status(400).json({
        success: false,
        message: "stocks array is required",
      });
    }

    const [employee] = await Employee.getById(sales_agent_id);
    if (!employee) {
      return res.status(404).json({ success: false, message: "Sales agent not found" });
    }

    const transaction_id = `STK_${Math.floor(10000 + Math.random() * 90000)}`;
    const stockType = type === 'IN' ? 'IN' : 'OUT';

    // Insert transaction row with PENDING status
    await connection.query(
      `INSERT INTO stock_transactions (transaction_id, sales_agent_id, transaction_date, type, status)
       VALUES (?, ?, ?, ?, 'PENDING')`,
      [transaction_id, sales_agent_id, date, stockType]
    );

    // Insert transaction items (no stock deduction on create)
    for (const item of stocks) {
      await Stocks.insertStockItems(connection, [
        [
          transaction_id,
          item.product_code,
          item.product_name,
          item.quantity,
          item.remarks || null,
        ],
      ]);
    }

    await connection.commit();

    // --- Create Notification ---
    try {
      const Notification = require("../models/notification.model");
      const notifData = {
        title: "Stock Request",
        message: `${employee.name} (${sales_agent_id}) has submitted a stock request.`,
        type: "info",
        entity_id: transaction_id,
        entity_type: "stock"
      };

      await Notification.create(notifData);

      if (req.io) {
        req.io.emit("new_stock_request", notifData);
      }
    } catch (notifErr) {
      console.error("Error creating stock notification:", notifErr);
    }
    // ---------------------------

    return res.status(201).json({
      success: true,
      message: "Stock request submitted and waiting for approval",
      transaction_id,
      status: "PENDING",
      total_items: stocks.length,
    });
  } catch (err) {
    await connection.rollback();
    console.error(" Error creating stock request:", err);
    res.status(500).json({ success: false, message: err.message });
  } finally {
    if (connection) connection.release();
  }
};

//  REJECT STOCK REQUEST (with reason)
exports.rejectStockRequest = async (req, res) => {
  const connection = await db.getConnection();
  await connection.beginTransaction();

  try {
    const { transaction_id } = req.params;
    const { reason } = req.body; // <-- user provides this
    const rejected_by = req.user?.id || "ADMIN";

    if (!reason || reason.trim() === "") {
      return res.status(400).json({
        success: false,
        message: "Reject reason is required",
      });
    }

    // 1️⃣ Check if transaction exists
    const [transaction] = await Stocks.getTransactionById(transaction_id);
    if (!transaction) {
      return res.status(404).json({
        success: false,
        message: "Transaction not found",
      });
    }

    // 2️⃣ Ensure it's still pending
    if (transaction.status !== "PENDING") {
      return res.status(400).json({
        success: false,
        message: `Cannot reject a ${transaction.status} request`,
      });
    }

    // 3️⃣ Update the transaction status → REJECTED
    await Stocks.updateStatus(transaction_id, "REJECTED", rejected_by, reason);

    await connection.commit();

    // --- Create Device Notification (Rejected) ---
    if (transaction.sales_agent_id) {
      try {
        const Notification = require("../models/notification.model");

        // Fetch rejector name
        let rejectorName = "Admin";
        try {
          const [rejector] = await Employee.getById(rejected_by);
          if (rejector) rejectorName = rejector.name;
        } catch (e) {
          console.error("Error fetching rejector name:", e);
        }

        const notifData = {
          employee_id: transaction.sales_agent_id,
          title: "Stock Request Rejected",
          message: `Your stock request (${transaction_id}) has been rejected by ${rejectorName} (${rejected_by}). Reason: ${reason}`,
          type: "stock_rejected",
          entity_id: transaction_id,
          entity_type: "stock"
        };

        // 1. Save to DB
        await Notification.createDeviceNotification(notifData);

        // 2. Emit Socket Event
        if (req.io) {
          req.io.emit(`device_notification_${transaction.sales_agent_id}`, notifData);
          req.io.emit("stock_update", { transaction_id, status: "REJECTED", rejected_by });
        }
      } catch (notifErr) {
        console.error("Error sending stock rejection notification:", notifErr);
      }
    }
    // ---------------------------------------------

    return res.status(200).json({
      success: true,
      message: "Stock request rejected successfully",
      transaction_id,
      status: "REJECTED",
      reason,
    });
  } catch (err) {
    await connection.rollback();
    console.error("Error rejecting stock request:", err);
    return res.status(500).json({
      success: false,
      message: err.message || "Error rejecting stock request",
    });
  } finally {
    connection.release();
  }
};

// ---------------------- APPROVE STOCK REQUEST ----------------------
exports.approveStockRequest = async (req, res) => {
  const connection = await db.getConnection();
  await connection.beginTransaction();

  try {
    const { transaction_id } = req.params;
    const approved_by = req.user?.id || "ADMIN";

    // Get transaction metadata if available (status, sales_agent_id)
    // NOTE: Ensure Stocks.getTransactionById exists or adjust to your model.
    let transactionMeta = null;
    if (typeof Stocks.getTransactionById === "function") {
      transactionMeta = await Stocks.getTransactionById(transaction_id);
      // normalize
      transactionMeta = Array.isArray(transactionMeta) ? transactionMeta[0] : transactionMeta;
    }

    // 1) Get items for the transaction
    const items = await Stocks.getItemsByTransaction(transaction_id);
    if (!items || items.length === 0) {
      return res.status(404).json({ success: false, message: "Transaction not found or has no items" });
    }

    // Identify sales_agent_id for notification
    const sales_agent_id = (transactionMeta && transactionMeta.sales_agent_id) || (items[0] && items[0].sales_agent_id);

    // If transaction already approved, return 400
    const status = (transactionMeta && transactionMeta.status) || (items[0].status || null);
    if (status === "APPROVED") {
      return res.status(400).json({ success: false, message: "Transaction already approved" });
    }

    // Fetch employee name for history notes
    let employeeName = "Unknown";
    if (sales_agent_id) {
      try {
        const [emp] = await Employee.getById(sales_agent_id);
        if (emp) employeeName = emp.name;
      } catch (e) {
        console.error("Error fetching employee for history:", e);
      }
    }

    // Fetch approver name
    let approverName = "Admin";
    if (approved_by) {
      try {
        const [approver] = await Employee.getById(approved_by);
        if (approver) approverName = approver.name;
      } catch (e) {
        console.error("Error fetching approver details:", e);
      }
    }

    // 2) Deduct/Add stock based on type & create history
    const stockType = (transactionMeta && transactionMeta.type) || "OUT";

    for (const item of items) {
      const { product_code, product_name, quantity } = item;

      const [product] = await Product.getByCode(product_code);
      if (!product) throw new Error(`Product not found: ${product_code}`);

      const stockBefore = Number(product.stock_quantity || 0);
      let stockAfter;

      if (stockType === 'IN') {
        stockAfter = stockBefore + Number(quantity);
      } else {
        stockAfter = stockBefore - Number(quantity);
        if (stockAfter < 0) {
          throw new Error(`Insufficient stock for ${product_code} (Available: ${stockBefore})`);
        }
      }

      // Update product stock
      await Product.updateStock(product_code, stockAfter, connection);

      const result = await ProductHistory.createHistory(connection, {
        product_code,
        product_name,
        brand_name: product.brand_name,
        stock_quantity: stockAfter,
        transaction_type: stockType,
        stock_qty_adj: quantity,
        stock_before: stockBefore,
        stock_after: stockAfter,
        reference: transaction_id,
        notes: `Stock ${stockType} by ${employeeName} (${sales_agent_id}) - Approved by ${approverName} (${approved_by})`,
        action: "APPROVED",
      });
    }

    // 3) Update transaction status to APPROVED and who approved it
    await Stocks.updateStatus(transaction_id, "APPROVED", approved_by);

    await connection.commit();

    // --- Create Device Notification (Approved) ---
    if (sales_agent_id) {
      try {
        const Notification = require("../models/notification.model");

        // Fetch approver name
        let approverName = "Admin";
        try {
          const [approver] = await Employee.getById(approved_by);
          if (approver) approverName = approver.name;
        } catch (e) {
          console.error("Error fetching approver name:", e);
        }

        const notifData = {
          employee_id: sales_agent_id,
          title: "Stock Request Approved",
          message: `Your stock request (${transaction_id}) has been successfully approved by ${approverName} (${approved_by}).`,
          type: "stock_approved",
          entity_id: transaction_id,
          entity_type: "stock"
        };

        // 1. Save to DB
        await Notification.createDeviceNotification(notifData);

        // 2. Emit Socket Event
        if (req.io) {
          req.io.emit(`device_notification_${sales_agent_id}`, notifData);
          req.io.emit("stock_update", { transaction_id, status: "APPROVED", approved_by });
        }
      } catch (notifErr) {
        console.error("Error sending stock approval notification:", notifErr);
      }
    }
    // ---------------------------------------------

    return res.status(200).json({
      success: true,
      message: "Stock request approved and product stock updated successfully",
    });
  } catch (err) {
    await connection.rollback();
    console.error(" Error approving stock:", err);
    return res.status(500).json({ success: false, message: err.message });
  } finally {
    connection.release();
  }
};

// ---------------------- GET ALL / PENDING / DETAILS ----------------------
exports.getAgentStocksPaginated = async (req, res) => {
  try {
    const { agentId } = req.params;
    let { startDate, endDate, search, status, type, page, limit, sortBy, sortOrder } = req.query;

    // Ignore empty strings
    startDate = startDate?.trim() || undefined;
    endDate = endDate?.trim() || undefined;

    // Optional: validate format YYYY-MM-DD
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (startDate && !dateRegex.test(startDate)) startDate = undefined;
    if (endDate && !dateRegex.test(endDate)) endDate = undefined;

    const result = await Stocks.getByAgentWithDate({
      agent_id: agentId,
      startDate,
      endDate,
      search: search?.trim(),
      status: status?.trim(),
      type: type?.trim(),
      page: parseInt(page) || 1,
      limit: parseInt(limit) || 10,
      sortBy: sortBy || 'created_at',
      sortOrder: sortOrder || 'desc'
    });

    res.status(200).json(result);
  } catch (err) {
    console.error("Error fetching agent stocks paginated:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

exports.getAllStocks = async (req, res) => {
  try {
    const { filterType } = req.query;  // today | weekly | monthly | all

    const data = await Stocks.getAll(filterType);

    res.status(200).json({ success: true, data });
  } catch (err) {
    console.error("Error fetching stocks:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};


exports.getPendingStockRequests = async (req, res) => {
  try {
    const data = await Stocks.getByStatus("PENDING");
    return res.status(200).json({ success: true, data });
  } catch (err) {
    console.error("Error fetching pending stock:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getStockTransactionDetails = async (req, res) => {
  try {
    const { transaction_id } = req.params;
    const data = await Stocks.getTransactionDetails(transaction_id);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    console.error("Error fetching transaction items:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getStocksBySalesAgent = async (req, res) => {
  try {
    const { sales_agent_id } = req.params;
    const { filter } = req.query; // today | weekly | monthly

    const data = await Stocks.getBySalesAgent(sales_agent_id, filter);

    res.status(200).json({ success: true, data });
  } catch (err) {
    console.error("Error fetching by agent:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};


// ---------------------- UPDATE STOCK TRANSACTION ----------------------
// Behavior:
//  - If transaction is PENDING => only update the transaction items (no product stock or history changes).
//  - If transaction is APPROVED => reverse prior stock adjustments (add old quantities back), then apply new adjustments (deduct new quantities) and update history accordingly.
exports.updateStockTransaction = async (req, res) => {
  const connection = await db.getConnection();
  await connection.beginTransaction();

  try {
    const { transaction_id } = req.params;
    const { stocks, date, type } = req.body;

    if (!stocks || !Array.isArray(stocks) || stocks.length === 0) {
      return res.status(400).json({ success: false, message: "stocks array is required" });
    }

    // Fetch existing items and transaction meta
    const existingItems = await Stocks.getItemsByTransaction(transaction_id);
    if (!existingItems || existingItems.length === 0) {
      return res.status(404).json({ success: false, message: "Transaction not found" });
    }

    // Try to get transaction metadata (status, sales_agent_id). If method not present, try to infer sales_agent_id from existing items
    let transactionMeta = null;
    if (typeof Stocks.getTransactionById === "function") {
      transactionMeta = await Stocks.getTransactionById(transaction_id);
      transactionMeta = Array.isArray(transactionMeta) ? transactionMeta[0] : transactionMeta;
    }

    const status = (transactionMeta && transactionMeta.status) || (existingItems[0].status || "PENDING");
    const sales_agent_id = (transactionMeta && transactionMeta.sales_agent_id) || existingItems[0].sales_agent_id;

    // If PENDING => only update transaction items (no stock changes)
    if (status === "PENDING") {
      // Delete old items
      await Stocks.deleteStockItems(connection, transaction_id);

      // Insert new items
      for (const item of stocks) {
        await Stocks.insertStockItems(connection, [
          [transaction_id, item.product_code, item.product_name, item.quantity, item.remarks || null],
        ]);
      }

      // Update transaction date if provided
      if (date) {
        await Stocks.updateTransactionDate(connection, transaction_id, date);
      }

      await connection.commit();

      return res.status(200).json({
        success: true,
        message: "Pending stock transaction items updated successfully",
        transaction_id,
        total_items: stocks.length,
      });
    }

    // If APPROVED => need to reverse old adjustments then apply new ones
    if (status === "APPROVED") {
      // Fetch employee info for history notes
      let employeeName = "Unknown";
      if (sales_agent_id) {
        try {
          const [emp] = await Employee.getById(sales_agent_id);
          if (emp) employeeName = emp.name;
        } catch (e) { console.error("Error fetching emp for update history", e); }
      }

      const updated_by = req.user?.id || "ADMIN";
      let updaterName = "Admin";
      if (updated_by) {
        try {
          const [updater] = await Employee.getById(updated_by);
          if (updater) updaterName = updater.name;
        } catch (e) {
          console.error("Error fetching updater details:", e);
        }
      }

      // 1) Reverse previous stock changes (add old quantities back)
      for (const oldItem of existingItems) {
        const { product_code, quantity: oldQty } = oldItem;
        const [product] = await Product.getByCode(product_code);
        if (!product) throw new Error(`Product not found while reversing: ${product_code}`);

        const currentStock = Number(product.stock_quantity || 0);
        const newStockAfterReverse = currentStock + Number(oldQty);
        await Product.updateStock(product_code, newStockAfterReverse);

        // Create history for reversal (optionally mark as "REVERSED" or "ROLLBACK")
        await ProductHistory.createHistory(connection, {
          product_code,
          product_name: product.product_name || oldItem.product_name,
          brand_name: product.brand_name,
          stock_quantity: newStockAfterReverse,
          transaction_type: "IN",
          stock_qty_adj: oldQty,
          stock_before: currentStock,
          stock_after: newStockAfterReverse,
          reference: transaction_id,
          notes: `Reversed previous approved transaction before update`,
          action: "REVERSED",
        });
      }

      // 2) Delete old items and insert new items
      await Stocks.deleteStockItems(connection, transaction_id);
      for (const item of stocks) {
        await Stocks.insertStockItems(connection, [
          [transaction_id, item.product_code, item.product_name, item.quantity, item.remarks || null],
        ]);
      }

      // 3) Apply new adjustments: deduct new quantities and create history entries
      for (const item of stocks) {
        const { product_code, product_name, quantity } = item;
        const [product] = await Product.getByCode(product_code);
        if (!product) throw new Error(`Product not found while applying new qty: ${product_code}`);

        const stockBefore = Number(product.stock_quantity || 0);
        const stockAfter = stockBefore - Number(quantity);
        if (stockAfter < 0) {
          throw new Error(`Insufficient stock for ${product_code} when applying updated quantities. Available: ${stockBefore}`);
        }

        await Product.updateStock(product_code, stockAfter);

        // Try to update existing product history for this transaction/reference if applicable
        const histories = await ProductHistory.getByProductCode(product_code);
        const existingRef = Array.isArray(histories) ? histories.find(h => h.reference === transaction_id || h.reference === sales_agent_id) : null;

        if (existingRef && typeof ProductHistory.updateByReference === "function") {
          await ProductHistory.updateByReference(product_code, existingRef.reference, {
            stock_quantity: stockAfter,
            stock_qty_adj: quantity,
            stock_before: stockBefore,
            stock_after: stockAfter,
            stock_after: stockAfter,
            notes: item.remarks || `Stock updated by ${employeeName} (${sales_agent_id}) - Approved - Modified by ${updaterName} (${updated_by})`,
            action: "UPDATED",
          });
        } else {
          // create new history record under this transaction
          await ProductHistory.createHistory(connection, {
            product_code,
            product_name,
            brand_name: product.brand_name,
            stock_quantity: stockAfter,
            transaction_type: "OUT",
            stock_qty_adj: quantity,
            stock_before: stockBefore,
            stock_after: stockAfter,
            reference: transaction_id,
            notes: item.remarks || `Stock updated by ${employeeName} (${sales_agent_id}) - Approved - Modified by ${updaterName} (${updated_by})`,
            action: "CREATED",
          });
        }
      }

      // Update transaction date if provided
      if (date) {
        await Stocks.updateTransactionDate(connection, transaction_id, date);
      }

      await connection.commit();

      return res.status(200).json({
        success: true,
        message: "Approved stock transaction updated and stock/histories reconciled",
        transaction_id,
        total_items: stocks.length,
      });
    }

    // Other statuses: fallback
    await connection.rollback();
    return res.status(400).json({ success: false, message: `Cannot update transaction with status: ${status}` });
  } catch (err) {
    await connection.rollback();
    console.error(" Error updating stock transaction:", err);
    return res.status(500).json({ success: false, message: err.message });
  } finally {
    connection.release();
  }
};


// ---------------------- DELETE STOCK TRANSACTION (ONLY IF PENDING) ----------------------
exports.deleteStockTransaction = async (req, res) => {
  const connection = await db.getConnection();
  await connection.beginTransaction();

  try {
    const { id } = req.params; // this is expected to be the transaction_id (e.g. TXN_xxx)

    // 1️⃣ Transaction exist check (get by transaction_id)
    const [transaction] = await Stocks.getTransactionById(id);

    if (!transaction) {
      return res.status(404).json({
        success: false,
        message: "Transaction not found",
      });
    }

    // 2️⃣ Only PENDING can be deleted
    if (transaction.status !== "PENDING") {
      return res.status(400).json({
        success: false,
        message: `Only PENDING transactions can be deleted. Current status is ${transaction.status}`,
      });
    }

    // Determine the canonical transaction id value (use returned row if present)
    const transactionId = transaction.transaction_id || id;

    // 3️⃣ Delete stock items first (child rows) using model helper
    await Stocks.deleteStockItems(connection, transactionId);

    // 4️⃣ Permanently delete transaction using transaction_id (not numeric id)
    await connection.query(
      `DELETE FROM stock_transactions WHERE transaction_id = ?`,
      [transactionId]
    );

    // Delete associated notification (CRM)
    const Notification = require("../models/notification.model");
    await Notification.deleteByEntity(transactionId, "stock");

    if (req.io) {
      req.io.emit("notification_update", { action: "delete", entity_id: transactionId, entity_type: "stock" });
    }

    await connection.commit();

    return res.status(200).json({
      success: true,
      message: "Stock transaction permanently deleted",
      transaction_id: id,
    });

  } catch (err) {
    await connection.rollback();
    console.error(" Error deleting transaction:", err);
    return res.status(500).json({
      success: false,
      message: err.message || "Error deleting transaction",
    });
  } finally {
    connection.release();
  }
};

