// /models/offer.model.js
const db = require("../config/db");

(async () => {
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS offers (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(150) NOT NULL,
        description TEXT,        
        offer_type ENUM('product', 'category', 'territory', 'referral') NOT NULL,
        discount_type ENUM('percentage', 'fixed') DEFAULT NULL,
        discount_value DECIMAL(10,2) DEFAULT NULL,
        start_date DATE,
        end_date DATE,
        is_deleted INT default 0,
        status ENUM('Active', 'Inactive') DEFAULT 'Active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    // Relation: Offer ↔ Products
    await db.query(`
      CREATE TABLE IF NOT EXISTS offer_products (
        id INT AUTO_INCREMENT PRIMARY KEY,
        offer_id INT NOT NULL,
        product_id INT NOT NULL,
        CONSTRAINT fk_offer_products_offer FOREIGN KEY(offer_id) REFERENCES offers(id) ON DELETE CASCADE,
        CONSTRAINT fk_offer_products_product FOREIGN KEY(product_id) REFERENCES products(id) ON DELETE CASCADE
      )
    `);

    // Relation: Offer ↔ Categories
    await db.query(`
      CREATE TABLE IF NOT EXISTS offer_categories (
        id INT AUTO_INCREMENT PRIMARY KEY,
        offer_id INT NOT NULL,
        category_id INT NOT NULL,
        CONSTRAINT fk_offer_categories_offer FOREIGN KEY(offer_id) REFERENCES offers(id) ON DELETE CASCADE,
        CONSTRAINT fk_offer_categories_category FOREIGN KEY(category_id) REFERENCES category(id) ON DELETE CASCADE
      )
    `);

    // Relation: Offer ↔ Territories
    await db.query(`
      CREATE TABLE IF NOT EXISTS offer_territories (
        id INT AUTO_INCREMENT PRIMARY KEY,
        offer_id INT NOT NULL,
        territory VARCHAR(100) NOT NULL,
        CONSTRAINT fk_offer_territories_offer FOREIGN KEY(offer_id) REFERENCES offers(id) ON DELETE CASCADE
      )
    `);

    // Relation: Offer ↔ Referrals
    await db.query(`
      CREATE TABLE IF NOT EXISTS offer_referrals (
        id INT AUTO_INCREMENT PRIMARY KEY,
        offer_id INT NOT NULL,
        referral_condition VARCHAR(100) NOT NULL, -- e.g., first_order, 10th_order
        CONSTRAINT fk_offer_referrals_offer FOREIGN KEY(offer_id) REFERENCES offers(id) ON DELETE CASCADE
      )
    `);

    console.log("Offers + Relations tables ready");
  } catch (err) {
    console.error("Error creating offers tables:", err.message);
  }
})();


