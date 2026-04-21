const db = require("./config/db");

async function insertJanFeedback() {
    try {
        const agentId = 'EMSA002'; // Jatin Jain
        const clientId = 'CUST001';
        const rating = 5;
        const date = '2026-01-15 10:00:00'; // Last Month

        console.log(`Inserting feedback for JAN 2026 for agent ${agentId}...`);

        await db.query(
            "INSERT INTO feedback (client_id, agent_id, order_id, rating, comment, created_at) VALUES (?, ?, ?, ?, ?, ?)",
            [clientId, agentId, 1, rating, 'Jan Feedback', date]
        );

        console.log("Inserted successfully!");
    } catch (err) {
        console.error(err);
    } finally {
        process.exit();
    }
}

insertJanFeedback();
