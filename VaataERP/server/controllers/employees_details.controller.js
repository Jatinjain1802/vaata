const EmployeeDetails = require("../models/employees_details.model.js");
const Employee = require("../models/employees.model.js");
const Notification = require("../models/notification.model");
const ActivityLog = require("../models/activity_logs.model.js");
const db = require("../config/db.js");
const fs = require("fs");
const path = require("path");
const axios = require("axios");

// Helper function to get coordinates from address
const getCoordinates = async (addressData) => {
  try {
    const { address, city, state, pin_code } = addressData;
    let fullAddress = [address, city, state, pin_code].filter(Boolean).join(", ");

    if (!fullAddress) return null;

    console.log("Fetching coordinates for:", fullAddress);

    const API_KEY = "AIzaSyDxSWNcHsMAJw5RAwNV1AX_eTNwFSY4MvI";
    const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(fullAddress)}&key=${API_KEY}`;

    const response = await axios.get(url);

    if (response.data.status === "OK" && response.data.results.length > 0) {
      const location = response.data.results[0].geometry.location;
      return {
        lat: location.lat,
        lng: location.lng
      };
    } else {
      console.warn("Geocoding failed:", response.data.status);
      return null;
    }
  } catch (error) {
    console.error("Error in geocoding:", error.message);
    return null;
  }
};

// Create new employee details
const createEmployeeDetails = async (req, res) => {
  try {
    console.log(req.body);
    const jsonData = { ...req.body }; // take fields directly
    if (!jsonData.country) jsonData.country = "India";

    if (req.files?.profile_pic) {
      jsonData.profile_pic = req.files.profile_pic[0].filename;
      console.log(jsonData.profile_pic);
    }

    // Auto-fetch lat/long if address is provided
    try {
      const coords = await getCoordinates(jsonData);
      if (coords) {
        jsonData.home_lat = coords.lat;
        jsonData.home_long = coords.lng;
      }
    } catch (geoError) {
      console.error("Geocoding skipped due to error:", geoError);
    }

    // Employee_id will already be validated before this
    await EmployeeDetails.create(jsonData);

    res.status(201).json({ message: "Employee details created successfully" });
  } catch (err) {
    console.error("Error creating employee details:", err.message);
    res.status(500).json({ message: err.message });
  }
};

// Get all employee details
const getAllEmployeeDetails = async (req, res) => {
  try {

    const limit = req.query.limit ? parseInt(req.query.limit) : null;
    const offset = req.query.offset ? parseInt(req.query.offset) : null;

    const details = await EmployeeDetails.getAll(limit, offset);
    res.status(200).json(details);
  } catch (err) {
    console.error("Error fetching employee details:", err.message);
    res.status(500).json({ message: err.message });
  }
};

// Get details by ID
const getEmployeeDetailsById = async (req, res) => {
  try {
    const { id } = req.params;
    const details = await EmployeeDetails.getById(id);

    if (details.length === 0) {
      return res.status(404).json({ message: "Employee details not found" });
    }

    res.status(200).json(details[0]);
  } catch (err) {
    console.error("Error fetching employee details by ID:", err.message);
    res.status(500).json({ message: err.message });
  }
};

// Get details by employee_id
const getDetailsByEmployeeId = async (req, res) => {
  try {
    // const { employeeId } = req.params;

    const employeeId = req.params.id;
    const details = await EmployeeDetails.getByEmployeeId(employeeId);

    if (details.length === 0) {
      return res.status(404).json({ message: "Details not found for this employee" });
    }

    res.status(200).json(details);
  } catch (err) {
    console.error("Error fetching details by employee_id:", err.message);
    res.status(500).json({ message: err.message });
  }
};


// Get all employees all details by employee_id

const getAllEmployeesAllDetails = async (req, res) => {
  try {

    const limit = req.query.limit ? parseInt(req.query.limit) : null;
    const offset = req.query.offset ? parseInt(req.query.offset) : null;
    const allEmployeesDetails = await EmployeeDetails.getAllEmployeeWithDetails(limit, offset);


    const filteredEmployees = allEmployeesDetails.filter(
      (emp) => emp.role.toLowerCase() !== "super admin"
    );

    res.status(200).json(filteredEmployees);
  } catch (err) {
    console.error("Error fetching employee details:", err.message);
    res.status(500).json({ message: err.message });
  }
};

const getEmployeeAllDetailsByEmployeeId = async (req, res) => {
  try {
    // const { employeeId } = req.params;
    const employeeId = req.params.id;
    let details = await EmployeeDetails.getByEmployeeId(employeeId);



    if (details.length === 0) {
      details = await Employee.getByIdAsDetails(employeeId);
      console.log(details);
      if (details.length === 0) {

        return res.status(404).json({ message: "Details not found for this employee" });
      }
      return res.status(200).json({ details: details[0], detailsNotFiled: true });
    }

    res.status(200).json(details[0]);
  } catch (err) {
    console.error("Error fetching details by employee_id:", err.message);
    res.status(500).json({ message: err.message });
  }
};

const updateEmployeeDetails = async (req, res) => {
  try {
    const { id } = req.params;
    // Start with body fields
    const updates = { ...req.body };
    if (!updates.country) {
      updates.country = "India";
    }

    // console.log(updates);
    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ message: "No fields provided for update" });
    }
    let result = "";
    try {
      const [rows] = await db.query(
        "SELECT * FROM employee_details WHERE employee_id = ?",
        [id]
      );

      if (req.files?.profile_pic) {
        updates.profile_pic = req.files.profile_pic[0].filename;
        let oldProfilePic = rows[0]?.profile_pic;
        if (oldProfilePic) {
          const oldPicPath = path.join(__dirname, "..", "uploads/profile", oldProfilePic);
          fs.unlink(oldPicPath, (err) => {
            if (err) {
              console.error("Error deleting old profile picture:", err);
            } else {
              console.log("Old profile picture deleted:", oldPicPath);
            }
          });

        }
      }

      // Check if address fields are being updated
      const addressFields = ['address', 'city', 'state', 'pin_code'];

      // Determine if we need to geocode:
      // 1. If user has no existing details (rows.length === 0), any address field update implies a new address -> geocode.
      // 2. If user has details, check if any of the provided address fields are DIFFERENT from existing DB values.

      let shouldGeocode = false;
      let addressDataForGeocode = { ...updates };

      if (rows.length === 0) {
        // New record scenario: if any address field is present, we should geocode (assuming sufficient info).
        shouldGeocode = addressFields.some(field => updates.hasOwnProperty(field));
      } else {
        const existing = rows[0];

        // Prepare full address data (merged) for potentially geocoding
        addressDataForGeocode = {
          address: updates.hasOwnProperty('address') ? updates.address : existing.address,
          city: updates.hasOwnProperty('city') ? updates.city : existing.city,
          state: updates.hasOwnProperty('state') ? updates.state : existing.state,
          pin_code: updates.hasOwnProperty('pin_code') ? updates.pin_code : existing.pin_code
        };

        // Check for ACTUAL changes
        shouldGeocode = addressFields.some(field => {
          if (updates.hasOwnProperty(field)) {
            const newVal = (updates[field] || "").toString().trim();
            const oldVal = (existing[field] || "").toString().trim();
            return newVal !== oldVal;
          }
          return false;
        });
      }

      if (shouldGeocode) {
        console.log("Address changed or new, triggering geocoding...");
        try {
          const coords = await getCoordinates(addressDataForGeocode);
          if (coords) {
            updates.home_lat = coords.lat;
            updates.home_long = coords.lng;
          }
        } catch (geoError) {
          console.error("Geocoding skipped due to error:", geoError);
        }
      } else {
        console.log("Address unchanged, skipping geocoding.");
      }

      // ...

      if (rows.length === 0) {
        // Even for new create via update path (rare but handled in logic), calculate coords if not done above
        // logic above covers it if updates has fields.

        const payload = { "employee_id": id, ...updates };
        result = await EmployeeDetails.create(payload);
      } else {
        result = await EmployeeDetails.update(id, updates);
        // const result = await EmployeeDetails.updateByEmployeeId(id, updates);
      }

      // --- Create Notification (Only for Sales/Delivery Agents) ---
      const userRole = (req.user?.role || "").toLowerCase();
      if (userRole === "sales agent" || userRole === "delivery agent") {
        const employeeName = req.user?.name || `Employee #${id}`;

        const notifData = {
          title: "Profile Update",
          message: `${employeeName} (${id}) has updated their profile details.`,
          type: "info",
          entity_id: id,
          entity_type: "employee"
        };

        await Notification.create(notifData); // Save to DB

        if (req.io) {
          req.io.emit("new_profile_update", notifData); // Broadcast to CRM
        }
      }
      // ---------------------------

    } catch (err) {
      console.error("❌ Error in updateDetails:", err);
      throw err;
    }

    res.status(200).json({ message: "Employee details updated successfully", result: result });
  } catch (err) {

    console.error("Error updating employee details:", err.message);
    res.status(500).json({ message: err.message });
  }
};

