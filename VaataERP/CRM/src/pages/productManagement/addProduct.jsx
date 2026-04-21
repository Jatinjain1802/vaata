// AddProduct.jsx
import React, { useState, useEffect } from "react";
import axios from "axios";
import { showSuccessToast, showErrorToast } from "../../utils/customToast";

const AddProduct = ({ onProductAdded }) => {
  const [productName, setProductName] = useState("");

  const [brandName, setBrandName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [stockQuantity, setStockQuantity] = useState("");
  const [description, setDescription] = useState("");
  const [originalPrice, setOriginalPrice] = useState("");
  const [discountPercentage, setDiscountPercentage] = useState("");
  const [sellingPrice, setSellingPrice] = useState(0);
  const [productImage, setProductImage] = useState(null);

  const [categories, setCategories] = useState([]);

  // Validation errors state
  const [errors, setErrors] = useState({});

  // 🔹 Auto calculate selling price
  useEffect(() => {
    if (originalPrice > 0) {
      const discountAmount = (originalPrice * discountPercentage) / 100;
      setSellingPrice(originalPrice - discountAmount);
    } else {
      setSellingPrice(0);
    }
  }, [originalPrice, discountPercentage]);

  // 🔹 Fetch categories
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await axios.get("http://localhost:7000/api/categories/get", {
          withCredentials: true,
        });
        setCategories(res.data);
      } catch (err) {
        console.error("Error fetching categories:", err);
        showErrorToast("Failed to load categories");
      }
    };

    fetchCategories();
  }, []);

  // 🔹 Reset form when modal is closed
  useEffect(() => {
    const modalEl = document.getElementById("add_modal");

    const handleModalClose = () => {
      // Reset all fields to initial state
      setProductName("");
      setBrandName("");
      setCategoryId("");
      setStockQuantity("");
      setDescription("");
      setOriginalPrice("");
      setDiscountPercentage("");
      setSellingPrice(0);
      setProductImage(null);
      setErrors({});
    };

    if (modalEl) {
      modalEl.addEventListener("hidden.bs.modal", handleModalClose);
    }

    // Cleanup event listener
    return () => {
      if (modalEl) {
        modalEl.removeEventListener("hidden.bs.modal", handleModalClose);
      }
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validate ALL mandatory fields
    const newErrors = {};

    if (!productImage) {
      newErrors.productImage = "Product Image is required";
    }
    if (!productName.trim()) {
      newErrors.productName = "Product Name is required";
    }
    if (!brandName.trim()) {
      newErrors.brandName = "Brand Name is required";
    }
    if (!categoryId) {
      newErrors.categoryId = "Category is required";
    }
    if (!stockQuantity || stockQuantity === "") {
      newErrors.stockQuantity = "Stock Quantity is required";
    }
    if (!originalPrice || originalPrice === "") {
      newErrors.originalPrice = "Original Price is required";
    }
    if (discountPercentage === "" || discountPercentage === null || discountPercentage === undefined) {
      newErrors.discountPercentage = "Discount % is required";
    }
    if (!description.trim()) {
      newErrors.description = "Description is required";
    }

    // If there are validation errors, set them and return (no toast)
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    // Clear errors if validation passes
    setErrors({});

    const formData = new FormData();

    formData.append("product_name", productName);
    if (productImage) formData.append("product_images", productImage);
    formData.append("brand_name", brandName);
    formData.append("stock_quantity", stockQuantity);
    formData.append("category_id", categoryId || null);
    formData.append("description", description);
    formData.append("original_price", originalPrice);
    formData.append("discount_percentage", discountPercentage);
    formData.append("selling_price", sellingPrice);

    try {
      await axios.post("http://localhost:7000/api/products/create", formData, {
        headers: { "Content-Type": "multipart/form-data" },
        withCredentials: true,
      });

      onProductAdded();

      showSuccessToast("Product created successfully!");

      const modalEl = document.getElementById("add_modal");
      const modal = window.bootstrap.Modal.getInstance(modalEl);
      modal.hide();

      setProductName("");

      setBrandName("");
      setCategoryId("");
      setStockQuantity(0);
      setDescription("");
      setOriginalPrice(0);
      setDiscountPercentage(0);
      setSellingPrice(0);
      setProductImage(null);
      setErrors({});


    } catch (err) {
      console.error("Error creating product:", err);
      showErrorToast("Failed to create product!");
    }


  };

  return (
    <div className="">
      <div className="row">
        <div className="col-md-12 mx-auto">


          <form onSubmit={handleSubmit}>
            {/* Product Image */}
            <div className="row">
              <div className="col-md-4">
                <div className="mb-3">
                  <label className="form-label">Product Image <span style={{ color: 'red' }}>*</span></label>
                  <input
                    type="file"
                    accept="image/*"
                    className="form-control"
                    onChange={(e) => {
                      setProductImage(e.target.files[0]);
                      if (errors.productImage) {
                        setErrors(prev => ({ ...prev, productImage: '' }));
                      }
                    }}
                  />
                  {errors.productImage && (
                    <small style={{ color: 'red', marginTop: '4px', display: 'block' }}>
                      {errors.productImage}
                    </small>
                  )}
                </div>
              </div>{" "}
              <div className="col-md-4">
                {/* Product Name */}
                <div className="mb-3">
                  <label className="form-label">Product Name <span style={{ color: 'red' }}>*</span></label>
                  <input
                    type="text"
                    className="form-control"
                    value={productName}
                    onChange={(e) => {
                      setProductName(e.target.value);
                      if (errors.productName) {
                        setErrors(prev => ({ ...prev, productName: '' }));
                      }
                    }}
                  />
                  {errors.productName && (
                    <small style={{ color: 'red', marginTop: '4px', display: 'block' }}>
                      {errors.productName}
                    </small>
                  )}
                </div>{" "}
              </div>

              <div className="col-md-4">
                {/* Brand Name */}
                <div className="mb-3">
                  <label className="form-label">Brand Name <span style={{ color: 'red' }}>*</span></label>
                  <input
                    type="text"
                    className="form-control"
                    value={brandName}
                    onChange={(e) => {
                      setBrandName(e.target.value);
                      if (errors.brandName) {
                        setErrors(prev => ({ ...prev, brandName: '' }));
                      }
                    }}
                  />
                  {errors.brandName && (
                    <small style={{ color: 'red', marginTop: '4px', display: 'block' }}>
                      {errors.brandName}
                    </small>
                  )}
                </div>
              </div>
              <div className="col-md-4">
                {/* Category */}
                <div className="mb-3">
                  <label className="form-label">Category <span style={{ color: 'red' }}>*</span></label>
                  <select
                    className="form-control"
                    value={categoryId}
                    onChange={(e) => {
                      setCategoryId(e.target.value);
                      if (errors.categoryId) {
                        setErrors(prev => ({ ...prev, categoryId: '' }));
                      }
                    }}
                  >
                    <option value="">Select Category</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.category_id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                  {errors.categoryId && (
                    <small style={{ color: 'red', marginTop: '4px', display: 'block' }}>
                      {errors.categoryId}
                    </small>
                  )}
                </div>
              </div>
              {/* Stock Quantity */}
              <div className="col-md-4">
                <div className="mb-3">
                  <label className="form-label">Stock Quantity <span style={{ color: 'red' }}>*</span></label>
                  <input
                    type="number"
                    className="form-control"
                    value={stockQuantity}
                    onChange={(e) => {
                      setStockQuantity(e.target.value);
                      if (errors.stockQuantity) {
                        setErrors(prev => ({ ...prev, stockQuantity: '' }));
                      }
                    }}
                  />
                  {errors.stockQuantity && (
                    <small style={{ color: 'red', marginTop: '4px', display: 'block' }}>
                      {errors.stockQuantity}
                    </small>
                  )}
                </div>
              </div>
              <div className="col-md-4">
                {/* Original Price */}
                <div className="mb-3">
                  <label className="form-label">Original Price <span style={{ color: 'red' }}>*</span></label>
                  <input
                    type="number"
                    className="form-control"
                    value={originalPrice}
                    onChange={(e) => {
                      setOriginalPrice(Number(e.target.value));
                      if (errors.originalPrice) {
                        setErrors(prev => ({ ...prev, originalPrice: '' }));
                      }
                    }}
                  />
                  {errors.originalPrice && (
                    <small style={{ color: 'red', marginTop: '4px', display: 'block' }}>
                      {errors.originalPrice}
                    </small>
                  )}
                </div>{" "}
              </div>
              {/* Discount % */}
              <div className="col-md-4">
                <div className="mb-3">
                  <label className="form-label">Discount % <span style={{ color: 'red' }}>*</span></label>
                  <input
                    type="number"
                    className="form-control"
                    value={discountPercentage}
                    step="1"
                    onKeyDown={(e) => {
                      if (['.', 'e', 'E', '+', '-'].includes(e.key)) {
                        e.preventDefault();
                      }
                    }}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDiscountPercentage(val === '' ? '' : parseInt(val, 10));
                      if (errors.discountPercentage) {
                        setErrors(prev => ({ ...prev, discountPercentage: '' }));
                      }
                    }}
                  />
                  {errors.discountPercentage && (
                    <small style={{ color: 'red', marginTop: '4px', display: 'block' }}>
                      {errors.discountPercentage}
                    </small>
                  )}
                </div>
              </div>
              {/* Selling Price */}
              <div className="col-md-4">
                <div className="mb-3">
                  <label className="form-label">Selling Price</label>
                  <input
                    type="number"
                    className="form-control"
                    value={sellingPrice}
                    readOnly
                  />
                </div>
              </div>
              {/* Description */}
              <div className="col-md-12">
                <div className="mb-3">
                  <label className="form-label">Description <span style={{ color: 'red' }}>*</span></label>
                  <textarea
                    className="form-control"
                    value={description}
                    onChange={(e) => {
                      setDescription(e.target.value);
                      if (errors.description) {
                        setErrors(prev => ({ ...prev, description: '' }));
                      }
                    }}
                  />
                  {errors.description && (
                    <small style={{ color: 'red', marginTop: '4px', display: 'block' }}>
                      {errors.description}
                    </small>
                  )}
                </div>
              </div>
            </div>
            <div className="text-end">
              <button type="submit text-end" className="btn btn-primary">
                Create Product
              </button>
            </div>
          </form>
        </div>
      </div>



    </div>
  );
};

export default AddProduct;
