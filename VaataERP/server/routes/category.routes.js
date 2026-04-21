//route/category.route.js
const express = require("express");
const router = express.Router();

const { getAllCategories, getCategoryById, createCategory, updateCategory, deleteCategory } = require("../controllers/category.controller.js");
const validate = require("../middlewares/validation.middleware.js");
const {
  createCategoryValidation,
  updateCategoryValidation,
  idParamValidation,
} = require("../validations/category.validation.js");


const { requireAuth, isSuperAdmin, requirePermission } = require("../middlewares/authentication.middleware.js");

//Get All categories
router.get("/get", requireAuth, requirePermission("category", "read"), getAllCategories);

//Get signle category by id
router.get("/get/:id", requireAuth, requirePermission("category", "read"), idParamValidation, validate, getCategoryById);


const check = async (req, res, next) => {
  try {

    const jsonData = { ...req.body };
    console.log(jsonData);

    next(); // ✅ important, otherwise request will hang
  } catch (error) {
    console.error("Error in check middleware:", error);
    res.status(500).json({ message: "Something went wrong in check middleware" });
  }
};


//Create category
router.post("/create",
  createCategoryValidation,
  validate,
  requireAuth,
  requirePermission("category", "create"),
  createCategory);

//update category by id
router.put("/update/:id", requireAuth, requirePermission("category", "update"), updateCategoryValidation, validate, updateCategory);

//Delte category by id
router.delete("/delete/:id", requireAuth, requirePermission("category", "delete"), idParamValidation, validate, deleteCategory);

module.exports = router;
