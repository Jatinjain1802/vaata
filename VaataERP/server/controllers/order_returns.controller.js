const OrderReturn = require("../models/order_returns.model");
const Orders = require("../models/orders.model");

const createReturn = async (req, res) => {
  try {
    const { order_id, visit_id, employee_id, return_type, reason, items, meta_json } = req.body;

    if (!order_id || !employee_id || !return_type || !reason) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields for return"
      });
    }

    const returnId = await OrderReturn.create({
      order_id,
      visit_id,
      employee_id,
      return_type,
      reason,
      meta_json
    }, items);

    // Update Order Status to reflect the return
    // If it's a FULL return, maybe status is 'Cancelled' or 'Returned'
    // If PARTIAL, maybe 'Partially Delivered' or just stay 'In Progress' for reassignment
    const orderStatus = 'Returned';
    const deliveryStatus = 'Returned';

    await Orders.updateStatus(order_id, orderStatus);
    await Orders.updateDeliveryStatus(order_id, deliveryStatus);

    res.status(201).json({
      success: true,
      data: { returnId },
      message: "Return reported successfully"
    });
  } catch (error) {
    console.error("Error creating order return:", error);
    res.status(500).json({
      success: false,
      message: "Error creating order return",
      error: error.message
    });
  }
};

const getReturnsByOrder = async (req, res) => {
  try {
    const { order_id } = req.params;
    const returns = await OrderReturn.getByOrderId(order_id);

    // Fetch items for each return
    for (let ret of returns) {
      ret.items = await OrderReturn.getReturnItems(ret.id);
    }

    res.status(200).json({
      success: true,
      data: returns
    });
  } catch (error) {
    console.error("Error fetching returns:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching returns",
      error: error.message
    });
  }
};

const getAllReturns = async (req, res) => {
  try {
    const returns = await OrderReturn.getAll();

    // Fetch items for each return
    for (let ret of returns) {
      ret.items = await OrderReturn.getReturnItems(ret.id);
    }

    res.status(200).json({
      success: true,
      data: returns
    });
  } catch (error) {
    console.error("Error fetching all returns:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching all returns",
      error: error.message
    });
  }
};

module.exports = {
  createReturn,
  getReturnsByOrder,
  getAllReturns
};
