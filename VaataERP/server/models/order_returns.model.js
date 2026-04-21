const db = require("../config/db");

// Ensure table exists
(async () => {
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS order_returns (
        id INT AUTO_INCREMENT PRIMARY KEY,
        order_id INT NOT NULL,
        visit_id INT NULL,
        employee_id INT NOT NULL,
        return_type ENUM('FULL', 'PARTIAL') NOT NULL,
        reason TEXT NOT NULL,
        status ENUM('Received', 'In Process', 'Resolved', 'Cancelled') DEFAULT 'Received',
        meta_json JSON NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
        FOREIGN KEY (visit_id) REFERENCES delivery_plan_visits(id) ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS order_return_items (
        id INT AUTO_INCREMENT PRIMARY KEY,
        return_id INT NOT NULL,
        product_code VARCHAR(64) NOT NULL,
        product_name VARCHAR(255) NULL,
        quantity_returned INT NOT NULL DEFAULT 1,
        reason VARCHAR(255) NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (return_id) REFERENCES order_returns(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
    `);

    console.log("Order returns tables ready");
  } catch (err) {
    console.error("Error creating order returns tables:", err.message);
  }
})();

const OrderReturn = {
  create: async (data, items) => {
    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();

      const [result] = await connection.query(
        `INSERT INTO order_returns (order_id, visit_id, employee_id, return_type, reason, meta_json)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          data.order_id,
          data.visit_id || null,
          data.employee_id,
          data.return_type,
          data.reason,
          data.meta_json ? JSON.stringify(data.meta_json) : null
        ]
      );

      const returnId = result.insertId;

      if (items && items.length > 0) {
        for (const item of items) {
          await connection.query(
            `INSERT INTO order_return_items (return_id, product_code, product_name, quantity_returned, reason)
             VALUES (?, ?, ?, ?, ?)`,
            [
              returnId,
              item.product_code,
              item.product_name || null,
              item.quantity_returned,
              item.reason || null
            ]
          );
        }
      }

      await connection.commit();
      return returnId;
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  },

  getByOrderId: async (orderId) => {
    const [rows] = await db.query(
      `SELECT r.*, e.name as employee_name 
       FROM order_returns r
       LEFT JOIN employees e ON r.employee_id = e.id
       WHERE r.order_id = ?
       ORDER BY r.created_at DESC`,
      [orderId]
    );
    return rows;
  },

  getReturnItems: async (returnId) => {
    const [rows] = await db.query(
      `SELECT id, return_id, product_code, product_name, quantity_returned AS quantity, reason, created_at 
       FROM order_return_items 
       WHERE return_id = ?`,
      [returnId]
    );
    return rows;
  },

  getAll: async (limit = 100) => {
    const [rows] = await db.query(
      `SELECT r.*, e.name as employee_name, o.order_uid as order_no,
       (SELECT GROUP_CONCAT(product_name SEPARATOR ', ') FROM order_return_items WHERE return_id = r.id) as product_names
       FROM order_returns r
       LEFT JOIN employees e ON r.employee_id = e.id
       LEFT JOIN orders o ON r.order_id = o.id
       ORDER BY r.created_at DESC LIMIT ?`,
      [limit]
    );
    return rows;
  }
};

module.exports = OrderReturn;
