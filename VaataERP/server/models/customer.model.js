// /models/customer.model.js
const db = require("../config/db");


(async () => {
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS customers (
        id INT AUTO_INCREMENT PRIMARY KEY,
        customer_code VARCHAR(20) UNIQUE,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(100) NOT NULL UNIQUE,
        phone VARCHAR(20) UNIQUE,
        state VARCHAR(100),
        city VARCHAR(100),
        address VARCHAR(255),
        refer_by VARCHAR(50),
        created_by INT,
        is_deleted TINYINT(1) DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    // Add customer_code column if it doesn't exist (for existing tables)
    try {
      await db.query(`ALTER TABLE customers ADD COLUMN customer_code VARCHAR(20) UNIQUE`);
    } catch (err) {
      // Column already exists, ignore
    }

    // Add created_by column if it doesn't exist (for existing tables)
    try {
      await db.query(`ALTER TABLE customers ADD COLUMN created_by INT`);
    } catch (err) {
      // Column already exists, ignore
    }

    // Add refer_by column if it doesn't exist (for existing tables)
    try {
      await db.query(`ALTER TABLE customers ADD COLUMN refer_by VARCHAR(50)`);
    } catch (err) {
      // Column already exists, ignore
    }

    console.log("Customers table ready");
  } catch (err) {
    console.error("Error creating customers table:", err.message);
  }
})();

