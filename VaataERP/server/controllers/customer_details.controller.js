const CustomerDetails = require("../models/customer_details.model.js");
const Customer = require("../models/customer.model.js");

// Create new customer details
const createCustomerDetails = async (req, res) => {
  try {
    console.log("=== Customer Details Create Request ===");
    console.log("req.body:", req.body);
    console.log("req.files:", req.files);

    const jsonData = { ...req.body };

    // Handle profile picture file upload
    if (req.files?.profile_pic && req.files.profile_pic[0]) {
      jsonData.profile_pic = req.files.profile_pic[0].filename;
    }

    // Auto-calculate KYC Status
    // Default is pending
    jsonData.kyc_status = "pending";

    // If critical fields are present, set to verified
    if (
      jsonData.aadhaar_no &&
      jsonData.pan_card_no &&
      jsonData.account_no
    ) {
      jsonData.kyc_status = "verified";
    }

    // Validate customer_id exists
    if (!jsonData.customer_id) {
      return res.status(400).json({ message: "customer_id is required" });
    }

    // ADD THIS
if (jsonData.email && !/\S+@\S+\.\S+/.test(jsonData.email)) {
  return res.status(400).json({ message: "Invalid email format" });
}


    // Check if customer exists
    const customer = await Customer.getByCode(jsonData.customer_id);
    if (customer.length === 0) {
      // Try by ID if code doesn't work
      const customerById = await Customer.getById(jsonData.customer_id);
      if (customerById.length === 0) {
        return res.status(404).json({ message: "Customer not found with ID: " + jsonData.customer_id });
      }
      // Use customer_code from the found customer
      jsonData.customer_id = customerById[0].customer_code || jsonData.customer_id;
    } else {
      jsonData.customer_id = customer[0].customer_code;
    }

    // Convert string numbers to actual numbers
    if (jsonData.saved_addresses_count) {
      jsonData.saved_addresses_count = parseInt(jsonData.saved_addresses_count) || 0;
    }
    if (jsonData.order_count) {
      jsonData.order_count = parseInt(jsonData.order_count) || 0;
    }

    // Remove empty strings and convert to null for optional fields
    Object.keys(jsonData).forEach((key) => {
      if (jsonData[key] === "" && key !== "customer_id") {
        jsonData[key] = null;
      }
    });

    console.log("Final data to insert:", jsonData);

    // customer_id should already exist
    await CustomerDetails.create(jsonData);

    res.status(201).json({ message: "Customer details created successfully" });
  } catch (err) {
    console.error("Error creating customer details:", err);
    // Check for specific database errors
    if (err.code === "ER_DUP_ENTRY") {
      const match = err.sqlMessage.match(/for key '(.+?)'/);
      const field = match ? match[1] : "one of the unique fields";
      return res.status(400).json({ message: `Duplicate entry for ${field}` });
    }
    if (err.code === "ER_NO_REFERENCED_ROW_2") {
      return res.status(400).json({ message: "Invalid customer_id - customer not found" });
    }
    res.status(500).json({ message: err.message || "Failed to create customer details" });
  }
};

// Get all customer details
const getAllCustomerDetails = async (req, res) => {
  try {
    const limit = req.query.limit ? parseInt(req.query.limit) : null;
    const offset = req.query.offset ? parseInt(req.query.offset) : null;

    const details = await CustomerDetails.getAll(limit, offset);
    res.status(200).json(details);
  } catch (err) {
    console.error("Error fetching customer details:", err.message);
    res.status(500).json({ message: err.message });
  }
};

// Get customer details by ID
const getCustomerDetailsById = async (req, res) => {
  try {
    let { id } = req.params;

    // Resolve numeric ID to customer_code
    if (!isNaN(id)) {
      const customer = await Customer.getById(id);
      if (customer.length > 0) {
        id = customer[0].customer_code || id; // Use customer_code if available, else use id
      } else {
        return res.status(404).json({
          detailsNotFiled: true,
          message: "Customer not found",
          details: {}
        });
      }
    }

    const details = await CustomerDetails.getByCustomerId(id);

    if (details.length === 0) {
      return res.status(200).json({
        detailsNotFiled: true,
        message: "Customer details not available",
        details: {}
      });
    }

    res.status(200).json(details[0]);
  } catch (err) {
    console.error("Error fetching customer details by ID:", err.message);
    res.status(500).json({ message: err.message });
  }
};

// Get details by customer_id
const getDetailsByCustomerId = async (req, res) => {
  try {
    let customerId = req.params.id;

    // Resolve numeric ID to customer_code
    if (!isNaN(customerId)) {
      const customer = await Customer.getById(customerId);
      if (customer.length > 0) {
        customerId = customer[0].customer_code || customerId;
      } else {
        return res.status(404).json({ message: "Customer not found" });
      }
    }

    const details = await CustomerDetails.getByCustomerId(customerId);

    if (details.length === 0) {
      return res.status(200).json({
        detailsNotFiled: true,
        message: "Customer details not available",
        details: {}
      });
    }

    res.status(200).json(details[0]);
  } catch (err) {
    console.error("Error fetching details by customer_id:", err.message);
    res.status(500).json({ message: err.message });
  }
};

