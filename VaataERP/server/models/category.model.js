//models/category.model.js
const db = require("../config/db");

(async () => {
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS category (
        id INT AUTO_INCREMENT PRIMARY KEY,
        category_id VARCHAR(50) NOT NULL UNIQUE,
        name VARCHAR(50) NOT NULL UNIQUE,
        is_active TINYINT(1) DEFAULT 1,
        is_deleted TINYINT(1) DEFAULT 0,
        product_count INT DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NULL DEFAULT NULL
      )
    `);

    // Migration: Check if is_active exists, if not add it
    const [columns] = await db.query("SHOW COLUMNS FROM category LIKE 'is_active'");
    if (columns.length === 0) {
      await db.query("ALTER TABLE category ADD COLUMN is_active TINYINT(1) DEFAULT 1 AFTER name");
      console.log("Added 'is_active' column to category table");
    }

    console.log("Category table ready");
  } catch (err) {
    console.error("Error creating Category table:", err.message);
  }
})();

const Category = {
  getAll: async (limit, offset) => {
    let query = "SELECT * FROM category WHERE is_deleted = 0";

    let params = [];
    if (limit !== null && offset !== null) {
      query += ` LIMIT ? OFFSET ?`;
      params.push(limit);
      params.push(offset);
    }
    const [rows] = await db.query(query, params);
    return rows;
  },

  getById: async (id) => {
    const [rows] = await db.query("SELECT * FROM category WHERE id = ? AND is_deleted = 0", [id]);
    return rows;
  },

  getByName: async (name) => {
    const [rows] = await db.query("SELECT * FROM category WHERE name = ? AND is_deleted = 0", [name]);
    return rows;
  },

  create: async (data) => {
    const [result] = await db.query("INSERT INTO category (name, is_active) VALUES (?, ?)", [
      data.name,
      data.is_active !== undefined ? data.is_active : 1
    ]);

    // Generate category_id based on insertId
    const newId = result.insertId;
    const categoryId = `CAT${String(newId).padStart(3, '0')}`;

    await db.query("UPDATE category SET category_id = ? WHERE id = ?", [categoryId, newId]);

    return { insertId: newId, category_id: categoryId };
  },

  update: async (id, data) => {
    const fields = [];
    const values = [];

    if (data.name !== undefined) {
      fields.push("name = ?");
      values.push(data.name);
    }
    if (data.is_active !== undefined) {
      fields.push("is_active = ?");
      values.push(data.is_active);
    }

    if (fields.length === 0) return { affectedRows: 0 };

    fields.push("updated_at = NOW()");

    const sql = `UPDATE category SET ${fields.join(", ")} WHERE id = ? AND is_deleted = 0`;
    values.push(id);

    const [result] = await db.query(sql, values);
    return result;
  },

  delete: async (id) => {
    const [result] = await db.query(
      "UPDATE category SET is_deleted = 1, deleted_at = NOW() WHERE id = ? AND is_deleted = 0",
      [id]
    );
    return result;
  },

  // ---- NEW HELPERS: keep product_count in sync ----
  adjustCount: async (categoryId, delta) => {
    if (!categoryId || typeof delta !== "number" || delta === 0) return { affectedRows: 0 };
    const [result] = await db.query(
      `
      UPDATE category
      SET product_count = GREATEST(product_count + ?, 0),
          updated_at = NOW()
      WHERE id = ? AND is_deleted = 0
      `,
      [delta, categoryId]
    );
    return result;
  },

  recalcFromProducts: async (categoryId) => {
    if (!categoryId) return { affectedRows: 0 };
    const [[{ cnt }]] = await db.query(
      "SELECT COUNT(*) AS cnt FROM products WHERE category_id = ?",
      [categoryId]
    );
    const [result] = await db.query(
      "UPDATE category SET product_count = ?, updated_at = NOW() WHERE id = ? AND is_deleted = 0",
      [cnt, categoryId]
    );
    return result;
  },
};

module.exports = Category;
