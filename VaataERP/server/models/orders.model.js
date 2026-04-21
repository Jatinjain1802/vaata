// Jatin
const db = require("../config/db");

// Ensure tables exist
(async () => {
  try {
    // First create the basic table if it doesn't exist
    await db.query(`
			CREATE TABLE IF NOT EXISTS orders (
				id INT AUTO_INCREMENT PRIMARY KEY,
				wa_phone VARCHAR(32) NOT NULL,
				customer_id VARCHAR(20) NULL,
				status VARCHAR(32) NOT NULL DEFAULT 'PENDING',
				subtotal DECIMAL(12,2) NOT NULL DEFAULT 0.00,
				discount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
				tax DECIMAL(12,2) NOT NULL DEFAULT 0.00,
				total DECIMAL(12,2) NOT NULL DEFAULT 0.00,
				payment_method VARCHAR(32) NULL,
				delivery_status VARCHAR(32) DEFAULT 'PENDING',
				processing_status ENUM('Received', 'In Process', 'Under Development', 'Out of Stock', 'Ready to Ship', 'On Hold', 'Cancelled') DEFAULT 'Received',
				shipping_address TEXT NULL,
				meta_json JSON NULL,
				created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
				updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP
			)
		`);

    // Add new columns if they don't exist
    try {
      await db.query(
        `ALTER TABLE orders ADD COLUMN payment_status VARCHAR(32) DEFAULT 'PENDING'`
      );
    } catch (err) { }

    try {
      await db.query(
        `ALTER TABLE orders ADD COLUMN paid_amount DECIMAL(12,2) DEFAULT 0.00`
      );
    } catch (err) { }

    try {
      await db.query(
        `ALTER TABLE orders ADD COLUMN razorpay_order_id VARCHAR(255) NULL`
      );
    } catch (err) {
      // Column already exists, ignore error
    }

    try {
      await db.query(
        `ALTER TABLE orders ADD COLUMN razorpay_payment_id VARCHAR(255) NULL`
      );
    } catch (err) {
      // Column already exists, ignore error
    }

    // updated queries not needed as direct SQL insert doesn't check type locally, but documentation/schema is good to update
    // customer_id is now VARCHAR(20) in DB
    try {
      await db.query(`
        ALTER TABLE orders MODIFY customer_id VARCHAR(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NULL
      `);
    } catch (err) { }

    try {
      await db.query(
        `ALTER TABLE orders ADD COLUMN coupon_code VARCHAR(50) NULL`
      );
    } catch (err) {
      // Column already exists, ignore error
    }

    try {
      await db.query(
        `ALTER TABLE orders ADD COLUMN coupon_discount DECIMAL(12,2) DEFAULT 0.00`
      );
    } catch (err) {
      // Column already exists, ignore error
    }

    try {
      await db.query(
        `ALTER TABLE orders ADD COLUMN delivery_status VARCHAR(32) DEFAULT 'PENDING'`
      );
    } catch (err) {
      // Column already exists, ignore error
    }

    try {
      await db.query(
        `ALTER TABLE orders ADD COLUMN processing_status ENUM('Received', 'In Process', 'Under Development', 'Out of Stock', 'Ready to Ship', 'On Hold', 'Cancelled') DEFAULT 'Received' AFTER delivery_status`
      );
    } catch (err) {
      // Column already exists, ignore error
    }

    try {
      await db.query(
        `ALTER TABLE orders ADD COLUMN delivery_agent_id INT NULL`
      );
    } catch (err) {
      // Column already exists, ignore error
    }

    try {
      await db.query(
        `ALTER TABLE orders MODIFY COLUMN delivery_plan_id VARCHAR(255) NULL`
      );
    } catch (err) {
      // Column already exists, ignore error
    }

    try {
      await db.query(
        `ALTER TABLE orders ADD COLUMN referred_by VARCHAR(50) NULL`
      );
    } catch (err) {
      // Column already exists, ignore error
    }

    try {
      await db.query(
        `ALTER TABLE orders ADD COLUMN invoice_number VARCHAR(50) NULL`
      );
    } catch (err) {
      // Column already exists, ignore error
    }

    try {
      await db.query(
        `ALTER TABLE orders ADD COLUMN invoice_path TEXT NULL`
      );
    } catch (err) {
      // Column already exists, ignore error
    }

    try {
      await db.query(
        `ALTER TABLE orders ADD COLUMN order_uid VARCHAR(20) DEFAULT NULL`
      );
    } catch (err) {
      // Column already exists, ignore error
    }

    try {
      await db.query(
        `ALTER TABLE orders ADD COLUMN collected_by_id VARCHAR(50) NULL`
      );
    } catch (err) {
      // Column already exists
    }

    try {
      await db.query(
        `ALTER TABLE orders ADD COLUMN shopid VARCHAR(50) NULL`
      );
    } catch (err) {
      // Column already exists
    }

    try {
      await db.query(
        `ALTER TABLE orders ADD COLUMN delivery_otp VARCHAR(6) NULL`
      );
    } catch (err) {
      // Column already exists
    }

    try {
      await db.query(
        `ALTER TABLE orders ADD COLUMN pod_image VARCHAR(255) NULL`
      );
    } catch (err) {
      // Column already exists
    }

    await db.query(`
			CREATE TABLE IF NOT EXISTS order_items (
				id INT AUTO_INCREMENT PRIMARY KEY,
				order_id INT NOT NULL,
				product_code VARCHAR(64) NOT NULL,
				product_name VARCHAR(255) NULL,
				quantity INT NOT NULL DEFAULT 1,
				unit_price DECIMAL(12,2) NOT NULL DEFAULT 0.00,
				line_total DECIMAL(12,2) NOT NULL DEFAULT 0.00,
				meta_json JSON NULL,
				created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
				FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
			)
		`);

    // ✅ New Mapping Table for Multiple Delivery Plans
    await db.query(`
      CREATE TABLE IF NOT EXISTS delivery_plan_orders_mapping (
        id INT AUTO_INCREMENT PRIMARY KEY,
        order_id INT NOT NULL,
        plan_id INT NOT NULL,
        assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
        FOREIGN KEY (plan_id) REFERENCES delivery_plans(id) ON DELETE CASCADE,
        UNIQUE KEY unique_assignment (order_id, plan_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    console.log("orders, order_items, and mapping tables ready");
  } catch (err) {
    console.error("Error creating orders tables:", err.message);
  }
})();

const Orders = {
  // Update delivery plan for multiple orders (Adds to mapping history)
  updateDeliveryPlan: async (orderIds, planId) => {
    if (!orderIds || orderIds.length === 0) return;

    // 1. Update main order table (Append to list of plans if not already present)
    await db.query(
      `UPDATE orders 
       SET delivery_plan_id = 
          CASE 
            WHEN delivery_plan_id IS NULL OR delivery_plan_id = '' THEN ?
            WHEN FIND_IN_SET(?, delivery_plan_id) > 0 THEN delivery_plan_id
            ELSE CONCAT(delivery_plan_id, ',', ?)
          END,
          delivery_status = 'Planned', 
          updated_at = NOW() 
       WHERE id IN (?)`,
      [planId, planId, planId, orderIds]
    );

    // 2. Insert into mapping table for history/multiple association
    for (const orderId of orderIds) {
      await db.query(`
        INSERT IGNORE INTO delivery_plan_orders_mapping (order_id, plan_id)
        VALUES (?, ?)
      `, [orderId, planId]);
    }
    return { success: true };
  },

  // Get all pending orders for CRM planning
  getPending: async () => {
    // UPDATED LOGIC per Senior Requirements:
    // 1. If delivery_status = 'On Hold' AND status = 'Returned' -> Check order_returns for reason and returned items qty.
    // 2. If delivery_status = 'On Hold' AND status = 'Ready to Ship' -> Check delivery_plan_visits for checkout_reason.
    // 3. For RE-DELIVERY (Returned), use quantity from order_return_items.
    const [rows] = await db.query(
      `SELECT o.*, 
              COALESCE(l.person_name, bnc.name, o.wa_phone, 'Unknown') as customer_name,
              COALESCE(l.city, l.address, o.shipping_address) as area,
              CASE 
                WHEN o.status = 'Returned' THEN 
                  COALESCE((SELECT SUM(quantity_returned) FROM order_return_items WHERE return_id = (SELECT id FROM order_returns WHERE order_id = o.id ORDER BY created_at DESC LIMIT 1)), 0)
                ELSE 
                  (SELECT SUM(quantity) FROM order_items WHERE order_id = o.id)
              END as quantity,
              CASE 
                WHEN o.status = 'Returned' THEN 'RE-DELIVERY'
                WHEN (o.delivery_status = 'On Hold' OR (o.delivery_status = 'Planned' AND (SELECT COUNT(*) FROM delivery_plan_visits WHERE order_id = o.id) > 0)) THEN 'RE-ATTEMPT'
                ELSE 'NEW'
              END as plan_context,
              CASE
                WHEN o.status = 'Returned' THEN
                  (SELECT reason FROM order_returns WHERE order_id = o.id ORDER BY created_at DESC LIMIT 1)
                WHEN (o.delivery_status = 'On Hold' OR o.delivery_status = 'Planned') AND (o.status = 'Ready to Ship' OR o.status = 'READY_TO_SHIP') THEN
                  (SELECT checkout_reason FROM delivery_plan_visits WHERE order_id = o.id ORDER BY created_at DESC LIMIT 1)
                ELSE NULL
              END as display_reason
       FROM orders o
       LEFT JOIN leads l ON o.customer_id = l.customer_id
       LEFT JOIN brand_new_customers bnc ON o.customer_id = bnc.customer_code
       WHERE (o.status IN ('READY_TO_SHIP', 'Ready to Ship', 'Returned', 'On Hold') OR o.processing_status = 'Ready to Ship')
       AND (o.delivery_plan_id IS NULL OR o.delivery_plan_id = '' OR o.delivery_status IN ('On Hold', 'Returned'))
       AND (o.delivery_status IS NULL OR o.delivery_status NOT IN ('Completed', 'Delivered', 'Cancelled'))
       GROUP BY o.id
       ORDER BY o.created_at DESC`
    );
    return rows;
  },

  createWithItems: async ({
    waPhone,
    customerId,
    status = "PENDING",
    items,
    paymentMethod = null,
    shippingAddress = null,
    couponCode = null,
    couponDiscount = 0, // Ignored in favor of internal calculation if code exists
    razorpayOrderId = null,
    meta = null,
    referredBy = null,
    shopid = null,
  }) => {
    if (!Array.isArray(items) || !items.length) {
      throw new Error("Order items required");
    }
    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();

      let subtotal = 0;
      for (const it of items) subtotal += Number(it.lineTotal || 0);

      let finalDiscount = 0;
      let appliedCouponCode = null;

      // Fetch and calculate coupon discount securely if code provided
      if (couponCode) {
        const [couponRows] = await connection.query(
          "SELECT * FROM coupons WHERE code = ? AND status = 'ACTIVE'",
          [couponCode]
        );

        if (couponRows.length > 0) {
          const coupon = couponRows[0];
          appliedCouponCode = coupon.code;

          // Check Min Order Value
          if (subtotal >= (Number(coupon.min_order_value) || 0)) {
            if (coupon.discount_type === "PERCENTAGE") {
              finalDiscount = (subtotal * Number(coupon.discount_value)) / 100;
              if (coupon.max_discount && finalDiscount > Number(coupon.max_discount)) {
                finalDiscount = Number(coupon.max_discount);
              }
            } else {
              finalDiscount = Number(coupon.discount_value);
            }
          }
        }
      }

      // Use passed discount if no coupon found (fallback) or if just passed manually
      if (finalDiscount === 0 && couponDiscount > 0 && !appliedCouponCode) {
        finalDiscount = Number(couponDiscount);
      }

      // Generate Custom Order UID (ORD + 9 digits)
      const random9 = Math.floor(100000000 + Math.random() * 900000000);
      const orderUid = `ORD${random9}`;

      const tax = 0;
      const total = Math.max(0, subtotal - finalDiscount + tax);

      const [orderResult] = await connection.query(
        `INSERT INTO orders (wa_phone, customer_id, status, subtotal, discount, tax, total, payment_method, payment_status, paid_amount, razorpay_order_id, coupon_code, coupon_discount, shipping_address, meta_json, referred_by, order_uid, shopid)
				 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          waPhone,
          customerId || null,
          status,
          subtotal,
          finalDiscount,
          tax,
          total,
          paymentMethod,
          "PENDING",
          0,
          razorpayOrderId,
          appliedCouponCode,
          finalDiscount,
          shippingAddress,
          meta ? JSON.stringify(meta) : null,
          referredBy || null,
          orderUid,
          shopid || null,
        ]
      );
      const orderId = orderResult.insertId;

      for (const it of items) {
        await connection.query(
          `INSERT INTO order_items (order_id, product_code, product_name, quantity, unit_price, line_total, meta_json)
					 VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            orderId,
            it.code,
            it.name || null,
            it.qty,
            it.unitPrice,
            it.lineTotal,
            it.meta ? JSON.stringify(it.meta) : null,
          ]
        );
      }

      await connection.commit();
      return {
        id: orderId,
        order_uid: orderUid,
        subtotal,
        discount: finalDiscount,
        tax,
        total,
        couponCode: appliedCouponCode,
        couponDiscount: finalDiscount,
      };
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  },

  // Update order payment status and paid amount
  updatePaymentStatus: async (
    orderId,
    paymentStatus = null,
    razorpayPaymentId = null,
    paidAmount = null
  ) => {
    const connection = await db.getConnection();
    try {
      let finalStatus = paymentStatus;
      let finalPaidAmount = paidAmount;

      // If status not provided but paidAmount is, calculate status
      if (!finalStatus && finalPaidAmount !== null) {
        const [orderRows] = await connection.query("SELECT total FROM orders WHERE id = ?", [orderId]);
        if (orderRows.length > 0) {
          finalStatus = finalPaidAmount >= Number(orderRows[0].total) ? 'PAID' : (finalPaidAmount > 0 ? 'PARTIAL' : 'PENDING');
        }
      }

      const updates = [];
      const params = [];

      if (finalStatus) {
        updates.push("payment_status = ?");
        params.push(finalStatus);
      }
      if (razorpayPaymentId) {
        updates.push("razorpay_payment_id = ?");
        params.push(razorpayPaymentId);
      }
      if (finalPaidAmount !== null) {
        updates.push("paid_amount = ?");
        params.push(finalPaidAmount);
      }
      
      updates.push("updated_at = NOW()");

      if (updates.length > 0) {
        const [result] = await connection.query(
          `UPDATE orders SET ${updates.join(", ")} WHERE id = ?`,
          [...params, orderId]
        );
        return result;
      }
      return { affectedRows: 0 };
    } finally {
      connection.release();
    }
  },

  // Update invoice details
  updateInvoice: async (orderId, invoiceNumber, invoicePath) => {
    const [result] = await db.query(
      `UPDATE orders SET invoice_number = ?, invoice_path = ?, updated_at = NOW() WHERE id = ?`,
      [invoiceNumber, invoicePath, orderId]
    );
    return result;
  },

  // Get order by ID
  getById: async (orderId) => {
    const [rows] = await db.query(`SELECT * FROM orders WHERE id = ?`, [
      orderId,
    ]);
    return rows[0] || null;
  },

  // Get multiple orders by IDs
  getByIds: async (orderIds) => {
    if (!orderIds || orderIds.length === 0) return [];
    const [rows] = await db.query(
      `SELECT * FROM orders WHERE id IN (?) ORDER BY FIELD(id, ?)`,
      [orderIds, orderIds]
    );
    return rows;
  },

  // Get order with items
  getWithItems: async (orderId) => {
    const connection = await db.getConnection();
    try {
      const [orderRows] = await connection.query(
        `SELECT o.*, 
                COALESCE(l.person_name, bnc.name) as customer_name,
                COALESCE(s.shop_name, l.shop_name) as shop_name,
                COALESCE(l.phone, bnc.phone) as customer_phone,
                l.address as customer_address,
                COALESCE(s.latitude, l.lat) as latitude,
                COALESCE(s.longitude, l.lng) as longitude,
                e.name as employee_name
         FROM orders o 
         LEFT JOIN leads l ON o.customer_id = l.customer_id
         LEFT JOIN brand_new_customers bnc ON o.customer_id = bnc.customer_code
         LEFT JOIN shops s ON o.shopid = s.id
         LEFT JOIN employees e ON o.referred_by = e.id
         WHERE o.id = ?
         GROUP BY o.id`,
        [orderId]
      );

      if (!orderRows[0]) return null;
      const order = orderRows[0];

      let itemRows = [];
      // Always fetch original items to have a record of what was first ordered
      const [originalItems] = await connection.query(
        `SELECT id, product_code, product_name, quantity, line_total, unit_price, created_at 
               FROM order_items 
               WHERE order_id = ?`,
        [orderId]
      );
      order.original_items = originalItems;

      // If order is in a return/re-delivery state, fetch return items instead for the 'items' property
      if (order.status === 'Returned') {
        // Re-delivery: fetch from order_return_items, alias quantity_returned
        const [returnRows] = await connection.query(
          "SELECT id, reason FROM order_returns WHERE order_id = ? ORDER BY created_at DESC LIMIT 1",
          [orderId]
        );

        if (returnRows.length > 0) {
          const latestReturn = returnRows[0];
          const [resultRows] = await connection.query(
            `SELECT ri.id, ri.product_code, ri.product_name, ri.quantity_returned AS quantity, ri.reason, ri.created_at,
                    oi.unit_price, (ri.quantity_returned * oi.unit_price) AS line_total
             FROM order_return_items ri
             LEFT JOIN order_items oi ON ri.product_code = oi.product_code AND oi.order_id = ?
             WHERE ri.return_id = ?`,
            [orderId, latestReturn.id]
          );
          itemRows = resultRows;
          order.is_re_delivery = true;
          order.return_reason = latestReturn.reason;
        } else {
          // Fallback to original items if return record missing but status is Returned
          itemRows = originalItems;
        }
      } else if ((order.delivery_status === 'On Hold' || order.delivery_status === 'Planned') && (order.status === 'Ready to Ship' || order.status === 'READY_TO_SHIP')) {
        // RE-ATTEMPT: fetch checkout_reason from delivery_plan_visits
        const [visitRows] = await connection.query(
          "SELECT checkout_reason FROM delivery_plan_visits WHERE order_id = ? ORDER BY created_at DESC LIMIT 1",
          [orderId]
        );
        order.plan_context = 'RE-ATTEMPT';
        order.display_reason = visitRows.length > 0 ? visitRows[0].checkout_reason : null;
        itemRows = originalItems;
      } else {
        // Normal: fetch from order_items
        itemRows = originalItems;
      }

      return {
        ...order,
        items: itemRows,
      };
    } finally {
      connection.release();
    }
  },

  // Get orders by phone number
  getByPhone: async (phoneNumber, limit = 10) => {
    try {
      console.log(`Querying orders for phone: ${phoneNumber}, limit: ${limit}`);
      const [rows] = await db.query(
        `SELECT * FROM orders WHERE wa_phone = ? ORDER BY created_at DESC LIMIT ?`,
        [phoneNumber, limit]
      );
      console.log(`Found ${rows.length} orders in database`);
      return rows;
    } catch (error) {
      console.error("Error in getByPhone:", error);
      throw error;
    }
  },

  // Get order with items by phone and order ID
  getByPhoneAndId: async (phoneNumber, orderId) => {
    const connection = await db.getConnection();
    try {
      const [orderRows] = await connection.query(
        `SELECT o.*, e.name as employee_name 
         FROM orders o 
         LEFT JOIN employees e ON o.referred_by = e.id
         WHERE o.wa_phone = ? AND (o.id = ? OR o.order_uid = ?)`,
        [phoneNumber, orderId, orderId]
      );

      if (!orderRows[0]) return null;

      const [itemRows] = await connection.query(
        `SELECT * FROM order_items WHERE order_id = ?`,
        [orderId]
      );

      return {
        ...orderRows[0],
        items: itemRows,
      };
    } finally {
      connection.release();
    }
  },

  // Update order status
  updateStatus: async (orderId, status) => {
    const [result] = await db.query(
      `UPDATE orders SET status = ?, updated_at = NOW() WHERE id = ?`,
      [status, orderId]
    );
    return result;
  },

  // Update order delivery status
  updateDeliveryStatus: async (
    orderId,
    deliveryStatus,
    deliveryAgentId = null,
    podImage = null
  ) => {
    const [result] = await db.query(
      `UPDATE orders SET delivery_status = ?, delivery_agent_id = ?, pod_image = ?, updated_at = NOW() WHERE id = ?`,
      [deliveryStatus, deliveryAgentId, podImage, orderId]
    );
    return result;
  },

  // Update order processing status
  updateProcessingStatus: async (orderId, status) => {
    const [result] = await db.query(
      `UPDATE orders SET processing_status = ?, updated_at = NOW() WHERE id = ?`,
      [status, orderId]
    );
    return result;
  },

  // Get orders by referred_by (employee ID)
  getByReferredBy: async (employeeId, limit = 50) => {
    try {
      const [rows] = await db.query(
        `SELECT o.*, 
                COALESCE(l.person_name, c.name, bnc.name, 'Unknown') as customer_name,
                COALESCE(s.shop_name, l.shop_name) as shop_name,
                COALESCE(l.phone, c.phone, bnc.phone) as customer_phone,
                COALESCE(l.address, c.address) as customer_address,
                (SELECT COUNT(*) FROM order_items oi WHERE oi.order_id = o.id) as itemsCount
         FROM orders o 
         LEFT JOIN leads l ON o.customer_id = l.customer_id
         LEFT JOIN customers c ON o.customer_id = c.customer_code
         LEFT JOIN brand_new_customers bnc ON o.customer_id = bnc.customer_code
         LEFT JOIN shops s ON o.shopid = s.id
         WHERE o.referred_by = ? 
         ORDER BY o.created_at DESC 
         LIMIT ?`,
        [employeeId, limit]
      );
      return rows;
    } catch (error) {
      console.error("Error in getByReferredBy:", error);
      throw error;
    }
  },

  // Get orders by delivery plan ID (using direct column)
  getByDeliveryPlan: async (planId) => {
    try {
      const [rows] = await db.query(
        `SELECT o.*, 
                COALESCE(l.person_name, c.name, bnc.name, 'Unknown') as customer_name,
                COALESCE(s.shop_name, l.shop_name) as shop_name,
                COALESCE(l.phone, c.phone, bnc.phone) as customer_phone,
                COALESCE(l.address, c.address) as customer_address,
                COALESCE(s.latitude, l.lat) as latitude,
                COALESCE(s.longitude, l.lng) as longitude,
                CASE 
                  WHEN o.status = 'Returned' THEN 
                    COALESCE((SELECT SUM(quantity_returned) FROM order_return_items WHERE return_id = (SELECT id FROM order_returns WHERE order_id = o.id ORDER BY created_at DESC LIMIT 1)), 0)
                  ELSE 
                    (SELECT SUM(quantity) FROM order_items WHERE order_id = o.id)
                END as quantity,
                CASE
                  WHEN o.status = 'Returned' THEN
                    (SELECT reason FROM order_returns WHERE order_id = o.id ORDER BY created_at DESC LIMIT 1)
                  WHEN (o.delivery_status = 'On Hold' OR o.delivery_status = 'Planned') AND (o.status = 'Ready to Ship' OR o.status = 'READY_TO_SHIP') THEN
                    (SELECT checkout_reason FROM delivery_plan_visits WHERE order_id = o.id ORDER BY created_at DESC LIMIT 1)
                  ELSE NULL
                END as display_reason
         FROM orders o 
         INNER JOIN delivery_plan_orders_mapping m ON o.id = m.order_id
         LEFT JOIN leads l ON o.customer_id = l.customer_id
         LEFT JOIN customers c ON o.customer_id = c.customer_code
         LEFT JOIN brand_new_customers bnc ON o.customer_id = bnc.customer_code
         LEFT JOIN shops s ON o.shopid = s.id
         WHERE m.plan_id = ?
         GROUP BY o.id`,
        [planId]
      );
      return rows;
    } catch (error) {
      console.error("Error in getByDeliveryPlan:", error);
      throw error;
    }
  },

  // Remove a specific plan assignment from orders list
  removePlanAssignment: async (planId) => {
    // 1. Update mapping table (Delete physics)
    await db.query(`DELETE FROM delivery_plan_orders_mapping WHERE plan_id = ?`, [planId]);

    // 2. Remove from comma-separated list in orders table
    // MySQL logic to remove from CSV string: 
    // REPLACE(CONCAT(',', col, ','), ',val,', ',') then TRIM
    await db.query(
      `UPDATE orders 
       SET delivery_plan_id = TRIM(BOTH ',' FROM REPLACE(CONCAT(',', delivery_plan_id, ','), CONCAT(',', ?, ','), ',')),
           delivery_status = CASE 
                              WHEN TRIM(BOTH ',' FROM REPLACE(CONCAT(',', delivery_plan_id, ','), CONCAT(',', ?, ','), ',')) = '' 
                              THEN 'PENDING' 
                              ELSE delivery_status 
                             END
       WHERE FIND_IN_SET(?, delivery_plan_id)`,
      [planId, planId, planId]
    );
    return { success: true };
  },
};

module.exports = Orders;
// JATIN CODE ABOVE THIS LINE