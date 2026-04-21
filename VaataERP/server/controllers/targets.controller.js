const Targets = require("../models/targets.model");
const Notification = require("../models/notification.model");
const db = require("../config/db"); // for direct queries
const { sendMulticastNotification } = require("../services/fcmService"); // Import FCM service
// const moment = require("moment"); // optional, use if installed or replace with native Date

// helpers
async function getCompletedVisits(employee_id, month) {
  // month = 'YYYY-MM'
  
  const [rows] = await db.query(
    `SELECT COUNT(*) AS completed_sum
     FROM shop_visits
     WHERE employee_id = ?
       AND DATE_FORMAT(check_in_time, '%Y-%m') = ?
       AND check_out_time IS NOT NULL
    `,
    [employee_id, month]
  );

  return rows?.[0]?.completed_sum ? parseInt(rows[0].completed_sum, 10) : 0;
}

// Helper to send FCM Push Notification
async function sendPushToEmployee(employeeId, title, message, type = 'target') {
  try {
    const [tokenRows] = await db.query(
      `SELECT fcm_token FROM fcm_tokens WHERE employee_id = ?`,
      [employeeId]
    );

    if (tokenRows.length > 0) {
      const tokens = tokenRows.map(r => r.fcm_token);
      await sendMulticastNotification(
        tokens,
        { title, body: message },
        { type, entity_type: 'target' }
      );
      console.log(`Push notification sent to employee ${employeeId}`);
    }
  } catch (e) {
    console.error(`Error sending push to employee ${employeeId}:`, e);
  }
}

exports.getAllTargets = async (req, res) => {
  try {
    const { employee_id, month } = req.query;
    const rows = await Targets.getAll({ employee_id, month });
    res.json(rows);
  } catch (err) {
    console.error("Error fetching targets:", err);
    res.status(500).json({ error: "Internal Server Error" });
  }
};

exports.getTargetById = async (req, res) => {
  try {
    const id = req.params.id;
    const data = await Targets.getById(id);
    if (!data) return res.status(404).json({ error: "Not found" });
    res.json(data);
  } catch (err) {
    console.error("Error fetching target:", err);
    res.status(500).json({ error: "Internal Server Error" });
  }
};

exports.createTarget = async (req, res) => {
  try {
    const data = req.body;
    // expected fields: employee_id, month (YYYY-MM), target_visits, notes, status
    const result = await Targets.create(data);

    // Create Notification for the specific employee
    try {
      const notifData = {
        employee_id: data.employee_id,
        title: "New Target Assigned",
        message: `Your target for ${data.month} has been set to ${data.target_visits} visits.`,
        type: "target",
        entity_id: result.insertId,
        entity_type: "target"
      };

      await Notification.createDeviceNotification(notifData);

      // Send Push Notification
      await sendPushToEmployee(data.employee_id, notifData.title, notifData.message);

      // Emit via socket
      if (req.io) {
        req.io.emit(`device_notification_${data.employee_id}`, notifData);
      }
    } catch (notifErr) {
      console.error("Error creating target notification:", notifErr);
    }

    res.status(201).json({
      message: "Target created",
      id: result.insertId,
      target_code: result.target_code,
    });
  } catch (err) {
    console.error("Error creating target:", err);
    res.status(500).json({ error: "Failed to create target" });
  }
};

exports.updateTarget = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });

    // clone body and remove protected fields if present
    const data = { ...req.body };
    delete data.id;
    delete data.target_code;

    // optional: convert numeric strings to numbers
    if (data.target_visits !== undefined) {
      data.target_visits = parseInt(data.target_visits, 10) || 0;
    }

    const result = await Targets.updateById(id, data);

    if (!result || result.affectedRows === 0) {
      return res.status(404).json({ message: "No record updated (maybe id not found or nothing to update)" });
    }

    // Create Notification for target update
    try {
      const updatedTarget = await Targets.getById(id);
      if (updatedTarget) {
        const notifData = {
          employee_id: updatedTarget.employee_id,
          title: "Target Updated",
          message: `Your target for ${updatedTarget.month} has been updated to ${updatedTarget.target_visits} visits.`,
          type: "target",
          entity_id: id,
          entity_type: "target"
        };

        await Notification.createDeviceNotification(notifData);

        // Send Push Notification
        await sendPushToEmployee(updatedTarget.employee_id, notifData.title, notifData.message);

        if (req.io) {
          req.io.emit(`device_notification_${updatedTarget.employee_id}`, notifData);
        }
      }
    } catch (notifErr) {
      console.error("Error creating target update notification:", notifErr);
    }

    res.json({ message: "Target updated" });
  } catch (err) {
    console.error("Error updating target:", err);
    res.status(500).json({ error: "Failed to update target" });
  }
};

