//inventory.model.js
const db = require("../config/db");
(async () => {
    try {
        await db.query(`
            CREATE TABLE IF NOT EXISTS inventory (
            id INT AUTO_INCREMENT PRIMARY KEY,
            product_code VARCHAR(100) NOT NULL,
            transaction_type ENUM('IN', 'OUT') NOT NULL,
            stock_qty_adj INT NOT NULL,
            stock_before INT NOT NULL,
            stock_after INT NOT NULL,
            reference VARCHAR(100),
            notes VARCHAR(255),
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            is_deleted TINYINT(1) DEFAULT 0,
            FOREIGN KEY (product_code) REFERENCES products(product_code)
              ON DELETE CASCADE
              ON UPDATE CASCADE
        );
    `);
        console.log("inventory table ready");
    } catch (err) {
        console.error("Error creating inventory table:", err.message);
    }
})();

const Inventory = {

    // Create new transaction
    create: async (data) => {
        const {
            product_code,
            transaction_type,
            stock_qty_adj,
            stock_before,
            stock_after,
            reference,
            notes,
        } = data;

        try {
            const [result] = await db.query(
                `INSERT INTO inventory 
                (product_code, transaction_type, stock_qty_adj, stock_before, stock_after, reference, notes) 
                VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [product_code, transaction_type, stock_qty_adj, stock_before, stock_after, reference, notes]
            );
            return result.insertId;
        } catch (err) {
            throw err;
        }
    },

    // Get all inventory logs
    getAll: async (limit, offset) => {
        try {
            let query = `
            SELECT 
                p.product_images,
                p.product_name,
                i.id,
                i.product_code,
                i.transaction_type,
                i.stock_qty_adj,
                i.stock_before,
                i.stock_after,
                i.reference,
                i.notes,
                i.created_at,
                p.is_deleted AS product_deleted
            FROM inventory i
            LEFT JOIN products p ON i.product_code = p.product_code
            WHERE i.is_deleted = 0
            ORDER BY i.created_at DESC
        `;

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

    softDelete: async (id) => {
        const [result] = await db.query(
            "UPDATE inventory SET is_deleted = 1 WHERE id = ?",
            [id]
        );
        return result;
    },

    // Get inventory logs by product_code
    getByProductCode: async (product_code) => {
        try {
            const [rows] = await db.query(
                `SELECT * FROM inventory WHERE product_code = ? ORDER BY created_at DESC`,
                [product_code]
            );
            return rows;
        } catch (err) {
            throw err;
        }
    },

    // Get latest stock for product
    getCurrentStock: async (product_code) => {
        try {
            const [rows] = await db.query(
                `SELECT stock_quantity FROM products WHERE product_code = ? LIMIT 1`,
                [product_code]
            );

            if (rows.length === 0) {
                return 0;
            }

            return rows[0].stock_quantity;
        } catch (error) {
            throw error;
        }
    },

    // Update inventory record
    updateInventory: async (code, data) => {
        try {
            const keys = Object.keys(data);
            if (keys.length === 0) return 0; // nothing to update

            const fields = keys.map((key) => `${key} = ?`).join(", ");
            const values = Object.values(data);
            values.push(code); // add id for WHERE clause

            const [result] = await db.query(
                `UPDATE inventory SET ${fields} WHERE product_code = ?`,
                values
            );
            return result.affectedRows;
        } catch (err) {
            throw err;
        }
    },

    // Update inventory record
    update: async (id, data) => {
        const { reference, notes } = data;
        try {
            const [result] = await db.query(
                `UPDATE inventory SET reference = ?, notes = ? WHERE id = ?`,
                [reference, notes, id]
            );
            return result.affectedRows;
        } catch (err) {
            throw err;
        }
    },

    // Delete inventory record
    delete: async (id) => {
        try {
            const [result] = await db.query(`DELETE FROM inventory WHERE id = ?`, [id]);
            return result.affectedRows;
        } catch (err) {
            throw err;
        }
    },
     async getCurrentStock(product_code) {
    const [rows] = await db.query(
      `SELECT stock_quantity FROM products WHERE product_code = ?`,
      [product_code]
    );
    return rows.length ? rows[0].stock_quantity : 0;
  },

  // ✅ Record "OUT" transaction and reduce product quantity
  async recordStockOut({ connection, product_code, quantity, reference, notes }) {
    // Get current stock
    const [rows] = await connection.query(
      `SELECT stock_quantity FROM products WHERE product_code = ? FOR UPDATE`,
      [product_code]
    );
    const currentStock = rows.length ? rows[0].stock_quantity : 0;

    // Compute new stock
    const newStock = currentStock - quantity;
    if (newStock < 0) throw new Error(`Insufficient stock for ${product_code}`);

    // Update product table
    await connection.query(
      `UPDATE products SET stock_quantity = ? WHERE product_code = ?`,
      [newStock, product_code]
    );

    // Insert inventory log
    await connection.query(
      `INSERT INTO inventory 
       (product_code, transaction_type, stock_qty_adj, stock_before, stock_after, reference, notes)
       VALUES (?, 'OUT', ?, ?, ?, ?, ?)`,
      [product_code, quantity, currentStock, newStock, reference, notes]
    );
  },


  async updateProductStock(connection, product_code, newStock) {
  await connection.query(
    `UPDATE products SET stock_quantity = ? WHERE product_code = ?`,
    [newStock, product_code]
  );
},

};

module.exports = Inventory;

