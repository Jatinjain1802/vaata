const db = require("../config/db");

(async () => {
    try {
        await db.query(`
      CREATE TABLE IF NOT EXISTS delivery_plans (
        id INT AUTO_INCREMENT PRIMARY KEY,
        plan_id VARCHAR(50) NOT NULL UNIQUE,
        date DATE NOT NULL,
        area_zone VARCHAR(255),
        orders_count INT DEFAULT 0,
        optimized_route TINYINT(1) DEFAULT 0,
        assigned_agent INT,
        assigned_vehicle INT,
        lead_id INT,
        estimated_distance DECIMAL(10,2),
        estimated_time VARCHAR(50),
        status ENUM('Planned', 'In-Progress', 'Completed', 'Cancelled') DEFAULT 'Planned',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (assigned_agent) REFERENCES employees(id) ON DELETE SET NULL,
        FOREIGN KEY (assigned_vehicle) REFERENCES vehicles(id) ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
    `);
        console.log("DeliveryPlans table ready");
    } catch (err) {
        console.error("Error creating delivery_plans table:", err.message);
    }
})();

const DeliveryPlan = {
    // ✅ CREATE delivery plan
    async create(plan) {
        const {
            plan_id,
            date,
            area_zone,
            orders_count,
            optimized_route,
            assigned_agent,
            assigned_vehicle,
            lead_id,
            estimated_distance,
            estimated_time,
            status,
        } = plan;

        // Insert into table
        const [result] = await db.query(
            `INSERT INTO delivery_plans (
        plan_id, date, area_zone, orders_count, optimized_route,
        assigned_agent, assigned_vehicle, lead_id,
        estimated_distance, estimated_time, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                plan_id,
                date,
                area_zone,
                orders_count,
                optimized_route ? 1 : 0,
                assigned_agent || null,
                assigned_vehicle || null,
                lead_id || null,
                estimated_distance || 0,
                estimated_time || '',
                status || 'Planned',
            ]
        );

        return result;
    },

    // ✅ GET all plans with joined details
    async getAll(filters = {}) {
        const { assigned_agent, date } = filters;
        let query = `
      SELECT 
  dp.id,
  dp.plan_id,
  dp.date,
  dp.area_zone,
  dp.orders_count,
  dp.optimized_route,
  dp.assigned_agent,
  e.name AS agent_name,
  dp.assigned_vehicle,
  v.vehicle_number AS vehicle_no,
  v.vehicle_type AS vehicle_type,
  dp.lead_id,
  l.shop_name AS lead_name,
  dp.estimated_distance,
  dp.estimated_time,
  dp.status
FROM delivery_plans dp
LEFT JOIN employees e ON dp.assigned_agent = e.id
LEFT JOIN vehicles v ON dp.assigned_vehicle = v.id
LEFT JOIN leads l ON dp.lead_id = l.id
WHERE 1=1 `;

        const params = [];
        if (assigned_agent) {
            query += ` AND dp.assigned_agent = ? `;
            params.push(assigned_agent);
        }
        if (date) {
            query += ` AND DATE(dp.date) = DATE(?) `;
            params.push(date);
        }

        query += ` ORDER BY dp.date DESC, dp.id DESC `;

        const [rows] = await db.query(query, params);
        return rows;
    },

    // ✅ GET single plan
    async getById(id) {
        const [rows] = await db.query(`SELECT * FROM delivery_plans WHERE id = ?`, [id]);
        return rows[0];
    },

    // ✅ UPDATE plan
    async update(id, plan) {
        const {
            plan_id,
            date,
            area_zone,
            orders_count,
            optimized_route,
            assigned_agent,
            assigned_vehicle,
            lead_id,
            estimated_distance,
            estimated_time,
            status,
        } = plan;

        const [result] = await db.query(
            `UPDATE delivery_plans SET
        plan_id = ?, 
        date = ?, 
        area_zone = ?, 
        orders_count = ?, 
        optimized_route = ?, 
        assigned_agent = ?, 
        assigned_vehicle = ?, 
        lead_id = ?, 
        estimated_distance = ?, 
        estimated_time = ?, 
        status = ?
      WHERE id = ?`,
            [
                plan_id,
                date,
                area_zone,
                orders_count,
                optimized_route ? 1 : 0,
                assigned_agent || null,
                assigned_vehicle || null,
                lead_id || null,
                estimated_distance || 0,
                estimated_time || '',
                status || 'Planned',
                id,
            ]
        );
        return result;
    },

    // ✅ DELETE plan
    async delete(id) {
        const [result] = await db.query(`DELETE FROM delivery_plans WHERE id = ?`, [id]);
        return result;
    },
};

module.exports = DeliveryPlan;