exports.softDeleteTarget = async (req, res) => {
  try {
    const id = req.params.id;

    // Fetch target first to get employee_id for real-time update
    const target = await Targets.getById(id);

    await Targets.softDelete(id);

    // Delete corresponding notifications
    try {
      await Notification.deleteByEntity(id, 'target');
      await db.query("DELETE FROM device_notifications WHERE entity_id = ? AND entity_type = 'target'", [id]);

      if (target) {
        // Send Push Notification for Deletion
        await sendPushToEmployee(target.employee_id, "Target Removed", `Your target for ${target.month} has been removed.`);

        // Emit update via socket to inform mobile app to refresh
        if (req.io) {
          req.io.emit(`device_notification_${target.employee_id}`, { type: 'refresh' });
        }
      }
    } catch (notifErr) {
      console.error("Error deleting target notifications:", notifErr);
    }

    res.json({ message: "Target deleted (soft)" });
  } catch (err) {
    console.error("Error deleting target:", err);
    res.status(500).json({ error: "Failed to delete target" });
  }
};

exports.deleteTarget = async (req, res) => {
  try {
    const id = req.params.id;

    // Fetch target first to get employee_id for real-time update
    const target = await Targets.getById(id);

    await Targets.delete(id);

    // Delete corresponding notifications
    try {
      await Notification.deleteByEntity(id, 'target');
      await db.query("DELETE FROM device_notifications WHERE entity_id = ? AND entity_type = 'target'", [id]);

      if (target) {
        // Send Push Notification for Deletion
        await sendPushToEmployee(target.employee_id, "Target Removed", `Your target for ${target.month} has been removed.`);

        // Emit update via socket to inform mobile app to refresh
        if (req.io) {
          req.io.emit(`device_notification_${target.employee_id}`, { type: 'refresh' });
        }
      }
    } catch (notifErr) {
      console.error("Error deleting target notifications permanently:", notifErr);
    }

    res.json({ message: "Target permanently deleted" });
  } catch (err) {
    console.error("Error permanently deleting target:", err);
    res.status(500).json({ error: "Failed to delete target permanently" });
  }
};

exports.getMonthlyReport = async (req, res) => {
  try {
    // accepts employee_id and month (YYYY-MM). if employee_id not provided, return aggregated per employee
    const { employee_id, month } = req.query;
    if (!month) return res.status(400).json({ error: "month (YYYY-MM) is required" });

    if (employee_id) {
      // single-employee report
      const targets = await Targets.getAll({ employee_id, month });
      if (!targets || targets.length === 0) {
        return res.json({
          employee_id,
          month,
          target: 0,
          completed: 0,
          remaining: 0,
          achievement_percent: 0,
          avg_per_day: 0,
        });
      }

      // sum targets for that employee-month (usually one row but just in case)
      const totalTarget = targets.reduce((s, t) => s + (t.target_visits || 0), 0);
      const completed = await getCompletedVisits(employee_id, month);
      const remaining = Math.max(0, totalTarget - completed);

      // calculate days in month
      const parts = month.split("-");
      const year = parseInt(parts[0], 10);
      const mon = parseInt(parts[1], 10);
      const days = new Date(year, mon, 0).getDate();

      const avg_per_day = Math.ceil((remaining > 0 ? remaining : 0) / Math.max(1, days - (new Date().getDate() - 1)));
      const achievement_percent = totalTarget === 0 ? 0 : Math.round((completed / totalTarget) * 100);

      return res.json({
        employee_id,
        month,
        target: totalTarget,
        completed,
        remaining,
        achievement_percent,
        avg_per_day,
      });
    } else {
      // aggregated report for all employees who have targets in that month
      const rows = await Targets.getAll({ month });
      // Group by employee
      const group = {};
      for (const t of rows) {
        const emp = t.employee_id;
        group[emp] = group[emp] || 0;
        group[emp] += (t.target_visits || 0);
      }

      const result = [];
      for (const empId of Object.keys(group)) {
        const totalTarget = group[empId];
        const completed = await getCompletedVisits(empId, month);
        const remaining = Math.max(0, totalTarget - completed);
        const achievement_percent = totalTarget === 0 ? 0 : Math.round((completed / totalTarget) * 100);
        result.push({
          employee_id: empId,
          month,
          target: totalTarget,
          completed,
          remaining,
          achievement_percent,
        });
      }

      return res.json(result);
    }
  } catch (err) {
    console.error("Error generating monthly report:", err);
    res.status(500).json({ error: "Failed to generate report" });
  }
};

