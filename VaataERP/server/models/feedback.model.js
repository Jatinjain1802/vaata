const db = require("../config/db");

(async () => {
  try {
    await db.query(`
            CREATE TABLE IF NOT EXISTS feedback (
  id INT AUTO_INCREMENT PRIMARY KEY,
  client_id VARCHAR(50) NOT NULL,
  agent_id VARCHAR(50) NULL,
  order_id INT NULL,
  rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
        `);
    console.log("Feedback table ready");
  } catch (err) {
    console.error("Error creating feedback table:", err.message);
  }
})();
exports.create = async ({ clientId, agentId, orderId, rating, comment }) => {
  const sql = `
    INSERT INTO feedback (client_id, agent_id, order_id, rating, comment)
    VALUES (?, ?, ?, ?, ?)
  `;
  const [result] = await db.query(sql, [
    clientId,
    agentId || null,
    orderId || null,
    rating,
    comment || null
  ]);
  return result;
};

exports.getAll = async () => {
  const sql = `
        SELECT f.*, 
               c.name as client_name, 
               c.customer_code as client_code,
               e.name as agent_name,
               e.id as agent_code,
               o.order_uid
        FROM feedback f
        LEFT JOIN customers c ON f.client_id = c.customer_code
        LEFT JOIN employees e ON f.agent_id = e.id
        LEFT JOIN orders o ON f.order_id = o.id
        ORDER BY f.created_at DESC
    `;
  const [rows] = await db.query(sql);
  return rows;
};