const db = require("../config/db");

(async () => {
    try {
        await db.query(`
            CREATE TABLE IF NOT EXISTS marketing_collaterals ( 
              id INT AUTO_INCREMENT PRIMARY KEY,
              collateral_id VARCHAR(50) NOT NULL UNIQUE,
              img VARCHAR(255) NULL,
              collateral_name VARCHAR(150) NOT NULL,
              type VARCHAR(50) NOT NULL,
              description TEXT NULL,
              quantity INT DEFAULT 0,
              created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
              updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
              status ENUM('Active', 'Inactive') DEFAULT 'Active',
              is_deleted TINYINT(1) DEFAULT 0
            )
          `);
        console.log("Marketing Collaterals table ready ");
    } catch (err) {
        console.error("Error creating marketing_collaterals table:", err.message);
    }
})();

const MarketingCollateral = {
    getAll: async () => {
        const [rows] = await db.query(
            `SELECT * FROM marketing_collaterals WHERE is_deleted = 0 ORDER BY created_at DESC`
        );
        return rows;
    },

    getById: async (id) => {
        const [rows] = await db.query(
            `SELECT * FROM marketing_collaterals WHERE id = ? AND is_deleted = 0`,
            [id]
        );
        return rows[0];
    },

    getByCode: async (code) => {
        const [rows] = await db.query(
            `SELECT * FROM marketing_collaterals WHERE collateral_id = ? AND is_deleted = 0`,
            [code]
        );
        return rows[0];
    },

    create: async (data, filePath = null) => {
        const [lastRow] = await db.query(
            `SELECT collateral_id FROM marketing_collaterals ORDER BY id DESC LIMIT 1`
        );

        let nextNumber = 1;
        if (lastRow.length > 0) {
            const match = lastRow[0].collateral_id.match(/\d+$/);
            if (match) nextNumber = parseInt(match[0]) + 1;
        }

        const newCollateralId = "COLL" + nextNumber.toString().padStart(3, "0");

        const [result] = await db.query(
            `INSERT INTO marketing_collaterals 
          (collateral_id, img, collateral_name, type, description, quantity, status)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
                newCollateralId,
                filePath,
                data.collateral_name,
                data.type,
                data.description || null,
                data.quantity || 0,
                data.status || "Active",
            ]
        );

        return { insertId: result.insertId, collateral_id: newCollateralId };
    },

    updateById: async (id, data, filePath = null) => {
        let fields = Object.keys(data)
            .map((key) => `${key} = ?`)
            .join(", ");
        let values = Object.values(data);
        // If image selected → update img column
        if (filePath) {
            fields += ", img = ?";
            values.push(filePath);
        }
        values.push(id);
        const [result] = await db.query(
            `UPDATE marketing_collaterals SET ${fields}, updated_at = NOW() WHERE id = ?`,
            values
        );
        return result;
    },

    updateByCode: async (code, data) => {
        let fields = Object.keys(data)
            .map((key) => `${key} = ?`)
            .join(", ");

        let values = Object.values(data);

        const [result] = await db.query(
            `UPDATE marketing_collaterals 
             SET ${fields}, updated_at = NOW()
             WHERE collateral_id = ?`,
            [...values, code]
        );

        return result;
    },

    softDelete: async (id) => {
        const [result] = await db.query(
            `UPDATE marketing_collaterals SET is_deleted = 1 WHERE id = ?`,
            [id]
        );
        return result;
    },

    delete: async (id) => {
        const [result] = await db.query(
            `DELETE FROM marketing_collaterals WHERE id = ?`,
            [id]
        );
        return result;
    },

    toggleStatus: async (id, status) => {
        const [result] = await db.query(
            `UPDATE marketing_collaterals SET status = ?, updated_at = NOW() WHERE id = ?`,
            [status, id]
        );
        return result;
    },
};

module.exports = MarketingCollateral;
