const db = require("../config/db");

(async () => {
  try {
    // Initial Table Creation
    await db.query(`
      CREATE TABLE IF NOT EXISTS shop_visits (
        id INT AUTO_INCREMENT PRIMARY KEY,
        employee_id VARCHAR(100) NOT NULL,
        shop_id INT NOT NULL,
        check_in_time DATETIME NOT NULL,
        check_out_time DATETIME DEFAULT NULL,
        emp_selfie_pic VARCHAR(255) DEFAULT NULL,
        check_out_pic VARCHAR(255) DEFAULT NULL,
        latitude VARCHAR(50) DEFAULT NULL,
        longitude VARCHAR(50) DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
        CONSTRAINT fk_shopvisit_employee 
          FOREIGN KEY (employee_id) REFERENCES employees(id)
          ON DELETE CASCADE
          ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
    `);

    // Migration for existing tables without check_out_pic
    try {
      await db.query(`
        ALTER TABLE shop_visits 
        ADD COLUMN check_out_pic VARCHAR(255) DEFAULT NULL AFTER emp_selfie_pic;
      `);
      console.log("Added check_out_pic column to shop_visits");
    } catch (e) {
      // Ignore if column exists
    }

    console.log("shop_visits table ready");
  } catch (err) {
    console.error("Error creating shop_visits table:", err.message);
  }
})();

const ShopVisit = {
  // Create new visit (Check-in) matches Frontend handleCheckIn
  create: async (data) => {
    try {
      // Data matches the fields sent by frontend FormData
      const { employee_id, shop_id, check_in_time, emp_selfie_pic, latitude, longitude } = data;

      const sql = `
        INSERT INTO shop_visits 
        (employee_id, shop_id, check_in_time, emp_selfie_pic, latitude, longitude)
        VALUES (?, ?, ?, ?, ?, ?)
      `;

      const [result] = await db.query(sql, [
        employee_id,
        shop_id,
        check_in_time,
        emp_selfie_pic,
        latitude,
        longitude
      ]);

      return result.insertId;
    } catch (err) {
      throw err;
    }
  },

  // Update visit (Check-out) matches Frontend handleCheckOut
  checkOut: async (id, data) => {
    try {
      const { check_out_time, check_out_pic } = data;

      // Dynamic query construction to handle optional image
      let sql = "UPDATE shop_visits SET check_out_time = ?";
      const params = [check_out_time];

      if (check_out_pic) {
        sql += ", check_out_pic = ?";
        params.push(check_out_pic);
      }

      sql += " WHERE id = ?";
      params.push(id);

      const [result] = await db.query(sql, params);
      return result;
    } catch (err) {
      throw err;
    }
  },

  // Get all visits
  getAll: async () => {
    try {
      const [rows] = await db.query(`
        SELECT 
          sv.id AS visit_id,
          sv.employee_id,
          e.name AS employee_name,
          sv.shop_id,
          s.shop_name,
          s.shop_address,
          sv.check_in_time,
          sv.check_out_time,
          sv.emp_selfie_pic,
          sv.check_out_pic,
          sv.latitude,
          sv.longitude,
          sv.created_at
        FROM shop_visits sv
        LEFT JOIN employees e ON sv.employee_id = e.id
        LEFT JOIN shops s ON sv.shop_id = s.id
        ORDER BY sv.created_at DESC
      `);
      return rows;
    } catch (err) {
      throw err;
    }
  },

  // Get visits by employee
  getByEmployeeId: async (employee_id) => {
    try {
      const [rows] = await db.query(`
        SELECT 
          sv.id AS visit_id,
          sv.employee_id,
          e.name AS employee_name,
          sv.shop_id,
          s.shop_name,
          s.shop_address,
          sv.check_in_time,
          sv.check_out_time,
          sv.emp_selfie_pic,
          sv.check_out_pic,
          sv.latitude,
          sv.longitude,
          sv.created_at
        FROM shop_visits sv
        LEFT JOIN employees e ON sv.employee_id = e.id
        LEFT JOIN shops s ON sv.shop_id = s.id
        WHERE sv.employee_id = ?
        ORDER BY sv.created_at DESC
      `, [employee_id]);
      return rows;
    } catch (err) {
      throw err;
    }
  },

  // Get specific visit by ID
  getById: async (id) => {
    try {
      const [rows] = await db.query(`
        SELECT 
          sv.*,
          e.name AS employee_name,
          s.shop_name
        FROM shop_visits sv
        LEFT JOIN employees e ON sv.employee_id = e.id
        LEFT JOIN shops s ON sv.shop_id = s.id
        WHERE sv.id = ?
      `, [id]);
      return rows[0];
    } catch (err) {
      throw err;
    }
  },

  // Delete visit
  deleteById: async (id) => {
    try {
      const [result] = await db.query('DELETE FROM shop_visits WHERE id = ?', [id]);
      return result;
    } catch (err) {
      throw err;
    }
  }
};

module.exports = ShopVisit;
