// models/leads.model.js
const db = require("../config/db");
const axios = require("axios");

// Helper function to get coordinates from address (Lead version)
const getCoordinates = async (addressData) => {
    try {
        const { address, city, state, postal_code } = addressData;
        let fullAddress = [address, city, state, postal_code].filter(Boolean).join(", ");

        if (!fullAddress) return null;

        console.log("Fetching coordinates for Lead:", fullAddress);

        const API_KEY = "AIzaSyDxSWNcHsMAJw5RAwNV1AX_eTNwFSY4MvI";
        const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(fullAddress)}&key=${API_KEY}`;

        const response = await axios.get(url);

        if (response.data.status === "OK" && response.data.results.length > 0) {
            const location = response.data.results[0].geometry.location;
            return {
                lat: location.lat,
                lng: location.lng
            };
        } else {
            console.warn("Geocoding failed:", response.data.status);
            return null;
        }
    } catch (error) {
        console.error("Error in geocoding:", error.message);
        return null;
    }
};

(async () => {
    try {
        await db.query(
            `CREATE TABLE IF NOT EXISTS leads (
                id INT AUTO_INCREMENT PRIMARY KEY,
                shop_name VARCHAR(255) NOT NULL,
                person_name VARCHAR(255) NOT NULL,
                phone VARCHAR(20) NOT NULL,
                email VARCHAR(100),
                address TEXT,
                city VARCHAR(100),
                state VARCHAR(100),
                postal_code VARCHAR(20),
                country VARCHAR(100),
                lat DECIMAL(10,8),
                lng DECIMAL(11,8),
                status ENUM('New','Contacted','Converted','Lost') DEFAULT 'New',
                source ENUM('Referral','Cold Call','Website','Other','Social Media','Event') DEFAULT 'Other',
                industry_type VARCHAR(100),
                next_followup_date DATE,
                followup_status ENUM('Pending','Done') DEFAULT 'Pending',
                notes TEXT,
                created_by VARCHAR(100) NOT NULL,   -- changed from INT → VARCHAR(100)
                customer_id VARCHAR(20) NULL,               -- changed from INT → VARCHAR(20) 
                is_deleted TINYINT(1) NOT NULL DEFAULT 0,
                created_datetime DATETIME DEFAULT CURRENT_TIMESTAMP,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
                -- foreign keys
                CONSTRAINT fk_lead_created_by FOREIGN KEY (created_by) REFERENCES employees(id)
                  ON DELETE CASCADE ON UPDATE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
            `
        );
        // Try to add priority column if it doesn't exist (for migration)
        try {
            await db.query(`
                ALTER TABLE leads 
                ADD COLUMN priority ENUM('Low', 'Medium', 'High') DEFAULT 'Medium'
            `);
            console.log("Added priority column to leads table");
        } catch (err) {
            // Ignore error if column already exists
            if (err.code !== 'ER_DUP_FIELDNAME') {
                console.log("Note: Priority column might already exist or error adding it:", err.message);
            }
        }
    } catch (err) {
        console.error("Error creating leads table:", err.message);
    }
})();

const Notification = require("./notification.model");

const Leads = {
    // Create new lead
    create: async (data, res, req) => {
        try {
            // Auto-fetch lat/lng if address is provided but coordinates are missing
            let lat = data.lat || null;
            let lng = data.lng || null;

            if ((!lat || !lng) && (data.address || data.city || data.state || data.postal_code)) {
                try {
                    const coords = await getCoordinates({
                        address: data.address,
                        city: data.city,
                        state: data.state,
                        postal_code: data.postal_code
                    });
                    if (coords) {
                        // Only set if not already provided
                        if (!lat) lat = coords.lat;
                        if (!lng) lng = coords.lng;
                        console.log(`Auto-geocoded lead coordinates: lat=${lat}, lng=${lng}`);
                    }
                } catch (geoError) {
                    console.error("Geocoding skipped due to error:", geoError);
                }
            }

            const [result] = await db.query(
                `INSERT INTO leads 
                (shop_name, person_name, phone, email, address, city, state, postal_code, country, lat, lng, 
                 status, source, industry_type, next_followup_date, followup_status, notes, created_by, customer_id, priority, created_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    data.shop_name,
                    data.person_name,
                    data.phone,
                    data.email || null,
                    data.address || null,
                    data.city || null,
                    data.state || null,
                    data.postal_code || null,
                    data.country || null,
                    lat,
                    lng,
                    data.status || "New",
                    data.source || "Other",
                    data.industry_type || null,
                    data.next_followup_date || null,
                    data.followup_status || "Pending",
                    data.notes || null,
                    data.created_by,
                    data.customer_id || null,
                    data.priority || "Medium",
                    new Date(),
                ]
            );

            // Create Notification
            try {
                if (req && req.user) {
                    const employeeName = req.user.name || req.user.employee_id;

                    let message = `Employee ${employeeName} created a new lead: ${data.person_name} (${data.shop_name})`;
                    if (data.assigned_to_self) {
                        message += " and assigned it to their day plan.";
                    }

                    const notifData = {
                        title: "New Lead Created",
                        message: message,
                        type: "info", // or 'success'
                        entity_id: result.insertId,
                        entity_type: "lead"
                    };

                    // Save to DB
                    await Notification.create(notifData);

                    // Emit to admin/managers via Socket
                    if (req.io) {
                        req.io.emit("new_notification", notifData);
                        req.io.emit("admin_dashboard_stats_update"); // Optional: if dashboard needs refresh
                    }
                }
            } catch (notifErr) {
                console.error("Error sending lead notification:", notifErr);
                // Don't fail the request if notification fails
            }

            res.status(201).json({ message: "Lead created", id: result.insertId });
        } catch (err) {
            console.error("Error creating lead:", err);
            res.status(500).json({ error: "Failed to create lead" });
        }
    },

    // Get all leads (ignore deleted)
    getAll: async (req, res) => {
        try {
            const [rows] = await db.query(`
                SELECT 
                    l.*,
                    e.name AS created_by_name
                FROM leads l
                LEFT JOIN employees e ON l.created_by = e.id
                WHERE l.is_deleted = 0 
                ORDER BY l.created_at DESC
            `);
            res.json(rows);
        } catch (err) {
            console.error("Error fetching leads:", err);
            res.status(500).json({ error: "Failed to fetch leads" });
        }
    },

    // Get lead by ID
    getById: async (req, res) => {
        try {
            const [rows] = await db.query(`
                SELECT 
                    l.*,
                    e.name AS created_by_name
                FROM leads l
                LEFT JOIN employees e ON l.created_by = e.id
                WHERE l.id = ? AND l.is_deleted = 0
            `, [
                req.params.id,
            ]);
            if (!rows.length) return res.status(404).json({ error: "Lead not found" });
            res.json(rows[0]);
        } catch (err) {
            res.status(500).json({ error: "Failed to fetch lead" });
        }
    },

    // Update lead
    update: async (req, res) => {
        try {
            // Check if address fields changed and coordinates are missing
            let lat = req.body.lat || null;
            let lng = req.body.lng || null;

            const addressFields = ['address', 'city', 'state', 'postal_code'];
            const hasAddressData = addressFields.some(field => req.body[field]);
            const needsGeocoding = hasAddressData && (!lat || !lng);

            if (needsGeocoding) {
                try {
                    const coords = await getCoordinates({
                        address: req.body.address,
                        city: req.body.city,
                        state: req.body.state,
                        postal_code: req.body.postal_code
                    });
                    if (coords) {
                        // Only set if not already provided
                        if (!lat) lat = coords.lat;
                        if (!lng) lng = coords.lng;
                        console.log(`Auto-geocoded lead update coordinates: lat=${lat}, lng=${lng}`);
                    }
                } catch (geoError) {
                    console.error("Geocoding skipped due to error:", geoError);
                }
            }

            const [result] = await db.query(
                `UPDATE leads SET 
        shop_name=?, person_name=?, phone=?, email=?, address=?, city=?, state=?, postal_code=?, country=?, 
        lat=?, lng=?, status=?, source=?, industry_type=?, next_followup_date=?, followup_status=?, notes=?, priority=?, 
        updated_at=CURRENT_TIMESTAMP 
       WHERE id=? AND is_deleted = 0`,
                [
                    req.body.shop_name,
                    req.body.person_name,
                    req.body.phone,
                    req.body.email,
                    req.body.address,
                    req.body.city,
                    req.body.state,
                    req.body.postal_code,
                    req.body.country,
                    lat,
                    lng,
                    req.body.status,
                    req.body.source,
                    req.body.industry_type,
                    req.body.next_followup_date,
                    req.body.followup_status,
                    req.body.notes,
                    req.body.priority || "Medium",
                    req.params.id,
                ]
            );
            res.json({ message: "Lead updated", affectedRows: result.affectedRows });
        } catch (err) {
            res.status(500).json({ error: "Failed to update lead" });
        }
    },

    // Delete lead
    delete: async (req, res) => {
        try {
            const [result] = await db.query(
                "UPDATE leads SET is_deleted = 1, updated_at = NOW() WHERE id = ? AND is_deleted = 0",
                [req.params.id]
            );
            res.json({ message: "Lead deleted (soft delete)", affectedRows: result.affectedRows });
        } catch (err) {
            res.status(500).json({ error: "Failed to delete lead" });
        }
    },

    // Assign lead to employee
    assign: async (req, res) => {
        try {
            await db.query(
                "UPDATE leads SET assigned_to=? WHERE id=? AND is_deleted = 0",
                [req.body.assigned_to, req.params.id]
            );
            res.json({ message: "Lead assigned" });
        } catch (err) {
            res.status(500).json({ error: "Failed to assign lead" });
        }
    },

    // Update follow-up status
    updateFollowup: async (req, res) => {
        try {
            await db.query(
                "UPDATE leads SET followup_status=?, next_followup_date=? WHERE id=? AND is_deleted = 0",
                [req.body.followup_status, req.body.next_followup_date, req.params.id]
            );
            res.json({ message: "Follow-up updated" });
        } catch (err) {
            res.status(500).json({ error: "Failed to update follow-up" });
        }
    },

    // Convert lead to customer (link to customers table)
    convert: async (req, res) => {
        try {
            await db.query(
                "UPDATE leads SET status='Converted', customer_id=? WHERE id=? AND is_deleted = 0",
                [req.body.customer_id, req.params.id]
            );
            res.json({ message: "Lead converted to customer" });
        } catch (err) {
            res.status(500).json({ error: "Failed to convert lead" });
        }
    },

    // Get leads by employee ID (created_by)
    // Get leads by employee ID (created_by) with pagination and filters
    getByEmployeeId: async (employeeId, options = {}) => {
        const { limit, offset, search, sortBy, sortOrder, startDate, endDate, status } = options;

        let query = `
            SELECT 
                l.*,
                e.name AS created_by_name
            FROM leads l
            LEFT JOIN employees e ON l.created_by = e.id
            WHERE l.created_by = ? AND l.is_deleted = 0 
        `;

        const params = [employeeId];

        // Status Filter
        if (status && status !== 'All') {
            query += ` AND l.status = ?`;
            params.push(status);
        }

        // Search
        if (search) {
            query += ` AND (l.shop_name LIKE ? OR l.person_name LIKE ? OR l.phone LIKE ?)`;
            const searchParam = `%${search}%`;
            params.push(searchParam, searchParam, searchParam);
        }

        // Date Range
        if (startDate && endDate) {
            query += ` AND l.created_at BETWEEN ? AND ?`;
            params.push(startDate, endDate);
        }

        // Sorting
        const validSortColumns = {
            'date': 'l.created_at',
            'name': 'l.person_name',
            'shop': 'l.shop_name',
            'priority': 'l.priority'
        };
        const sortCol = validSortColumns[sortBy] || 'l.created_at';
        const sortDir = sortOrder === 'asc' ? 'ASC' : 'DESC';

        query += ` ORDER BY ${sortCol} ${sortDir}`;

        // Secondary sort for stability
        if (sortCol !== 'l.created_at') {
            query += `, l.created_at DESC`;
        }

        // Pagination
        if (limit !== undefined && offset !== undefined) {
            query += ` LIMIT ? OFFSET ?`;
            params.push(parseInt(limit), parseInt(offset));
        }

        const [rows] = await db.query(query, params);
        return rows;
    },

    // Get statistics
    getStats: async (employeeId, options = {}) => {
        const { search, startDate, endDate } = options;

        let query = `
            SELECT 
                COUNT(*) as total_leads,
                SUM(CASE WHEN status = 'Converted' THEN 1 ELSE 0 END) as converted_leads,
                SUM(CASE WHEN status = 'New' THEN 1 ELSE 0 END) as new_leads,
                SUM(CASE WHEN status = 'Contacted' THEN 1 ELSE 0 END) as contacted_leads,
                SUM(CASE WHEN status = 'Lost' THEN 1 ELSE 0 END) as lost_leads
            FROM leads
            WHERE is_deleted = 0
        `;

        const params = [];

        if (employeeId) {
            query += ` AND created_by = ?`;
            params.push(employeeId);
        }

        // Search
        if (search) {
            query += ` AND (shop_name LIKE ? OR person_name LIKE ? OR phone LIKE ?)`;
            const searchParam = `%${search}%`;
            params.push(searchParam, searchParam, searchParam);
        }

        // Date Range
        if (startDate && endDate) {
            query += ` AND created_at BETWEEN ? AND ?`;
            params.push(startDate, endDate);
        }

        const [rows] = await db.query(query, params);
        return rows[0];
    },
}
module.exports = Leads;
