//  controllers/address.controller.js
const Address = require("../models/address.model.js");
const Customer = require("../models/customer.model.js");

const createAddressForCustomer = async (req, res) => {
  try {
    const customerId = req.params.customerId;

    const exists = await Customer.getById(customerId);
    if (exists.length === 0) {
      return res.status(404).json({ message: "Customer not found" });
    }

    const {
      address_line1,
      address_line2,
      city,
      state,
      postal_code,
      country,
      address_type,
      is_default,
    } = req.body;

    const result = await Address.create({
      customer_id: customerId,
      address_line1,
      address_line2,
      city,
      state,
      postal_code,
      country,
      address_type,
      is_default,
    });

    res.status(201).json({ message: "Address created", addressId: result.insertId });
  } catch (err) {
    // If FK fails (shouldn’t due to our existence check)
    if (err && err.code === "ER_NO_REFERENCED_ROW_2") {
      return res.status(400).json({ message: "Invalid customer_id" });
    }
    res.status(500).json({ message: err.message });
  }
};
const getAllAddress = async (req, res) => {
  try {
    const limit = req.query.limit ? parseInt(req.query.limit) : null;
    const offset = req.query.offset ? parseInt(req.query.offset) : null;

    const rows = await Address.getAll(limit, offset);
    if (rows.length === 0) {
      return res.status(404).json({ message: "Address not found" });
    }
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const getAddressesForCustomer = async (req, res) => {
  try {
    const customerId = req.params.customerId;

    // Friendly 404 if customer doesn't exist
    const exists = await Customer.getById(customerId);
    if (exists.length === 0) {
      return res.status(404).json({ message: "Customer not found" });
    }

    const results = await Address.getAllByCustomer(customerId);
    res.json(results);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const getAddressById = async (req, res) => {
  try {
    const rows = await Address.getById(req.params.id);
    if (rows.length === 0) {
      return res.status(404).json({ message: "Address not found" });
    }
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const updateAddress = async (req, res) => {
  try {
    const id = req.params.id;

    const current = await Address.getById(id);
    if (current.length === 0) {
      return res.status(404).json({ message: "Address not found" });
    }

    const incoming = { ...current[0], ...req.body };
    const result = await Address.update(id, incoming);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Address not found" });
    }

    res.json({ message: "Address updated" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const deleteAddress = async (req, res) => {
  try {
    const id = req.params.id;

    const current = await Address.getById(id);
    if (current.length === 0) {
      return res.status(404).json({ message: "Address not found" });
    }

    const result = await Address.delete(id); // now soft delete
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Address not found" });
    }

    res.json({ message: "Address deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = {
  getAddressesForCustomer,
  createAddressForCustomer,
  getAddressById,
  getAllAddress,
  updateAddress,
  deleteAddress,
};
