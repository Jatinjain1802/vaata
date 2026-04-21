//controller/shop_visits.controller.js
const ShopVisit = require("../models/shop_visits.model");
const Notification = require("../models/notification.model");
const db = require("../config/db");

// Create new visit (Check-in)
const createVisit = async (req, res) => {
  try {
    const { employee_id, shop_id, check_in_time, latitude, longitude } = req.body;

    if (!employee_id || !shop_id || !check_in_time) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    // CHECK HERE: Field name MUST MATCH route
    let emp_selfie_pic = null;

    if (req.files && req.files.emp_selfie_pic) {
      emp_selfie_pic = req.files.emp_selfie_pic[0].filename;
    }

    const id = await ShopVisit.create({
      employee_id,
      shop_id,
      check_in_time,
      emp_selfie_pic,
      latitude,
      longitude
    });

    // Fetch full visit details for notification
    const visitDetails = await ShopVisit.getById(id);
    const employeeName = visitDetails?.employee_name || "Employee";
    // Use shop_name from request first, then DB lookup, then fallback
    const shopName = req.body.shop_name || visitDetails?.shop_name || `Shop #${shop_id}`;

    // Create Notification for Check-In
    await Notification.create({
      title: "Shop Check-In",
      message: `${employeeName} checked in at ${shopName}`,
      type: "info",
      entity_id: id.toString(),
      entity_type: "tracking"
    });

    if (req.io) {
      req.io.emit("new_notification", {
        title: "Shop Check-In",
        message: `${employeeName} checked in at ${shopName}`,
        type: "info"
      });
      // Also emit update to refresh lists
      req.io.emit("notification_update");
    }

    // Update day_plan status to 'In Progress' for plans containing this shop (lead_id)
    try {
      const checkInDate = check_in_time.split(' ')[0]; // Extract date from datetime
      await db.query(
        `UPDATE day_plan 
         SET status = 'In Progress', updated_at = NOW() 
         WHERE employee_id = ? 
         AND plan_date = ? 
         AND (lead_id = ? OR lead_id LIKE ? OR lead_id LIKE ? OR lead_id LIKE ?)
         AND is_deleted = 0 
         AND status = 'Pending'`,
        [employee_id, checkInDate, shop_id, `${shop_id},%`, `%,${shop_id},%`, `%,${shop_id}`]
      );
      console.log(`✅ [SHOP VISIT] Updated day_plan status to 'In Progress' for shop ${shop_id}`);
    } catch (updateErr) {
      console.error("Error updating day_plan status on check-in:", updateErr);
      // Don't fail the visit creation if status update fails
    }

    res.status(201).json({ success: true, id });
  } catch (err) {
    console.error("Error creating visit:", err);
    res.status(500).json({ message: err.message });
  }
};

// Update visit (Check-out)
const checkOut = async (req, res) => {
  try {
    const { id } = req.params;
    const { check_out_time } = req.body;
    if (!check_out_time) {
      return res.status(400).json({ message: "Check-out time required" });
    }

    // First get the visit details to know which shop and employee
    const visit = await ShopVisit.getById(id);
    if (!visit) {
      return res.status(404).json({ message: "Visit not found" });
    }

    await ShopVisit.checkOut(id, { check_out_time });

    // Create Notification for Check-Out
    const employeeName = visit.employee_name || "Employee";
    const shopName = req.body.shop_name || visit.shop_name || `Shop #${visit.shop_id}`;

    await Notification.create({
      title: "Shop Check-Out",
      message: `${employeeName} checked out from ${shopName}`,
      type: "success",
      entity_id: id.toString(),
      entity_type: "tracking"
    });

    if (req.io) {
      req.io.emit("new_notification", {
        title: "Shop Check-Out",
        message: `${employeeName} checked out from ${shopName}`,
        type: "success"
      });
      req.io.emit("notification_update");
    }

    // Update day_plan status to 'Completed' for this shop
    try {
      const checkOutDate = check_out_time.split(' ')[0]; // Extract date from datetime
      const { employee_id, shop_id } = visit;

      // Check if all shops in the day plan have been checked out
      const [dayPlans] = await db.query(
        `SELECT dp.id, dp.lead_id FROM day_plan dp
         WHERE dp.employee_id = ? 
         AND dp.plan_date = ? 
         AND (dp.lead_id = ? OR dp.lead_id LIKE ? OR dp.lead_id LIKE ? OR dp.lead_id LIKE ?)
         AND dp.is_deleted = 0`,
        [employee_id, checkOutDate, shop_id, `${shop_id},%`, `%,${shop_id},%`, `%,${shop_id}`]
      );

      for (const plan of dayPlans) {
        const leadIds = plan.lead_id ? plan.lead_id.toString().split(',').map(id => id.trim()) : [];

        if (leadIds.length === 0) continue;

        // Check how many leads in this plan have completed visits (have check_out_time)
        const [completedVisits] = await db.query(
          `SELECT DISTINCT sv.shop_id 
           FROM shop_visits sv 
           WHERE sv.employee_id = ? 
           AND DATE(sv.check_in_time) = ? 
           AND sv.shop_id IN (?) 
           AND sv.check_out_time IS NOT NULL`,
          [employee_id, checkOutDate, leadIds]
        );

        const completedShopIds = completedVisits.map(v => v.shop_id.toString());
        const allCompleted = leadIds.every(lid => completedShopIds.includes(lid));

        if (allCompleted) {
          // All shops in this day plan have been checked out
          await db.query(
            `UPDATE day_plan SET status = 'Completed', updated_at = NOW() WHERE id = ?`,
            [plan.id]
          );
          console.log(`✅ [SHOP VISIT] Updated day_plan ${plan.id} status to 'Completed'`);
        } else {
          // Some shops still pending or in progress
          console.log(`ℹ️ [SHOP VISIT] Day plan ${plan.id} still has pending shops. Completed: ${completedShopIds.length}/${leadIds.length}`);
        }
      }
    } catch (updateErr) {
      console.error("Error updating day_plan status on check-out:", updateErr);
      // Don't fail the checkout if status update fails
    }

    res.status(200).json({ success: true });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Get all visits
const getAllVisits = async (req, res) => {
  try {
    const data = await ShopVisit.getAll();
    res.status(200).json(data);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Get visits by employee_id
const getByEmployeeId = async (req, res) => {
  try {
    const { employee_id } = req.params;
    const data = await ShopVisit.getByEmployeeId(employee_id);
    res.status(200).json(data);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Delete visit
const deleteVisit = async (req, res) => {
  try {
    const { id } = req.params;
    await ShopVisit.deleteById(id);
    res.status(200).json({ success: true });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = {
  createVisit,
  checkOut,
  getAllVisits,
  getByEmployeeId,
  deleteVisit
}