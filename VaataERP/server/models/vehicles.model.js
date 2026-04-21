//models/vehicles.model.js
const db = require("../config/db");

(async () => {
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS vehicles (
        id INT AUTO_INCREMENT PRIMARY KEY,
        vehicle_number VARCHAR(50) NOT NULL UNIQUE,
        vehicle_type ENUM('Car','Bike','Scooty','Van','Truck','Other') NOT NULL,
        brand VARCHAR(100) DEFAULT NULL,
        model VARCHAR(100) DEFAULT NULL,
        year YEAR DEFAULT NULL,
        insurance_expiry DATE DEFAULT NULL,
        status ENUM('active','inactive','under_maintenance') DEFAULT 'active',
        is_deleted TINYINT(1) DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    console.log("Vehicles table ready");
  } catch (err) {
    console.error("Error creating vehicles table:", err.message);
  }
})();

const Vehicle = {
 // Get all vehicles
getAll: async () => {
  const [rows] = await db.query("SELECT * FROM vehicles WHERE is_deleted = 0");
  return rows;
},

// Get vehicle by id
getById: async (id) => {
  const [rows] = await db.query(
    "SELECT * FROM vehicles WHERE id = ? AND is_deleted = 0",
    [id]
  );
  return rows[0];
},

 // Get vehicle by number
getByNumber: async (vehicle_number) => {
  const [rows] = await db.query(
    "SELECT * FROM vehicles WHERE vehicle_number = ? AND is_deleted = 0",
    [vehicle_number]
  );
  return rows[0];
},

  // Create new vehicle
  create: async (data) => {
    const [result] = await db.query(
      `INSERT INTO vehicles 
        (vehicle_number, vehicle_type, brand, model, year, insurance_expiry, status) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        data.vehicle_number,
        data.vehicle_type,
        data.brand || null,
        data.model || null,
        data.year || null,
        data.insurance_expiry || null,
        data.status || "active",
      ]
    );
    return result;
  },

  // Update vehicle by id
  update: async (id, data) => {
    // Allowed columns
    const fields = [
      "vehicle_number",
      "vehicle_type",
      "brand",
      "model",
      "year",
      "insurance_expiry",
      "status",
    ];

    // Build dynamic SET clause
    const setClauses = [];
    const values = [];

    fields.forEach((field) => {
      if (data[field] !== undefined) {
        setClauses.push(`${field} = ?`);
        values.push(data[field]);
      }
    });

    // Always update updated_at
    setClauses.push("updated_at = NOW()");

    const sql = `UPDATE vehicles SET ${setClauses.join(", ")} WHERE id = ?`;
    values.push(id);

    const [result] = await db.query(sql, values);
    return result;
  },

 // Soft Delete
delete: async (id) => {
  const [result] = await db.query(
    "UPDATE vehicles SET is_deleted = 1, updated_at = NOW() WHERE id = ?",
    [id]
  );
  return result;
},

// Search vehicles
search: async (keyword) => {
  const likeKeyword = `%${keyword}%`;
  const [rows] = await db.query(
    `SELECT * FROM vehicles 
     WHERE is_deleted = 0 
       AND (vehicle_number LIKE ? 
        OR vehicle_type LIKE ? 
        OR brand LIKE ? 
        OR model LIKE ? 
        OR year LIKE ? 
        OR status LIKE ?)`,
    [likeKeyword, likeKeyword, likeKeyword, likeKeyword, likeKeyword, likeKeyword]
  );
  return rows;
},

// Filter
filter: async (filters) => {
  let sql = "SELECT * FROM vehicles WHERE is_deleted = 0";
  const values = [];

  if (filters.vehicle_type) {
    sql += " AND vehicle_type = ?";
    values.push(filters.vehicle_type);
  }

  if (filters.status) {
    sql += " AND status = ?";
    values.push(filters.status);
  }

  const [rows] = await db.query(sql, values);
  return rows;
},

// Restore deleted vehicle (update with new fields)
restore: async (id, data) => {
  const [result] = await db.query(
    `UPDATE vehicles 
     SET vehicle_number = ?, 
         vehicle_type = ?, 
         brand = ?, 
         model = ?, 
         year = ?, 
         insurance_expiry = ?, 
         status = ?, 
         is_deleted = 0,
         updated_at = NOW()
     WHERE id = ?`,
    [
      data.vehicle_number,
      data.vehicle_type,
      data.brand || null,
      data.model || null,
      data.year || null,
      data.insurance_expiry || null,
      data.status || "active",
      id,
    ]
  );
  return result;
},


};

module.exports = Vehicle;
