
// JATIN CODE
// /controllers/product.controller.js
const Product = require("../models/product.model.js");
const Category = require("../models/category.model.js");
const { Parser } = require("json2csv");
const Inventory = require("../models/inventory.model.js");
const { createProductHistory } = require("./product_history.controller.js");
const { createInventory } = require("./inventory.controller.js");
const fs = require('fs');
const path = require('path');

// JATIN JAIN
const getAllProducts = async (req, res) => {
  try {
    const limit = req.query.limit ? parseInt(req.query.limit) : null;
    const offset = req.query.offset ? parseInt(req.query.offset) : null;
    const format = req.query.format || "json";
    const results = await Product.getAll(limit, offset);

    if (!results || results.length === 0) {
      return res.status(404).json({ message: "No products found" });
    }

    // If user wants CSV
    if (format.toLowerCase() === "csv") {
      // Step 1: Add computed field for availability
      const updatedResults = results.map((item) => ({
        ...item,
        availability: item.stock_quantity > 0 ? "In Stock" : "Out of Stock",
      }));

      // Step 2: Define fields (functions for dynamic values)
      const fields = [
        { label: "id", value: "product_code" }, // required
        { label: "title", value: "product_name" }, // required
        { label: "price", value: "original_price" }, // required
        { label: "description", value: "description" }, // required
        { label: "brand", value: "brand_name" }, // required
        {
          label: "image_link",
          value: (row) =>
            `https://cecd-183-87-14-224.ngrok-free.app/uploads/products/${row.product_images}`, // ✅ fixed
        },
        { label: "sale_price", value: "selling_price" },
        { label: "availability", value: "availability" }, // required
        { label: "condition", value: () => "new" }, // ✅ fixed
        {
          label: "link",
          value: (row) =>
            ` https://cecd-183-87-14-224.ngrok-free.app/products/${row.product_code}`, // ✅ fixed
        },
      ];

      // Step 3: Parse CSV
      const parser = new Parser({ fields });
      const csv = parser.parse(updatedResults);

      res.setHeader("Content-Type", "text/csv");
      res.setHeader(
        "Content-Disposition",
        'attachment; filename="products.csv"'
      );
      return res.status(200).send(csv);
    }

    res.json(results);
  } catch (err) {
    console.error("Error fetching products:", err);
    res.status(500).json({ message: err.message });
  }
};

const getDemoProducts = async (req, res) => {
  try {
    const results = await Product.getDemo();
    res.json(results);
  } catch (err) {
    console.error("Error fetching demo products:", err);
    res.status(500).json({ message: err.message });
  }
};

const getProductsExcludingDemo = async (req, res) => {
  try {
    const results = await Product.getAllExcludingDemo();
    res.json(results);
  } catch (err) {
    console.error("Error fetching products excluding demo:", err);
    res.status(500).json({ message: err.message });
  }
};

