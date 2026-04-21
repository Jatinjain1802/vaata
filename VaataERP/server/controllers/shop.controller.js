//shop.controller.js
const Shop = require("../models/shop.model.js");
const Customer = require("../models/customer.model.js");
const path = require("path");
const fs = require("fs");
const axios = require("axios");

// Helper function to get coordinates from address (Shop version)
const getCoordinates = async (addressData) => {
  try {
    const { shop_address, shop_city, shop_state, shop_postal_code } = addressData;
    // Combine only the requested fields
    let fullAddress = [shop_address, shop_city, shop_state, shop_postal_code].filter(Boolean).join(", ");

    if (!fullAddress) return null;

    console.log("Fetching coordinates for Shop:", fullAddress);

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

const bulkCreateShops = async (req, res) => {
  try {
    const { customerId } = req.params;
    const { shops } = req.body; // Expecting an array of shop objects

    if (!shops || !Array.isArray(shops) || shops.length === 0) {
      return res.status(400).json({ message: "No shops provided" });
    }

    const createdIds = [];
    const updatedIds = [];

    for (const shopData of shops) {
      const geoCoords = await getCoordinates(shopData);

      const cleanShopData = { ...shopData };
      delete cleanShopData.id; // Avoid passing ID in the update/create body if model handles it separately
      delete cleanShopData.created_at;
      delete cleanShopData.updated_at;
      delete cleanShopData.is_deleted;

      const finalShopData = {
        ...cleanShopData,
        customer_id: customerId,
        latitude: geoCoords ? geoCoords.lat : null,
        longitude: geoCoords ? geoCoords.lng : null,
      };

      if (shopData.id) {
        // UPDATE EXISTING
        await Shop.updateById(shopData.id, finalShopData);
        updatedIds.push(shopData.id);
      } else {
        // IDEMPOTENCY CHECK: Prevent duplicate shops for the same customer by name
        const existingShops = await Shop.getByCustomerId(customerId);
        const duplicate = existingShops.find(s => s.shop_name?.trim().toLowerCase() === shopData.shop_name?.trim().toLowerCase());

        if (duplicate) {
          await Shop.updateById(duplicate.id, finalShopData);
          updatedIds.push(duplicate.id);
        } else {
          // CREATE NEW
          const shopId = await Shop.create(finalShopData);
          createdIds.push(shopId);
        }
      }
    }

    res.status(200).json({
      message: "Shops synced successfully",
      created: createdIds.length,
      updated: updatedIds.length
    });
  } catch (err) {
    console.error("Bulk shop sync error:", err);
    res.status(500).json({ message: err.message });
  }
};

const createShopForCustomer = async (req, res) => {
  try {
    let customerId = req.params.customerId;

    // Auto-convert numeric ID to CUS code (Patch for legacy/frontend-state issues)
    let customerExists = null;
    if (!isNaN(customerId)) {
      // If numeric, check by ID first
      customerExists = await Customer.getById(customerId);
      if (customerExists.length > 0) {
        customerId = customerExists[0].customer_code || `CUS${String(customerId).padStart(3, '0')}`;
        console.log(`Auto-converted numeric CustomerID ${req.params.customerId} -> ${customerId}`);
      }
    } else {
      // If it's already a code, check by code
      customerExists = await Customer.getByCode(customerId);
      console.log(`Using CustomerID: ${customerId}`);
    }

    // Final check - if we don't have customerExists yet, try to get it
    if (!customerExists || customerExists.length === 0) {
      if (!isNaN(customerId)) {
        customerExists = await Customer.getById(customerId);
      } else {
        customerExists = await Customer.getByCode(customerId);
      }
    }

    if (!customerExists || customerExists.length === 0) {
      return res.status(404).json({ message: "Customer not found" });
    }
    const jsonData = { ...req.body };
    jsonData.country = "India";

    if (req.files?.shop_photo) {
      jsonData.shop_photo = req.files.shop_photo[0].filename;
    }

    // Auto-fetch lat/long if address is provided but coordinates are missing
    const hasAddressData = jsonData.shop_address || jsonData.shop_city || 
                           jsonData.shop_state || jsonData.shop_postal_code;
    const missingCoordinates = !jsonData.latitude || !jsonData.longitude;
    
    if (hasAddressData && missingCoordinates) {
      try {
        const coords = await getCoordinates(jsonData);
        if (coords) {
          jsonData.latitude = coords.lat;
          jsonData.longitude = coords.lng;
          console.log(`Auto-geocoded shop coordinates: lat=${jsonData.latitude}, lng=${jsonData.longitude}`);
        }
      } catch (geoError) {
        console.error("Geocoding skipped due to error:", geoError);
      }
    }

    // CRITICAL: Ensure we use the cleaned/converted customerId, NOT the one from req.body
    jsonData.customer_id = customerId;

    const result = await Shop.create(jsonData);

    // 🚫 BLOCK DUPLICATE SHOP (ONE SHOP → ONE CUSTOMER)
if (jsonData.gstin) {
  const existingShop = await Shop.existsByGSTIN(jsonData.gstin);

  if (existingShop) {
    return res.status(400).json({
      message: "This shop is already assigned to another customer",
    });
  }
}


    res.status(201).json({ message: "Shop created", shopId: result });
  } catch (err) {
    if (err && err.code === "ER_NO_REFERENCED_ROW_2") {
      return res.status(400).json({ message: "Invalid customer_id" });
    }
    res.status(500).json({ message: err.message });
  }
};

const getAllShops = async (req, res) => {
  try {
    const limit = req.query.limit ? parseInt(req.query.limit) : null;
    const offset = req.query.offset ? parseInt(req.query.offset) : null;
    const rows = await Shop.getAll(limit, offset);
    if (!rows.length) {
      return res.status(404).json({ message: "No shops found" });
    }

    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const getShopsForCustomer = async (req, res) => {
  try {
    let customerId = req.params.customerId;
    let customer = null;

    // Handle both numeric ID and customer_code
    if (!isNaN(customerId)) {
      customer = await Customer.getById(customerId);
      if (customer.length > 0) {
        customerId = customer[0].customer_code || customerId;
      }
    } else {
      customer = await Customer.getByCode(customerId);
    }

    if (!customer || customer.length === 0) {
      return res.status(404).json({ message: "Customer not found" });
    }

    const results = await Shop.getByCustomerId(customerId);
    res.json(results);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const getShopById = async (req, res) => {
  try {
    const rows = await Shop.getById(req.params.id);
    if (rows.length === 0) {
      return res.status(404).json({ message: "Shop not found" });
    }
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const updateShop = async (req, res) => {
  try {
    const id = req.params.id;
    const updates = { ...req.body };
    updates.country = "India";

    const current = await Shop.getById(id);
    if (current.length === 0) {
      return res.status(404).json({ message: "Shop not found" });
    }
    if (req.files?.shop_photo) {
      updates.shop_photo = req.files.shop_photo[0].filename;
      let oldShopImg = current[0]?.shop_photo;
      if (oldShopImg) {
        const oldPicPath = path.join(__dirname, "..", "uploads/shop_photos", oldShopImg);
        fs.unlink(oldPicPath, (err) => {
          if (err) {
            console.error("Error deleting old shop photo:", err);
          } else {
            console.log("Old shop photo deleted:", oldPicPath);
          }
        });

      }
    }

    // Check if address fields are being updated or coordinates are missing
    const addressFields = ['shop_address', 'shop_city', 'shop_state', 'shop_postal_code'];
    let shouldGeocode = false;
    let addressDataForGeocode = { ...updates };

    const existing = current[0];

    // Prepare full address data (merged) for potentially geocoding
    addressDataForGeocode = {
      shop_address: updates.hasOwnProperty('shop_address') ? updates.shop_address : existing.shop_address,
      shop_city: updates.hasOwnProperty('shop_city') ? updates.shop_city : existing.shop_city,
      shop_state: updates.hasOwnProperty('shop_state') ? updates.shop_state : existing.shop_state,
      shop_postal_code: updates.hasOwnProperty('shop_postal_code') ? updates.shop_postal_code : existing.shop_postal_code
    };

    // Check if coordinates are missing (even if address didn't change)
    const hasAddressData = addressDataForGeocode.shop_address || addressDataForGeocode.shop_city || 
                          addressDataForGeocode.shop_state || addressDataForGeocode.shop_postal_code;
    const missingCoordinates = (!updates.latitude && !existing.latitude) || 
                               (!updates.longitude && !existing.longitude);

    // Check for ACTUAL address changes
    const addressChanged = addressFields.some(field => {
      if (updates.hasOwnProperty(field)) {
        const newVal = (updates[field] || "").toString().trim();
        const oldVal = (existing[field] || "").toString().trim();
        return newVal !== oldVal;
      }
      return false;
    });

    // Geocode if: address changed OR coordinates are missing but address data exists
    shouldGeocode = addressChanged || (missingCoordinates && hasAddressData);

    if (shouldGeocode) {
      console.log(addressChanged ? "Shop Address changed, triggering geocoding..." : "Shop coordinates missing, triggering geocoding...");
      try {
        const coords = await getCoordinates(addressDataForGeocode);
        if (coords) {
          // Only update if coordinates are missing or address changed
          if (!updates.latitude || addressChanged) updates.latitude = coords.lat;
          if (!updates.longitude || addressChanged) updates.longitude = coords.lng;
          console.log(`Geocoded coordinates: lat=${updates.latitude}, lng=${updates.longitude}`);
        }
      } catch (geoError) {
        console.error("Geocoding skipped due to error:", geoError);
      }
    } else {
      console.log("Shop Address unchanged and coordinates exist, skipping geocoding.");
    }

    const result = await Shop.updateById(id, updates);

    res.json({ message: "Shop updated" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const deleteShop = async (req, res) => {
  try {
    const id = req.params.id;

    const current = await Shop.getById(id);
    if (current.length === 0) {
      return res.status(404).json({ message: "Shop not found" });
    }

    const result = await Shop.deleteById(id);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Shop not found" });
    }

    res.json({ message: "Shop deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = {
  createShopForCustomer,
  getAllShops,
  getShopsForCustomer,
  getShopById,
  updateShop,
  deleteShop,
  bulkCreateShops,
};