// Delete employee details
const deleteEmployeeDetails = async (req, res) => {
  try {
    const { id } = req.params;
    await EmployeeDetails.delete(id);
    res.status(200).json({ message: "Employee details deleted successfully" });
  } catch (err) {
    console.error("Error deleting employee details:", err.message);
    res.status(500).json({ message: err.message });
  }
};

// Update home latitude and longitude
const updateHomeLocation = async (req, res) => {
  const { home_lat, home_long } = req.body;
  const employee_id = req.user.id
  console.log("location :", employee_id);

  if (!employee_id || home_lat === undefined || home_long === undefined) {
    return res.status(400).json({
      success: false,
      message: "employee_id, home_lat, and home_long are required"
    });
  }

  try {
    const result = await EmployeeDetails.updateByEmployeeId(employee_id, {
      home_lat,
      home_long
    });

    res.status(200).json({
      success: true,
      message: "Home location updated successfully",
      data: { employee_id, home_lat, home_long }
    });
  } catch (err) {
    console.error("Error updating home location:", err.message);
    res.status(500).json({ success: false, message: err.message });
  }
};

// Update profile image specific API
const updateProfileImage = async (req, res) => {
  try {
    const { id } = req.params;

    if (!req.files || (!req.files.profile_pic && !req.file)) {
      return res.status(400).json({ message: "No profile image provided" });
    }

    let profile_pic_filename = "";
    if (req.files?.profile_pic) {
      profile_pic_filename = req.files.profile_pic[0].filename;
    } else if (req.file) {
      profile_pic_filename = req.file.filename;
    }


    // Get existing details to find old image
    const [rows] = await db.query(
      "SELECT * FROM employee_details WHERE employee_id = ?",
      [id]
    );

    // Delete old image if it exists
    if (rows.length > 0 && rows[0].profile_pic) {
      const oldPicPath = path.join(__dirname, "..", "uploads/profile", rows[0].profile_pic);
      if (fs.existsSync(oldPicPath)) {
        fs.unlink(oldPicPath, (err) => {
          if (err) console.error("Error deleting old profile picture:", err);
          else console.log("Old profile picture deleted:", oldPicPath);
        });
      }
    }

    let result;
    if (rows.length === 0) {
      // Create if not exists (unlikely for update image but safe to handle)
      const payload = { "employee_id": id, "profile_pic": profile_pic_filename };
      result = await EmployeeDetails.create(payload);
    } else {
      result = await EmployeeDetails.update(id, { profile_pic: profile_pic_filename });
    }

    // Create Notification and Activity Log
    try {
      const employeeName = req.user?.name || `Employee #${id}`;
      const notifData = {
        title: "Profile Picture Updated",
        message: `${employeeName} (${id}) has updated their profile picture.`,
        type: "info",
        entity_id: id,
        entity_type: "employee"
      };

      await Notification.create(notifData);

      // Create activity log
      await ActivityLog.create({
        employee_id: id,
        activity_type: "profile_update",
        title: "Profile Updated",
        subtitle: "You updated your profile picture",
        icon: "image"
      });

      if (req.io) {
        req.io.emit("new_profile_update", notifData);
      }
    } catch (warn) {
      console.warn("Failed to create notification or activity log:", warn.message);
    }

    res.status(200).json({
      message: "Profile image updated successfully",
      result: result,
      profile_pic: profile_pic_filename
    });

  } catch (err) {
    console.error("Error updating profile image:", err.message);
    // Cleanup new uploaded file if DB update fails (optional but good practice)
    res.status(500).json({ message: err.message });
  }
};