// Get all customers with their details
const getAllCustomersAllDetails = async (req, res) => {
  try {
    const limit = req.query.limit ? parseInt(req.query.limit) : null;
    const offset = req.query.offset ? parseInt(req.query.offset) : null;

    const allCustomersDetails = await CustomerDetails.getAllCustomerWithDetails(limit, offset);
    res.status(200).json(allCustomersDetails);
  } catch (err) {
    console.error("Error fetching all customer details:", err.message);
    res.status(500).json({ message: err.message });
  }
};

// Get all details for one customer_id
const getCustomerAllDetailsByCustomerId = async (req, res) => {
  try {
    let customerId = req.params.id;

    // Resolve numeric ID
    if (!isNaN(customerId)) {
      const customer = await Customer.getById(customerId);
      if (customer.length > 0) {
        customerId = customer[0].customer_code;
      } else {
        return res.status(404).json({ message: "Customer not found" });
      }
    }

    const details = await CustomerDetails.getByCustomerId(customerId);

    if (details.length === 0) {
      return res.status(404).json({ message: "Details not found for this customer" });
    }

    res.status(200).json(details[0]);
  } catch (err) {
    console.error("Error fetching customer all details by customer_id:", err.message);
    res.status(500).json({ message: err.message });
  }
};

// Update customer details
const updateCustomerDetails = async (req, res) => {
  try {
    console.log("=== Customer Details Update Request ===");
    console.log("req.params.id:", req.params.id);
    console.log("req.body:", req.body);
    console.log("req.files:", req.files);

    const { id } = req.params;
    const updates = { ...req.body };

    // Handle profile picture file upload
    if (req.files?.profile_pic && req.files.profile_pic[0]) {
      updates.profile_pic = req.files.profile_pic[0].filename;
    }

    // Remove empty strings and convert to null for optional fields
    Object.keys(updates).forEach((key) => {
      if (updates[key] === "") {
        updates[key] = null;
      }
    });

    // Remove customer_id from updates to avoid updating the key itself
    delete updates.customer_id;

    // Convert string numbers to actual numbers
    if (updates.saved_addresses_count) {
      updates.saved_addresses_count = parseInt(updates.saved_addresses_count) || 0;
    }
    if (updates.order_count) {
      updates.order_count = parseInt(updates.order_count) || 0;
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ message: "No fields provided for update" });
    }

    // Resolve numeric ID to customer_code
    let targetId = id;
    if (!isNaN(id)) {
      const customer = await Customer.getById(id);
      if (customer.length > 0) {
        targetId = customer[0].customer_code || id;
      } else {
        return res.status(404).json({ message: "Customer not found" });
      }
    } else {
      // Check if customer_code exists
      const customer = await Customer.getByCode(id);
      if (customer.length === 0) {
        return res.status(404).json({ message: "Customer not found with code: " + id });
      }
      targetId = id;
    }

    // Check if customer details exist
    const existingDetails = await CustomerDetails.getByCustomerId(targetId);

    // Merge existing details with updates to check for KYC completion
    let currentData = {};
    if (existingDetails.length > 0) {
      currentData = existingDetails[0];
    }

    const mergedData = { ...currentData, ...updates };

    // Auto-calculate KYC Status based on merged data
    if (
      mergedData.aadhaar_no &&
      mergedData.pan_card_no &&
      mergedData.account_no
    ) {
      updates.kyc_status = "verified";
    } else {
      updates.kyc_status = "pending";
    }

    if (existingDetails.length === 0) {
      // Create new details if they don't exist
      console.log("Customer details don't exist, creating new...");
      updates.customer_id = targetId;
      await CustomerDetails.create(updates);
      res.status(201).json({ message: "Customer details created successfully" });
    } else {
      // Update existing details
      console.log("Updating existing customer details...");
      await CustomerDetails.updateByCustomerId(targetId, updates);
      res.status(200).json({ message: "Customer details updated successfully" });
    }
  } catch (err) {
    console.error("Error updating customer details:", err);
    if (err.code === "ER_DUP_ENTRY") {
      // Try to extract which field is duplicate
      const match = err.sqlMessage.match(/for key '(.+?)'/);
      const field = match ? match[1] : "one of the unique fields";
      return res.status(400).json({ message: `Duplicate entry for ${field}` });
    }
    res.status(500).json({ message: err.message || "Failed to update customer details" });
  }
};

// Delete customer details
const deleteCustomerDetails = async (req, res) => {
  try {
    const { id } = req.params;
    await CustomerDetails.delete(id);

    res.status(200).json({ message: "Customer details deleted successfully" });
  } catch (err) {
    console.error("Error deleting customer details:", err.message);
    res.status(500).json({ message: err.message });
  }
};

module.exports = {
  createCustomerDetails,
  getAllCustomerDetails,
  getCustomerDetailsById,
  getDetailsByCustomerId,
  getAllCustomersAllDetails,
  getCustomerAllDetailsByCustomerId,
  updateCustomerDetails,
  deleteCustomerDetails,
};
