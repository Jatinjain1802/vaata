//model
const db = require("../config/db");

(async () => {
  try {
    // 1. Transaction Header Table
    await db.query(`
      CREATE TABLE IF NOT EXISTS marketing_collateral_transactions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        transaction_id VARCHAR(50) NOT NULL UNIQUE,
        sales_agent_id VARCHAR(50) NOT NULL,
        transaction_date DATE NOT NULL,
        status ENUM('PENDING','APPROVED','REJECTED') DEFAULT 'PENDING',
        approved_by VARCHAR(50) DEFAULT NULL,
        approved_date DATETIME DEFAULT NULL,
        reject_reason VARCHAR(255) NULL,
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        is_deleted TINYINT(1) DEFAULT 0
      )
    `);

    // 2. Transaction Items Table
    await db.query(`
      CREATE TABLE IF NOT EXISTS marketing_collateral_request_items (
        id INT AUTO_INCREMENT PRIMARY KEY,
        transaction_id VARCHAR(50) NOT NULL,
        collateral_id VARCHAR(50) NOT NULL,
        qty INT NOT NULL,
        transaction_type ENUM('IN', 'OUT') DEFAULT 'OUT',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT fk_mc_transaction FOREIGN KEY (transaction_id)
          REFERENCES marketing_collateral_transactions(transaction_id)
          ON DELETE CASCADE ON UPDATE CASCADE
      )
    `);

    console.log("Marketing Collateral Transaction tables ready");
  } catch (err) {
    console.error("Error creating marketing collateral transaction tables:", err.message);
  }
})();