exports.getWeeklyReport = async (req, res) => {
  try {
    const { employee_id, month } = req.query;
    if (!month) return res.status(400).json({ error: "Month is required" });

    // 1. Get Total Target for the month
    let totalTarget = 0;
    if (employee_id) {
      const targets = await Targets.getAll({ employee_id, month });
      totalTarget = targets.reduce((s, t) => s + (t.target_visits || 0), 0);
    } else {
      const targets = await Targets.getAll({ month });
      totalTarget = targets.reduce((s, t) => s + (t.target_visits || 0), 0);
    }

    // 2. Calculate Weekly Target (Base)
    const baseWeekly = Math.floor(totalTarget / 4);
    const remainder = totalTarget % 4;

    let targetW1 = baseWeekly;
    let targetW2 = baseWeekly;
    let targetW3 = baseWeekly;
    let targetW4 = baseWeekly + remainder;


    // 3. Get Actual Visits (Check-in + Check-out)
    let sql = `
      SELECT DATE(check_in_time) AS date
      FROM shop_visits
      WHERE DATE_FORMAT(check_in_time, '%Y-%m') = ?
      AND check_out_time IS NOT NULL
    `;

    const params = [month];

    if (employee_id) {
      sql += ` AND employee_id = ?`;
      params.push(employee_id);
    }

    const [rows] = await db.query(sql, params);

    // 4. Count Actual per Week
    let actualW1 = 0, actualW2 = 0, actualW3 = 0, actualW4 = 0;

    rows.forEach(({ date }) => {
      const day = Number(date.split("-")[2]);
      if (day >= 1 && day <= 7) actualW1++;
      else if (day >= 8 && day <= 14) actualW2++;
      else if (day >= 15 && day <= 21) actualW3++;
      else actualW4++;
    });

    // 5. Backward Filling Logic
    // "Next week me asign target se jyda target complete kar diye to unko jo jyda count huye h unko ham piche kisi bhi week me remaining target ko idher jod lenege"

    // Helper to distribute surplus to previous weeks
    const distributeSurplus = (surplus, ...prevWeeks) => {
      let remainingSurplus = surplus;
      for (let i = 0; i < prevWeeks.length; i++) {
        const weekObj = prevWeeks[i]; // { target, actual } ref
        if (remainingSurplus <= 0) break;

        const deficit = weekObj.target - weekObj.actual;
        if (deficit > 0) {
          const fill = Math.min(deficit, remainingSurplus);
          weekObj.actual += fill;
          remainingSurplus -= fill;
        }
      }
      return remainingSurplus; // Return unused surplus (stays in current week effectively, or just ignored as extra)
    };

    let effW1 = actualW1;
    let effW2 = actualW2;
    let effW3 = actualW3;
    let effW4 = actualW4;

    // Week 2 Surplus -> Week 1
    if (effW2 > targetW2) {
      const surplus = effW2 - targetW2;
      const deficitW1 = Math.max(0, targetW1 - effW1);
      const transfer = Math.min(surplus, deficitW1);
      effW1 += transfer;
      effW2 -= transfer;
    }

    // Week 3 Surplus -> Week 1, Week 2
    if (effW3 > targetW3) {
      let surplus = effW3 - targetW3;

      // Fill W1 first
      const deficitW1 = Math.max(0, targetW1 - effW1);
      const transferW1 = Math.min(surplus, deficitW1);
      effW1 += transferW1;
      surplus -= transferW1;
      effW3 -= transferW1;

      // Fill W2 next
      if (surplus > 0) {
        const deficitW2 = Math.max(0, targetW2 - effW2);
        const transferW2 = Math.min(surplus, deficitW2);
        effW2 += transferW2;
        surplus -= transferW2;
        effW3 -= transferW2;
      }
    }

    // Week 4 Surplus -> Week 1, Week 2, Week 3
    if (effW4 > targetW4) {
      let surplus = effW4 - targetW4;

      // Fill W1
      const deficitW1 = Math.max(0, targetW1 - effW1);
      const transferW1 = Math.min(surplus, deficitW1);
      effW1 += transferW1;
      surplus -= transferW1;
      effW4 -= transferW1;

      // Fill W2
      if (surplus > 0) {
        const deficitW2 = Math.max(0, targetW2 - effW2);
        const transferW2 = Math.min(surplus, deficitW2);
        effW2 += transferW2;
        surplus -= transferW2;
        effW4 -= transferW2;
      }

      // Fill W3
      if (surplus > 0) {
        const deficitW3 = Math.max(0, targetW3 - effW3);
        const transferW3 = Math.min(surplus, deficitW3);
        effW3 += transferW3;
        surplus -= transferW3;
        effW4 -= transferW3;
      }
    }

    return res.json({
      month,
      employee_id: employee_id || "All",
      week1: { target: targetW1, achieved: effW1, original_achieved: actualW1 },
      week2: { target: targetW2, achieved: effW2, original_achieved: actualW2 },
      week3: { target: targetW3, achieved: effW3, original_achieved: actualW3 },
      week4: { target: targetW4, achieved: effW4, original_achieved: actualW4 },
      totalTarget,
      totalAchieved: effW1 + effW2 + effW3 + effW4 // Should match total actuals
    });

  } catch (err) {
    console.error("Error in weekly report:", err);
    res.status(500).json({ error: "Failed to generate weekly report" });
  }
};

