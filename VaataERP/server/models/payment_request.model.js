const db = require("../config/db");

// Ensure table exists
(async () => {
    try {
        await db.query(`
            CREATE TABLE IF NOT EXISTS payment_requests (
                id INT AUTO_INCREMENT PRIMARY KEY,
                order_id INT NOT NULL,
                customer_id VARCHAR(50) NOT NULL,
                amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
                payment_method VARCHAR(50) NOT NULL,
                payment_date DATE NOT NULL,
                payment_proof VARCHAR(255) NULL, 
                collected_by_id VARCHAR(50) NOT NULL,
                collected_by_name VARCHAR(100) NOT NULL,
                status ENUM('PENDING', 'APPROVED', 'REJECTED') DEFAULT 'PENDING',
                rejection_reason TEXT,
                notes TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
            )
        `);
        console.log("Payment Requests table ready");
    } catch (err) {
        console.error("Error creating payment_requests table:", err.message);
    }
})();

const PaymentRequest = {
    create: async (data, connection) => {
        const query = `
            INSERT INTO payment_requests 
            (order_id, customer_id, amount, payment_method, payment_date, collected_by_id, collected_by_name, payment_proof, notes)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;
        const params = [
            data.order_id,
            data.customer_id,
            data.amount,
            data.payment_method,
            data.payment_date,
            data.collected_by_id,
            data.collected_by_name,
            data.payment_proof || null,
            data.notes || null
        ];

        const dbConn = connection || db;
        const [result] = await dbConn.query(query, params);
        return result;
    },

    getAll: async () => {
        const [rows] = await db.query(`
            SELECT 
                pr.*,
                COALESCE(l.person_name, bnc.name, 'Unknown') as customer_name,
                COALESCE(l.phone, bnc.phone, o.wa_phone) as customer_phone,
                o.total as order_total
            FROM payment_requests pr
            LEFT JOIN orders o ON pr.order_id = o.id
            LEFT JOIN leads l ON pr.customer_id = l.customer_id
            LEFT JOIN brand_new_customers bnc ON pr.customer_id = bnc.customer_code
            GROUP BY pr.id
            ORDER BY pr.created_at DESC
        `);
        return rows;
    },

    getByEmployee: async (employeeId) => {
        const [rows] = await db.query(`
            SELECT 
                pr.*,
                COALESCE(l.person_name, bnc.name, 'Unknown') as customer_name,
                COALESCE(l.phone, bnc.phone, o.wa_phone) as customer_phone,
                o.total as order_total
            FROM payment_requests pr
            LEFT JOIN orders o ON pr.order_id = o.id
            LEFT JOIN leads l ON pr.customer_id = l.customer_id
            LEFT JOIN brand_new_customers bnc ON pr.customer_id = bnc.customer_code
            WHERE pr.collected_by_id = ?
            GROUP BY pr.id
            ORDER BY pr.created_at DESC
        `, [String(employeeId)]);
        return rows;
    },

    getById: async (id) => {
        const [rows] = await db.query("SELECT * FROM payment_requests WHERE id = ?", [id]);
        return rows[0];
    },

    getFiltered: async ({ employeeId, isAdmin, search, status, startDate, endDate, page = 1, limit = 10, sortBy, sortOrder }) => {
        let query = `
            SELECT 
                pr.*,
                COALESCE(l.person_name, bnc.name, 'Unknown') as customer_name,
                COALESCE(l.phone, bnc.phone, o.wa_phone) as customer_phone,
                o.total as order_total
            FROM payment_requests pr
            LEFT JOIN orders o ON pr.order_id = o.id
            LEFT JOIN leads l ON pr.customer_id = l.customer_id
            LEFT JOIN brand_new_customers bnc ON pr.customer_id = bnc.customer_code
            WHERE 1=1
        `;

        const params = [];

        if (!isAdmin) {
            query += " AND pr.collected_by_id = ?";
            params.push(String(employeeId));
        }

        if (status && status !== 'All') {
            query += " AND pr.status = ?";
            params.push(status.toUpperCase());
        }

        if (search) {
            query += ` AND (
                pr.order_id LIKE ? OR 
                pr.collected_by_name LIKE ? OR 
                l.person_name LIKE ? OR 
                bnc.name LIKE ? OR 
                pr.amount LIKE ?
            )`;
            const searchPattern = `%${search}%`;
            params.push(searchPattern, searchPattern, searchPattern, searchPattern, searchPattern);
        }

        if (startDate && endDate) {
            query += " AND pr.payment_date BETWEEN ? AND ?";
            params.push(startDate, endDate);
        }

        // GROUP BY to prevent duplicate rows from JOINs
        query += " GROUP BY pr.id";

        // Sorting
        const validSortFields = {
            'created_at': 'pr.created_at',
            'amount': 'pr.amount',
            'date': 'pr.payment_date',
            'customer': 'customer_name'
        };
        const sortField = validSortFields[sortBy] || 'pr.created_at';
        const order = sortOrder?.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
        query += ` ORDER BY ${sortField} ${order}`;

        // Pagination
        const offset = (page - 1) * limit;
        query += " LIMIT ? OFFSET ?";
        params.push(parseInt(limit), parseInt(offset));

        const [rows] = await db.query(query, params);

        // Get total count for pagination metadata (use COUNT(DISTINCT) to avoid inflated count)
        let countQuery = `
            SELECT COUNT(DISTINCT pr.id) as total 
            FROM payment_requests pr
            LEFT JOIN orders o ON pr.order_id = o.id
            LEFT JOIN leads l ON pr.customer_id = l.customer_id
            LEFT JOIN brand_new_customers bnc ON pr.customer_id = bnc.customer_code
            WHERE 1=1
        `;
        const countParams = [];

        if (!isAdmin) {
            countQuery += " AND pr.collected_by_id = ?";
            countParams.push(String(employeeId));
        }

        if (status && status !== 'All') {
            countQuery += " AND pr.status = ?";
            countParams.push(status.toUpperCase());
        }

        if (search) {
            countQuery += ` AND (
                pr.order_id LIKE ? OR 
                pr.collected_by_name LIKE ? OR 
                l.person_name LIKE ? OR 
                bnc.name LIKE ? OR 
                pr.amount LIKE ?
            )`;
            const searchPattern = `%${search}%`;
            countParams.push(searchPattern, searchPattern, searchPattern, searchPattern, searchPattern);
        }

        if (startDate && endDate) {
            countQuery += " AND pr.payment_date BETWEEN ? AND ?";
            countParams.push(startDate, endDate);
        }

        const [countResult] = await db.query(countQuery, countParams);
        const total = countResult[0].total;

        return {
            data: rows,
            pagination: {
                total,
                page: parseInt(page),
                limit: parseInt(limit),
                totalPages: Math.ceil(total / limit)
            }
        };
    },

    updateStatus: async (id, status, rejection_reason = null, connection) => {
        const query = `UPDATE payment_requests SET status = ?, rejection_reason = ? WHERE id = ?`;
        const dbConn = connection || db;
        const [result] = await dbConn.query(query, [status, rejection_reason, id]);
        return result;
    },

    delete: async (id) => {
        const [result] = await db.query("DELETE FROM payment_requests WHERE id = ?", [id]);
        return result;
    },

    getStats: async ({ employeeId, isAdmin, search, status, startDate, endDate }) => {
        // When search requires JOINs, use a subquery to get distinct IDs first
        if (search) {
            let query = `
                SELECT 
                    COUNT(*) as total_requests,
                    COALESCE(SUM(pr.amount), 0) as total_amount
                FROM payment_requests pr
                WHERE pr.id IN (
                    SELECT DISTINCT pr2.id
                    FROM payment_requests pr2
                    LEFT JOIN orders o ON pr2.order_id = o.id
                    LEFT JOIN leads l ON pr2.customer_id = l.customer_id
                    LEFT JOIN brand_new_customers bnc ON pr2.customer_id = bnc.customer_code
                    WHERE 1=1
            `;

            const params = [];

            if (!isAdmin) {
                query += " AND pr2.collected_by_id = ?";
                params.push(String(employeeId));
            }

            if (status && status !== 'All') {
                query += " AND pr2.status = ?";
                params.push(status.toUpperCase());
            }

            query += ` AND (
                pr2.order_id LIKE ? OR 
                pr2.collected_by_name LIKE ? OR 
                l.person_name LIKE ? OR 
                bnc.name LIKE ?
            )`;
            const searchPattern = `%${search}%`;
            params.push(searchPattern, searchPattern, searchPattern, searchPattern);

            if (startDate && endDate) {
                query += " AND pr2.payment_date BETWEEN ? AND ?";
                params.push(startDate, endDate);
            }

            query += ")"; // Close subquery

            const [rows] = await db.query(query, params);
            return rows[0];
        }

        // No search — no JOINs needed, query directly on payment_requests
        let query = `
            SELECT 
                COUNT(*) as total_requests,
                COALESCE(SUM(pr.amount), 0) as total_amount
            FROM payment_requests pr
            WHERE 1=1
        `;

        const params = [];

        if (!isAdmin) {
            query += " AND pr.collected_by_id = ?";
            params.push(String(employeeId));
        }

        if (status && status !== 'All') {
            query += " AND pr.status = ?";
            params.push(status.toUpperCase());
        }

        if (startDate && endDate) {
            query += " AND pr.payment_date BETWEEN ? AND ?";
            params.push(startDate, endDate);
        }

        const [rows] = await db.query(query, params);
        return rows[0];
    }
};

module.exports = PaymentRequest;