const Customer = {
  getAll: async (limit, offset) => {
    let query = `
      SELECT 
        c.id,
        c.customer_code,
        c.name,
        c.email,
        c.phone,
        c.state,
        c.city,
        c.address,
        c.refer_by,
        c.created_by,
        c.is_deleted,
        c.created_at,
        c.updated_at,
        d.kyc_status,
        d.membership_level,
        d.profile_pic
      FROM customers c
      LEFT JOIN customer_details d ON c.customer_code = d.customer_id
      WHERE c.is_deleted = 0 
      ORDER BY c.created_at DESC
    `;
    let params = [];
    if (limit !== null && offset !== null) {
      query += ` LIMIT ? OFFSET ?`;
      params.push(limit, offset);
    }
    const [rows] = await db.query(query, params);
    return rows;
  },

  getById: async (id) => {
    const [rows] = await db.query(
      `SELECT 
        c.*, 
        d.dob, d.gender, d.profile_pic, d.kyc_status, d.aadhaar_no, 
        d.pan_card_no, d.gstin, d.account_no, d.ifsc_code, 
        d.account_holder_name, d.saved_addresses_count, 
        d.membership_level, d.order_count, d.alternate_phone
      FROM customers c
      LEFT JOIN customer_details d ON c.customer_code = d.customer_id
      WHERE c.id = ? AND c.is_deleted = 0`,
      [id]
    );
    return rows;
  },

  getByEmail: async (email) => {
    const [rows] = await db.query(
      `SELECT * FROM customers WHERE email = ? AND is_deleted = 0`,
      [email]
    );
    return rows;
  },

  // ✅ ADD THIS FUNCTION INSIDE Customer OBJECT
  checkBrandCustomerStatus: async (brandId, customerCode) => {
    const [rows] = await db.query(
      `
    SELECT *
    FROM brand_new_customers
    WHERE brand_id = ?
      AND customer_code = ?
      AND status = 'active'
    `,
      [brandId, customerCode]
    );

    return rows[0]; // return single record or undefined
  },

  checkBrandCustomerStatus: async (brandCustomerId) => {
    const [rows] = await db.query(
      `
    SELECT *
    FROM brand_new_customers
    WHERE id = ?
    `,
      [brandCustomerId]
    );

    return rows[0]; // single row
  },


  updateKYCStatus: async (customerCode, status) => {
    await db.query(
      `
    UPDATE customer_details
    SET kyc_status = ?
    WHERE customer_id = ?
    `,
      [status, customerCode]
    );
  },

  markBrandNewAsConverted: async (brandCustomerId) => {
    await db.query(
      `
    UPDATE brand_new_customers
    SET status = 'converted'
    WHERE id = ?
    `,
      [brandCustomerId]
    );
  },

  getByPhone: async (phone) => {
    const [rows] = await db.query(
      `SELECT * FROM customers WHERE phone = ? AND is_deleted = 0`,
      [phone]
    );
    return rows;
  },
  markAsCustomer: async (customerCode) => {
    // Mark KYC verified
    await db.query(
      `UPDATE customer_details SET kyc_status = 'verified' WHERE customer_id = ?`,
      [customerCode]
    );

    // Mark brand new customer as converted
    await db.query(
      `UPDATE brand_new_customers SET status = 'converted' WHERE customer_code = ?`,
      [customerCode]
    );
  },


  getByCode: async (code) => {
    const [rows] = await db.query(
      `SELECT 
        c.*, 
        d.dob, d.gender, d.profile_pic, d.kyc_status, d.aadhaar_no, 
        d.pan_card_no, d.gstin, d.account_no, d.ifsc_code, 
        d.account_holder_name, d.saved_addresses_count, 
        d.membership_level, d.order_count, d.alternate_phone
      FROM customers c
      LEFT JOIN customer_details d ON c.customer_code = d.customer_id
      WHERE c.customer_code = ? AND c.is_deleted = 0`,
      [code]
    );
    return rows;
  },

  updateCode: async (id, code) => {
    const [result] = await db.query(
      `UPDATE customers SET customer_code = ? WHERE id = ?`,
      [code, id]
    );
    return result;
  },

  saveAllDataByCode: async (customerCode, extraDetails, shops) => {
    const [result] = await db.query(
      `
    UPDATE customers
    SET
      extra_details = ?,
      shops = ?,
      updated_at = NOW()
    WHERE customer_code = ? AND is_deleted = 0
    `,
      [
        JSON.stringify(extraDetails),
        JSON.stringify(shops),
        customerCode,
      ]
    );

    return result;
  },


  updateReferBy: async (customerCode, referBy) => {
    const [result] = await db.query(
      `UPDATE customers SET refer_by = ?, updated_at = NOW() WHERE customer_code = ?`,
      [referBy, customerCode]
    );
    return result;
  },

  create: async (data) => {
    const [result] = await db.query(
      `INSERT INTO customers (name, email, phone, state, city, address, refer_by, created_by) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.name,
        data.email,
        data.phone || null,
        data.state || null,
        data.city || null,
        data.address || null,
        data.refer_by || null,
        data.created_by || null,
      ]
    );
    return result;
  },

  update: async (id, data) => {
    const [result] = await db.query(
      `UPDATE customers SET
         name = ?,
         email = ?,
         phone = ?,
         state = ?,
         city = ?,
         address = ?,
         refer_by = ?,
         updated_at = NOW()
       WHERE id = ?`,
      [
        data.name,
        data.email,
        data.phone || null,
        data.state || null,
        data.city || null,
        data.address || null,
        data.refer_by || null,
        id,
      ]
    );
    return result;
  },

  delete: async (id) => {
    const [result] = await db.query(
      `UPDATE customers SET is_deleted = 1, updated_at = NOW() WHERE id = ? AND is_deleted = 0`,
      [id]
    );
    return result;
  },

  restore: async (id) => {
    const [result] = await db.query(
      `UPDATE customers SET is_deleted = 0, updated_at = NOW() WHERE id = ? AND is_deleted = 1`,
      [id]
    );
    return result;
  },
  getByEmployeeId: async (employeeId, options = {}) => {
    const {
      limit = null,
      offset = null,
      search = '',
      sortBy = 'created_at',
      sortOrder = 'DESC',
      startDate,
      endDate,
      status
    } = options;

    let query = `
      SELECT 
        c.id,
        c.customer_code,
        c.name,
        c.email,
        c.phone,
        c.state,
        c.city,
        c.address,
        c.refer_by,
        c.created_by,
        c.is_deleted,
        c.created_at,
        c.updated_at,
        d.kyc_status,
        d.membership_level,
        d.profile_pic,
        d.aadhaar_no,
        d.pan_card_no,
        d.gstin,
        d.alternate_phone
      FROM customers c
      LEFT JOIN customer_details d ON c.customer_code = d.customer_id
      WHERE c.is_deleted = 0 AND c.created_by = ?
    `;

    let params = [employeeId];

    if (search) {
      query += ` AND (c.name LIKE ? OR c.customer_code LIKE ? OR c.phone LIKE ? OR c.city LIKE ? OR c.state LIKE ?)`;
      const searchPattern = `%${search}%`;
      params.push(searchPattern, searchPattern, searchPattern, searchPattern, searchPattern);
    }

    if (startDate && endDate) {
      query += ` AND DATE(c.created_at) BETWEEN ? AND ?`;
      params.push(startDate, endDate);
    }

    if (status && status !== 'All') {
      query += ` AND d.kyc_status = ?`;
      params.push(status.toLowerCase());
    }

    // Validate sortBy to prevent SQL Injection
    const validSortFields = ['created_at', 'name', 'city'];
    const finalSortBy = validSortFields.includes(sortBy) ? sortBy : 'created_at';
    const finalSortOrder = sortOrder.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

    query += ` ORDER BY c.${finalSortBy} ${finalSortOrder}`;

    if (limit !== null && offset !== null) {
      query += ` LIMIT ? OFFSET ?`;
      params.push(parseInt(limit), parseInt(offset));
    }

    const [rows] = await db.query(query, params);

    // Fetch and attach shops for each customer
    if (rows.length > 0) {
      const codes = rows.map(r => r.customer_code).filter(c => c);
      if (codes.length > 0) {
        try {
          const [shops] = await db.query(
            `SELECT * FROM shops WHERE customer_id IN (?) AND is_deleted = 0`,
            [codes]
          );
          rows.forEach(cust => {
            cust.shops = shops.filter(s => s.customer_id === cust.customer_code);
          });
        } catch (err) {
          console.error("Shop fetch error:", err);
          rows.forEach(c => c.shops = []);
        }
      } else {
        rows.forEach(c => c.shops = []);
      }
    }

    return rows;
  },

  getStatsByEmployee: async (employeeId, options = {}) => {
    const { search = '', startDate, endDate } = options;

    let baseQuery = `
      FROM customers c
      LEFT JOIN customer_details d ON c.customer_code = d.customer_id
      WHERE c.is_deleted = 0 AND c.created_by = ?
    `;

    let params = [employeeId];

    if (search) {
      baseQuery += ` AND (c.name LIKE ? OR c.customer_code LIKE ? OR c.phone LIKE ? OR c.city LIKE ? OR c.state LIKE ?)`;
      const searchPattern = `%${search}%`;
      params.push(searchPattern, searchPattern, searchPattern, searchPattern, searchPattern);
    }

    if (startDate && endDate) {
      baseQuery += ` AND DATE(c.created_at) BETWEEN ? AND ?`;
      params.push(startDate, endDate);
    }

    const query = `
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN d.kyc_status = 'verified' THEN 1 ELSE 0 END) as verified,
        SUM(CASE WHEN d.kyc_status = 'pending' OR d.kyc_status IS NULL THEN 1 ELSE 0 END) as pending,
        (SELECT COUNT(*) FROM shops s WHERE s.customer_id IN (SELECT customer_code ${baseQuery}) AND s.is_deleted = 0) as totalShops
      ${baseQuery}
    `;

    // The subquery needs the params too
    const finalParams = [...params, ...params];

    const [rows] = await db.query(query, finalParams);
    return rows[0];
  },
};


module.exports = Customer;