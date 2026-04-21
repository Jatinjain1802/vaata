const db = require("../config/db");

// --------------------------------------------------------------
// AUTO CREATE TABLES (INCLUDING FIXED status COLUMN)
// --------------------------------------------------------------
(async () => {
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS coupons (
        id INT AUTO_INCREMENT PRIMARY KEY,
        code VARCHAR(50) NOT NULL UNIQUE,
        description VARCHAR(255),
        discount_type ENUM('FLAT', 'PERCENTAGE') NOT NULL,
        discount_value DECIMAL(10,2) NOT NULL,
        usage_limit INT DEFAULT NULL,
        per_user_limit INT DEFAULT 1,
        min_order_value DECIMAL(10,2) DEFAULT 0.00,
        territory VARCHAR(100) NULL,
        is_active BOOLEAN DEFAULT TRUE,
        is_never_expire TINYINT(1) DEFAULT 0,
        status ENUM('ACTIVE','INACTIVE') DEFAULT 'ACTIVE',   -- FIX ADDED HERE
        start_date TIMESTAMP NULL,
        end_date TIMESTAMP NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS coupon_products(
        id INT AUTO_INCREMENT PRIMARY KEY,
        coupon_id INT NOT NULL,
        product_id INT NOT NULL,
        CONSTRAINT fk_coupon_products_coupon FOREIGN KEY(coupon_id) REFERENCES coupons(id) ON DELETE CASCADE,
        CONSTRAINT fk_coupon_products_product FOREIGN KEY(product_id) REFERENCES products(id) ON DELETE CASCADE
      );
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS coupon_categories(
        id INT AUTO_INCREMENT PRIMARY KEY,
        coupon_id INT NOT NULL,
        category_id INT NOT NULL,
        CONSTRAINT fk_coupon_categories_coupon FOREIGN KEY(coupon_id) REFERENCES coupons(id) ON DELETE CASCADE,
        CONSTRAINT fk_coupon_categories_category FOREIGN KEY(category_id) REFERENCES category(id) ON DELETE CASCADE
      );
    `);

    console.log("Coupons + Relations tables ready");
  } catch (err) {
    console.error("Error creating coupons table:", err.message);
  }
})();

// --------------------------------------------------------------
// MODEL FUNCTIONS
// --------------------------------------------------------------
const Coupon = {

  // Get all coupons
  getAll: async (limit, offset) => {
    let query = `SELECT * FROM coupons`;
    const params = [];

    if (limit !== null && offset !== null && limit > 0 && offset >= 0) {
      query += " LIMIT ? OFFSET ?";
      params.push(limit, offset);
    }

    const [rows] = await db.query(query, params);

    // Attach product_ids + category_ids
    for (let coupon of rows) {
      const [products] = await db.query(
        "SELECT product_id FROM coupon_products WHERE coupon_id = ?",
        [coupon.id]
      );
      const [categories] = await db.query(
        "SELECT category_id FROM coupon_categories WHERE coupon_id = ?",
        [coupon.id]
      );

      coupon.product_ids = products.map((p) => p.product_id);
      coupon.category_ids = categories.map((c) => c.category_id);
    }

    return rows;
  },



  // Get coupon by code
  getByCode: async (code) => {
    const [rows] = await db.query(
      `SELECT * FROM coupons WHERE code = ?`,
      [code]
    );

    if (!rows[0]) return null;
    const coupon = rows[0];

    const [products] = await db.query(
      "SELECT product_id FROM coupon_products WHERE coupon_id = ?",
      [coupon.id]
    );
    const [categories] = await db.query(
      "SELECT category_id FROM coupon_categories WHERE coupon_id = ?",
      [coupon.id]
    );

    coupon.product_ids = products.map((p) => p.product_id);
    coupon.category_ids = categories.map((c) => c.category_id);

    return coupon;
  },



  // Get coupon by ID
  getById: async (id) => {
    const [rows] = await db.query("SELECT * FROM coupons WHERE id = ?", [id]);
    return rows[0];
  },

  // Create coupon
  create: async (data) => {
    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();

      // const [result] = await conn.query(
      //   `INSERT INTO coupons 
      //     (code, description, discount_type, discount_value, max_discount, usage_limit, per_user_limit,
      //      min_order_value, territory, is_active, status, start_date, end_date)
      //    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      //   [
      //     data.code,
      //     data.description || null,
      //     data.discount_type,
      //     data.discount_value,

      //     data.usage_limit || null,
      //     data.per_user_limit || 1,
      //     data.min_order_value || 0,
      //     data.territory || null,
      //     data.is_active ?? true,
      //     data.status || "ACTIVE",
      //     data.start_date || null,
      //     data.end_date || null,
      //   ]
      // );

      const [result] = await conn.query(
        `INSERT INTO coupons 
      (code, description, discount_type, discount_value,  usage_limit, per_user_limit,
       min_order_value, territory, status, is_never_expire, start_date, end_date)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          data.code,
          data.description || null,
          data.discount_type,
          data.discount_value,
          data.usage_limit || null,
          data.per_user_limit || 1,
          data.min_order_value || 0,
          data.territory || null,
          data.status || "ACTIVE",
          data.is_never_expire ? 1 : 0,
          data.is_never_expire ? null : data.start_date || null,
          data.is_never_expire ? null : data.end_date || null,
        ]
      );


      const couponId = result.insertId;

      // Insert products
      if (data.product_ids?.length) {
        for (let pid of data.product_ids) {
          await conn.query(
            `INSERT INTO coupon_products (coupon_id, product_id) VALUES (?, ?)`,
            [couponId, pid]
          );
        }
      }

      // Insert categories
      if (data.category_ids?.length) {
        for (let cid of data.category_ids) {
          await conn.query(
            `INSERT INTO coupon_categories (coupon_id, category_id) VALUES (?, ?)`,
            [couponId, cid]
          );
        }
      }

      await conn.commit();
      return { id: couponId };
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },

  // Update coupon
  updateById: async (id, data) => {
    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();

      const updateFields = { ...data };
      delete updateFields.product_ids;
      delete updateFields.category_ids;

      // Update main coupon fields
      if (Object.keys(updateFields).length) {
        const fields = Object.keys(updateFields)
          .map((key) => `${key} = ?`)
          .join(", ");

        const values = Object.values(updateFields);
        values.push(id);

        await conn.query(
          `UPDATE coupons SET ${fields}, updated_at = NOW() WHERE id = ?`,
          values
        );
      }

      // Update products
      if (data.product_ids) {
        await conn.query(`DELETE FROM coupon_products WHERE coupon_id = ?`, [id]);
        for (let pid of data.product_ids) {
          await conn.query(
            `INSERT INTO coupon_products (coupon_id, product_id) VALUES (?, ?)`,
            [id, pid]
          );
        }
      }

      // Update categories
      if (data.category_ids) {
        await conn.query(`DELETE FROM coupon_categories WHERE coupon_id = ?`, [id]);
        for (let cid of data.category_ids) {
          await conn.query(
            `INSERT INTO coupon_categories (coupon_id, category_id) VALUES (?, ?)`,
            [id, cid]
          );
        }
      }

      await conn.commit();
      return { id };
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },

  // Delete coupon
  delete: async (id) => {
    const [result] = await db.query("DELETE FROM coupons WHERE id = ?", [id]);
    return result;
  },

  // --------------------------------------------------------------
  // FIXED: Change coupon status (ACTIVE / INACTIVE)
  // --------------------------------------------------------------
  changeStatus: async (id, status) => {
    const [result] = await db.query(
      `UPDATE coupons SET status = ?, updated_at = NOW() WHERE id = ?`,
      [status, id]
    );
    return result.affectedRows;
  },
};

module.exports = Coupon;