// JATIN JAIN
const getProductById = async (req, res) => {
  try {
    const results = await Product.getById(req.params.id);
    if (!results || (Array.isArray(results) && results.length === 0)) {
      return res.status(404).json({ message: "Product not found" });
    }
    res.json(Array.isArray(results) ? results[0] : results);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const getProductByCode = async (req, res) => {
  try {
    const code = req.params.code;
    const results = await Product.getByCode(code);
    if (results.length === 0) {
      return res.status(404).json({ message: "Product not found" });
    }
    res.json(results[0]);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const createProduct = async (req, res) => {
  try {
    let jsonData = { ...req.body };

    if (req.files?.product_images) {
      jsonData.product_images = req.files.product_images[0].filename;
    }

    // Generate product_code if not provided
    if (!jsonData.product_code) {
      const namePart = jsonData.product_name
        .trim()
        .toUpperCase()
        .replace(/\s+/g, "-") // Replace spaces with hyphens
        .replace(/[^A-Z0-9-]/g, ""); // Remove special chars

      let isUnique = false;
      let newCode = "";

      // Try generating a unique code (limit attempts to prevent infinite loop)
      for (let i = 0; i < 5; i++) {
        const randomDigits = Math.floor(1000 + Math.random() * 9000); // 4 digit random
        newCode = `${namePart}-${randomDigits}`;

        const existing = await Product.getByCode(newCode);
        if (existing.length === 0) {
          isUnique = true;
          break;
        }
      }

      if (!isUnique) {
        return res.status(400).json({ message: "Failed to generate unique product code. Please try again." });
      }

      jsonData.product_code = newCode;
    }

    // Prevent duplicate product_code (double check if user provided it or we generated one that collided externally)
    const existing = await Product.getByCode(jsonData.product_code);
    if (existing.length > 0) {
      return res.status(400).json({ message: "Product code already exists" });
    }

    // Compute selling price
    jsonData.selling_price =
      jsonData.original_price -
      (jsonData.original_price * (jsonData.discount_percentage || 0)) / 100;

    const result = await Product.create(jsonData);

    await createInventory(req, res, result.insertId);
    const productData = await Product.getById(result.insertId);
    await createProductHistory(req, res, productData, "CREATED");

    res
      .status(201)
      .json({ message: "Product created", productId: result.insertId });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const updateByProductCode = async (req, res) => {
  try {
    const { code } = req.params;

    // Start with body fields
    const updates = { ...req.body };

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ message: "No fields provided for update" });
    }

    const currentRows = await Product.getByCode(code);

    if (req.files?.product_images) {
      updates.product_images = req.files.product_images[0].filename;
      let oldProductImg = currentRows[0]?.product_images;
      if (oldProductImg) {
        const oldPicPath = path.join(__dirname, "..", "uploads/products", oldProductImg);
        fs.unlink(oldPicPath, (err) => {
          if (err) {
            console.error("Error deleting old product image:", err);
          } else {
            console.log("Old product image deleted:", oldPicPath);
          }
        });

      }
    }

    if (currentRows.length === 0) {
      return res.status(404).json({ message: "Product not found" });
    }
    const current = currentRows[0];
    const oldCategoryId = current.category_id || null;
    const newCategoryId = updates.hasOwnProperty("category_id")
      ? (updates.category_id || null)
      : oldCategoryId; // if not provided, treat as unchanged

    // Always update updated_at (DB query already sets it, but safe to pass here too)
    updates.updated_at = new Date();

    // Perform update
    await Product.updateByCode(code, updates);

    // NEW: adjust category counts if changed
    if (updates.hasOwnProperty("category_id")) {
      if (oldCategoryId && oldCategoryId !== newCategoryId) {
        await Category.adjustCount(oldCategoryId, -1);
      }
      if (newCategoryId && oldCategoryId !== newCategoryId) {
        await Category.adjustCount(newCategoryId, +1);
      }
    }

    res.status(200).json({ message: "Product updated successfully" });
  } catch (err) {
    console.error("Error updating product:", err.message);
    res.status(500).json({ message: err.message });
  }
};

const deleteProduct = async (req, res) => {
  try {
    const id = req.params.id;
    const result = await Product.softDelete(id); // new method
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Product not found" });
    }
    res.json({ message: "Product hidden (soft deleted)" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const deleteProductByCode = async (req, res) => {
  try {
    const code = req.params.code;

    const current = await Product.getByCode(code);
    if (current.length === 0) {
      return res.status(404).json({ message: "Product not found" });
    }

    const categoryId = current[0].category_id || null;

    const result = await Product.deleteByCode(code);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Product not found" });
    }

    // NEW: decrement category count if product had a category
    if (categoryId) {
      await Category.adjustCount(categoryId, -1);
    }

    res.json({ message: "Product deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const recalcSellingPrice = async (req, res) => {
  try {
    const id = req.params.id;
    await Product.recalcSellingPrice(id);
    res.json({ message: "Selling price recalculated" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// NEW: update stock (increment or decrement)
const addStockByCode = async (req, res) => {
  try {
    const code = req.params.code;
    const { stock_quantity } = req.body;

    if (typeof stock_quantity !== "number") {
      return res
        .status(400)
        .json({ message: "stock_quantity must be a number" });
    }

    const result = await Product.addStock(code, stock_quantity);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Product not found" });
    }

    res.json({ message: "Stock updated" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const toggleProductStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { is_active } = req.body; // 0 ya 1 bhejna hoga

    const result = await Product.toggleStatus(id, is_active);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Product not found" });
    }

    res.json({
      message: is_active ? "Product activated" : "Product deactivated",
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = {
  getDemoProducts,
  getProductsExcludingDemo,
  getAllProducts,
  getProductById,
  getProductByCode,
  createProduct,
  updateByProductCode,
  deleteProduct,
  deleteProductByCode,
  recalcSellingPrice,
  addStockByCode,
  toggleProductStatus,
};
// JATIN CODE ABOVE THIS LINE
