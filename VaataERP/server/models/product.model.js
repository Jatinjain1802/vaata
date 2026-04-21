// /models/product.model.js
const db = require("../config/db");

(async () => {
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS products (
        id INT AUTO_INCREMENT PRIMARY KEY,
        product_code VARCHAR(50) NOT NULL UNIQUE,
        product_name VARCHAR(150) NOT NULL,
        product_images VARCHAR(500),
        brand_name VARCHAR(100),
        stock_quantity INT NOT NULL DEFAULT 0,
        category_id VARCHAR(50) NULL,
        description TEXT,
        original_price DECIMAL(10,2) NOT NULL DEFAULT 0.00,
        discount_percentage INT DEFAULT 0,
        selling_price DECIMAL(10,2) NOT NULL DEFAULT 0.00,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
        is_deleted TINYINT(1) DEFAULT 0,
        is_active TINYINT(1) DEFAULT 1,
        CONSTRAINT fk_products_category
          FOREIGN KEY (category_id) REFERENCES category(category_id)
          ON DELETE SET NULL ON UPDATE CASCADE
      )
    `);
    console.log("Products table ready");
  } catch (err) {
    console.error("Error creating products table:", err.message);
  }
})();

const Product = {
  getAll: async (limit, offset) => {
    // let query = `SELECT p.*, c.name AS category_name
    //  FROM products p
    //  LEFT JOIN category c ON c.id = p.category_id
    //  ORDER BY p.created_at DESC`;
    let query = `SELECT p.*, c.name AS category_name
   FROM products p
   LEFT JOIN category c ON c.category_id = p.category_id
   WHERE p.is_deleted = 0
   ORDER BY p.created_at DESC`;

    const params = [];

    if (limit !== null && offset !== null) {
      query += " LIMIT ? OFFSET ?";
      params.push(limit, offset);
    }

    const [rows] = await db.query(query, params);
    return rows;
  },

  getDemo: async () => {
    let query = `SELECT p.*, c.name AS category_name
   FROM products p
   LEFT JOIN category c ON c.category_id = p.category_id
   WHERE p.is_deleted = 0 AND LOWER(c.name) LIKE '%demo%'
   ORDER BY p.created_at DESC`;

    const [rows] = await db.query(query);
    return rows;
  },

  getAllExcludingDemo: async () => {
    let query = `SELECT p.*, c.name AS category_name
   FROM products p
   LEFT JOIN category c ON c.category_id = p.category_id
   WHERE p.is_deleted = 0 AND (c.name IS NULL OR LOWER(c.name) NOT LIKE '%demo%')
   ORDER BY p.created_at DESC`;

    const [rows] = await db.query(query);
    return rows;
  },

  softDelete: async (id) => {
    const [result] = await db.query(
      "UPDATE products SET is_deleted = 1 WHERE id = ?",
      [id]
    );
    return result;
  },

  getById: async (id) => {
    const [rows] = await db.query(
      `SELECT p.*, c.name AS category_name
       FROM products p
       LEFT JOIN category c ON c.category_id = p.category_id
       WHERE p.id = ?`,
      [id]
    );
    return rows[0];
  },

  getByCode: async (code) => {
    const [rows] = await db.query(
      "SELECT * FROM products WHERE product_code = ?",
      [code]
    );
    return rows;
  },

  getByName: async (name) => {
    const [rows] = await db.query(
      "SELECT * FROM products WHERE product_name = ? AND is_deleted = 0",
      [name]
    );
    return rows;
  },

  create: async (data) => {
    const [result] = await db.query(
      `INSERT INTO products
        (product_code, product_name, product_images, brand_name, stock_quantity, category_id, description, original_price, discount_percentage, selling_price)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.product_code,
        data.product_name,
        data.product_images || null,
        data.brand_name || null,
        data.stock_quantity ?? 0,
        data.category_id || null,
        data.description || null,
        data.original_price ?? 0.0,
        data.discount_percentage ?? 0,
        data.selling_price ?? 0.0,
      ]
    );
    return result;
  },

  updateById: async (id, data) => {
    const fields = Object.keys(data)
      .map((key) => `${key} = ?`)
      .join(", ");
    const values = Object.values(data);
    values.push(id); // WHERE condition

    try {
      await db.query(
        `UPDATE products SET ${fields}, updated_at = NOW() WHERE id = ?`,
        values
      );
    } catch (err) {
      throw err;
    }
  },

  updateByCode: async (product_code, data) => {
    const fields = Object.keys(data)
      .map((key) => `${key} = ?`)
      .join(", ");
    const values = Object.values(data);
    values.push(product_code); // WHERE condition

    try {
      const [result] = await db.query(
        `UPDATE products SET ${fields}, updated_at = NOW() WHERE product_code = ? AND is_active = 1`,
        values
      );
      return result; // return karo result
    } catch (err) {
      throw err;
    }
  },

  delete: async (id) => {
    try {
      const [result] = await db.query("DELETE FROM products   WHERE id = ?", [id]);
      return result;
    } catch (error) {
      console.error("Error deleting product:", error);
      throw error; // rethrow so caller knows it failed
    }
  },

  deleteByCode: async (code) => {
    const [result] = await db.query("DELETE FROM products WHERE product_code = ?", [code]);
    return result;
  },

  recalcSellingPrice: async (id) => {
    await db.query(
      `UPDATE products 
     SET selling_price = original_price - (original_price * discount_percentage / 100) 
     WHERE id = ? AND is_active = 1`,
      [id]
    );
  },

  addStock: async (code, quantityChange) => {
    const [result] = await db.query(
      `UPDATE products SET stock_quantity = stock_quantity + ? WHERE product_code = ? AND is_active = 1`,
      [quantityChange, code]
    );
    return result;
  },

  toggleStatus: async (id, status) => {
    const [result] = await db.query(
      "UPDATE products SET is_active = ?, updated_at = NOW() WHERE id = ?",
      [status, id]
    );
    return result;
  },
  updateStock: async (product_code, newStock, connection = db) => {
    const [result] = await connection.query(
      "UPDATE products SET stock_quantity = ? WHERE product_code = ?",
      [newStock, product_code]
    );
    return result.affectedRows;
  },

};

module.exports = Product;
