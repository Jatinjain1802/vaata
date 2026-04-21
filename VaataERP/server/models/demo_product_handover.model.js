const db = require("../config/db");

const DemoProductHandover = {
    // Create a new handover
    create: async (data) => {
        const {
            employee_id,
            shop_name,
            owner_name,
            mobile_no,
            address,
            products,
            total_quantity,
            notes,
            handover_date
        } = data;

        const [result] = await db.query(
            `INSERT INTO demo_product_handovers 
           (employee_id, shop_name, owner_name, mobile_no, address, products, total_quantity, notes, handover_date)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                employee_id,
                shop_name,
                owner_name,
                mobile_no,
                address,
                JSON.stringify(products),
                total_quantity,
                notes || null,
                handover_date
            ]
        );

        return result.insertId;
    },

    // Get all handovers for a specific employee with pagination and filters
    getByEmployee: async (employeeId, options = {}) => {
        const { limit, offset, search, sortBy, sortOrder, startDate, endDate, status } = options;

        let query = `SELECT * FROM demo_product_handovers WHERE employee_id = ? AND is_deleted = 0`;
        const params = [employeeId];

        if (status && status !== 'All') {
            query += ` AND status = ?`;
            params.push(status);
        }

        // Search
        if (search) {
            query += ` AND (shop_name LIKE ? OR owner_name LIKE ? OR mobile_no LIKE ?)`;
            const searchParam = `%${search}%`;
            params.push(searchParam, searchParam, searchParam);
        }

        // Date Range
        if (startDate && endDate) {
            // Check against both created_at and handover_date effectively
            // But usually filters are based on handover_date as per current logic sort of? 
            // In frontend logic: const itemDate = new Date(item.created_at || item.handover_date);
            // Let's stick to handover_date or created_at. The original code used created_at || handover_date which is messy.
            // Let's standardise on handover_date for business logic filtering if possible, or support both.
            // Looking at the table, handover_date is a DATE column. created_at is TIMESTAMP.
            // Let's filter on handover_date to be consistent with business logic.
            query += ` AND handover_date BETWEEN ? AND ?`;
            params.push(startDate, endDate);
        }

        // Sorting
        const validSortColumns = {
            'date': 'handover_date',
            'shop': 'shop_name',
            'owner': 'owner_name'
        };
        const sortCol = validSortColumns[sortBy] || 'handover_date';
        // Primary sort
        const sortDir = sortOrder === 'asc' ? 'ASC' : 'DESC';
        query += ` ORDER BY ${sortCol} ${sortDir}`;

        // Add secondary sort for stability if needed
        if (sortCol !== 'created_at') {
            query += `, created_at DESC`;
        }

        // Pagination
        if (limit !== undefined && offset !== undefined) {
            query += ` LIMIT ? OFFSET ?`;
            params.push(parseInt(limit), parseInt(offset));
        }

        const [rows] = await db.query(query, params);
        return rows;
    },

    // Get all handovers (for Admin/CRM) with optional filters
    getAll: async (filters = {}) => {
        let query = `
            SELECT dph.*, e.name as employee_name 
            FROM demo_product_handovers dph
            LEFT JOIN employees e ON dph.employee_id = e.id
            WHERE dph.is_deleted = 0
        `;

        const params = [];

        if (filters.startDate && filters.endDate) {
            query += ` AND dph.handover_date BETWEEN ? AND ?`;
            params.push(filters.startDate, filters.endDate);
        }

        if (filters.employee_id) {
            query += ` AND dph.employee_id = ?`;
            params.push(filters.employee_id);
        }

        if (filters.status) {
            query += ` AND dph.status = ?`;
            params.push(filters.status);
        }

        query += ` ORDER BY dph.created_at DESC`;

        const [rows] = await db.query(query, params);
        return rows;
    },

    // Get single handover by ID
    getById: async (id) => {
        const [rows] = await db.query(
            `SELECT dph.*, e.name as employee_name 
             FROM demo_product_handovers dph
             LEFT JOIN employees e ON dph.employee_id = e.id
             WHERE dph.id = ? AND dph.is_deleted = 0`,
            [id]
        );
        return rows[0];
    },

    // Update status (e.g., when products are returned or sold)
    updateStatus: async (id, status) => {
        const [result] = await db.query(
            `UPDATE demo_product_handovers SET status = ? WHERE id = ?`,
            [status, id]
        );
        return result.affectedRows > 0;
    },

    // Soft delete
    deleteById: async (id) => {
        const [result] = await db.query(
            `UPDATE demo_product_handovers SET is_deleted = 1 WHERE id = ?`,
            [id]
        );
        return result.affectedRows > 0;
    },

    // Get statistics with filters
    getStats: async (employeeId = null, options = {}) => {
        const { search, startDate, endDate } = options;

        let query = `
            SELECT 
                COUNT(*) as total_handovers,
                COALESCE(SUM(total_quantity), 0) as total_products,
                SUM(CASE WHEN status = 'Active' THEN 1 ELSE 0 END) as active_handovers,
                SUM(CASE WHEN status = 'Returned' THEN 1 ELSE 0 END) as returned_handovers,
                SUM(CASE WHEN status = 'Sold' THEN 1 ELSE 0 END) as sold_handovers
            FROM demo_product_handovers
            WHERE is_deleted = 0
        `;

        const params = [];

        if (employeeId) {
            query += ` AND employee_id = ?`;
            params.push(employeeId);
        }

        // Search
        if (search) {
            query += ` AND (shop_name LIKE ? OR owner_name LIKE ? OR mobile_no LIKE ?)`;
            const searchParam = `%${search}%`;
            params.push(searchParam, searchParam, searchParam);
        }

        // Date Range
        if (startDate && endDate) {
            query += ` AND handover_date BETWEEN ? AND ?`;
            params.push(startDate, endDate);
        }

        const [rows] = await db.query(query, params);
        return rows[0];
    }
};

// Initialize table
(async () => {
    try {
        console.log("Attempting to create demo_product_handovers table...");
        await db.query(`
            CREATE TABLE IF NOT EXISTS demo_product_handovers (
                id INT AUTO_INCREMENT PRIMARY KEY,
                employee_id VARCHAR(255) NOT NULL,
                shop_name VARCHAR(255) NOT NULL,
                owner_name VARCHAR(255) NOT NULL,
                mobile_no VARCHAR(20) NOT NULL,
                address TEXT NOT NULL,
                products JSON NOT NULL,
                total_quantity INT DEFAULT 0,
                notes TEXT,
                handover_date DATE NOT NULL,
                status ENUM('Active', 'Returned', 'Sold') DEFAULT 'Active',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                is_deleted TINYINT DEFAULT 0,
                FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE
            )
        `);
        console.log("✅ demo_product_handovers table ready");
    } catch (error) {
        console.error("❌ Error creating demo_product_handovers table:", error);
    }
})();

module.exports = DemoProductHandover;
