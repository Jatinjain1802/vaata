// models/location_history.model.js
const db = require("../config/db");

(async () => {
    try {
        await db.query(`
      CREATE TABLE IF NOT EXISTS location_history (
        id BIGINT AUTO_INCREMENT PRIMARY KEY,
        employee_id VARCHAR(100) NOT NULL,
        latitude VARCHAR(100) NOT NULL,
        longitude VARCHAR(100) NOT NULL,
        accuracy DECIMAL(10, 2) NULL,
        speed DECIMAL(10, 2) NULL,
        battery_percentage INT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_employee_id (employee_id),
        INDEX idx_created_at (created_at),
        INDEX idx_employee_created (employee_id, created_at),
        CONSTRAINT fk_location_history_employee FOREIGN KEY (employee_id) REFERENCES employees(id)
          ON DELETE CASCADE
          ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);
        console.log("Location History table ready");
    } catch (err) {
        console.error("Error creating location_history table:", err.message);
    }
})();

const LocationHistory = {
    /**
     * Add location history entry
     * @param {Object} data - Location data
     * @returns {Promise<Object>} Insert result
     */
    addHistory: async (data) => {
        const query = `
      INSERT INTO location_history (employee_id, latitude, longitude, accuracy, speed, battery_percentage)
      VALUES (?, ?, ?, ?, ?, ?)
    `;
        const params = [
            data.employee_id,
            data.latitude,
            data.longitude,
            data.accuracy || null,
            data.speed || null,
            data.battery_percentage || null
        ];
        const [result] = await db.query(query, params);
        return result;
    },

    /**
     * Get location history for an employee
     * @param {String} employeeId - Employee ID
     * @param {Object} options - Query options
     * @returns {Promise<Array>} Location history
     */
    getHistory: async (employeeId, options = {}) => {
        const {
            startDate = null,
            endDate = null,
            limit = 1000,
            offset = 0
        } = options;

        let query = `
      SELECT 
        id,
        employee_id,
        latitude,
        longitude,
        accuracy,
        speed,
        battery_percentage,
        created_at
      FROM location_history
      WHERE employee_id = ?
    `;
        const params = [employeeId];

        if (startDate) {
            query += ` AND created_at >= ?`;
            params.push(startDate);
        }

        if (endDate) {
            query += ` AND created_at <= ?`;
            params.push(endDate);
        }

        query += ` ORDER BY created_at DESC LIMIT ? OFFSET ?`;
        params.push(limit, offset);

        const [rows] = await db.query(query, params);
        return rows;
    },

    /**
     * Get location history for multiple employees
     * @param {Array<String>} employeeIds - Array of employee IDs
     * @param {Object} options - Query options
     * @returns {Promise<Array>} Location history
     */
    getHistoryForEmployees: async (employeeIds, options = {}) => {
        if (!employeeIds || employeeIds.length === 0) {
            return [];
        }

        const {
            startDate = null,
            endDate = null,
            limit = 1000
        } = options;

        const placeholders = employeeIds.map(() => '?').join(',');
        let query = `
      SELECT 
        id,
        employee_id,
        latitude,
        longitude,
        accuracy,
        speed,
        battery_percentage,
        created_at
      FROM location_history
      WHERE employee_id IN (${placeholders})
    `;
        const params = [...employeeIds];

        if (startDate) {
            query += ` AND created_at >= ?`;
            params.push(startDate);
        }

        if (endDate) {
            query += ` AND created_at <= ?`;
            params.push(endDate);
        }

        query += ` ORDER BY created_at DESC LIMIT ?`;
        params.push(limit);

        const [rows] = await db.query(query, params);
        return rows;
    },

    /**
     * Clean up old location history (older than specified days)
     * @param {Number} daysToKeep - Number of days to keep
     * @returns {Promise<Object>} Delete result
     */
    cleanupOldHistory: async (daysToKeep = 30) => {
        const query = `
      DELETE FROM location_history
      WHERE created_at < DATE_SUB(NOW(), INTERVAL ? DAY)
    `;
        const [result] = await db.query(query, [daysToKeep]);
        return result;
    },

    /**
     * Clean up old location history (older than specified minutes)
     * @param {Number} minutesToKeep - Number of minutes to keep
     * @returns {Promise<Object>} Delete result
     */
    cleanupOldHistoryMinutes: async (minutesToKeep = 30) => {
        const query = `
      DELETE FROM location_history
      WHERE created_at < DATE_SUB(NOW(), INTERVAL ? MINUTE)
    `;
        const [result] = await db.query(query, [minutesToKeep]);
        return result;
    },

    /**
     * Get location statistics for an employee
     * @param {String} employeeId - Employee ID
     * @param {Object} options - Query options
     * @returns {Promise<Object>} Statistics
     */
    getStatistics: async (employeeId, options = {}) => {
        const {
            startDate = null,
            endDate = null
        } = options;

        let query = `
      SELECT 
        COUNT(*) as total_points,
        AVG(accuracy) as avg_accuracy,
        AVG(speed) as avg_speed,
        MAX(speed) as max_speed,
        MIN(created_at) as first_location,
        MAX(created_at) as last_location
      FROM location_history
      WHERE employee_id = ?
    `;
        const params = [employeeId];

        if (startDate) {
            query += ` AND created_at >= ?`;
            params.push(startDate);
        }

        if (endDate) {
            query += ` AND created_at <= ?`;
            params.push(endDate);
        }

        const [rows] = await db.query(query, params);
        return rows[0] || null;
    }
};

module.exports = LocationHistory;

