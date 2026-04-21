// /models/product_history.model.js
const db = require("../config/db");

(async () => {
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS product_history (
        id INT AUTO_INCREMENT PRIMARY KEY,
        product_code VARCHAR(50) NOT NULL,
        product_name VARCHAR(150) NOT NULL,
        brand_name VARCHAR(100),
        stock_quantity INT NOT NULL, 
        transaction_type ENUM('IN', 'OUT') NOT NULL,
        stock_qty_adj INT NOT NULL,
        stock_before INT NOT NULL,
        stock_after INT NOT NULL,
        reference VARCHAR(100),
        notes VARCHAR(255),
        action VARCHAR(50) NOT NULL, -- e.g. 'CREATED', 'UPDATED', 'DELETED'
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log("Products history table ready");
  } catch (err) {
    console.error("Error creating products history table:", err.message);
  }
})();


const ProductHistory = {
  // Get all history logs
  getAll: async (limit, offset) => {
    let query = `SELECT * FROM product_history ORDER BY created_at DESC`;
    const params = [];

    if (limit !== null && offset !== null) {
      query += " LIMIT ? OFFSET ?";
      params.push(limit, offset);
    }

    const [rows] = await db.query(query, params);
    return rows;
  },

  //  Get history for a specific product
  getByProductCode: async (product_code) => {
    const [rows] = await db.query(
      `SELECT * FROM product_history WHERE product_code = ? ORDER BY created_at DESC`,
      [product_code]
    );
    return rows;
  },

  //  Create new history record
  create: async (data) => {
    const [result] = await db.query(
      `INSERT INTO product_history
        (product_code, product_name, brand_name, stock_quantity,
         transaction_type, stock_qty_adj, stock_before, stock_after,
         reference, notes, action)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.product_code,
        data.product_name,
        data.brand_name || null,
        data.stock_quantity ?? 0,
        data.transaction_type,
        data.stock_qty_adj ?? 0,
        data.stock_before ?? 0,
        data.stock_after ?? 0,
        data.reference || null,
        data.notes || null,
        data.action, // 'CREATED', 'UPDATED', 'DELETED', 'STOCK_IN', 'STOCK_OUT'
      ]
    );
    return result;
  },
  //creating history for sales agent demo products 
   createHistory: async (connection, data) => {
    const [result] = await connection.query(
      `INSERT INTO product_history
        (product_code, product_name, brand_name, stock_quantity,
         transaction_type, stock_qty_adj, stock_before, stock_after,
         reference, notes, action)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.product_code,
        data.product_name,
        data.brand_name || null,
        data.stock_quantity ?? 0,
        data.transaction_type,
        data.stock_qty_adj ?? 0,
        data.stock_before ?? 0,
        data.stock_after ?? 0,
        data.reference || null,
        data.notes || null,
        data.action,
      ]
    );
    return result;
  },
  //  Update history record by reference (transaction_id) and product_code
updateByReference: async (product_code, reference, data) => {
  const fields = Object.keys(data)
    .map((key) => `${key} = ?`)
    .join(", ");
  const values = Object.values(data);
  values.push(product_code, reference);

  const [result] = await db.query(
    `UPDATE product_history SET ${fields} WHERE product_code = ? AND reference = ?`,
    values
  );
  return result;
},

//  adjustProductStock: async (connection, { product, product_code, product_name, brand_name, quantity, transaction_type, reference, notes, action }) => {
//     if (!product && product_code) {
//       const [fetched] = await db.query(`SELECT * FROM products WHERE product_code = ?`, [product_code]);
//       product = fetched[0];
//     }

//     if (!product) throw new Error(`Product not found for code: ${product_code}`);

//     const before = Number(product.stock_quantity);
//     const delta = Number(quantity);

//     // Compute new stock
//     const after =
//       transaction_type === "OUT"
//         ? before - delta
//         : before + delta;

//     if (after < 0) {
//       throw new Error(`Insufficient stock for ${product_code}. Available: ${before}, trying to deduct: ${delta}`);
//     }

//     // ✅ Update main product table
//     await connection.query(
//       `UPDATE products SET stock_quantity = ? WHERE product_code = ?`,
//       [after, product_code]
//     );
//  await ProductHistory.createHistory(connection, {
//       product_code,
//       product_name,
//       brand_name: brand_name || product.brand_name,
//       stock_quantity: after,
//       transaction_type,
//       stock_qty_adj: delta,
//       stock_before: before,
//       stock_after: after,
//       reference,
//       notes: notes || (transaction_type === "OUT" ? "Stock deducted" : "Stock added"),
//       action: action || "AUTO",
//     });

//     return { before, after };
//   },

};

module.exports = ProductHistory;
