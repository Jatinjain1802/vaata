const db = require("./config/db");

async function insertTestFeedback() {
    try {
        const ratings = [3, 5, 1, 2];
        const agentId = 'EMSA002'; // Jatin Jain
        const clientId = 'CUST001';

        console.log(`Inserting ${ratings.length} test feedbacks for agent ${agentId}...`);

        for (const r of ratings) {
            await db.query(
                "INSERT INTO feedback (client_id, agent_id, order_id, rating, comment) VALUES (?, ?, ?, ?, ?)",
                [clientId, agentId, 1, r, `Test feedback with rating ${r}`]
            );
        }

        console.log("Test data inserted successfully!");
    } catch (err) {
        console.error("Error inserting data:", err.message);
    } finally {
        process.exit();
    }
}

insertTestFeedback();
