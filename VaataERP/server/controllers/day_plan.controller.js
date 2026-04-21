const DayPlan = require("../models/day_plan.model");
const Leads = require("../models/leads.model");
const Customer = require("../models/customer.model");
const Notification = require("../models/notification.model");

const createPlan = async (req, res) => {
  try {
    const createdBy = req.user ? req.user.employee_id : null;
    const data = { ...req.body, created_by: createdBy };
    const id = await DayPlan.create(data);

    // Update Customer refer_by if lead is associated
    if (data.lead_id && data.employee_id) {
      const db = require("../config/db");
      const [leadRows] = await db.query("SELECT customer_id FROM leads WHERE id = ?", [data.lead_id]);
      if (leadRows.length > 0 && leadRows[0].customer_id) {
        await Customer.updateReferBy(leadRows[0].customer_id, data.employee_id);
      }
    }

    // Send notification to employee if employee_id is provided
    if (data.employee_id) {
      try {
        // Format date for notification
        const planDate = data.plan_date ? new Date(data.plan_date).toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'long',
          year: 'numeric'
        }) : 'today';

        // Create device notification
        const deviceNotifData = {
          employee_id: data.employee_id.toString(),
          title: "New Day Plan Assigned",
          message: `You have been assigned a new day plan for ${planDate}. Check your day plan for details.`,
          type: "info",
          entity_id: id.toString(),
          entity_type: "day_plan"
        };

        // Save device notification to database
        await Notification.createDeviceNotification(deviceNotifData);
        console.log(`✅ [DAY PLAN] Device notification created for employee ${data.employee_id}`);

        // Emit socket event if available (for real-time updates)
        if (req.io) {
          req.io.emit(`device_notification_${data.employee_id}`, deviceNotifData);
          console.log(`📡 [DAY PLAN] Socket event emitted for employee ${data.employee_id}`);
        }

        // Send FCM push notification (works when app is closed/background)
        try {
          const fcmService = require("../services/fcmService");
          const fcmTokens = await Notification.getFCMTokens(data.employee_id.toString());

          console.log(`📱 [DAY PLAN] FCM Tokens for employee ${data.employee_id}:`, fcmTokens?.length || 0);

          if (fcmTokens && fcmTokens.length > 0) {
            console.log(`📱 [DAY PLAN] Sending FCM notification to ${fcmTokens.length} device(s)`);

            const fcmResult = await fcmService.sendMulticastNotification(
              fcmTokens,
              {
                title: deviceNotifData.title,
                body: deviceNotifData.message,
              },
              {
                type: deviceNotifData.type,
                entity_type: deviceNotifData.entity_type,
                entity_id: deviceNotifData.entity_id,
                notification_id: deviceNotifData.id?.toString() || "",
              }
            );

            if (fcmResult.success) {
              console.log(`✅ [DAY PLAN] FCM notification sent successfully to ${fcmResult.successCount} device(s)`);
            } else {
              console.error(`❌ [DAY PLAN] Failed to send FCM notification:`, fcmResult.error);
            }
          } else {
            console.log(`⚠️ [DAY PLAN] No FCM tokens found for employee ${data.employee_id}`);
          }
        } catch (fcmErr) {
          console.error("Error sending FCM notification for day plan:", fcmErr);
          // Don't fail the request if FCM fails
        }
      } catch (deviceNotifErr) {
        console.error("Error creating device notification for day plan:", deviceNotifErr);
        // Don't fail the request if device notification fails
      }
    }

    res.status(201).json({ message: "Day plan created", id });
  } catch (err) {
    console.error(err);
    res.status(400).json({ error: err.message });
  }
};

const getAllDayPlansForEmployee = async (req, res) => {
  try {
    const { employee_id } = req.query;
    if (!employee_id) {
      return res.status(400).json({ error: "Employee ID is required" });
    }
    const data = await DayPlan.getAllByEmployee(employee_id);
    res.json({ success: true, data });
  } catch (err) {
    console.error("Error fetching all day plans:", err);
    res.status(500).json({ error: err.message });
  }
};