// Delete profile image specific API
const deleteProfileImage = async (req, res) => {
  try {
    const { id } = req.params;

    const [rows] = await db.query(
      "SELECT * FROM employee_details WHERE employee_id = ?",
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: "Employee details not found" });
    }

    if (rows[0].profile_pic) {
      const oldPicPath = path.join(__dirname, "..", "uploads/profile", rows[0].profile_pic);
      if (fs.existsSync(oldPicPath)) {
        fs.unlink(oldPicPath, (err) => {
          if (err) console.error("Error deleting old profile picture:", err);
        });
      }

      await EmployeeDetails.update(id, { profile_pic: null }); // Or empty string based on DB schema design, usually NULL

      // Create Notification and Activity Log for delete
      try {
        const employeeName = req.user?.name || `Employee #${id}`;
        const notifData = {
          title: "Profile Picture Deleted",
          message: `${employeeName} (${id}) has deleted their profile picture.`,
          type: "info",
          entity_id: id,
          entity_type: "employee"
        };

        await Notification.create(notifData);

        // Create activity log
        await ActivityLog.create({
          employee_id: id,
          activity_type: "profile_delete",
          title: "Profile Picture Deleted",
          subtitle: "You removed your profile picture",
          icon: "trash-2"
        });

        if (req.io) {
          req.io.emit("new_profile_update", notifData);
        }
      } catch (warn) {
        console.warn("Failed to create notification or activity log for delete:", warn.message);
      }

      res.status(200).json({ message: "Profile image deleted successfully" });
    } else {
      res.status(200).json({ message: "No profile image to delete" });
    }

  } catch (err) {
    console.error("Error deleting profile image:", err.message);
    res.status(500).json({ message: err.message });
  }
};

module.exports = {
  createEmployeeDetails,
  getAllEmployeeDetails,
  getEmployeeDetailsById,
  getDetailsByEmployeeId,
  updateEmployeeDetails,
  deleteEmployeeDetails,
  getAllEmployeesAllDetails,
  getEmployeeAllDetailsByEmployeeId,
  updateHomeLocation,
  updateProfileImage,
  deleteProfileImage
};
