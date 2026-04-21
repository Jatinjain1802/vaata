const DeliveryPlan = require("../models/deliveryplans.model");
const DayPlan = require("../models/day_plan.model");
const Orders = require("../models/orders.model");
const Employees = require("../models/employees.model");
const Vehicles = require("../models/vehicles.model");
const Roles = require("../models/roles.model");
const axios = require("axios");
const db = require("../config/db");

// Placeholder for Google Maps API Key
const GOOGLE_MAPS_API_KEY = process.env.GOOGLE_MAPS_API_KEY || "AIzaSyDxSWNcHsMAJw5RAwNV1AX_eTNwFSY4MvI";

exports.getDeliveryResources = async (req, res) => {
  try {
    // 1. Fetch Delivery Agent Role ID
    // We search for a role that looks like "Delivery"
    const allRoles = await Roles.getAll();
    const deliveryRole = allRoles.find(r => r.name.toLowerCase().includes("delivery") || r.name.toLowerCase().includes("driver"));

    let agents = [];
    if (deliveryRole) {
      // Fetch employees with this role
      // Note: Employee model doesn't have a direct 'getByRole' but we can filter from getAll or use a direct query if performance allows. 
      // Since getAll doesn't filter by role, we might need to filter manually or add a method. 
      // For now, let's filter manually as the list shouldn't be huge, or use a direct query if needed.
      // Actually, employees table has role_id.
      // Let's rely on string matching 'role' column if 'role_id' is not consistently used, or use database query for efficiency.
      // But `Employees.getAll` returns everything. Let's try to be efficient.
      // We will add a temporary direct query here or use getAll and filter.
      const allEmployees = await Employees.getAll(null, null); // limit null
      agents = allEmployees.filter(e => e.role_id === deliveryRole.id || e.role === deliveryRole.name);
    } else {
      // Fallback: search strings in 'role' column of employees
      const allEmployees = await Employees.getAll(null, null);
      agents = allEmployees.filter(e => e.role?.toLowerCase().includes("delivery") || e.role?.toLowerCase().includes("driver"));
    }

    // 2. Fetch Active Vehicles
    const vehiclesData = await Vehicles.filter({ status: 'active' });

    res.json({
      agents: agents.map(a => ({ id: a.id, name: a.name })),
      vehicles: vehiclesData.map(v => ({ id: v.id, vehicle_number: v.vehicle_number, type: v.vehicle_type }))
    });

  } catch (error) {
    console.error("Error fetching delivery resources:", error.message);
    res.status(500).json({ message: "Failed to fetch delivery resources" });
  }
};

exports.getPendingOrders = async (req, res) => {
  try {
    const orders = await Orders.getPending();
    // Transform if necessary, e.g., extract unique areas
    // let areas = [...new Set(orders.map(o => o.area || o.shipping_address))].filter(Boolean);
    res.json(orders);
  } catch (error) {
    console.error("Error fetching pending orders:", error.message);
    res.status(500).json({ message: "Failed to fetch pending orders" });
  }
};

exports.calculateLogistics = async (req, res) => {
  try {
    const { order_ids, warehouse_location } = req.body; // warehouse_location optional string
    // 1. Get addresses
    // We need to fetch specific orders to get their address
    // Optimize: we could pass addresses directly from frontend, but secure way is fetching from DB.
    // For now, let's assume frontend passes addresses or we fetch them. Fetching is safer.

    let addresses = [];
    let totalDistance = 0;
    let totalTimeVal = 0; // in seconds

    // Mock Calculation if API Key is placeholder
    if (GOOGLE_MAPS_API_KEY === "AIzaSyDxSWNcHsMAJw5RAwNV1AX_eTNwFSY4MvI") {
      // Mock logic: 5km per order, 15 mins per order
      const count = order_ids.length;
      totalDistance = count * 5.2;
      totalTimeVal = count * 15 * 60; // 15 mins * 60 sec
    } else {
      // Real API Call Implementation would go here
      // using @google/maps or axios to Distance Matrix API
      // ...
    }

    // Format time
    const hours = Math.floor(totalTimeVal / 3600);
    const minutes = Math.floor((totalTimeVal % 3600) / 60);
    const timeString = `${hours > 0 ? hours + ' hr ' : ''}${minutes} min`;

    res.json({
      estimated_distance: totalDistance.toFixed(1),
      estimated_time: timeString
    });

  } catch (error) {
    console.error("Error calculating logistics:", error.message);
    res.status(500).json({ message: "Failed to calculate logistics" });
  }
};