const Offer = {
  getAll: async (limit, offset) => {
    let query = `SELECT * FROM offers WHERE is_deleted = 0 ORDER BY created_at DESC`;
    const params = [];
    if (limit !== null && offset !== null) {
      query += " LIMIT ? OFFSET ?";
      params.push(limit, offset);
    }
    const [rows] = await db.query(query, params);
    return rows;
  },

  getById: async (id) => {
    const [rows] = await db.query("SELECT * FROM offers WHERE id = ? AND is_deleted = 0", [id]);
    return rows[0];
  },

  create: async (data) => {
    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();

      const [result] = await conn.query(
        `INSERT INTO offers 
          (title, description, offer_type, discount_type, discount_value, start_date, end_date, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          data.title,
          data.description || null,
          data.offer_type,
          data.discount_type || null,
          data.discount_value || null,
          data.start_date || null,
          data.end_date || null,
          data.status || "Active",
        ]
      );

      const offerId = result.insertId;

      // Insert into respective relation table
      switch (data.offer_type) {
        case "product":
          if (Array.isArray(data.product_ids)) {
            for (const productId of data.product_ids) {
              await conn.query(
                `INSERT INTO offer_products (offer_id, product_id) VALUES (?, ?)`,
                [offerId, productId]
              );
            }
          }
          break;

        case "category":
          if (Array.isArray(data.category_ids)) {
            for (const categoryId of data.category_ids) {
              await conn.query(
                `INSERT INTO offer_categories (offer_id, category_id) VALUES (?, ?)`,
                [offerId, categoryId]
              );
            }
          }
          break;

        case "territory":
          if (Array.isArray(data.territories)) {
            for (const territory of data.territories) {
              await conn.query(
                `INSERT INTO offer_territories (offer_id, territory) VALUES (?, ?)`,
                [offerId, territory]
              );
            }
          }
          break;

        case "referral":
          if (Array.isArray(data.referral_conditions)) {
            for (const condition of data.referral_conditions) {
              await conn.query(
                `INSERT INTO offer_referrals (offer_id, referral_condition) VALUES (?, ?)`,
                [offerId, condition]
              );
            }
          }
          break;
        default:
          throw new Error("Invalid offer_type");
      }

      await conn.commit();
      return offerId;
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },

  updateById: async (id, data) => {
    try {

      // Extract relational data and remove them from main data
      const {
        product_ids = [],
        category_ids = [],
        territories = [],
        referral_conditions = [],
        territory,
        referral_condition,
        ...offerData
      } = data;

      // Build dynamic SQL for offers table update
      console.log(offerData.discount_type);
      const fields = Object.keys(offerData)
        .map((key) => `${key} = ?`)
        .join(", ");
      const values = Object.values(offerData);
      values.push(id);

      await db.query(
        `UPDATE offers SET ${fields}, updated_at = NOW() WHERE id = ?`,
        values
      );

      // Clear existing related records
      await db.query(`DELETE FROM offer_products WHERE offer_id = ?`, [id]);
      await db.query(`DELETE FROM offer_categories WHERE offer_id = ?`, [id]);
      await db.query(`DELETE FROM offer_territories WHERE offer_id = ?`, [id]);
      await db.query(`DELETE FROM offer_referrals WHERE offer_id = ?`, [id]);

      // Insert into relevant relation table
      switch (data.offer_type) {
        case "product":
          if (Array.isArray(product_ids) && product_ids.length > 0) {
            for (const productId of product_ids) {
              await db.query(
                `INSERT INTO offer_products (offer_id, product_id) VALUES (?, ?)`,
                [id, productId]
              );
            }
          }
          break;

        case "category":
          if (Array.isArray(category_ids) && category_ids.length > 0) {
            for (const categoryId of category_ids) {
              await db.query(
                `INSERT INTO offer_categories (offer_id, category_id) VALUES (?, ?)`,
                [id, categoryId]
              );
            }
          }
          break;

        case "territory":
          if (territory) {
            await db.query(
              `INSERT INTO offer_territories (offer_id, territory) VALUES (?, ?)`,
              [id, territory]
            );
          }
          if (Array.isArray(territories) && territories.length > 0) {
            for (const terr of territories) {
              await db.query(
                `INSERT INTO offer_territories (offer_id, territory) VALUES (?, ?)`,
                [id, terr]
              );
            }
          }
          break;

        case "referral":
          if (referral_condition) {
            await db.query(
              `INSERT INTO offer_referrals (offer_id, referral_condition) VALUES (?, ?)`,
              [id, referral_condition]
            );
          }
          if (Array.isArray(referral_conditions) && referral_conditions.length > 0) {
            for (const condition of referral_conditions) {
              await db.query(
                `INSERT INTO offer_referrals (offer_id, referral_condition) VALUES (?, ?)`,
                [id, condition]
              );
            }
          }
          break;
      }
      return true;
    } catch (err) {
      throw err;
    }
  },

  updateStatus: async (id, status) => {
    try {
      await db.query(
        "UPDATE offers SET status = ?, updated_at = NOW() WHERE id = ?",
        [status, id]
      );
      return { success: true, message: "Offer status updated." };
    } catch (err) {
      console.error(err);
      return { success: false, message: "Error updating status." };
    } 
  },


  // Permanent Delete offers (relations auto-deleted by CASCADE)
  hard_delete: async (id) => {
    const [result] = await db.query("DELETE FROM offers WHERE id = ?", [id]);
    return result;
  },
  // Soft Delete coupon
  delete: async (id) => {
    const [result] = await db.query("UPDATE offers SET is_deleted = 1, updated_at = NOW() WHERE id = ?", [id]);
    return result;
  },
  // Restore a soft-deleted coupon
  restore: async (id) => {
    const [result] = await db.query(
      "UPDATE offers SET is_deleted = 0, updated_at = NOW() WHERE id = ?",
      [id]
    );
    return result;
  },
};


module.exports = Offer;
