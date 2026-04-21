const db = require("../config/db");

(async () => {
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS day_plan (
        id INT AUTO_INCREMENT PRIMARY KEY,
        employee_id VARCHAR(100) NOT NULL,
        plan_date DATE NOT NULL,
        lead_id INT NULL,
        vehicle_id INT NULL,
        remarks TEXT NULL,
        status ENUM('Pending', 'In Progress', 'Completed', 'Cancelled') DEFAULT 'Pending',
        created_by VARCHAR(100) NOT NULL,
        is_deleted TINYINT(1) DEFAULT 0,
        deleted_at TIMESTAMP NULL DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
        CONSTRAINT fk_dayplan_employee FOREIGN KEY (employee_id) REFERENCES employees(id)
          ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT fk_dayplan_lead FOREIGN KEY (lead_id) REFERENCES leads(id)
          ON DELETE SET NULL ON UPDATE CASCADE,
        CONSTRAINT fk_dayplan_createdby FOREIGN KEY (created_by) REFERENCES employees(id)
          ON DELETE CASCADE ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
    `);
    console.log(" day_plan table ready");
  } catch (err) {
    console.error(" Error creating day_plan table:", err.message);
  }
})();

const DayPlan = {
  //  Create plan
  create: async (data) => {
    const {
      employee_id,
      plan_date,
      lead_id,
      remarks,
      created_by,
      vehicle_id,
    } = data;

    // Vehicle assignment check (no vehicle can be assigned twice on same date)
    const [vehicleAssigned] = await db.query(
      `SELECT id, employee_id FROM day_plan
       WHERE vehicle_id = ? AND plan_date = ? AND employee_id != ? AND is_deleted = 0`,
      [vehicle_id, plan_date, employee_id]
    );

    if (vehicleAssigned.length > 0) {
      const existing = vehicleAssigned[0];
      throw new Error(`Vehicle already assigned to employee ID ${existing.employee_id} for ${plan_date}`);
    }

    const [result] = await db.query(
      `INSERT INTO day_plan (employee_id, plan_date, lead_id, remarks, created_by, vehicle_id)
     VALUES (?, ?, ?, ?, ?, ?)`,
      [
        employee_id,
        plan_date,
        lead_id || null,
        remarks || null,
        created_by || null,
        vehicle_id || null,
      ]
    );

    return result.insertId;
  },

  createMultiple: async (plans) => {
    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();

      //  Assuming all plans are for same employee, date & vehicle
      const { employee_id, plan_date, vehicle_id, remarks, created_by } = plans[0];

      // Collect all lead_ids and shop_ids from payload
      const leadIds = plans
        .filter((p) => p.lead_id)
        .map((p) => p.lead_id)
        .join(",");

      const shopIds = plans
        .filter((p) => p.shop_id)
        .map((p) => p.shop_id)
        .join(",");

      //  Check if vehicle already assigned to another employee
      const [vehicleAssigned] = await connection.query(
        `SELECT id, employee_id FROM day_plan
         WHERE vehicle_id = ? AND plan_date = ? AND employee_id != ? AND is_deleted = 0`,
        [vehicle_id, plan_date, employee_id]
      );

      if (vehicleAssigned.length > 0) {
        const existing = vehicleAssigned[0];
        throw new Error(`Vehicle already assigned to employee ID ${existing.employee_id} for ${plan_date}`);
      }

      //  Insert one single plan for all selected leads/shops
      await connection.query(
        `INSERT INTO day_plan 
         (employee_id, plan_date, lead_id, shop_ids, remarks, created_by, vehicle_id)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          employee_id,
          plan_date,
          leadIds || null,
          shopIds || null,
          remarks || null,
          created_by || null,
          vehicle_id || null,
        ]
      );

      await connection.commit();
      connection.release();

      return { message: "Day plan created successfully" };
    } catch (err) {
      await connection.rollback();
      connection.release();
      throw err;
    }
  },

  //  Get all (ignore soft deleted)
  getAll: async () => {
    const [rows] = await db.query(`
      SELECT dp.*, 
             e.name AS employee_name,
             l.shop_name AS lead_name,
             l.shop_name,
             l.person_name AS customer_name,
             l.address AS shop_address,
             v.vehicle_number AS vehicle_number, 
             v.vehicle_type AS vehicle_type
      FROM day_plan dp
      LEFT JOIN employees e ON dp.employee_id = e.id
      LEFT JOIN leads l ON dp.lead_id = l.id
      LEFT JOIN vehicles v ON dp.vehicle_id = v.id 
      WHERE dp.is_deleted = 0
      ORDER BY dp.plan_date DESC
    `);
    return rows;
  },

  getWithFullDetails: async (req) => {
    const { date, employee_id } = req.query;
    let query = `
      SELECT dp.*, 
             v.vehicle_number, v.vehicle_type
      FROM day_plan dp
      LEFT JOIN vehicles v ON dp.vehicle_id = v.id 
      WHERE dp.is_deleted = 0
    `;

    const params = [];

    if (date) {
      query += ` AND dp.plan_date = ?`;
      params.push(date);
    }

    if (employee_id) {
      query += ` AND dp.employee_id = ?`;
      params.push(employee_id);
    }

    query += ` ORDER BY dp.plan_date DESC`;

    const [rows] = await db.query(query, params);

    // Extract all unique lead IDs from all plans
    const allLeadIds = new Set();
    rows.forEach(row => {
      if (row.lead_id) {
        // Handle both number and comma-separated string
        const ids = row.lead_id.toString().split(',');
        ids.forEach(id => {
          const trimmed = id.trim();
          if (trimmed) allLeadIds.add(trimmed);
        });
      }
    });

    if (allLeadIds.size === 0) {
      return rows.map(r => ({ ...r, leads: [] }));
    }

    // Fetch details for these leads
    const [leads] = await db.query(`
      SELECT id, shop_name, person_name, phone, email, address, city, state, postal_code, lat, lng, status AS lead_status 
      FROM leads 
      WHERE id IN (?)
    `, [Array.from(allLeadIds)]);

    // Fetch shop visits for these leads on the specified date to get actual visit status
    let shopVisitsMap = {};
    if (date && employee_id) {
      const [shopVisits] = await db.query(`
        SELECT sv.id as visit_id, sv.shop_id, sv.check_in_time, sv.check_out_time, sv.emp_selfie_pic
        FROM shop_visits sv
        WHERE sv.employee_id = ?
        AND DATE(sv.check_in_time) = ?
        AND sv.shop_id IN (?)
      `, [employee_id, date, Array.from(allLeadIds)]);

      // Map visits by shop_id for easy lookup
      shopVisits.forEach(visit => {
        shopVisitsMap[visit.shop_id] = visit;
      });
    }

    // Map leads by ID for easy lookup
    const leadsMap = {};
    leads.forEach(l => {
      // Determine visit status for this lead
      const visit = shopVisitsMap[l.id];
      let visitStatus = 'Pending';
      let visitId = null;
      let checkInTime = null;
      let checkOutTime = null;
      let empSelfiePic = null;

      if (visit) {
        visitId = visit.visit_id;
        checkInTime = visit.check_in_time;
        checkOutTime = visit.check_out_time;
        empSelfiePic = visit.emp_selfie_pic;

        if (visit.check_out_time) {
          visitStatus = 'Completed';
        } else {
          visitStatus = 'Checked In';
        }
      }

      leadsMap[l.id] = {
        ...l,
        visit_status: visitStatus,
        visitId: visitId,
        checkInTime: checkInTime,
        checkOutTime: checkOutTime,
        empSelfiePic: empSelfiePic
      };
    });

    // Attach leads to each day plan
    const result = rows.map(row => {
      const rowLeadIds = row.lead_id ? row.lead_id.toString().split(',') : [];
      const assignedLeads = rowLeadIds
        .map(id => leadsMap[id.trim()])
        .filter(l => l); // Filter out any undefineds (if lead not found)

      return {
        ...row,
        leads: assignedLeads
      };
    });

    return result;
  },

  getByEmployee: async (employee_id) => {
    const [rows] = await db.query(`
      SELECT dp.*,
             l.shop_name AS lead_name,
             l.id AS lead_shop_id,
             l.shop_name,
             l.person_name AS customer_name,
             l.address AS shop_address,
             v.vehicle_number, v.vehicle_type
      FROM day_plan dp
      LEFT JOIN leads l ON dp.lead_id = l.id
      LEFT JOIN vehicles v ON dp.vehicle_id = v.id
      WHERE dp.employee_id = ? AND dp.is_deleted = 0
      ORDER BY dp.plan_date DESC
    `, [employee_id]);
    return rows;
  },

  //  Update plan
  update: async (id, data) => {
    const fields = Object.keys(data).map((key) => `${key} = ?`).join(", ");
    const values = Object.values(data);
    await db.query(
      `UPDATE day_plan SET ${fields}, updated_at = NOW() WHERE id = ? AND is_deleted = 0`,
      [...values, id]
    );
  },

  deleteById: async (id) => {
    const [plan] = await db.query("SELECT vehicle_id FROM day_plan WHERE id = ?", [id]);

    const [result] = await db.query(
      `UPDATE day_plan SET is_deleted = 1, deleted_at = NOW() WHERE id = ? AND is_deleted = 0`,
      [id]
    );

    // optional: mark vehicle as free (if you track assigned status later)
    // if (plan[0]?.vehicle_id) {
    //   await db.query("UPDATE vehicles SET status = 'active' WHERE id = ?", [plan[0].vehicle_id]);
    // }

    return result;
  },

  addLeadToPlan: async (employee_id, plan_date, lead_id) => {
    // Find existing plan for today
    const [existing] = await db.query(
      `SELECT id, lead_id FROM day_plan 
       WHERE employee_id = ? AND plan_date = ? AND is_deleted = 0 
       ORDER BY id DESC LIMIT 1`, // Get latest if multiple
      [employee_id, plan_date]
    );

    if (existing.length === 0) {
      throw new Error("No day plan found for this date to append to.");
    }

    const plan = existing[0];
    let currentLeads = plan.lead_id ? plan.lead_id.toString() : "";

    // Check if it's already in there to avoid duplicates
    const leadsArray = currentLeads ? currentLeads.split(',').map(s => s.trim()) : [];

    if (!leadsArray.includes(lead_id.toString())) {
      leadsArray.push(lead_id);
      const newLeadsStr = leadsArray.join(',');

      await db.query(
        `UPDATE day_plan SET lead_id = ?, updated_at = NOW() WHERE id = ?`,
        [newLeadsStr, plan.id]
      );
    }

    return plan.id;
  },

  getAllByEmployee: async (employeeId) => {
    // 1. Get basic plan info
    const [plans] = await db.query(`
      SELECT dp.*, 
             v.vehicle_number, v.vehicle_type
      FROM day_plan dp
      LEFT JOIN vehicles v ON dp.vehicle_id = v.id 
      WHERE dp.employee_id = ? AND dp.is_deleted = 0
      ORDER BY dp.plan_date DESC
    `, [employeeId]);

    if (plans.length === 0) return [];

    // 2. Collect all unique Lead IDs from all plans
    let allLeadIds = new Set();
    plans.forEach(p => {
      if (p.lead_id) {
        // lead_id can be "1,2,3" or just "1" or integer 1
        const ids = p.lead_id.toString().split(',');
        ids.forEach(id => {
          const trimmed = id.trim();
          if (trimmed) allLeadIds.add(trimmed);
        });
      }
    });

    if (allLeadIds.size === 0) {
      return plans.map(p => ({ ...p, leads: [] }));
    }

    const leadIdsArray = Array.from(allLeadIds);

    // 3. Fetch details for these leads
    const [leadsData] = await db.query(`
      SELECT id, shop_name, person_name, phone, email, address, city, state, postal_code, lat, lng, status as lead_status
      FROM leads 
      WHERE id IN (?)
    `, [leadIdsArray]);

    const leadsMap = {};
    leadsData.forEach(l => { leadsMap[l.id] = l; });

    // 4. Fetch visit status for these leads on the specific plan dates
    // We need to check shop_visits for (employee_id, date, lead_id)
    // To do this efficiently, we can fetch all visits for this employee 
    // within the date range of the plans, or just for all time if dataset isn't huge.
    // Let's fetch visits for the dates in the plans.

    const uniqueDates = [...new Set(plans.map(p => {
      const d = new Date(p.plan_date);
      return d.toISOString().split('T')[0];
    }))];

    let visitsMap = {}; // key: "date_leadId" -> visit data

    if (uniqueDates.length > 0) {
      const [visits] = await db.query(`
            SELECT id as visit_id, shop_id, check_in_time, check_out_time, emp_selfie_pic, created_at
            FROM shop_visits
            WHERE employee_id = ? 
            AND DATE(created_at) IN (?)
            AND shop_id IN (?)
        `, [employeeId, uniqueDates, leadIdsArray]);

      visits.forEach(v => {
        const dateStr = new Date(v.created_at).toISOString().split('T')[0];
        const key = `${dateStr}_${v.shop_id}`;
        // If multiple visits, take the latest one or handle as list. 
        // For simple status, just overriding is often enough or taking last.
        visitsMap[key] = v;
      });
    }

    // 5. Attach leads and visit status to each plan
    const result = plans.map(p => {
      const pDate = new Date(p.plan_date).toISOString().split('T')[0];

      let planLeads = [];
      if (p.lead_id) {
        const ids = p.lead_id.toString().split(',');
        planLeads = ids.map(id => {
          const lid = id.trim();
          const leadDef = leadsMap[lid];
          if (!leadDef) return null;

          // Check visit status
          const vKey = `${pDate}_${lid}`;
          const visit = visitsMap[vKey];

          let visit_status = 'Pending';
          let checkInTime = null;
          let checkOutTime = null;

          if (visit) {
            checkInTime = visit.check_in_time;
            checkOutTime = visit.check_out_time;
            if (checkOutTime) visit_status = 'Completed';
            else if (checkInTime) visit_status = 'In Progress';
          }

          return {
            ...leadDef,
            visit_status,
            checkInTime,
            checkOutTime,
            visitId: visit ? visit.visit_id : null
          };
        }).filter(Boolean);
      }

      return {
        ...p,
        leads: planLeads
      };
    });

    return result;
  },

};
module.exports = DayPlan;