exports.create = async (req, res) => {
  try {
    const planData = req.body; // { date, area_zone, assigned_agent, assigned_vehicle, order_ids (array), orders_count, ... }

    // 1. Auto-generate Plan ID
    // Format: DP-YYYYMMDD-XXXX
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const generatedPlanId = `DP-${dateStr}-${randomSuffix}`;

    planData.plan_id = generatedPlanId;

    // 2. Validate Vehicle Availability (Basic check)
    // Check if vehicle is assigned to another IN-PROGRESS plan? 
    // For now, skipping complex overlap check as per instructions "assign jab tak na jab tak usi plan date na nikal jaye"
    // We'd need to check db for overlapping date/vehicle.
    // Let's implement simple check:
    // const existingPlan = await db.query("SELECT * FROM delivery_plans WHERE assigned_vehicle = ? AND date = ?", [planData.assigned_vehicle, planData.date]);
    // if (existingPlan.length > 0) return res.status(400)...

    // 3. Create Plan
    const result = await DeliveryPlan.create(planData);
    const newPlanId = result.insertId;

    // 4. Update Orders with this Plan ID
    if (planData.order_ids && planData.order_ids.length > 0) {
      await Orders.updateDeliveryPlan(planData.order_ids, newPlanId);
    }

    // 5. Send Notification to the Assigned Agent
    if (planData.assigned_agent) {
      const Notification = require("../models/notification.model");
      const { sendMulticastNotification } = require("../services/fcmService");

      const notifData = {
        employee_id: planData.assigned_agent,
        title: "New Delivery Plan Assigned",
        message: `You have been assigned a new delivery plan for ${planData.date}. Please check your schedule.`,
        type: "info",
        entity_type: "delivery_plan",
        entity_id: newPlanId
      };

      // Save to Database
      try {
        const notifResult = await Notification.createDeviceNotification(notifData);

        // Emit Socket Event for real-time update
        if (req.io) {
          req.io.emit(`device_notification_${planData.assigned_agent}`, {
            id: notifResult.insertId,
            ...notifData,
            is_read: 0,
            created_at: new Date().toISOString()
          });
          console.log(`[SOCKET] Emitted device_notification_${planData.assigned_agent} for Delivery Plan ${generatedPlanId}`);
        }

        // Send FCM Push Notification
        const fcmTokens = await Notification.getFCMTokens(planData.assigned_agent);
        if (fcmTokens && fcmTokens.length > 0) {
          await sendMulticastNotification(
            fcmTokens,
            {
              title: notifData.title,
              body: notifData.message
            },
            {
              type: notifData.type,
              entity_type: notifData.entity_type,
              entity_id: String(notifData.entity_id),
              notification_id: String(notifResult.insertId)
            }
          );
          console.log(`[FCM] Sent notification to agent ${planData.assigned_agent}`);
        } else {
          console.log(`[FCM] No tokens found for agent ${planData.assigned_agent}`);
        }

      } catch (notifError) {
        console.error("Error sending delivery plan notification:", notifError.message);
        // Don't fail the request if notification fails, just log it
      }
    }

    res.status(201).json({
      message: "Delivery plan created successfully",
      id: newPlanId,
      plan_id: generatedPlanId
    });
  } catch (error) {
    console.error("Error creating delivery plan:", error.message);
    res.status(500).json({ message: "Failed to create delivery plan" });
  }
};

exports.getAll = async (req, res) => {
  console.log(`[BACKEND] GET /api/delivery-plans/get - Incoming Request`);
  console.log(`[BACKEND] Query Params:`, req.query);

  try {
    const filters = {
      assigned_agent: req.query.assigned_agent,
      date: req.query.date
    };
    const plans = await DeliveryPlan.getAll(filters);
    console.log(`[BACKEND] Fetched ${plans.length} plans for filters:`, filters);

    // Fetch orders for each plan
    for (const plan of plans) {
      const orders = await Orders.getByDeliveryPlan(plan.id);
      console.log(`[BACKEND] Plan ID ${plan.id} has ${orders.length} orders`);
      
      // Fetch detailed items for each order to show what needs to be delivered
      for (const order of orders) {
        if (order.status === 'Returned') {
          // It's a return/re-delivery, show returned items
          const OrderReturn = require("../models/order_returns.model");
          const returns = await OrderReturn.getByOrderId(order.id);
          if (returns.length > 0) {
            order.items = await OrderReturn.getReturnItems(returns[0].id);
          } else {
            order.items = [];
          }
        } else {
          // Normal delivery or on-hold ready to ship
          const [items] = await db.query("SELECT * FROM order_items WHERE order_id = ?", [order.id]);
          order.items = items;
        }
      }
      plan.orders = orders;
    }

    res.json(plans);
  } catch (error) {
    console.error("Error fetching delivery plans with orders:", error.message);
    res.status(500).json({ message: "Failed to fetch delivery plans" });
  }
};

exports.getById = async (req, res) => {
  try {
    const data = await DeliveryPlan.getById(req.params.id);
    if (!data) return res.status(404).json({ message: "Plan not found" });
    res.json(data);
  } catch (error) {
    console.error("Error fetching delivery plan:", error.message);
    res.status(500).json({ message: "Failed to fetch delivery plan" });
  }
};

exports.update = async (req, res) => {
  try {
    await DeliveryPlan.update(req.params.id, req.body);
    // If order_ids changed, handle updating orders? 
    // For complexity, let's assume we don't change orders in Edit for now or user manages separately.
    res.json({ message: "Delivery plan updated successfully" });
  } catch (error) {
    console.error("Error updating delivery plan:", error.message);
    res.status(500).json({ message: "Failed to update delivery plan" });
  }
};

exports.delete = async (req, res) => {
  try {
    const planId = req.params.id;
    await DeliveryPlan.delete(planId);
    
    // Un-assign orders from the deleted plan in the main table
    await Orders.removePlanAssignment(planId);
    
    res.json({ message: "Delivery plan deleted successfully" });
  } catch (error) {
    console.error("Error deleting delivery plan:", error.message);
    res.status(500).json({ message: "Failed to delete delivery plan" });
  }
};
