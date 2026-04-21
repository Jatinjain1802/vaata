const db = require("../config/db");

(async () => {
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS customer_details (
        id INT AUTO_INCREMENT PRIMARY KEY,
        customer_id VARCHAR(20) UNIQUE,
        dob DATE,
        gender ENUM('male', 'female', 'other'),
        profile_pic VARCHAR(255),
        kyc_status ENUM('pending','verified') DEFAULT 'pending',
        aadhaar_no VARCHAR(20) UNIQUE,
        pan_card_no VARCHAR(20) UNIQUE,
        gstin VARCHAR(20) UNIQUE,
        account_no VARCHAR(20) UNIQUE,
        ifsc_code VARCHAR(20),
        account_holder_name VARCHAR(100),
        saved_addresses_count INT DEFAULT 0,
        membership_level ENUM('normal','prime','gold','platinum') DEFAULT 'normal',
        order_count INT DEFAULT 0,
        alternate_phone VARCHAR(20),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
        CONSTRAINT fk_customer_code FOREIGN KEY (customer_id) REFERENCES customers(customer_code)
          ON DELETE CASCADE
          ON UPDATE CASCADE
      )
    `);

    // Update account_holder_name column length if table exists
    try {
      await db.query(`ALTER TABLE customer_details MODIFY COLUMN account_holder_name VARCHAR(100)`);
    } catch (err) {
      // Column might not exist or already updated, ignore
    }

    console.log("customer_details table ready");
  } catch (err) {
    console.error("Error creating customer_details table:", err.message);
  }
})();

const CustomerDetails = {
  // Get details by customer_id
  getByCustomerId: async (customerId) => {
    try {
      const [rows] = await db.query(
        "SELECT * FROM customer_details WHERE customer_id = ?",
        [customerId]
      );
      // Always return an array, even if empty
      return rows;
    } catch (err) {
      throw err;
    }
  },

  // Create new customer details
  create: async (detailsData) => {
    const keys = Object.keys(detailsData);
    const values = Object.values(detailsData);
    const placeholders = keys.map(() => "?").join(", ");

    try {
      await db.query(
        `INSERT INTO customer_details (${keys.join(", ")}) VALUES (${placeholders})`,
        values
      );
    } catch (err) {
      throw err;
    }
  },

  // Get all details
  getAll: async (limit, offset) => {
    try {
      let query = `SELECT * FROM customer_details`;
      const params = [];

      if (limit !== null && offset !== null) {
        query += " LIMIT ? OFFSET ?";
        params.push(limit, offset);
      }

      const [rows] = await db.query(query, params);
      return rows;
    } catch (err) {
      throw err;
    }
  },
  getAllCustomerWithDetails: async (limit, offset) => {
    let query = `
    SELECT 
      c.id AS customer_id,
      c.customer_code,
      c.name,
      c.email,
      c.phone,
      c.created_at AS customer_created_at,
      c.updated_at AS customer_updated_at,

      d.dob,
      d.gender,
      d.profile_pic,
      d.kyc_status,
      d.aadhaar_no,
      d.pan_card_no,
      d.gstin,
      d.account_no,
      d.ifsc_code,
      d.account_holder_name,
      d.saved_addresses_count,
      d.membership_level,
      d.order_count,
      d.alternate_phone,
      d.created_at AS details_created_at,
      d.updated_at AS details_updated_at
    FROM customers c
    LEFT JOIN customer_details d ON c.customer_code = d.customer_id
    ORDER BY c.created_at DESC
  `;

    const params = [];
    if (limit !== null && offset !== null) {
      query += " LIMIT ? OFFSET ?";
      params.push(limit, offset);
    }

    const [rows] = await db.query(query, params);
    console.log(rows);

    if (rows.length === 0) {
      return { message: "Customer details not available" }; // ✅ custom message
    }
    return rows;
  },


  // Update details
  update: async (id, data) => {
    const fields = Object.keys(data)
      .map((key) => `${key} = ?`)
      .join(", ");
    const values = Object.values(data);
    values.push(id);

    try {
      await db.query(
        `UPDATE customer_details SET ${fields}, updated_at = NOW() WHERE id = ?`,
        values
      );
    } catch (err) {
      throw err;
    }
  },


  updateByCustomerId: async (customer_id, data) => {
    const fields = Object.keys(data)
      .map((key) => `${key} = ?`)
      .join(", ");
    const values = Object.values(data);
    values.push(customer_id); // for WHERE condition

    try {
      await db.query(
        `UPDATE customer_details SET ${fields}, updated_at = NOW() WHERE customer_id = ?`,
        values
      );
    } catch (err) {
      throw err;
    }
  },

  // Delete details
  delete: async (id) => {
    try {
      await db.query("DELETE FROM customer_details WHERE id = ?", [id]);
    } catch (err) {
      throw err;
    }
  },
};

module.exports = CustomerDetails;
