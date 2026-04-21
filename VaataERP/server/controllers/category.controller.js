//controller/category.controller.js
const { body } = require("express-validator");
const Category = require("../models/category.model.js");

const getAllCategories = async (req, res) => {
  try {

    const limit = req.query.limit ? parseInt(req.query.limit) : null;
    const offset = req.query.offset ? parseInt(req.query.offset) : null;

    const results = await Category.getAll(limit, offset);
    res.json(results);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const getCategoryById = async (req, res) => {
  try {
    const results = await Category.getById(req.params.id);
    if (results.length === 0) {
      return res.status(404).json({ message: "Category not found" });
    }
    res.json(results[0]);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const createCategory = async (req, res) => {
  try {
    const { name, is_active } = req.body;

    // Check if Category already exists
    const existingCategory = await Category.getByName(name);
    if (existingCategory.length > 0) {
      return res.status(400).json({ success: false, message: "Category already exists" });
    }

    const result = await Category.create({ name, is_active });
    res.status(201).json({
      success: true,
      message: "Category created",
      id: result.insertId,
      category_id: result.category_id
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ✅ Update category
const updateCategory = async (req, res) => {
  try {
    const { name, is_active } = req.body;
    const categoryId = req.params.id;

    const updates = {};
    if (name && name.trim()) {
      const existingCategory = await Category.getByName(name);
      if (existingCategory.length > 0 && existingCategory[0].id != categoryId) {
        return res.status(400).json({ success: false, message: "Category already exists" });
      }
      updates.name = name.trim();
    }

    if (is_active !== undefined) {
      updates.is_active = is_active;
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ success: false, message: "No fields to update" });
    }

    const result = await Category.update(categoryId, updates);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: "Category not found" });
    }
    res.status(200).json({ success: true, message: "Category updated", data: { id: categoryId, ...updates } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const deleteCategory = async (req, res) => {
  try {
    const CategoryId = req.params.id;
    const result = await Category.delete(CategoryId);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: "Category not found or already deleted" });
    }
    res.json({ success: true, message: "Category deleted (soft delete)" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = {
  getAllCategories, getCategoryById, createCategory, updateCategory, deleteCategory
};
