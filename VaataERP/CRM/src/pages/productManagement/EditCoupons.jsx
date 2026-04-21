import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import Select from "react-select";
import axios from "axios";
import { showSuccessToast, showErrorToast } from "../../utils/customToast";

const EditCoupons = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const couponData = location.state?.coupon;

    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [selectedProducts, setSelectedProducts] = useState([]);
    const [selectedCategories, setSelectedCategories] = useState([]);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const [formData, setFormData] = useState({
        code: "",
        description: "",
        discount_type: "FLAT",
        discount_value: "",
        usage_limit: "",
        per_user_limit: 1,
        min_order_value: 0,
        status: "ACTIVE",
        start_date: "",
        end_date: "",
    });

    // Fetch products and categories on mount
    useEffect(() => {
        fetchProducts();
        fetchCategories();

        // Populate form if coupon data is passed
        if (couponData) {
            setFormData({
                code: couponData.code || "",
                description: couponData.description || "",
                discount_type: couponData.discount_type || "FLAT",
                discount_value: couponData.discount_value || "",
                usage_limit: couponData.usage_limit || "",
                per_user_limit: couponData.per_user_limit || 1,
                min_order_value: couponData.min_order_value || 0,
                status: couponData.status || "ACTIVE",
                start_date: couponData.start_date?.slice(0, 16) || "",
                end_date: couponData.end_date?.slice(0, 16) || "",
            });
            setSelectedProducts(couponData.product_ids || []);
            setSelectedCategories(couponData.category_ids || []);
        } else {
            // If no coupon data, redirect back to coupons page
            showErrorToast("No coupon data found");
            navigate("/coupons");
        }
    }, [couponData, navigate]);

    const fetchProducts = async () => {
        try {
            const res = await axios.get("http://localhost:7000/api/products/get", { withCredentials: true });
            setProducts(res.data);
        } catch (err) {
            console.error("Error fetching products:", err);
        }
    };

    const fetchCategories = async () => {
        try {
            const res = await axios.get("http://localhost:7000/api/categories/get", { withCredentials: true });
            setCategories(res.data);
        } catch (err) {
            console.error("Error fetching categories:", err);
        }
    };

    // Handle input changes
    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]: type === "checkbox" ? checked : value,
        }));
    };

    // Handle form submission
    const handleSubmit = async (e) => {
        e.preventDefault();

        if (isSubmitting) return;
        setIsSubmitting(true);

        try {
            await axios.put(`http://localhost:7000/api/coupons/update/${couponData.id}`, {
                ...formData,
                product_ids: selectedProducts,
                category_ids: selectedCategories,
            }, { withCredentials: true });

            showSuccessToast("Coupon updated successfully!");
            navigate("/coupons");
        } catch (err) {
            console.error("Error updating coupon:", err);
            showErrorToast(err.response?.data?.message || "Failed to update coupon");
        } finally {
            setIsSubmitting(false);
        }
    };

    if (!couponData) {
        return null;
    }

    return (
        <div className="page-wrapper">
            <div className="content content-two">
                <div className="card">
                    <div className="card-body">
                        <form onSubmit={handleSubmit}>
                            <div className="row">
                                {/* Basic Information Section */}
                                <div className="col-12 mb-2">
                                    <h5 className="border-bottom pb-2">
                                        <i className="isax isax-ticket me-2"></i>
                                        Basic Information
                                    </h5>
                                </div>

                                {/* Code */}
                                <div className="col-md-4 mb-3">
                                    <label className="form-label">
                                        Coupon Code <span className="text-danger">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        name="code"
                                        className="form-control"
                                        value={formData.code}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>

                                {/* Description */}
                                <div className="col-md-8 mb-3">
                                    <label className="form-label">Description</label>
                                    <input
                                        type="text"
                                        name="description"
                                        className="form-control"
                                        value={formData.description}
                                        onChange={handleChange}
                                    />
                                </div>

                                {/* Discount Details Section */}
                                <div className="col-12 mb-2 mt-3">
                                    <h5 className="border-bottom pb-2">
                                        <i className="isax isax-percentage-circle me-2"></i>
                                        Discount Details
                                    </h5>
                                </div>

                                {/* Discount Type */}
                                <div className="col-md-4 mb-3">
                                    <label className="form-label">
                                        Discount Type <span className="text-danger">*</span>
                                    </label>
                                    <select
                                        name="discount_type"
                                        className="form-select"
                                        value={formData.discount_type}
                                        onChange={handleChange}
                                        required
                                    >
                                        <option value="FLAT">Flat Amount</option>
                                        <option value="PERCENTAGE">Percentage</option>
                                    </select>
                                </div>

                                {/* Discount Value */}
                                <div className="col-md-4 mb-3">
                                    <label className="form-label">
                                        Discount Value <span className="text-danger">*</span>
                                    </label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        name="discount_value"
                                        className="form-control"
                                        value={formData.discount_value}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>



                                {/* Usage Limits Section */}
                                <div className="col-12 mb-2 mt-3">
                                    <h5 className="border-bottom pb-2">
                                        <i className="isax isax-shield-tick me-2"></i>
                                        Usage Limits
                                    </h5>
                                </div>

                                {/* Usage Limit */}
                                <div className="col-md-4 mb-3">
                                    <label className="form-label">Total Usage Limit</label>
                                    <input
                                        type="number"
                                        name="usage_limit"
                                        className="form-control"
                                        value={formData.usage_limit}
                                        onChange={handleChange}
                                    />
                                </div>

                                {/* Per User Limit */}
                                <div className="col-md-4 mb-3">
                                    <label className="form-label">Per User Limit</label>
                                    <input
                                        type="number"
                                        name="per_user_limit"
                                        className="form-control"
                                        value={formData.per_user_limit}
                                        onChange={handleChange}
                                    />
                                </div>

                                {/* Min Order Value */}
                                <div className="col-md-4 mb-3">
                                    <label className="form-label">Minimum Order Value</label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        name="min_order_value"
                                        className="form-control"
                                        value={formData.min_order_value}
                                        onChange={handleChange}
                                    />
                                </div>

                                {/* Validity Period Section */}
                                <div className="col-12 mb-2 mt-3">
                                    <h5 className="border-bottom pb-2">
                                        <i className="isax isax-calendar me-2"></i>
                                        Validity Period
                                    </h5>
                                </div>

                                {/* Start Date */}
                                <div className="col-md-4 mb-3">
                                    <label className="form-label">Start Date & Time</label>
                                    <input
                                        type="datetime-local"
                                        name="start_date"
                                        className="form-control"
                                        value={formData.start_date}
                                        onChange={handleChange}
                                    />
                                </div>

                                {/* End Date */}
                                <div className="col-md-4 mb-3">
                                    <label className="form-label">End Date & Time</label>
                                    <input
                                        type="datetime-local"
                                        name="end_date"
                                        className="form-control"
                                        value={formData.end_date}
                                        onChange={handleChange}
                                    />
                                </div>

                                {/* Status */}
                                <div className="col-md-4 mb-3">
                                    <label className="form-label">Status</label>
                                    <select
                                        name="status"
                                        className="form-select"
                                        value={formData.status}
                                        onChange={handleChange}
                                    >
                                        <option value="ACTIVE">Active</option>
                                        <option value="INACTIVE">Inactive</option>
                                    </select>
                                </div>

                                {/* Applicability Section */}
                                <div className="col-12 mb-2 mt-3">
                                    <h5 className="border-bottom pb-2">
                                        <i className="isax isax-box me-2"></i>
                                        Applicability (Optional)
                                    </h5>
                                </div>

                                {/* Products */}
                                <div className="col-md-6 mb-3">
                                    <label className="form-label">Applicable Products</label>
                                    <Select
                                        isMulti
                                        options={products.map((p) => ({
                                            value: p.id,
                                            label: p.product_name,
                                        }))}
                                        value={products
                                            .filter((p) => selectedProducts.includes(p.id.toString()))
                                            .map((p) => ({ value: p.id, label: p.product_name }))}
                                        onChange={(selected) =>
                                            setSelectedProducts(selected.map((s) => s.value.toString()))
                                        }
                                        placeholder="Select products..."
                                        className="basic-multi-select"
                                        classNamePrefix="select"
                                    />
                                    <small className="text-muted">Leave empty to apply to all products</small>
                                </div>

                                {/* Categories */}
                                <div className="col-md-6 mb-3">
                                    <label className="form-label">Applicable Categories</label>
                                    <Select
                                        isMulti
                                        options={categories.map((c) => ({
                                            value: c.id,
                                            label: c.name,
                                        }))}
                                        value={categories
                                            .filter((c) => selectedCategories.includes(c.id.toString()))
                                            .map((c) => ({ value: c.id, label: c.name }))}
                                        onChange={(selected) =>
                                            setSelectedCategories(selected.map((s) => s.value.toString()))
                                        }
                                        placeholder="Select categories..."
                                        className="basic-multi-select"
                                        classNamePrefix="select"
                                    />
                                    <small className="text-muted">Leave empty to apply to all categories</small>
                                </div>

                                {/* Form Actions */}
                                <div className="col-12 mt-4">
                                    <div className="d-flex justify-content-end gap-2">
                                        <button
                                            type="button"
                                            className="btn btn-outline-white"
                                            onClick={() => navigate("/coupons")}
                                            disabled={isSubmitting}
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            type="submit"
                                            className="btn btn-primary"
                                            disabled={isSubmitting}
                                        >
                                            {isSubmitting ? (
                                                <>
                                                    <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                                                    Updating...
                                                </>
                                            ) : (
                                                <>
                                                    <i className="isax isax-tick-circle me-2"></i>
                                                    Update Coupon
                                                </>
                                            )}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default EditCoupons;
