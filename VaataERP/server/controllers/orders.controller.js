// Jatin
const Orders = require("../models/orders.model.js");
const db = require("../config/db");
const { sendWhatsAppTemplate } = require("../utils/meta.js");

// Get all orders
const getAllOrders = async (req, res) => {
  try {
    const { phone, status, customer_id, limit = 50, offset = 0 } = req.query;

    let query = `
      SELECT o.*, 
             COALESCE(MAX(l.person_name), MAX(c.name), MAX(bnc.name), 'Unknown') as customer_name,
             COALESCE(MAX(l.phone), MAX(c.phone), MAX(bnc.phone), o.wa_phone) as customer_phone,
             COALESCE(MAX(s.shop_name), MAX(l.shop_name)) as shop_name,
             MAX(e.name) as employee_name,
             (SELECT GROUP_CONCAT(product_name SEPARATOR ', ') FROM order_items WHERE order_id = o.id) as product_names,
             (SELECT SUM(quantity) FROM order_items WHERE order_id = o.id) as total_quantity
      FROM orders o
      LEFT JOIN leads l ON o.customer_id = l.customer_id
      LEFT JOIN customers c ON o.customer_id = c.customer_code
      LEFT JOIN brand_new_customers bnc ON o.customer_id = bnc.customer_code
      LEFT JOIN shops s ON o.shopid = s.id
      LEFT JOIN employees e ON o.referred_by = e.id
    `;
    let params = [];
    let conditions = [];

    if (phone) {
      conditions.push("o.wa_phone = ?");
      params.push(phone);
    }

    if (status) {
      conditions.push("o.status = ?");
      params.push(status);
    }

    if (customer_id) {
      conditions.push("o.customer_id = ?");
      params.push(customer_id);
    }

    if (conditions.length > 0) {
      query += " WHERE " + conditions.join(" AND ");
    }

    query += " GROUP BY o.id ORDER BY o.created_at DESC LIMIT ? OFFSET ?";
    params.push(parseInt(limit), parseInt(offset));

    const [rows] = await db.query(query, params);

    res.status(200).json({
      success: true,
      data: rows,
      count: rows.length,
    });
  } catch (error) {
    console.error("Error fetching orders:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching orders",
      error: error.message,
    });
  }
};

// Get order by ID with items
const getOrderById = async (req, res) => {
  try {
    const { id } = req.params;
    const order = await Orders.getWithItems(id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    res.status(200).json({
      success: true,
      data: order,
    });
  } catch (error) {
    console.error("Error fetching order:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching order",
      error: error.message,
    });
  }
};

// Get orders by phone number
const getOrdersByPhone = async (req, res) => {
  try {
    const { phone } = req.params;
    const { limit = 10 } = req.query;

    const orders = await Orders.getByPhone(phone, parseInt(limit));

    res.status(200).json({
      success: true,
      data: orders,
      count: orders.length,
    });
  } catch (error) {
    console.error("Error fetching orders by phone:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching orders by phone",
      error: error.message,
    });
  }
};

// Get order by phone and ID
const getOrderByPhoneAndId = async (req, res) => {
  try {
    const { phone, id } = req.params;
    const order = await Orders.getByPhoneAndId(phone, id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    res.status(200).json({
      success: true,
      data: order,
    });
  } catch (error) {
    console.error("Error fetching order:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching order",
      error: error.message,
    });
  }
};

// Update order status
const updateOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!status) {
      return res.status(400).json({
        success: false,
        message: "Status is required",
      });
    }

    const result = await Orders.updateStatus(id, status);

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Order status updated successfully",
    });
  } catch (error) {
    console.error("Error updating order status:", error);
    res.status(500).json({
      success: false,
      message: "Error updating order status",
      error: error.message,
    });
  }
};

