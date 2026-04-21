const db = require("../config/db");

(async () => {
  try {
    // 1️⃣ stock_transactions table (added status, approved_by, approved_date, type)
    await db.query(`
      CREATE TABLE IF NOT EXISTS stock_transactions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        transaction_id VARCHAR(50) NOT NULL UNIQUE,
        sales_agent_id VARCHAR(50) NOT NULL,
        transaction_date DATE NOT NULL,
        type ENUM('IN', 'OUT') DEFAULT 'OUT',
        status ENUM('PENDING','APPROVED','REJECTED') DEFAULT 'PENDING',
        approved_by VARCHAR(50) DEFAULT NULL,
        approved_date DATETIME DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        is_deleted TINYINT(1) DEFAULT 0
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
    `);

    // Add reject_reason column if it doesn't exist
    const [columns] = await db.query(`SHOW COLUMNS FROM stock_transactions LIKE 'reject_reason'`);
    if (columns.length === 0) {
      await db.query(`ALTER TABLE stock_transactions ADD COLUMN reject_reason VARCHAR(255) DEFAULT NULL AFTER approved_by`);
      console.log("Added reject_reason column to stock_transactions");
    }

    // 2️⃣ stock_items table
    await db.query(`
      CREATE TABLE IF NOT EXISTS stock_items (
        id INT AUTO_INCREMENT PRIMARY KEY,
        transaction_id VARCHAR(50) NOT NULL,
        product_code VARCHAR(50) NOT NULL,
        product_name VARCHAR(150) NOT NULL,
        quantity INT NOT NULL,
        remarks VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        is_deleted TINYINT(1) DEFAULT 0,
        CONSTRAINT fk_stock_transaction FOREIGN KEY (transaction_id)
          REFERENCES stock_transactions(transaction_id)
          ON DELETE CASCADE
          ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
    `);

    console.log("stock_transactions and stock_items tables ready");
  } catch (err) {
    console.error(" Error creating stock tables:", err.message);
  }
})();