const CollateralInventoryRequest = {
  createTransaction: async (connection, transaction_id, sales_agent_id, date, notes) => {
    const [result] = await connection.query(
      `INSERT INTO marketing_collateral_transactions 
       (transaction_id, sales_agent_id, transaction_date, notes, status)
       VALUES (?, ?, ?, ?, 'PENDING')`,
      [transaction_id, sales_agent_id, date, notes]
    );
    return result.insertId;
  },

  insertItems: async (connection, items) => {
    if (!items?.length) return 0;
    // items: [[txn_id, col_id, qty, type]]
    const [result] = await connection.query(
      `INSERT INTO marketing_collateral_request_items (transaction_id, collateral_id, qty, transaction_type)
       VALUES ?`,
      [items]
    );
    return result.affectedRows;
  },

  getAllTransactions: async (status = null) => {
    let query = `
      SELECT 
        t.*, 
        e.name AS requested_by_name, 
        e2.name AS approved_by_name,
        JSON_ARRAYAGG(
          JSON_OBJECT(
            'id', i.id,
            'collateral_id', i.collateral_id,
            'qty', i.qty,
            'name', c.collateral_name,
            'type', c.type,
            'transaction_type', i.transaction_type
          )
        ) AS items
      FROM marketing_collateral_transactions t
      LEFT JOIN employees e ON t.sales_agent_id = e.id
      LEFT JOIN employees e2 ON t.approved_by = e2.id
      LEFT JOIN marketing_collateral_request_items i ON t.transaction_id = i.transaction_id
      LEFT JOIN marketing_collaterals c ON i.collateral_id = c.collateral_id
      WHERE t.is_deleted = 0
    `;
    const params = [];

    if (status) {
      query += ` AND t.status = ?`;
      params.push(status);
    }

    query += ` GROUP BY t.id ORDER BY t.created_at DESC`;

    const [rows] = await db.query(query, params);
    return rows;
  },

  getTransactionById: async (transaction_id) => {
    const [rows] = await db.query(
      `SELECT * FROM marketing_collateral_transactions WHERE transaction_id = ? AND is_deleted = 0`,
      [transaction_id]
    );
    return rows[0];
  },

  getTransactionDetails: async (transaction_id) => {
    const [rows] = await db.query(`
      SELECT 
        i.*,
        c.collateral_name,
        c.type,
        c.img
      FROM marketing_collateral_request_items i
      LEFT JOIN marketing_collaterals c ON i.collateral_id = c.collateral_id
      WHERE i.transaction_id = ?
    `, [transaction_id]);
    return rows;
  },

  updateStatus: async (transaction_id, status, approved_by, reject_reason = null) => {
    let query = `UPDATE marketing_collateral_transactions SET status = ?, approved_by = ?, approved_date = NOW()`;
    const params = [status, approved_by];

    if (status === 'REJECTED') {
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
      `UPDATE marketing_collateral_transactions SET is_deleted = 1 WHERE transaction_id = ?`,
      [transaction_id]
    );
    return result.affectedRows;
  },

  getByEmployee: async (sales_agent_id, options = {}) => {
    const {
      limit = 10,
      offset = 0,
      search = '',
      sortBy = 'date',
      sortOrder = 'desc',
      startDate,
      endDate,
      status
    } = options;

    let query = `
      SELECT 
        t.*, 
        e.name AS requested_by_name, 
        e2.name AS approved_by_name,
        JSON_ARRAYAGG(
          JSON_OBJECT(
            'id', i.id,
            'collateral_id', i.collateral_id,
            'qty', i.qty,
            'name', c.collateral_name,
            'type', c.type,
            'transaction_type', i.transaction_type
          )
        ) AS items
      FROM marketing_collateral_transactions t
      LEFT JOIN employees e ON t.sales_agent_id = e.id
      LEFT JOIN employees e2 ON t.approved_by = e2.id
      LEFT JOIN marketing_collateral_request_items i ON t.transaction_id = i.transaction_id
      LEFT JOIN marketing_collaterals c ON i.collateral_id = c.collateral_id
      WHERE t.is_deleted = 0
    `;
    const params = [];

    if (sales_agent_id) {
      query += ` AND t.sales_agent_id = ?`;
      params.push(sales_agent_id);
    }

    if (status && status !== 'All') {
      query += ` AND t.status = ?`;
      params.push(status.toUpperCase());
    }

    if (search) {
      query += ` AND (t.transaction_id LIKE ? OR t.notes LIKE ? OR e.name LIKE ?)`;
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm, searchTerm);
    }

    if (startDate) {
      query += ` AND t.transaction_date >= ?`;
      params.push(startDate);
    }

    if (endDate) {
      query += ` AND t.transaction_date <= ?`;
      params.push(endDate);
    }

    query += ` GROUP BY t.id`;

    // Handle sorting
    let orderBy = 't.created_at';
    if (sortBy === 'date') orderBy = 't.transaction_date';
    else if (sortBy === 'status') orderBy = 't.status';

    query += ` ORDER BY ${orderBy} ${sortOrder.toUpperCase() === 'ASC' ? 'ASC' : 'DESC'}`;

    // Handle pagination
    query += ` LIMIT ? OFFSET ?`;
    params.push(parseInt(limit), parseInt(offset));

    const [rows] = await db.query(query, params);
    return rows;
  },

  getStats: async (sales_agent_id, options = {}) => {
    const { search = '', startDate, endDate } = options;

    let query = `
      SELECT 
        COUNT(*) AS total_requests,
        SUM(CASE WHEN t.status = 'APPROVED' THEN 1 ELSE 0 END) AS approved_requests,
        SUM(CASE WHEN t.status = 'PENDING' THEN 1 ELSE 0 END) AS pending_requests,
        SUM(CASE WHEN t.status = 'REJECTED' THEN 1 ELSE 0 END) AS rejected_requests
      FROM marketing_collateral_transactions t
      LEFT JOIN employees e ON t.sales_agent_id = e.id
      WHERE t.is_deleted = 0
    `;
    const params = [];

    if (sales_agent_id) {
      query += ` AND t.sales_agent_id = ?`;
      params.push(sales_agent_id);
    }

    if (search) {
      query += ` AND (t.transaction_id LIKE ? OR t.notes LIKE ? OR e.name LIKE ?)`;
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm, searchTerm);
    }

    if (startDate) {
      query += ` AND t.transaction_date >= ?`;
      params.push(startDate);
    }

    if (endDate) {
      query += ` AND t.transaction_date <= ?`;
      params.push(endDate);
    }

    const [rows] = await db.query(query, params);
    return rows[0];
  }
};

module.exports = CollateralInventoryRequest;