// Update delivery status
const updateDeliveryStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { delivery_status, delivery_agent_id } = req.body || {};

    if (!req.body) {
      console.warn("[Backend] req.body is undefined. Content-Type:", req.headers['content-type']);
    }

    if (!delivery_status) {
      return res.status(400).json({
        success: false,
        message: "Delivery status is required",
      });
    }

    // Extract pod_image if uploaded
    let pod_image = null;
    if (req.files && req.files.pod_image) {
      pod_image = req.files.pod_image[0].filename;
    }

    const result = await Orders.updateDeliveryStatus(
      id,
      delivery_status,
      delivery_agent_id,
      pod_image
    );

    // If affectedRows is 0, it might mean the status is already updated
    if (result.affectedRows === 0) {
      const order = await Orders.getById(id);
      if (!order) {
        return res.status(404).json({
          success: false,
          message: "Order not found",
        });
      }
    }

    // Success: If completing delivery, also update the main order status
    if (delivery_status === 'Completed' || delivery_status === 'Delivered') {
        await db.query("UPDATE orders SET status = 'Delivered' WHERE id = ?", [id]);
    } else if (delivery_status === 'On Hold' || delivery_status === 'Returned') {
        // Keep status as Ready to Ship or update as needed
    }

    res.status(200).json({
      success: true,
      message: "Delivery status updated successfully",
    });
  } catch (error) {
    console.error("Error updating delivery status:", error);
    res.status(500).json({
      success: false,
      message: "Error updating delivery status",
      error: error.message,
    });
  }
};

// Send Delivery OTP
const sendDeliveryOTP = async (req, res) => {
  try {
    const { id } = req.params;

    // 1. Fetch order to get phone number
    const [orderRows] = await db.query("SELECT wa_phone FROM orders WHERE id = ?", [id]);
    if (orderRows.length === 0) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    const targetPhone = orderRows[0].wa_phone;
    if (!targetPhone) {
      return res.status(400).json({ success: false, message: "No phone number attached to this order" });
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    // 2. Store OTP in database
    await db.query("UPDATE orders SET delivery_otp = ? WHERE id = ?", [otp, id]);

    // 3. Send WhatsApp Template Message (Controlled by .env ENABLE_WHATSAPP_OTP)
    try {
      if (process.env.ENABLE_WHATSAPP_OTP === 'true') {
        await sendWhatsAppTemplate({
          to: targetPhone,
          templateName: "dekivery_otp",
          components: [
            {
              type: "body",
              parameters: [
                { type: "text", text: otp }
              ]
            }
          ]
        });
        console.log(`[SERVICE] Delivery OTP ${otp} sent to ${targetPhone} via WhatsApp`);
      } else {
        console.log(`[SERVICE] WhatsApp OTP is DISABLED (ENABLE_WHATSAPP_OTP != 'true'). OTP: ${otp}`);
      }
    } catch (waError) {
      console.error("WhatsApp delivery error:", waError.message);
    }

    res.status(200).json({
      success: true,
      message: process.env.ENABLE_WHATSAPP_OTP === 'true'
        ? "OTP sent successfully via WhatsApp"
        : "OTP generated successfully (Directly available in Dev Mode)",
      otp: process.env.NODE_ENV === 'development' ? otp : undefined
    });
  } catch (error) {
    console.error("Error sending delivery OTP:", error);
    res.status(500).json({ success: false, message: "Error sending OTP" });
  }
};

// Verify Delivery OTP
const verifyDeliveryOTP = async (req, res) => {
  try {
    const { id } = req.params;
    const { otp } = req.body;

    const [rows] = await db.query("SELECT delivery_otp FROM orders WHERE id = ?", [id]);

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    if (rows[0].delivery_otp !== otp) {
      return res.status(400).json({ success: false, message: "Invalid OTP" });
    }

    // Simplified: Just clear the OTP. The actual completion happens when the agent finishes the visit.
    await db.query(
      `UPDATE orders SET delivery_otp = NULL WHERE id = ?`,
      [id]
    );

    res.status(200).json({
      success: true,
      message: "Delivery verified and completed successfully"
    });
  } catch (error) {
    console.error("Error verifying delivery OTP:", error);
    res.status(500).json({ success: false, message: "Error verifying OTP" });
  }
};

// Update processing status
const updateProcessingStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { processing_status } = req.body;

    if (!processing_status) {
      return res.status(400).json({
        success: false,
        message: "Processing status is required",
      });
    }

    const validStatuses = [
      'Received',
      'In Process',
      'Under Development',
      'Out of Stock',
      'Ready to Ship',
      'On Hold',
      'Cancelled'
    ];

    if (!validStatuses.includes(processing_status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid processing status",
      });
    }

    const result = await Orders.updateProcessingStatus(id, processing_status);

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Processing status updated successfully",
    });
  } catch (error) {
    console.error("Error updating processing status:", error);
    res.status(500).json({
      success: false,
      message: "Error updating processing status",
      error: error.message,
    });
  }
};

