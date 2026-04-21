// Jatin
const db = require("../config/db");

(async () => {
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS wa_sessions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        phone VARCHAR(32) NOT NULL UNIQUE,
        current_state VARCHAR(64) DEFAULT NULL,
        context_json JSON NULL,
        last_message_ts TIMESTAMP NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    console.log("wa_sessions table ready");
  } catch (err) {
    console.error("Error creating wa_sessions table:", err.message);
  }
})();

const WaSessions = {
  getByPhone: async (phone) => {
    const [rows] = await db.query(`SELECT * FROM wa_sessions WHERE phone = ?`, [
      phone,
    ]);
    return rows[0] || null;
  },

  upsertState: async (phone, state, context) => {
    const contextJson = context ? JSON.stringify(context) : null;
    await db.query(
      `INSERT INTO wa_sessions (phone, current_state, context_json, last_message_ts)
       VALUES (?, ?, ?, NOW())
       ON DUPLICATE KEY UPDATE current_state = VALUES(current_state), context_json = VALUES(context_json), last_message_ts = NOW()`,
      [phone, state || null, contextJson]
    );
  },
};

module.exports = WaSessions;
// JATIN CODE ABOVE THIS LINE