exports.getPreviousMonthsReport = async (req, res) => {
  try {
    const { employee_id, month } = req.query;

    if (!month) return res.status(400).json({ error: "month (YYYY-MM) is required" });
    if (!employee_id) return res.status(400).json({ error: "employee_id is required" });

    // Calculate previous 3 months
    const [year, mon] = month.split("-").map(Number);
    const currentDate = new Date(year, mon - 1, 1); // month is 0-indexed in Date

    const previousMonths = [];
    for (let i = 1; i <= 3; i++) {
      const prevDate = new Date(currentDate);
      prevDate.setMonth(prevDate.getMonth() - i);
      const prevYear = prevDate.getFullYear();
      const prevMonth = (prevDate.getMonth() + 1).toString().padStart(2, "0");
      previousMonths.push(`${prevYear}-${prevMonth}`);
    }

    // Get data for each previous month
    const results = [];
    for (const prevMonth of previousMonths) {
      // Get target for this month
      const targets = await Targets.getAll({ employee_id, month: prevMonth });
      const totalTarget = targets.reduce((s, t) => s + (t.target_visits || 0), 0);

      // Get completed visits
      const achieved = await getCompletedVisits(employee_id, prevMonth);

      // Calculate achievement percentage
      const achievement_percent = totalTarget === 0 ? 0 : Math.round((achieved / totalTarget) * 100);

      results.push({
        month: prevMonth,
        target: totalTarget,
        achieved: achieved,
        achievement_percent: achievement_percent
      });
    }

    return res.json({
      employee_id: employee_id.toString(),
      current_month: month,
      previous_months: results
    });

  } catch (err) {
    console.error("Error generating previous months report:", err);
    res.status(500).json({ error: "Failed to generate previous months report" });
  }
};