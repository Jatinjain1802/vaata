const db = require("../config/db");

// Migration: Create expenses table if it does not exist
(async () => {
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS expenses (
        id INT AUTO_INCREMENT PRIMARY KEY,
        expense_code VARCHAR(50) UNIQUE,
        agent_id INT NOT NULL,
        expense_date DATE NOT NULL,
        category ENUM('fuel','travel','food','others') NOT NULL,
        amount DECIMAL(10,2) NOT NULL DEFAULT 0.00,
        description TEXT,
        receipt_image_urls VARCHAR(255) NULL,
        from_location VARCHAR(255) NULL,
        to_location VARCHAR(255) NULL,
        distance_km DECIMAL(8,2) NULL,
        status ENUM('pending','approved','rejected') DEFAULT 'pending',
        approved_by INT NULL,
        approved_date DATETIME NULL,
        rejection_reason TEXT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
        CONSTRAINT fk_expenses_agent FOREIGN KEY (agent_id) REFERENCES employees(id)
          ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT fk_expenses_approved_by FOREIGN KEY (approved_by) REFERENCES employees(id)
          ON DELETE SET NULL ON UPDATE CASCADE
      )
    `);
    console.log("Expenses table ready");
  } catch (err) {
    console.error("Error creating expenses table:", err.message);
  }
})();

// Expense Model
const Expense = {
  // Fetch all expenses with agent name
  getAll: async () => {
    const [rows] = await db.query(
      `SELECT e.*, emp.name AS agent_name
       FROM expenses e
       LEFT JOIN employees emp ON emp.id = e.agent_id
       ORDER BY e.created_at DESC`
    );
    return rows;
  },

  // Fetch expense by ID
  getById: async (id) => {
    const [rows] = await db.query(
      `SELECT e.*, emp.name AS agent_name
       FROM expenses e
       LEFT JOIN employees emp ON emp.id = e.agent_id
       WHERE e.id = ?`,
      [id]
    );
    return rows[0];
  },

  // Fetch all expenses for a specific agent
  getByAgent: async (agent_id, filter = "all") => {
    let whereClause = "";

    if (filter.toLowerCase() === "weekly") {
      whereClause = "AND expense_date >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)";
    } else if (filter.toLowerCase() === "monthly") {
      whereClause = "AND expense_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)";
    }
    // "all" → no additional condition

    const [rows] = await db.query(
      `SELECT * FROM expenses WHERE agent_id = ? ${whereClause} ORDER BY expense_date DESC`,
      [agent_id]
    );

    return rows;
  },

  // Create new expense
  create: async (data) => {
    const randomPart = Math.random().toString(36).substring(2, 5).toUpperCase();
    const expenseCode =
      data.expense_code ||
      `${Date.now().toString(36).toUpperCase()}${randomPart}`;

    console.log(data);
    const [result] = await db.query(
      `INSERT INTO expenses
       (expense_code, agent_id, expense_date, category, amount, description, receipt_image_urls, from_location, to_location, distance_km, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        expenseCode,
        data.agent_id,
        data.expense_date,
        data.category,
        data.amount,
        data.description || null,
        JSON.stringify(data.receipt_image_urls || []),
        data.from_location || null,
        data.to_location || null,
        data.distance_km ?? null,
        data.status || "pending",
      ]
    );
    return result;
  },

  // Update expense (dynamic fields only)
  update: async (id, data) => {
    let fields = [];
    let values = [];

    for (let key in data) {
      if (data[key] !== undefined) {
        if (
          [
            "status",
            "approved_by",
            "approved_date",
            "rejection_reason",
          ].includes(key)
        ) {
          continue; // approval fields ko yaha skip karenge
        }
        if (key === "receipt_image_urls") {
          fields.push(`${key} = ?`);
          values.push(JSON.stringify(data[key]));
        } else {
          fields.push(`${key} = ?`);
          values.push(data[key]);
        }
      }
    }

    if (fields.length === 0) {
      throw new Error("No fields to update");
    }

    fields.push("updated_at = NOW()");
    values.push(id);

    const [result] = await db.query(
      `UPDATE expenses SET ${fields.join(", ")} WHERE id = ?`,
      values
    );
    return result;
  },

  // Approve or reject expense
  approve: async (id, approved_by, approved_flag, rejection_reason) => {
    const status = approved_flag ? "approved" : "rejected";

    const [result] = await db.query(
      `UPDATE expenses 
       SET status = ?, 
           approved_by = ?, 
           approved_date = NOW(), 
           rejection_reason = ?, 
           updated_at = NOW()
       WHERE id = ?`,
      [status, approved_by || null, rejection_reason || null, id]
    );

    return result;
  },

  // Delete expense
  delete: async (id) => {
    const [result] = await db.query("DELETE FROM expenses WHERE id = ?", [id]);
    return result;
  },

  // Get unique employees (agents) with at least one expense
  // Get unique employees (agents) with at least one expense, filtered by created_at
  getEmployersWithExpenses: async (filter) => {
    let whereClause = "";

    // Filter based on expense_date
    if (filter?.toLowerCase() === "weekly") {
      whereClause =
        "WHERE e.expense_date >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)";
    } else if (filter?.toLowerCase() === "monthly") {
      whereClause =
        "WHERE e.expense_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)";
    }
    // For "all" or no filter, no WHERE clause needed

    // Group by agent to get unique employees and optionally include latest expense
    const query = `
    SELECT e.agent_id, emp.name AS agent_name, MAX(e.expense_date) AS last_expense_date
    FROM expenses e
    INNER JOIN employees emp ON emp.id = e.agent_id
    ${whereClause}
    GROUP BY e.agent_id, emp.name
    ORDER BY emp.name ASC
  `;

    const [rows] = await db.query(query);
    return rows;
  },
  getByAgentWithDate: async ({ agent_id, startDate, endDate, search, status, page = 1, limit = 10, sortBy = 'expense_date', sortOrder = 'DESC' }) => {
    let whereClauses = ["e.agent_id = ?"];
    let params = [agent_id];

    if (startDate) {
      whereClauses.push("e.expense_date >= ?");
      params.push(startDate);
    }
    if (endDate) {
      whereClauses.push("e.expense_date <= ?");
      params.push(endDate);
    }

    if (status && status.toLowerCase() !== "all") {
      whereClauses.push("e.status = ?");
      params.push(status.toLowerCase());
    }

    if (search) {
      whereClauses.push("(e.expense_code LIKE ? OR e.category LIKE ? OR e.description LIKE ?)");
      const searchParam = `%${search}%`;
      params.push(searchParam, searchParam, searchParam);
    }

    const whereString = whereClauses.length > 0 ? `WHERE ${whereClauses.join(" AND ")}` : "";

    // Get total count and statistics for pagination
    const statsQuery = `
      SELECT 
        COUNT(*) as total,
        SUM(amount) as totalAmount,
        SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) as approvedClaims,
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pendingClaims,
        SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) as rejectedClaims,
        SUM(CASE WHEN status = 'rejected' THEN amount ELSE 0 END) as rejectedAmount
      FROM expenses e 
      ${whereString}
    `;
    const [statsResult] = await db.query(statsQuery, params);
    const stats = statsResult[0];
    const total = stats.total || 0;

    // Validate sortBy and sortOrder for safer SQL
    const allowedSortFields = {
      'date': 'e.expense_date',
      'expense_date': 'e.expense_date',
      'amount': 'e.amount',
      'status': 'e.status'
    };
    const sortField = allowedSortFields[sortBy] || 'e.expense_date';
    const direction = sortOrder.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

    // Get paginated data
    const offset = (page - 1) * limit;
    let query = `
      SELECT 
        e.*, 
        emp.name AS agent_name,
        appr.name AS approved_by_name,
        appr.role AS approved_by_role
      FROM expenses e
      LEFT JOIN employees emp ON emp.id = e.agent_id
      LEFT JOIN employees appr ON appr.id = e.approved_by
      ${whereString}
      ORDER BY ${sortField} ${direction}, e.id DESC
      LIMIT ? OFFSET ?
    `;

    // MySQL query params must be values, not limit/offset variables directly in some environments, 
    // but with mysql2/promise it usually works if passed in the array.
    params.push(parseInt(limit), parseInt(offset));

    const [rows] = await db.query(query, params);

    return {
      data: rows,
      total,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(total / limit),
      stats: {
        totalClaims: total,
        totalAmount: parseFloat(stats.totalAmount || 0),
        rejectedAmount: parseFloat(stats.rejectedAmount || 0),
        finalClaimAmount: parseFloat(stats.totalAmount || 0) - parseFloat(stats.rejectedAmount || 0),
        averageClaimValue: total > 0 ? parseFloat(stats.totalAmount || 0) / total : 0,
        approvedClaims: parseInt(stats.approvedClaims || 0),
        pendingClaims: parseInt(stats.pendingClaims || 0),
        rejectedClaims: parseInt(stats.rejectedClaims || 0),
      }
    };
  },
  updateReactNative: async (id, data) => {
    const allowedFields = [
      "expense_code",
      "agent_id",
      "expense_date",
      "category",
      "amount",
      "description",
      "receipt_image_urls",
      "from_location",
      "to_location",
      "distance_km"
    ];

    let fields = [];
    let values = [];

    for (let key of allowedFields) {
      if (data[key] !== undefined) {
        if (key === "receipt_image_urls") {
          fields.push(`${key} = ?`);
          values.push(JSON.stringify(data[key]));
        } else {
          fields.push(`${key} = ?`);
          values.push(data[key]);
        }
      }
    }

    if (fields.length === 0) throw new Error("No fields to update");

    fields.push("updated_at = NOW()");
    values.push(id);

    const [result] = await db.query(
      `UPDATE expenses SET ${fields.join(", ")} WHERE id = ?`,
      values
    );

    return result;
  }
};

module.exports = Expense;