// Get orders by employee ID (referred_by) - WITH PAGINATION, SEARCH, FILTERS & SORT
const getOrdersByEmployee = async (req, res) => {
  try {
    const { employeeId } = req.body;
    const empId = employeeId || (req.user ? req.user.id : null);

    if (!empId) {
      return res.status(400).json({
        success: false,
        message: "Employee ID is required",
      });
    }

    // Extract query params for pagination, search, filtering, sorting
    const {
      page = 1,
      limit = 10,
      search = '',
      status = 'All',
      sortBy = 'date',
      sortOrder = 'desc',
      startDate,
      endDate,
    } = req.query;

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const offset = (pageNum - 1) * limitNum;

    // Build WHERE conditions
    let conditions = ['o.referred_by = ?'];
    let params = [empId];

    // Search filter (customer name, phone, order_uid, address, payment method)
    if (search && search.trim()) {
      const searchTerm = `%${search.trim()}%`;
      conditions.push(`(
        COALESCE(l.person_name, c.name, bnc.name, '') LIKE ? OR
        COALESCE(l.phone, c.phone, bnc.phone, o.wa_phone, '') LIKE ? OR
        COALESCE(o.order_uid, '') LIKE ? OR
        COALESCE(l.address, c.address, o.shipping_address, '') LIKE ? OR
        COALESCE(o.payment_method, '') LIKE ?
      )`);
      params.push(searchTerm, searchTerm, searchTerm, searchTerm, searchTerm);
    }

    // Status filter
    if (status && status !== 'All') {
      conditions.push('LOWER(o.status) = LOWER(?)');
      params.push(status);
    }

    // Date range filter
    if (startDate) {
      conditions.push('DATE(o.created_at) >= ?');
      params.push(startDate);
    }
    if (endDate) {
      conditions.push('DATE(o.created_at) <= ?');
      params.push(endDate);
    }

    const whereClause = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : '';

    // Build ORDER BY
    let orderColumn = 'o.created_at';
    if (sortBy === 'amount') orderColumn = 'o.total';
    else if (sortBy === 'status') orderColumn = 'o.status';
    else if (sortBy === 'customer') orderColumn = 'customer_name';

    const orderDir = sortOrder === 'asc' ? 'ASC' : 'DESC';

    const query = `
      SELECT o.*, 
             COALESCE(MAX(l.person_name), MAX(c.name), MAX(bnc.name), 'Unknown') as customer_name,
             COALESCE(MAX(s.shop_name), MAX(l.shop_name)) as shop_name,
             COALESCE(MAX(l.phone), MAX(c.phone), MAX(bnc.phone)) as customer_phone,
             COALESCE(MAX(l.address), MAX(c.address)) as customer_address,
             (SELECT COUNT(*) FROM order_items oi WHERE oi.order_id = o.id) as itemsCount
      FROM orders o 
      LEFT JOIN leads l ON o.customer_id = l.customer_id
      LEFT JOIN customers c ON o.customer_id = c.customer_code
      LEFT JOIN brand_new_customers bnc ON o.customer_id = bnc.customer_code
      LEFT JOIN shops s ON o.shopid = s.id
      ${whereClause}
      GROUP BY o.id
      ORDER BY ${orderColumn} ${orderDir}
      LIMIT ? OFFSET ?
    `;

    params.push(limitNum, offset);

    const [rows] = await db.query(query, params);

    // Fetch items for these orders to avoid N+1 problem on frontend
    if (rows.length > 0) {
      const orderIds = rows.map(r => r.id);
      const [itemRows] = await db.query(
        'SELECT * FROM order_items WHERE order_id IN (?)',
        [orderIds]
      );

      // Group items by order_id
      const itemsByOrder = itemRows.reduce((acc, item) => {
        if (!acc[item.order_id]) acc[item.order_id] = [];
        acc[item.order_id].push(item);
        return acc;
      }, {});

      // Attach items to orders
      rows.forEach(row => {
        row.items = itemsByOrder[row.id] || [];
      });
    }

    res.status(200).json({
      success: true,
      data: rows,
      count: rows.length,
      page: pageNum,
      limit: limitNum,
    });
  } catch (error) {
    console.error("Error fetching orders by employee:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching orders by employee",
      error: error.message,
    });
  }
};

