const db = require("./config/db");

const modules = [
    "address",
    "attendance",
    "category",
    "collateral_inventory_requests",
    "collaterals_inventory",
    "coupons",
    "customer",
    "customer_details",
    "day_plan",
    "deliveryplans",
    "employee_roles",
    "employees",
    "employees_details",
    "expense",
    "holiday",
    "inventory",
    "leads",
    "leave",
    "marketingcollaterals",
    "offers",
    "orders",
    "permissions",
    "product",
    "product_history",
    "reportAnIssue",
    "roles",
    "shop",
    "shop_visits",
    "stocks",
    "targets",
    "vehicles",
    "verifyProof",
];

const actions = ["create", "read", "update", "delete"];

(async () => {
    try {
        console.log("Dropping existing permissions table...");
        await db.query("DROP TABLE IF EXISTS permissions");

        console.log("Recreating permissions table...");
        await db.query(`
      CREATE TABLE IF NOT EXISTS permissions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL UNIQUE,
        module VARCHAR(50) NOT NULL,
        action VARCHAR(50) NOT NULL,
        description TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP
      )
    `);

        console.log("Seeding permissions...");
        const values = [];
        for (const mod of modules) {
            for (const action of actions) {
                const name = `${mod}_${action}`;
                const description = `Can ${action} ${mod}`;
                values.push([name, mod, action, description]);
            }
        }

        if (values.length > 0) {
            await db.query(
                "INSERT INTO permissions (name, module, action, description) VALUES ?",
                [values]
            );
        }

        console.log(`Successfully seeded ${values.length} permissions.`);
    } catch (err) {
        console.error("Error seeding permissions:", err);
    } finally {
        process.exit();
    }
})();
