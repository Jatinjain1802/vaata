const Vehicle = require("../models/vehicles.model.js");
const db = require("../config/db.js");

// Get all vehicles
const getAllVehicles = async (req, res) => {
  try {
    const results = await Vehicle.getAll();
    res.json(results);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Get vehicle by ID
const getVehicleById = async (req, res) => {
  try {
    const vehicle = await Vehicle.getById(req.params.id);
    if (!vehicle) {
      return res.status(404).json({ message: "Vehicle not found" });
    }
    res.json(vehicle);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Get vehicle by number (registration no.)
const getVehicleByNumber = async (req, res) => {
  try {
    const vehicle = await Vehicle.getByNumber(req.params.number);
    if (!vehicle) {
      return res.status(404).json({ message: "Vehicle not found" });
    }
    res.json(vehicle);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Create new vehicle (with restore if soft deleted exists)
const createVehicle = async (req, res) => {
  try {
    const {
      vehicle_number,
      vehicle_type,
      brand,
      model,
      year,
      insurance_expiry,
      status,
    } = req.body;

    // Check if vehicle exists (active one)
    const activeVehicle = await Vehicle.getByNumber(vehicle_number);
    if (activeVehicle) {
      return res.status(400).json({ message: "Vehicle already exists" });
    }

    // Check if soft-deleted vehicle exists
    const [rows] = await db.query(
      "SELECT * FROM vehicles WHERE vehicle_number = ? AND is_deleted = 1",
      [vehicle_number]
    );

    if (rows.length > 0) {
      const deletedVehicle = rows[0];
      await Vehicle.restore(deletedVehicle.id, {
        vehicle_number,
        vehicle_type,
        brand,
        model,
        year,
        insurance_expiry,
        status,
      });
      return res.status(200).json({
        message: "Vehicle restored successfully",
        vehicleId: deletedVehicle.id,
      });
    }

    // Else create a new one
    const result = await Vehicle.create({
      vehicle_number,
      vehicle_type,
      brand,
      model,
      year,
      insurance_expiry,
      status,
    });

    res.status(201).json({
      message: "Vehicle created successfully",
      vehicleId: result.insertId,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};


// Update vehicle by ID
const updateVehicle = async (req, res) => {
  try {
    const {
      vehicle_number,
      vehicle_type,
      brand,
      model,
      year,
      insurance_expiry,
      status,
    } = req.body;

    // Check if vehicle exists
    const existingVehicle = await Vehicle.getById(req.params.id);
    if (!existingVehicle) {
      return res.status(404).json({ message: "Vehicle not found" });
    }

    // If vehicle number is being updated
    if (vehicle_number && vehicle_number !== existingVehicle.vehicle_number) {
      // Check if same number exists (active vehicle)
      const [rows] = await db.query(
        "SELECT * FROM vehicles WHERE vehicle_number = ? AND is_deleted = 0",
        [vehicle_number]
      );

      if (rows.length > 0) {
        return res.status(400).json({ message: "Vehicle number already exists" });
      }

      // Prevent using a number from a soft-deleted record
      const [deletedRows] = await db.query(
        "SELECT * FROM vehicles WHERE vehicle_number = ? AND is_deleted = 1",
        [vehicle_number]
      );

      if (deletedRows.length > 0) {
        return res.status(400).json({ message: "Vehicle number is reserved (soft-deleted record exists)" });
      }
    }

    const result = await Vehicle.update(req.params.id, {
      vehicle_number,
      vehicle_type,
      brand,
      model,
      year,
      insurance_expiry,
      status,
    });

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Vehicle not updated" });
    }

    res.json({ message: "Vehicle updated successfully" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};



//Delete 
const deleteVehicle = async (req, res) => {
  try {
    const existingVehicle = await Vehicle.getById(req.params.id);
    if (!existingVehicle) {
      return res.status(404).json({ message: "Vehicle not found" });
    }

    const result = await Vehicle.delete(req.params.id);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Vehicle not deleted" });
    }

    res.json({ message: "Vehicle deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};


//search vehicles by keyword (vehicle number, brand, model)
const searchVehicles = async (req, res) => {
  try {
    const { keyword } = req.query;

    if (!keyword) {
      return res.status(400).json({ message: "Keyword is required for search" });
    }

    const results = await Vehicle.search(keyword);
    res.json(results);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Filter vehicles by type and/or status
const filterVehicles = async (req, res) => {
  try {
    const { vehicle_type, status } = req.query;

    if (!vehicle_type && !status) {
      return res.status(400).json({ message: "At least one filter is required (vehicle_type or status)" });
    }

    const results = await Vehicle.filter({ vehicle_type, status });

    if (results.length === 0) {
      return res.status(404).json({ message: "No vehicles found" });
    }

      res.json({
      total: results.length,
      data: results,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const getAvailableVehicles = async (req, res) => {
  try {
    const { date } = req.query; // optional, from query param
    const planDate = date || new Date().toISOString().split("T")[0];

    const [rows] = await db.query(`
      SELECT v.* 
      FROM vehicles v
      WHERE v.id NOT IN (
        SELECT vehicle_id FROM day_plan 
        WHERE plan_date = ? AND is_deleted = 0 AND vehicle_id IS NOT NULL
      )
      AND v.is_deleted = 0
      AND v.status = 'active'
    `, [planDate]);

    res.json(rows);
  } catch (err) {
    console.error("Error fetching available vehicles:", err.message);
    res.status(500).json({ error: err.message });
  }
};

module.exports = {
  getAllVehicles,
  getVehicleById,
  getVehicleByNumber,
  createVehicle,
  updateVehicle,
  deleteVehicle,
  searchVehicles,
  filterVehicles,
  getAvailableVehicles
};