const getAllPlans = async (req, res) => {
  try {
    const data = await DayPlan.getAll();
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const db = require("../config/db");

const getDayPlanLeadDetails = async (req, res) => {
  try {
    const { leadId } = req.params;

    const [rows] = await db.query(
      `
      SELECT 
        l.id,
        l.id AS lead_id,
        l.shop_name,
        l.person_name,
        l.phone,
        l.email,
        l.address,
        l.city,
        l.state,
        l.status,
        l.source,
        COALESCE(dp.status, 'Pending') AS plan_status,
        COALESCE(dp.remarks, '') AS instructions
      FROM leads l
      LEFT JOIN day_plan dp ON dp.lead_id = l.id AND dp.is_deleted = 0
      WHERE l.id = ? AND l.is_deleted = 0
      LIMIT 1
      `,
      [leadId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: "Lead not found" });
    }

    res.json(rows[0]);
  } catch (err) {
    console.error("❌ DayPlan Lead Details Error:", err);
    res.status(500).json({ error: err.message });
  }
};


const getPlansByEmployee = async (req, res) => {
  try {
    const data = await DayPlan.getByEmployee(req.params.employee_id);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const updatePlan = async (req, res) => {
  try {
    await DayPlan.update(req.params.id, req.body);
    res.json({ message: "Day plan updated" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const deletePlan = async (req, res) => {
  try {
    const result = await DayPlan.deleteById(req.params.id);
    res.json({ message: "Day plan deleted (soft delete)", affectedRows: result.affectedRows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const createMultiplePlans = async (req, res) => {
  try {
    // console.log("🔹 User from token:", req.user);
    // console.log("Received Plans:", req.body);
    const createdBy = req.user ? req.user.employee_id : null;
    const plans = req.body.map((p) => ({ ...p, created_by: createdBy }));
    const result = await DayPlan.createMultiple(plans);

    // Update Customer refer_by for each plan
    const db = require("../config/db"); // Ensure db is available
    const employeePlanMap = {}; // Track plans by employee_id

    for (const plan of plans) {
      if (plan.lead_id && plan.employee_id) {
        const [leadRows] = await db.query("SELECT customer_id FROM leads WHERE id = ?", [plan.lead_id]);
        if (leadRows.length > 0 && leadRows[0].customer_id) {
          await Customer.updateReferBy(leadRows[0].customer_id, plan.employee_id);
        }
      }

      // Group plans by employee_id for notifications
      if (plan.employee_id) {
        if (!employeePlanMap[plan.employee_id]) {
          employeePlanMap[plan.employee_id] = [];
        }
        employeePlanMap[plan.employee_id].push(plan);
      }
    }

    // Send notifications to each employee
    for (const [employeeId, employeePlans] of Object.entries(employeePlanMap)) {
      try {
        // Get unique dates for this employee
        const dates = [...new Set(employeePlans.map(p => p.plan_date))];
        const planCount = employeePlans.length;

        // Format dates for notification
        let dateText = '';
        if (dates.length === 1) {
          const planDate = new Date(dates[0]).toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'long',
            year: 'numeric'
          });
          dateText = planDate;
        } else {
          dateText = `${dates.length} dates`;
        }

        // Create device notification
        const deviceNotifData = {
          employee_id: employeeId.toString(),
          title: "New Day Plans Assigned",
          message: `You have been assigned ${planCount} new day plan${planCount > 1 ? 's' : ''} for ${dateText}. Check your day plan for details.`,
          type: "info",
          entity_id: result.message || null,
          entity_type: "day_plan"
        };

        // Save device notification to database
        await Notification.createDeviceNotification(deviceNotifData);
        console.log(`✅ [DAY PLAN] Device notification created for employee ${employeeId}`);

        // Emit socket event if available
        if (req.io) {
          req.io.emit(`device_notification_${employeeId}`, deviceNotifData);
          console.log(`📡 [DAY PLAN] Socket event emitted for employee ${employeeId}`);
        }

        // Send FCM push notification
        try {
          const fcmService = require("../services/fcmService");
          const fcmTokens = await Notification.getFCMTokens(employeeId.toString());

          console.log(`📱 [DAY PLAN] FCM Tokens for employee ${employeeId}:`, fcmTokens?.length || 0);

          if (fcmTokens && fcmTokens.length > 0) {
            console.log(`📱 [DAY PLAN] Sending FCM notification to ${fcmTokens.length} device(s)`);

            const fcmResult = await fcmService.sendMulticastNotification(
              fcmTokens,
              {
                title: deviceNotifData.title,
                body: deviceNotifData.message,
              },
              {
                type: deviceNotifData.type,
                entity_type: deviceNotifData.entity_type,
                entity_id: deviceNotifData.entity_id,
                notification_id: deviceNotifData.id?.toString() || "",
              }
            );

            if (fcmResult.success) {
              console.log(`✅ [DAY PLAN] FCM notification sent successfully to ${fcmResult.successCount} device(s)`);
            } else {
              console.error(`❌ [DAY PLAN] Failed to send FCM notification:`, fcmResult.error);
            }
          } else {
            console.log(`⚠️ [DAY PLAN] No FCM tokens found for employee ${employeeId}`);
          }
        } catch (fcmErr) {
          console.error("Error sending FCM notification for day plan:", fcmErr);
          // Don't fail the request if FCM fails
        }
      } catch (deviceNotifErr) {
        console.error(`Error creating device notification for employee ${employeeId}:`, deviceNotifErr);
        // Don't fail the request if device notification fails
      }
    }

    res.status(201).json(result);
  } catch (err) {
    console.error(err);
    res.status(400).json({ error: err.message });
  }
};

const getAssignedData = async (req, res) => {
  try {
    const employeeId = req.user.employee_id;
    const [rows] = await DayPlan.getByEmployee(employeeId); // ya agar tu employee_id de to getByEmployee
    res.json(rows);
  } catch (err) {
    console.error("Error fetching assigned data:", err.message);
    res.status(500).json({ message: "Error fetching day plan data" });
  }
};

const getPlansWithDetails = async (req, res) => {
  try {
    const data = await DayPlan.getWithFullDetails(req);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const addLeadToDayPlan = async (req, res) => {
  try {
    const { employee_id, plan_date, lead_id } = req.body;

    if (!employee_id || !plan_date || !lead_id) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const planId = await DayPlan.addLeadToPlan(employee_id, plan_date, lead_id);

    // Logic to update customer refer_by if needed (copied from createPlan)
    if (lead_id && employee_id) {
      const [leadRows] = await db.query("SELECT customer_id FROM leads WHERE id = ?", [lead_id]);
      if (leadRows.length > 0 && leadRows[0].customer_id) {
        await Customer.updateReferBy(leadRows[0].customer_id, employee_id);
      }
    }

    res.json({ message: "Lead added to day plan", planId });
  } catch (err) {
    console.error("Error adding lead to day plan:", err);
    res.status(500).json({ error: err.message });
  }
};

module.exports = {
  createPlan,
  deletePlan,
  getAllPlans,
  getPlansByEmployee,
  updatePlan,
  getAssignedData,
  createMultiplePlans,
  getPlansWithDetails,
  getDayPlanLeadDetails,
  addLeadToDayPlan,
  getAllDayPlansForEmployee
}