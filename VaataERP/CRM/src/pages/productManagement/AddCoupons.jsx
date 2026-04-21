
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Select from "react-select";
import axios from "axios";
import { showSuccessToast, showErrorToast } from "../../utils/customToast";

const AddCoupons = () => {
    const navigate = useNavigate();
    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [selectedProducts, setSelectedProducts] = useState([]);
    const [selectedCategories, setSelectedCategories] = useState([]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [newCouponCode, setNewCouponCode] = useState("");
    const [discountType, setDiscountType] = useState("FLAT");

    // Form field states
    const [description, setDescription] = useState("");
    const [discountValue, setDiscountValue] = useState("");
    const [usageLimit, setUsageLimit] = useState("");
    const [perUserLimit, setPerUserLimit] = useState("1");
    const [minOrderValue, setMinOrderValue] = useState("0");
    const [status, setStatus] = useState("ACTIVE");
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");

    // Validation errors state
    const [validationErrors, setValidationErrors] = useState({});

    // Your 5 SUPER COUPONS
    const SUPER_COUPONS = ["SUPERJ21", "SUPERJ60", "SUPERJ10", "SUPERJ33", "SUPERJ55"];

    // Detect SUPER coupon
    const isSuperCoupon = SUPER_COUPONS.includes(newCouponCode.toUpperCase());

    // Fetch products and categories
    useEffect(() => {
        fetchProducts();
        fetchCategories();
    }, []);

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

    // Auto-generate coupon code
    const generateCouponCode = () => {
        const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
        const numbers = "0123456789";

        let part = [
            letters[Math.floor(Math.random() * letters.length)],
            letters[Math.floor(Math.random() * letters.length)],
            numbers[Math.floor(Math.random() * numbers.length)],
            numbers[Math.floor(Math.random() * numbers.length)],
        ];

        part = part.sort(() => Math.random() - 0.5);

        return `VATA${part.join("")}`;
    };

    // Clear validation error when field is filled
    const clearValidationError = (fieldName) => {
        if (validationErrors[fieldName]) {
            setValidationErrors(prev => {
                const newErrors = { ...prev };
                delete newErrors[fieldName];
                return newErrors;
            });
        }
    };

    // Validate all fields
    const validateForm = () => {
        const errors = {};

        if (!newCouponCode.trim()) errors.code = "Coupon Code is required";
        if (!description.trim()) errors.description = "Description is required";
        if (!discountValue.trim()) errors.discount_value = "Discount Value is required";
        if (!usageLimit.trim()) errors.usage_limit = "Total Usage Limit is required";
        if (!perUserLimit.trim()) errors.per_user_limit = "Per User Limit is required";
        if (!minOrderValue.trim()) errors.min_order_value = "Minimum Order Value is required";
        if (!startDate.trim() && !isSuperCoupon) errors.start_date = "Start Date & Time is required";
        if (!endDate.trim() && !isSuperCoupon) errors.end_date = "End Date & Time is required";
        if (!status.trim() && !isSuperCoupon) errors.status = "Status is required";
        if (selectedProducts.length === 0) errors.products = "Applicable Products is required";
        if (selectedCategories.length === 0) errors.categories = "Applicable Categories is required";

        setValidationErrors(errors);
        return Object.keys(errors).length === 0;
    };

    // Submit
    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!validateForm()) return;

        if (isSubmitting) return;
        setIsSubmitting(true);

        try {
            await axios.post("http://localhost:7000/api/coupons/create", {
                code: newCouponCode,
                description: description,
                discount_type: discountType,
                discount_value: discountValue,
                usage_limit: usageLimit,
                per_user_limit: perUserLimit,
                min_order_value: minOrderValue,
                status: status,
                start_date: startDate,
                end_date: endDate,
                product_ids: selectedProducts,
                category_ids: selectedCategories,
            }, { withCredentials: true });

            showSuccessToast("Coupon created successfully!");
            navigate("/coupons");
        } catch (err) {
            console.error("Error creating coupon:", err);
            const errorMessage = err.response?.data?.message;
            showErrorToast(typeof errorMessage === "string" ? errorMessage : "Failed to create coupon");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="page-wrapper">
            <div className="content content-two">
                <div className="card">
                    <div className="card-body">
                        <form onSubmit={handleSubmit}>
                            <div className="row">

                                {/* Basic Info */}
                                <div className="col-12 mb-2">
                                    <h5 className="border-bottom pb-2">
                                        <i className="isax isax-ticket me-2"></i>
                                        Basic Information
                                    </h5>
                                </div>

                                {/* Coupon Code */}
                                <div className="col-md-4 mb-3">
                                    <label className="form-label">
                                        Coupon Code <span className="text-danger">*</span>
                                    </label>

                                    <div className="input-group">
                                        <input
                                            type="text"
                                            name="code"
                                            className="form-control"
                                            value={newCouponCode}
                                            onChange={(e) => {
                                                setNewCouponCode(e.target.value);
                                                clearValidationError('code');
                                            }}
                                            placeholder="e.g., VATA4F7L"
                                        />

                                        <button
                                            type="button"
                                            className="btn btn-outline-secondary"
                                            onClick={() => {
                                                setNewCouponCode(generateCouponCode());
                                                clearValidationError('code');
                                            }}
                                        >
                                            Generate
                                        </button>
                                    </div>

                                    <small className="text-muted">Unique code for this coupon</small>
                                    {validationErrors.code && (
                                        <div className="text-danger small mt-1">{validationErrors.code}</div>
                                    )}

                                    {isSuperCoupon && (
                                        <small className="text-success fw-bold">
                                            SUPER COUPON!
                                        </small>
                                    )}
                                </div>

                                {/* Description */}
                                <div className="col-md-8 mb-3">
                                    <label className="form-label">Description <span className="text-danger">*</span></label>
                                    <input
                                        type="text"
                                        name="description"
                                        className="form-control"
                                        value={description}
                                        onChange={(e) => {
                                            setDescription(e.target.value);
                                            clearValidationError('description');
                                        }}
                                        placeholder="Brief description of the coupon"
                                    />
                                    {validationErrors.description && (
                                        <div className="text-danger small mt-1">{validationErrors.description}</div>
                                    )}
                                </div>

                                {/* Discount Section */}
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
                                        value={discountType}
                                        onChange={(e) => setDiscountType(e.target.value)}
                                        required
                                    >
                                        <option value="FLAT">Flat Amount</option>
                                        <option value="PERCENTAGE">Percentage</option>
                                    </select>
                                </div>

                                {/* Discount Value */}
                                <div className="col-md-4 mb-3">
                                    <label className="form-label">
                                        {discountType === "FLAT" ? "Flat Value" : "Percentage Value"}
                                        <span className="text-danger">*</span>
                                    </label>

                                    <input
                                        type="number"
                                        step="0.01"
                                        name="discount_value"
                                        className="form-control"
                                        value={discountValue}
                                        onChange={(e) => {
                                            setDiscountValue(e.target.value);
                                            clearValidationError('discount_value');
                                        }}
                                        placeholder="e.g., 20"
                                    />

                                    <small className="text-muted">
                                        {discountType === "FLAT"
                                            ? "Enter flat amount"
                                            : "Enter percentage value"}
                                    </small>
                                    {validationErrors.discount_value && (
                                        <div className="text-danger small mt-1">{validationErrors.discount_value}</div>
                                    )}
                                </div>

                                {/* Usage Limit */}
                                <div className="col-12 mb-2 mt-3">
                                    <h5 className="border-bottom pb-2">
                                        <i className="isax isax-shield-tick me-2"></i>
                                        Usage Limits
                                    </h5>
                                </div>

                                <div className="col-md-4 mb-3">
                                    <label className="form-label">Total Usage Limit <span className="text-danger">*</span></label>
                                    <input
                                        type="number"
                                        name="usage_limit"
                                        className="form-control"
                                        value={usageLimit}
                                        onChange={(e) => {
                                            setUsageLimit(e.target.value);
                                            clearValidationError('usage_limit');
                                        }}
                                        placeholder="e.g., 100"
                                    />
                                    {validationErrors.usage_limit && (
                                        <div className="text-danger small mt-1">{validationErrors.usage_limit}</div>
                                    )}
                                </div>

                                <div className="col-md-4 mb-3">
                                    <label className="form-label">Per User Limit <span className="text-danger">*</span></label>
                                    <input
                                        type="number"
                                        name="per_user_limit"
                                        className="form-control"
                                        value={perUserLimit}
                                        onChange={(e) => {
                                            setPerUserLimit(e.target.value);
                                            clearValidationError('per_user_limit');
                                        }}
                                        placeholder="e.g., 1"
                                    />
                                    {validationErrors.per_user_limit && (
                                        <div className="text-danger small mt-1">{validationErrors.per_user_limit}</div>
                                    )}
                                </div>

                                <div className="col-md-4 mb-3">
                                    <label className="form-label">Minimum Order Value <span className="text-danger">*</span></label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        name="min_order_value"
                                        className="form-control"
                                        value={minOrderValue}
                                        onChange={(e) => {
                                            setMinOrderValue(e.target.value);
                                            clearValidationError('min_order_value');
                                        }}
                                        placeholder="e.g., 1000"
                                    />
                                    {validationErrors.min_order_value && (
                                        <div className="text-danger small mt-1">{validationErrors.min_order_value}</div>
                                    )}
                                </div>

                                {/* Validity */}
                                <div className="col-12 mb-2 mt-3">
                                    <h5 className="border-bottom pb-2">
                                        <i className="isax isax-calendar me-2"></i>
                                        Validity Period
                                    </h5>
                                </div>

                                {/* Start Date */}
                                <div className="col-md-4 mb-3">
                                    <label className="form-label">Start Date & Time <span className="text-danger">*</span></label>
                                    <input
                                        type="datetime-local"
                                        name="start_date"
                                        className="form-control"
                                        value={startDate}
                                        onChange={(e) => {
                                            setStartDate(e.target.value);
                                            clearValidationError('start_date');
                                        }}
                                        disabled={isSuperCoupon}
                                    />
                                    {validationErrors.start_date && (
                                        <div className="text-danger small mt-1">{validationErrors.start_date}</div>
                                    )}
                                </div>

                                {/* End Date */}
                                <div className="col-md-4 mb-3">
                                    <label className="form-label">End Date & Time <span className="text-danger">*</span></label>
                                    <input
                                        type="datetime-local"
                                        name="end_date"
                                        className="form-control"
                                        value={endDate}
                                        onChange={(e) => {
                                            setEndDate(e.target.value);
                                            clearValidationError('end_date');
                                        }}
                                        disabled={isSuperCoupon}
                                    />
                                    {validationErrors.end_date && (
                                        <div className="text-danger small mt-1">{validationErrors.end_date}</div>
                                    )}
                                </div>

                                {/* Status */}
                                <div className="col-md-4 mb-3">
                                    <label className="form-label">Status <span className="text-danger">*</span></label>
                                    <select
                                        name="status"
                                        className="form-select"
                                        value={status}
                                        onChange={(e) => {
                                            setStatus(e.target.value);
                                            clearValidationError('status');
                                        }}
                                        disabled={isSuperCoupon}
                                    >
                                        <option value="ACTIVE">Active</option>
                                        <option value="INACTIVE">Inactive</option>
                                    </select>
                                    {validationErrors.status && (
                                        <div className="text-danger small mt-1">{validationErrors.status}</div>
                                    )}
                                </div>

                                {/* Applicability */}
                                <div className="col-12 mb-2 mt-3">
                                    <h5 className="border-bottom pb-2">
                                        <i className="isax isax-box me-2"></i>
                                        Applicability
                                    </h5>
                                </div>

                                {/* Products */}
                                <div className="col-md-6 mb-3">
                                    <label className="form-label">Applicable Products <span className="text-danger">*</span></label>
                                    <Select
                                        isMulti
                                        options={products.map((p) => ({
                                            value: p.id,
                                            label: p.product_name,
                                        }))}
                                        value={products
                                            .filter((p) => selectedProducts.includes(p.id.toString()))
                                            .map((p) => ({ value: p.id, label: p.product_name }))}
                                        onChange={(selected) => {
                                            setSelectedProducts(selected.map((s) => s.value.toString()));
                                            clearValidationError('products');
                                        }}
                                        placeholder="Select products..."
                                        className="basic-multi-select"
                                        classNamePrefix="select"
                                    />
                                    {validationErrors.products && (
                                        <div className="text-danger small mt-1">{validationErrors.products}</div>
                                    )}
                                </div>

                                {/* Categories */}
                                <div className="col-md-6 mb-3">
                                    <label className="form-label">Applicable Categories <span className="text-danger">*</span></label>
                                    <Select
                                        isMulti
                                        options={categories.map((c) => ({
                                            value: c.id,
                                            label: c.name,
                                        }))}
                                        value={categories
                                            .filter((c) => selectedCategories.includes(c.id.toString()))
                                            .map((c) => ({ value: c.id, label: c.name }))}
                                        onChange={(selected) => {
                                            setSelectedCategories(selected.map((s) => s.value.toString()));
                                            clearValidationError('categories');
                                        }}
                                        placeholder="Select categories..."
                                        className="basic-multi-select"
                                        classNamePrefix="select"
                                    />
                                    {validationErrors.categories && (
                                        <div className="text-danger small mt-1">{validationErrors.categories}</div>
                                    )}
                                </div>

                                {/* Buttons */}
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
                                                    <span className="spinner-border spinner-border-sm me-2"></span>
                                                    Creating...
                                                </>
                                            ) : (
                                                <>
                                                    <i className="isax isax-add-circle me-2"></i>
                                                    Create Coupon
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

export default AddCoupons;