// ============================
// Stocks Model Functions
// ============================
const Stocks = {
  createTransaction: async (connection, transaction_id, sales_agent_id, date, type = 'OUT') => {
    const [result] = await connection.query(
      `INSERT INTO stock_transactions (transaction_id, sales_agent_id, transaction_date, type, status)
       VALUES (?, ?, ?, ?, 'PENDING')`,
      [transaction_id, sales_agent_id, date, type]
    );
    return result.insertId;
  },

  insertStockItems: async (connection, items) => {
    if (!items?.length) return 0;
    const [result] = await connection.query(
      `INSERT INTO stock_items (transaction_id, product_code, product_name, quantity, remarks)
       VALUES ?`,
      [items]
    );
    return result.affectedRows;
  },

  getAll: async (filterType = "all") => {
    let query = `
    SELECT st.*, e.name AS agent_name
    FROM stock_transactions st
    LEFT JOIN employees e ON st.sales_agent_id = e.id
    WHERE st.is_deleted = 0
  `;

    const params = [];

    // Auto date filtering
    if (filterType === "today") {
      query += ` AND DATE(st.created_at) = CURDATE()`;

    } else if (filterType === "yesterday") {
      query += ` AND DATE(st.created_at) = DATE_SUB(CURDATE(), INTERVAL 1 DAY)`;

    } else if (filterType === "weekly") {
      query += ` AND st.created_at >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)`;

    } else if (filterType === "monthly") {
      query += ` AND st.created_at >= DATE_SUB(CURDATE(), INTERVAL 1 MONTH)`;

    }
    // filterType === "all" → no date filter

    query += ` ORDER BY st.created_at DESC`;

    const [rows] = await db.query(query, params);
    return rows;
  },


  getByStatus: async (status) => {
    const [rows] = await db.query(`
      SELECT st.transaction_id, st.sales_agent_id, st.transaction_date, st.status, st.type,
             e.name AS agent_name
      FROM stock_transactions st
      LEFT JOIN employees e ON st.sales_agent_id = e.id
      WHERE st.status = ? AND st.is_deleted = 0
      ORDER BY st.created_at DESC
    `, [status]);
    return rows;
  },

  getTransactionById: async (transaction_id) => {
    const [rows] = await db.query(
      `SELECT * FROM stock_transactions WHERE transaction_id = ? AND is_deleted = 0`,
      [transaction_id]
    );
    return rows;
  },

  // in models/stocks.model.js
  getTransactionDetails: async (transaction_id) => {
    const [rows] = await db.query(`
    SELECT 
      si.*,
      st.status,
      st.approved_by,
      st.reject_reason,
      st.approved_by,
      st.reject_reason,
      st.transaction_date,
      st.type,
      st.sales_agent_id
    FROM stock_items si
    JOIN stock_transactions st ON si.transaction_id = st.transaction_id
    WHERE si.transaction_id = ?
  `, [transaction_id]);
    return rows;
  },


  getBySalesAgent: async (sales_agent_id, filter) => {
    let dateCondition = "";

    if (filter === "today") {
      dateCondition = "AND DATE(st.transaction_date) = CURDATE()";
    }
    else if (filter === "weekly") {
      dateCondition = "AND YEARWEEK(st.transaction_date, 1) = YEARWEEK(CURDATE(), 1)";
    }
    else if (filter === "monthly") {
      dateCondition = "AND YEAR(st.transaction_date) = YEAR(CURDATE()) AND MONTH(st.transaction_date) = MONTH(CURDATE())";
    }

    const [rows] = await db.query(
      `
    SELECT 
      st.transaction_id, 
      st.transaction_date, 
      st.transaction_date, 
      st.created_at,
      st.status,
      st.type,
      st.approved_by,
      st.approved_date,
      st.reject_reason,
      si.product_code, 
      si.product_name, 
      si.quantity, 
      si.remarks
    FROM stock_transactions st
    JOIN stock_items si ON st.transaction_id = si.transaction_id
    WHERE st.sales_agent_id = ? 
      AND st.is_deleted = 0 
      AND si.is_deleted = 0
      ${dateCondition}
    ORDER BY st.created_at DESC
    `,
      [sales_agent_id]
    );

    return rows;
  },


  getItemsByTransaction: async (transaction_id) => {
    const [rows] = await db.query(`
      SELECT si.*, st.status, st.type, st.sales_agent_id
      FROM stock_items si
      JOIN stock_transactions st ON si.transaction_id = st.transaction_id
      WHERE si.transaction_id = ? AND si.is_deleted = 0
    `, [transaction_id]);
    return rows;
  },

  updateStatus: async (transaction_id, status, approved_by, reject_reason = null) => {
    let query = `
    UPDATE stock_transactions
    SET status = ?, approved_by = ?, approved_date = NOW()`;
    const params = [status, approved_by];

    // Add reject_reason only if status is REJECTED
    if (status === "REJECTED") {
      query += `, reject_reason = ?`;
      params.push(reject_reason);
    }

    query += ` WHERE transaction_id = ?`;
    params.push(transaction_id);

    const [result] = await db.query(query, params);
    return result.affectedRows;
  },


  deleteTransaction: async (transaction_id) => {
    const [result] = await db.query(
      `UPDATE stock_transactions SET is_deleted = 1 WHERE transaction_id = ?`,
      [transaction_id]
    );
    return result.affectedRows;
  },

  deleteStockItems: async (connection, transaction_id) => {
    const [result] = await connection.query(
      `DELETE FROM stock_items WHERE transaction_id = ?`,
      [transaction_id]
    );
    return result.affectedRows;
  },

  updateStockItems: async (connection, transaction_id, stocks) => {
    for (const item of stocks) {
      const [exists] = await connection.query(
        `SELECT id FROM stock_items WHERE transaction_id = ? AND product_code = ?`,
        [transaction_id, item.product_code]
      );

      if (exists.length > 0) {
        await connection.query(
          `UPDATE stock_items
           SET product_name = ?, quantity = ?, remarks = ?
           WHERE transaction_id = ? AND product_code = ?`,
          [
            item.product_name,
            item.quantity,
            item.remarks || null,
            transaction_id,
            item.product_code,
          ]
        );
      } else {
        await connection.query(
          `INSERT INTO stock_items (transaction_id, product_code, product_name, quantity, remarks)
           VALUES (?, ?, ?, ?, ?)`,
          [
            transaction_id,
            item.product_code,
            item.product_name,
            item.quantity,
            item.remarks || null,
          ]
        );
      }
    }
  },

  updateTransactionDate: async (connection, transaction_id, date) => {
    await connection.query(
      `UPDATE stock_transactions SET transaction_date = ? WHERE transaction_id = ?`,
      [date, transaction_id]
    );
  },

  getByAgentWithDate: async ({
    agent_id,
    startDate,
    endDate,
    search,
    status,
    type,
    page = 1,
    limit = 10,
    sortBy = "created_at",
    sortOrder = "DESC",
  }) => {
    let whereClauses = ["st.sales_agent_id = ?", "st.is_deleted = 0"];
    let params = [agent_id];

    if (startDate) {
      whereClauses.push("st.transaction_date >= ?");
      params.push(startDate);
    }
    if (endDate) {
      whereClauses.push("st.transaction_date <= ?");
      params.push(endDate);
    }

    if (status && status.toLowerCase() !== "all") {
      whereClauses.push("st.status = ?");
      params.push(status.toUpperCase());
    }

    if (type && type.toLowerCase() !== "all") {
      whereClauses.push("st.type = ?");
      params.push(type === "Stock Return" ? "IN" : "OUT");
    }

    if (search) {
      whereClauses.push(
        "(st.transaction_id LIKE ? OR si.product_name LIKE ? OR si.product_code LIKE ? OR si.remarks LIKE ?)"
      );
      const searchParam = `%${search}%`;
      // Note: We'll join si later for the main query, but for count we need to handle this carefully
    }

    const whereString =
      whereClauses.length > 0 ? `WHERE ${whereClauses.join(" AND ")}` : "";

    // For stocks, since we want to paginate TRANSACTIONS but search can happen on ITEMS,
    // we use a subquery or a join with distinct transaction_id.

    let baseSearchClauses = [...whereClauses];
    let baseSearchParams = [...params];

    const searchString = search ? `AND (st.transaction_id LIKE ? OR si.product_name LIKE ? OR si.product_code LIKE ? OR si.remarks LIKE ?)` : "";
    if (search) {
      const p = `%${search}%`;
      baseSearchParams.push(p, p, p, p);
    }

    // Get total count of unique transactions
    const countQuery = `
      SELECT COUNT(DISTINCT st.transaction_id) as total,
             COUNT(DISTINCT CASE WHEN st.status = 'APPROVED' THEN st.transaction_id END) as approvedStocks,
             COUNT(DISTINCT CASE WHEN st.status = 'PENDING' THEN st.transaction_id END) as pendingStocks,
             COUNT(DISTINCT CASE WHEN st.status = 'REJECTED' THEN st.transaction_id END) as rejectedStocks,
             COUNT(DISTINCT CASE WHEN st.type = 'IN' THEN st.transaction_id END) as totalStockIn,
             COUNT(DISTINCT CASE WHEN st.type = 'OUT' THEN st.transaction_id END) as totalStockOut,
             COUNT(DISTINCT CASE WHEN st.type = 'IN' AND st.status = 'APPROVED' THEN st.transaction_id END) as stockInApproved,
             COUNT(DISTINCT CASE WHEN st.type = 'IN' AND st.status = 'PENDING' THEN st.transaction_id END) as stockInPending,
             COUNT(DISTINCT CASE WHEN st.type = 'IN' AND st.status = 'REJECTED' THEN st.transaction_id END) as stockInRejected,
             COUNT(DISTINCT CASE WHEN st.type = 'OUT' AND st.status = 'APPROVED' THEN st.transaction_id END) as stockOutApproved,
             COUNT(DISTINCT CASE WHEN st.type = 'OUT' AND st.status = 'PENDING' THEN st.transaction_id END) as stockOutPending,
             COUNT(DISTINCT CASE WHEN st.type = 'OUT' AND st.status = 'REJECTED' THEN st.transaction_id END) as stockOutRejected
      FROM stock_transactions st
      LEFT JOIN stock_items si ON st.transaction_id = si.transaction_id
      WHERE st.sales_agent_id = ? AND st.is_deleted = 0
      ${startDate ? "AND st.transaction_date >= ?" : ""}
      ${endDate ? "AND st.transaction_date <= ?" : ""}
      ${status && status.toLowerCase() !== "all" ? "AND st.status = ?" : ""}
      ${type && type.toLowerCase() !== "all" ? "AND st.type = ?" : ""}
      ${searchString}
    `;

    const countParams = [agent_id];
    if (startDate) countParams.push(startDate);
    if (endDate) countParams.push(endDate);
    if (status && status.toLowerCase() !== "all") countParams.push(status.toUpperCase());
    if (type && type.toLowerCase() !== "all") countParams.push(type === "Stock Return" ? "IN" : "OUT");
    if (search) {
      const p = `%${search}%`;
      countParams.push(p, p, p, p);
    }

    const [statsResult] = await db.query(countQuery, countParams);
    const stats = statsResult[0];
    const total = stats.total || 0;

    // Validate sortBy and sortOrder
    const allowedSortFields = {
      date: "st.transaction_date",
      transaction_date: "st.transaction_date",
      status: "st.status",
      type: "st.type",
      created_at: "st.created_at",
    };
    const sortField = allowedSortFields[sortBy] || "st.created_at";
    const direction = sortOrder.toUpperCase() === "ASC" ? "ASC" : "DESC";

    const offset = (page - 1) * limit;

    // Get paginated transaction IDs
    const idsQuery = `
      SELECT DISTINCT st.transaction_id, st.created_at, st.transaction_date
      FROM stock_transactions st
      LEFT JOIN stock_items si ON st.transaction_id = si.transaction_id
      WHERE st.sales_agent_id = ? AND st.is_deleted = 0
      ${startDate ? "AND st.transaction_date >= ?" : ""}
      ${endDate ? "AND st.transaction_date <= ?" : ""}
      ${status && status.toLowerCase() !== "all" ? "AND st.status = ?" : ""}
      ${type && type.toLowerCase() !== "all" ? "AND st.type = ?" : ""}
      ${searchString}
      ORDER BY ${sortField} ${direction}, st.id DESC
      LIMIT ? OFFSET ?
    `;

    const idsParams = [...countParams, parseInt(limit), parseInt(offset)];
    const [idRows] = await db.query(idsQuery, idsParams);

    if (idRows.length === 0) {
      return {
        data: [],
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(total / limit),
        stats: {
          totalTransactions: total,
          approvedStocks: parseInt(stats.approvedStocks || 0),
          pendingStocks: parseInt(stats.pendingStocks || 0),
          rejectedStocks: parseInt(stats.rejectedStocks || 0),
          totalStockIn: parseInt(stats.totalStockIn || 0),
          totalStockOut: parseInt(stats.totalStockOut || 0),
          stockInApproved: parseInt(stats.stockInApproved || 0),
          stockInPending: parseInt(stats.stockInPending || 0),
          stockInRejected: parseInt(stats.stockInRejected || 0),
          stockOutApproved: parseInt(stats.stockOutApproved || 0),
          stockOutPending: parseInt(stats.stockOutPending || 0),
          stockOutRejected: parseInt(stats.stockOutRejected || 0),
        },
      };
    }

    const transactionIds = idRows.map(r => r.transaction_id);

    // Get all items for these transactions
    const mainQuery = `
      SELECT 
        st.*, 
        si.product_code, 
        si.product_name, 
        si.quantity, 
        si.remarks as item_remarks,
        e.name AS agent_name
      FROM stock_transactions st
      JOIN stock_items si ON st.transaction_id = si.transaction_id
      LEFT JOIN employees e ON st.sales_agent_id = e.id
      WHERE st.transaction_id IN (?)
      ORDER BY ${sortField} ${direction}, st.id DESC
    `;

    const [rows] = await db.query(mainQuery, [transactionIds]);

    return {
      data: rows,
      total,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(total / limit),
      stats: {
        totalTransactions: total,
        approvedStocks: parseInt(stats.approvedStocks || 0),
        pendingStocks: parseInt(stats.pendingStocks || 0),
        rejectedStocks: parseInt(stats.rejectedStocks || 0),
        totalStockIn: parseInt(stats.totalStockIn || 0),
        totalStockOut: parseInt(stats.totalStockOut || 0),
        stockInApproved: parseInt(stats.stockInApproved || 0),
        stockInPending: parseInt(stats.stockInPending || 0),
        stockInRejected: parseInt(stats.stockInRejected || 0),
        stockOutApproved: parseInt(stats.stockOutApproved || 0),
        stockOutPending: parseInt(stats.stockOutPending || 0),
        stockOutRejected: parseInt(stats.stockOutRejected || 0),
      },
    };
  },
};

module.exports = Stocks;
