// /controllers/customer.controller.js
const Customer = require("../models/customer.model.js");
const Notification = require("../models/notification.model");

const getAllCustomers = async (req, res) => {
  try {
    const limit = req.query.limit ? parseInt(req.query.limit) : null;
    const offset = req.query.offset ? parseInt(req.query.offset) : null;
    const results = await Customer.getAll(limit, offset);
    res.json(results);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const getCustomerById = async (req, res) => {
  try {
    const rows = await Customer.getById(req.params.id);
    if (rows.length === 0) {
      return res.status(404).json({ message: "Customer not found" });
    }
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const saveCustomerAllData = async (req, res) => {
  try {
    const { brandCustomerId, shops } = req.body;

    if (!brandCustomerId) {
      return res.status(400).json({ message: "Brand customer ID required" });
    }
    const statusRow = await Customer.checkBrandCustomerStatus(brandCustomerId);

    if (!statusRow) {
      return res.status(404).json({ message: "Brand customer not found" });
    }

    if (statusRow.status === "converted") {
      return res.status(200).json({
        alreadySaved: true,
        message: "Customer already saved as customer",
      });
    }

    const shop = shops?.[0] || {};
    const email = shop.email?.trim() || `auto_${Date.now()}@system.local`;

    const result = await Customer.create({
      name: shop.owner_name || "New Customer",
      email,
      phone: shop.phone || null,
      state: shop.shop_state || null,
      city: shop.shop_city || null,
      address: shop.shop_address || null,
    });

    const newId = result.insertId;
    const customerCode = `CUS${String(newId).padStart(3, "0")}`;

    await Customer.updateCode(newId, customerCode);
    await Customer.markAsCustomer(customerCode);
    await Customer.updateKYCStatus(customerCode, "verified");
    await Customer.markBrandNewAsConverted(brandCustomerId);

    return res.status(201).json({
      success: true,
      message: "Customer saved successfully",
      customerCode,
    });

  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Internal server error" });
  }
};

const createCustomer = async (req, res) => {
  try {
    const { name, email, phone, state, city, address, refer_by } = req.body;

    const byEmail = await Customer.getByEmail(email);
    if (byEmail.length > 0) {
      return res.status(400).json({ message: "Email already exists" });
    }

    if (phone) {
      const byPhone = await Customer.getByPhone(phone);
      if (byPhone.length > 0) {
        return res.status(400).json({ message: "Phone already exists" });
      }
    }

    const created_by = req.user ? req.user.id : null;

    const result = await Customer.create({
      name,
      email,
      phone,
      state,
      city,
      address,
      refer_by,
      created_by,
    });

    const newId = result.insertId;
    const customerCode = `CUS${String(newId).padStart(3, "0")}`;

    await Customer.updateCode(newId, customerCode);
    await Customer.markAsCustomer(customerCode);
    await Customer.updateKYCStatus(customerCode, "verified");

    res.status(201).json({
      message: "Customer created",
      customerId: newId,
      customerCode,
    });

    // Create Notification
    try {
      const notifData = {
        title: "New Customer Added",
        message: `Customer ${name} has been added by ${req.user ? req.user.id : "Mobile App"}`,
        type: "success",
        entity_id: customerCode,
        entity_type: "customer",
      };
      await Notification.create(notifData);

      if (req.io) {
        req.io.emit("new_customer", notifData);
      }
    } catch (notifErr) {
      console.error("Notification Error:", notifErr);
    }
  } catch (err) {
    if (err && err.code === "ER_DUP_ENTRY") {
      return res.status(400).json({ message: "Email/Phone already exists" });
    }
    res.status(500).json({ message: err.message });
  }
};

const updateCustomer = async (req, res) => {
  try {
    const id = req.params.id;

    let current = await Customer.getById(id);
    if (current.length === 0) {
      current = await Customer.getByCode(id);
      if (current.length === 0) {
        return res.status(404).json({ message: "Customer not found" });
      }

      const actualId = current[0].id;
      const incoming = { ...current[0], ...req.body };

      if (incoming.email) {
        const byEmail = await Customer.getByEmail(incoming.email);
        if (byEmail.length > 0 && Number(byEmail[0].id) !== Number(actualId)) {
          return res.status(400).json({ message: "Email already exists" });
        }
      }

      if (incoming.phone) {
        const byPhone = await Customer.getByPhone(incoming.phone);
        if (byPhone.length > 0 && Number(byPhone[0].id) !== Number(actualId)) {
          return res.status(400).json({ message: "Phone already exists" });
        }
      }

      await Customer.update(actualId, incoming);
      return res.json({ message: "Customer updated successfully" });
    }

    const incoming = { ...current[0], ...req.body };

    if (incoming.email) {
      const byEmail = await Customer.getByEmail(incoming.email);
      if (byEmail.length > 0 && Number(byEmail[0].id) !== Number(id)) {
        return res.status(400).json({ message: "Email already exists" });
      }
    }

    if (incoming.phone) {
      const byPhone = await Customer.getByPhone(incoming.phone);
      if (byPhone.length > 0 && Number(byPhone[0].id) !== Number(id)) {
        return res.status(400).json({ message: "Phone already exists" });
      }
    }

    await Customer.update(id, incoming);
    res.json({ message: "Customer updated successfully" });

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const deleteCustomer = async (req, res) => {
  try {
    const id = req.params.id;
    const current = await Customer.getById(id);

    if (current.length === 0) {
      return res.status(404).json({ message: "Customer not found" });
    }

    await Customer.delete(id);
    res.json({ message: "Customer deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const restoreCustomer = async (req, res) => {
  try {
    const id = req.params.id;
    const result = await Customer.restore(id);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Customer not found or already active" });
    }

    res.json({ message: "Customer restored successfully" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const getCustomersByEmployee = async (req, res) => {
  try {
    const employeeId = req.params.employeeId;
    const {
      page = 1,
      limit = 10,
      search = '',
      sortBy = 'created_at',
      sortOrder = 'DESC',
      startDate,
      endDate,
      status
    } = req.query;

    const options = {
      limit: parseInt(limit),
      offset: (parseInt(page) - 1) * parseInt(limit),
      search,
      sortBy: sortBy === 'date' ? 'created_at' : sortBy,
      sortOrder,
      startDate,
      endDate,
      status
    };

    const results = await Customer.getByEmployeeId(employeeId, options);

    res.json({
      success: true,
      data: results,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        count: results.length
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const getCustomerStats = async (req, res) => {
  try {
    const employeeId = req.user.id;
    const { search = '', startDate, endDate } = req.query;

    const options = {
      search,
      startDate,
      endDate
    };

    const stats = await Customer.getStatsByEmployee(employeeId, options);
    res.json({
      success: true,
      data: stats
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const bulkCreateCustomer = async (req, res) => {
  try {
    const { name, email, phone, state, city, address, refer_by } = req.body;

    const cleanedPhone = String(phone).trim().replace(/[\s-()]/g, "");
    const finalEmail = email?.trim() || `bulk_${cleanedPhone}@bulkupload.local`;
    const created_by = req.user ? req.user.id : null;

    const result = await Customer.create({
      name,
      email: finalEmail,
      phone: cleanedPhone,
      state,
      city,
      address,
      refer_by,
      created_by,
    });

    const newId = result.insertId;
    const customerCode = `CUS${String(newId).padStart(3, "0")}`;
    await Customer.updateCode(newId, customerCode);

    res.status(201).json({
      message: "Customer created",
      customerId: newId,
      customerCode,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = {
  getAllCustomers,
  getCustomerById,
  saveCustomerAllData,
  createCustomer,
  updateCustomer,
  deleteCustomer,
  restoreCustomer,
  getCustomersByEmployee,
  getCustomerStats,
  bulkCreateCustomer,
};