// Get order stats for an employee - server-side aggregated stats
const getOrdersStatsByEmployee = async (req, res) => {
  try {
    const { employeeId } = req.query;
    const empId = employeeId || (req.user ? req.user.id : null);

    if (!empId) {
      return res.status(400).json({
        success: false,
        message: "Employee ID is required",
      });
    }

    const { search = '', startDate, endDate } = req.query;

    // Build WHERE conditions
    let conditions = ['o.referred_by = ?'];
    let params = [empId];

    // Search filter
    if (search && search.trim()) {
      const searchTerm = `%${search.trim()}%`;
      conditions.push(`(
        COALESCE(l.person_name, c.name, bnc.name, '') LIKE ? OR
        COALESCE(l.phone, c.phone, bnc.phone, o.wa_phone, '') LIKE ? OR
        COALESCE(o.order_uid, '') LIKE ? OR
        COALESCE(l.address, c.address, o.shipping_address, '') LIKE ? OR
        COALESCE(o.payment_method, '') LIKE ?
      )`);
      params.push(searchTerm, searchTerm, searchTerm, searchTerm, searchTerm);
    }

    // Date range filter
    if (startDate) {
      conditions.push('DATE(o.created_at) >= ?');
      params.push(startDate);
    }
    if (endDate) {
      conditions.push('DATE(o.created_at) <= ?');
      params.push(endDate);
    }

    const whereClause = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : '';

    const query = `
      SELECT 
        COUNT(DISTINCT o.id) as totalOrders,
        COUNT(DISTINCT COALESCE(l.phone, c.phone, bnc.phone, o.wa_phone)) as totalCustomers,
        COALESCE(SUM(DISTINCT o.total), 0) as totalRevenue,
        COALESCE(AVG(DISTINCT o.total), 0) as avgOrderValue,
        COUNT(DISTINCT CASE WHEN LOWER(o.status) = 'completed' THEN o.id END) as completedOrders,
        COUNT(DISTINCT CASE WHEN LOWER(o.status) = 'pending' THEN o.id END) as pendingOrders,
        COUNT(DISTINCT CASE WHEN LOWER(o.status) = 'cancelled' THEN o.id END) as cancelledOrders
      FROM orders o 
      LEFT JOIN leads l ON o.customer_id = l.customer_id
      LEFT JOIN customers c ON o.customer_id = c.customer_code
      LEFT JOIN brand_new_customers bnc ON o.customer_id = bnc.customer_code
      ${whereClause}
    `;

    const [rows] = await db.query(query, params);

    const stats = rows[0] || {
      totalOrders: 0,
      totalCustomers: 0,
      totalRevenue: 0,
      avgOrderValue: 0,
      completedOrders: 0,
      pendingOrders: 0,
      cancelledOrders: 0,
    };

    res.status(200).json({
      success: true,
      data: {
        totalOrders: parseInt(stats.totalOrders) || 0,
        totalCustomers: parseInt(stats.totalCustomers) || 0,
        totalRevenue: parseFloat(stats.totalRevenue) || 0,
        avgOrderValue: parseFloat(stats.avgOrderValue) || 0,
        completedOrders: parseInt(stats.completedOrders) || 0,
        pendingOrders: parseInt(stats.pendingOrders) || 0,
        cancelledOrders: parseInt(stats.cancelledOrders) || 0,
      },
    });
  } catch (error) {
    console.error("Error fetching order stats:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching order stats",
      error: error.message,
    });
  }
};

// Get orders by delivery plan
const getOrdersByDeliveryPlan = async (req, res) => {
  try {
    const { planId } = req.params;
    const orders = await Orders.getByDeliveryPlan(planId);

    // Fetch items for these orders
    if (orders.length > 0) {
      const orderIds = orders.map(r => r.id);
      const [itemRows] = await db.query(
        'SELECT * FROM order_items WHERE order_id IN (?)',
        [orderIds]
      );

      const itemsByOrder = itemRows.reduce((acc, item) => {
        if (!acc[item.order_id]) acc[item.order_id] = [];
        acc[item.order_id].push(item);
        return acc;
      }, {});

      orders.forEach(row => {
        row.items = itemsByOrder[row.id] || [];
      });
    }

    res.status(200).json({
      success: true,
      data: orders,
      count: orders.length,
    });
  } catch (error) {
    console.error("Error fetching orders by delivery plan:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching orders by delivery plan",
      error: error.message,
    });
  }
};

module.exports = {
  getAllOrders,
  getOrderById,
  getOrdersByPhone,
  getOrderByPhoneAndId,
  updateOrderStatus,
  updateDeliveryStatus,
  updateProcessingStatus,
  getOrdersByEmployee,
  getOrdersStatsByEmployee,
  getOrdersByDeliveryPlan,
  sendDeliveryOTP,
  verifyDeliveryOTP,
};
// JATIN CODE ABOVE THIS LINE
