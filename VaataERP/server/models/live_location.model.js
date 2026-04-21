// models/live_location.model.js
const db = require("../config/db");

(async () => {
    try {
        await db.query(`
      CREATE TABLE IF NOT EXISTS live_locations (
        employee_id VARCHAR(100) PRIMARY KEY,
        latitude VARCHAR(100) NOT NULL,
        longitude VARCHAR(100) NOT NULL,
        battery_percentage INT NULL,
        status ENUM('Active', 'Offline') DEFAULT 'Active',
        last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        CONSTRAINT fk_live_location_employee FOREIGN KEY (employee_id) REFERENCES employees(id)
          ON DELETE CASCADE
          ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);
        console.log("Live Locations table ready");
    } catch (err) {
        console.error("Error creating live_locations table:", err.message);
    }
})();

const LiveLocation = {
    updateLocation: async (data) => {
        const query = `
      INSERT INTO live_locations (employee_id, latitude, longitude, battery_percentage, status, last_updated)
      VALUES (?, ?, ?, ?, 'Active', NOW())
      ON DUPLICATE KEY UPDATE 
        latitude = VALUES(latitude),
        longitude = VALUES(longitude),
        battery_percentage = VALUES(battery_percentage),
        status = 'Active',
        last_updated = NOW()
    `;
        const params = [
            data.employee_id,
            data.latitude,
            data.longitude,
            data.battery_percentage || null
        ];
        const [result] = await db.query(query, params);
        return result;
    },

    getAll: async () => {
        const query = `
      SELECT 
        l.employee_id,
        l.latitude,
        l.longitude,
        l.battery_percentage,
        l.status,
        l.last_updated,
        e.name as agent_name,
        e.role,
        e.mobile as phone
      FROM live_locations l
      JOIN employees e ON l.employee_id = e.id
      ORDER BY 
        CASE WHEN l.status = 'Active' THEN 0 ELSE 1 END,
        l.last_updated DESC
    `;
        const [rows] = await db.query(query);
        return rows;
    },

    /**
     * Mark employee as offline
     * @param {String} employeeId - Employee ID
     * @returns {Promise<Object>} Update result
     */
    markOffline: async (employeeId) => {
        const query = `
      UPDATE live_locations
      SET status = 'Offline', last_updated = NOW()
      WHERE employee_id = ?
    `;
        const [result] = await db.query(query, [employeeId]);
        
        // Log the update
        if (result.affectedRows > 0) {
            console.log(`✅ [DB] Employee ${employeeId} marked as Offline in database`);
        } else {
            console.warn(`⚠️ [DB] No rows updated for employee ${employeeId} - may not exist in live_locations`);
        }
        
        return result;
    },

    /**
     * Get active employees (updated in last N minutes)
     * @param {Number} minutes - Number of minutes
     * @returns {Promise<Array>} Active employees
     */
    getActiveEmployees: async (minutes = 15) => {
        const query = `
      SELECT 
        l.employee_id,
        l.latitude,
        l.longitude,
        l.battery_percentage,
        l.status,
        l.last_updated,
        e.name as agent_name,
        e.role
      FROM live_locations l
      JOIN employees e ON l.employee_id = e.id
      WHERE l.status = 'Active' 
        AND l.last_updated >= DATE_SUB(NOW(), INTERVAL ? MINUTE)
      ORDER BY l.last_updated DESC
    `;
        const [rows] = await db.query(query, [minutes]);
        return rows;
    },

    /**
     * Clean up stale locations (offline for more than specified hours)
     * @param {Number} hours - Number of hours
     * @returns {Promise<Object>} Delete result
     */
    cleanupStaleLocations: async (hours = 24) => {
        const query = `
      DELETE FROM live_locations
      WHERE status = 'Offline' 
        AND last_updated < DATE_SUB(NOW(), INTERVAL ? HOUR)
    `;
        const [result] = await db.query(query, [hours]);
        return result;
    }
};

module.exports = LiveLocation;
