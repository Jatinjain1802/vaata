import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Select from "react-select";
import axios from "axios";
import { showSuccessToast, showErrorToast } from "../../utils/customToast";

const initialOfferState = {
    title: "",
    status: "Active",
    offer_type: "",
    description: "",
    discount_type: "",
    discount_value: "",
    start_date: "",
    end_date: "",
    territory: "",
    referral_condition: "",
};

const AddOffers = () => {
    const navigate = useNavigate();
    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [selectedProducts, setSelectedProducts] = useState([]);
    const [selectedCategories, setSelectedCategories] = useState([]);
    const [newOffer, setNewOffer] = useState(initialOfferState);
    const [errors, setErrors] = useState({});

    useEffect(() => {
        // Reset form when component mounts (handles navigation back to this page)
        resetForm();
        fetchProducts();
        fetchCategories();
    }, []);

    const resetForm = () => {
        setNewOffer(initialOfferState);
        setSelectedProducts([]);
        setSelectedCategories([]);
        setErrors({});
    };

    const fetchProducts = async () => {
        try {
            const res = await axios.get("http://localhost:7000/api/products/get", {
                withCredentials: true,
            });
            setProducts(res.data);
        } catch (err) {
            console.error("Error fetching products:", err);
        }
    };

    const fetchCategories = async () => {
        try {
            const response = await axios.get("http://localhost:7000/api/categories/get", {
                withCredentials: true,
            });
            setCategories(response.data);
        } catch (error) {
            console.error("Error fetching categories:", error);
        }
    };

    const validateForm = () => {
        const newErrors = {};

        if (!newOffer.title || newOffer.title.trim() === "") {
            newErrors.title = "Offer Title is required";
        }
        if (!newOffer.description || newOffer.description.trim() === "") {
            newErrors.description = "Description is required";
        }
        if (!newOffer.offer_type || newOffer.offer_type.trim() === "") {
            newErrors.offer_type = "Offer Type is required";
        }

        // Conditional validations based on offer_type
        if (newOffer.offer_type === "product" && selectedProducts.length === 0) {
            newErrors.products = "Please select at least one product";
        }
        if (newOffer.offer_type === "category" && selectedCategories.length === 0) {
            newErrors.categories = "Please select at least one category";
        }
        if (newOffer.offer_type === "territory" && (!newOffer.territory || newOffer.territory.trim() === "")) {
            newErrors.territory = "Territory is required";
        }
        if (newOffer.offer_type === "referral" && (!newOffer.referral_condition || newOffer.referral_condition.trim() === "")) {
            newErrors.referral_condition = "Referral Condition is required";
        }

        if (!newOffer.discount_type || newOffer.discount_type.trim() === "") {
            newErrors.discount_type = "Discount Type is required";
        }
        if (!newOffer.discount_value || newOffer.discount_value.toString().trim() === "") {
            newErrors.discount_value = "Discount Value is required";
        }
        if (!newOffer.start_date || newOffer.start_date.trim() === "") {
            newErrors.start_date = "Start Date is required";
        }
        if (!newOffer.end_date || newOffer.end_date.trim() === "") {
            newErrors.end_date = "End Date is required";
        }
        if (!newOffer.status || newOffer.status.trim() === "") {
            newErrors.status = "Status is required";
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const clearError = (field) => {
        if (errors[field]) {
            setErrors(prev => ({ ...prev, [field]: "" }));
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!validateForm()) {
            return;
        }

        const payload = {
            ...newOffer,
            product_ids: selectedProducts.map((p) => p.value),
            category_ids: selectedCategories.map((c) => c.value),
        };

        try {
            const response = await fetch("http://localhost:7000/api/offers/create", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                credentials: "include",
                body: JSON.stringify(payload),
            });

            if (!response.ok) throw new Error("Failed to Add Offer");

            showSuccessToast("Offer created successfully!");
            resetForm();
            navigate("/offers");
        } catch (err) {
            console.error(err);
            showErrorToast("Error creating offer");
        }
    };

    const handleCancel = () => {
        resetForm();
        navigate("/offers");
    };

    return (
        <div className="page-wrapper">
            <div className="content">
                <div className="card">
                    <div className="card-header">
                        <h5 className="card-title">Add New Offer</h5>
                    </div>
                    <div className="card-body">
                        <form onSubmit={handleSubmit}>
                            <div className="row g-3">
                                {/* Offer Title */}
                                <div className="col-md-4">
                                    <label className="form-label">
                                        Offer Title <span style={{ color: "red" }}>*</span>
                                    </label>
                                    <input
                                        type="text"
                                        value={newOffer.title || ""}
                                        onChange={(e) => {
                                            setNewOffer({ ...newOffer, title: e.target.value });
                                            clearError("title");
                                        }}
                                        className="form-control"
                                    />
                                    {errors.title && (
                                        <small style={{ color: "red", fontSize: "12px" }}>
                                            {errors.title}
                                        </small>
                                    )}
                                </div>

                                {/* Description */}
                                <div className="col-md-4">
                                    <label className="form-label">
                                        Description <span style={{ color: "red" }}>*</span>
                                    </label>
                                    <textarea
                                        value={newOffer.description || ""}
                                        onChange={(e) => {
                                            setNewOffer({
                                                ...newOffer,
                                                description: e.target.value,
                                            });
                                            clearError("description");
                                        }}
                                        className="form-control"
                                    />
                                    {errors.description && (
                                        <small style={{ color: "red", fontSize: "12px" }}>
                                            {errors.description}
                                        </small>
                                    )}
                                </div>

                                {/* Offer Type */}
                                <div className="col-md-4">
                                    <label className="form-label">
                                        Offer Type <span style={{ color: "red" }}>*</span>
                                    </label>
                                    <select
                                        value={newOffer.offer_type || ""}
                                        onChange={(e) => {
                                            setNewOffer({
                                                ...newOffer,
                                                offer_type: e.target.value,
                                            });
                                            clearError("offer_type");
                                        }}
                                        className="form-control"
                                    >
                                        <option value="">Select Type</option>
                                        <option value="product">Product</option>
                                        <option value="category">Category</option>
                                        <option value="territory">Territory</option>
                                        <option value="referral">Referral</option>
                                    </select>
                                    {errors.offer_type && (
                                        <small style={{ color: "red", fontSize: "12px" }}>
                                            {errors.offer_type}
                                        </small>
                                    )}
                                </div>

                                {/* Product Selection */}
                                {newOffer.offer_type === "product" && (
                                    <div className="col-md-4">
                                        <label className="form-label">
                                            Select Products <span style={{ color: "red" }}>*</span>
                                        </label>
                                        <Select
                                            isMulti
                                            options={products.map((p) => ({
                                                value: p.id,
                                                label: p.product_name,
                                            }))}
                                            value={selectedProducts}
                                            onChange={(selected) => {
                                                setSelectedProducts(selected);
                                                clearError("products");
                                            }}
                                            className="basic-multi-select"
                                            classNamePrefix="select"
                                        />
                                        {errors.products && (
                                            <small style={{ color: "red", fontSize: "12px" }}>
                                                {errors.products}
                                            </small>
                                        )}
                                    </div>
                                )}

                                {/* Category Selection */}
                                {newOffer.offer_type === "category" && (
                                    <div className="col-md-4">
                                        <label className="form-label">
                                            Select Categories <span style={{ color: "red" }}>*</span>
                                        </label>
                                        <Select
                                            isMulti
                                            options={categories.map((c) => ({
                                                value: c.id,
                                                label: c.name,
                                            }))}
                                            value={selectedCategories}
                                            onChange={(selected) => {
                                                setSelectedCategories(selected);
                                                clearError("categories");
                                            }}
                                            className="basic-multi-select"
                                            classNamePrefix="select"
                                        />
                                        {errors.categories && (
                                            <small style={{ color: "red", fontSize: "12px" }}>
                                                {errors.categories}
                                            </small>
                                        )}
                                    </div>
                                )}

                                {/* Territory */}
                                {newOffer.offer_type === "territory" && (
                                    <div className="col-md-4">
                                        <label className="form-label">
                                            Territory <span style={{ color: "red" }}>*</span>
                                        </label>
                                        <input
                                            type="text"
                                            value={newOffer.territory || ""}
                                            onChange={(e) => {
                                                setNewOffer({
                                                    ...newOffer,
                                                    territory: e.target.value,
                                                });
                                                clearError("territory");
                                            }}
                                            className="form-control"
                                        />
                                        {errors.territory && (
                                            <small style={{ color: "red", fontSize: "12px" }}>
                                                {errors.territory}
                                            </small>
                                        )}
                                    </div>
                                )}

                                {/* Referral */}
                                {newOffer.offer_type === "referral" && (
                                    <div className="col-md-4">
                                        <label className="form-label">
                                            Referral Condition <span style={{ color: "red" }}>*</span>
                                        </label>
                                        <input
                                            type="text"
                                            value={newOffer.referral_condition || ""}
                                            onChange={(e) => {
                                                setNewOffer({
                                                    ...newOffer,
                                                    referral_condition: e.target.value,
                                                });
                                                clearError("referral_condition");
                                            }}
                                            className="form-control"
                                        />
                                        {errors.referral_condition && (
                                            <small style={{ color: "red", fontSize: "12px" }}>
                                                {errors.referral_condition}
                                            </small>
                                        )}
                                    </div>
                                )}


                                {/* Discount Type */}
                                <div className="col-md-4">
                                    <label className="form-label">
                                        Discount Type <span style={{ color: "red" }}>*</span>
                                    </label>
                                    <select
                                        value={newOffer.discount_type || ""}
                                        onChange={(e) => {
                                            setNewOffer({
                                                ...newOffer,
                                                discount_type: e.target.value,
                                            });
                                            clearError("discount_type");
                                        }}
                                        className="form-control"
                                    >
                                        <option value="">Select Discount Type</option>
                                        <option value="percentage">Percentage</option>
                                        <option value="fixed">Fixed</option>
                                    </select>
                                    {errors.discount_type && (
                                        <small style={{ color: "red", fontSize: "12px" }}>
                                            {errors.discount_type}
                                        </small>
                                    )}
                                </div>

                                {/* Discount Value */}
                                <div className="col-md-4">
                                    <label className="form-label">
                                        Discount Value <span style={{ color: "red" }}>*</span>
                                    </label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        value={newOffer.discount_value || ""}
                                        onChange={(e) => {
                                            setNewOffer({
                                                ...newOffer,
                                                discount_value: e.target.value,
                                            });
                                            clearError("discount_value");
                                        }}
                                        className="form-control"
                                    />
                                    {errors.discount_value && (
                                        <small style={{ color: "red", fontSize: "12px" }}>
                                            {errors.discount_value}
                                        </small>
                                    )}
                                </div>

                                {/* Start Date */}
                                <div className="col-md-4">
                                    <label className="form-label">
                                        Start Date <span style={{ color: "red" }}>*</span>
                                    </label>
                                    <input
                                        type="date"
                                        value={newOffer.start_date || ""}
                                        onChange={(e) => {
                                            setNewOffer({
                                                ...newOffer,
                                                start_date: e.target.value,
                                            });
                                            clearError("start_date");
                                        }}
                                        className="form-control"
                                    />
                                    {errors.start_date && (
                                        <small style={{ color: "red", fontSize: "12px" }}>
                                            {errors.start_date}
                                        </small>
                                    )}
                                </div>

                                {/* End Date */}
                                <div className="col-md-4">
                                    <label className="form-label">
                                        End Date <span style={{ color: "red" }}>*</span>
                                    </label>
                                    <input
                                        type="date"
                                        value={newOffer.end_date || ""}
                                        onChange={(e) => {
                                            setNewOffer({ ...newOffer, end_date: e.target.value });
                                            clearError("end_date");
                                        }}
                                        className="form-control"
                                    />
                                    {errors.end_date && (
                                        <small style={{ color: "red", fontSize: "12px" }}>
                                            {errors.end_date}
                                        </small>
                                    )}
                                </div>

                                {/* Status */}
                                <div className="col-md-4">
                                    <label className="form-label">
                                        Status <span style={{ color: "red" }}>*</span>
                                    </label>
                                    <select
                                        value={newOffer.status || "Active"}
                                        onChange={(e) => {
                                            setNewOffer({ ...newOffer, status: e.target.value });
                                            clearError("status");
                                        }}
                                        className="form-control"
                                    >
                                        <option value="Active">Active</option>
                                        <option value="Inactive">Inactive</option>
                                    </select>
                                    {errors.status && (
                                        <small style={{ color: "red", fontSize: "12px" }}>
                                            {errors.status}
                                        </small>
                                    )}
                                </div>
                            </div>
                            <div className="mt-4 text-end">
                                <button
                                    type="button"
                                    className="btn btn-outline-white me-2"
                                    onClick={handleCancel}
                                >
                                    Cancel
                                </button>
                                <button type="submit" className="btn btn-primary">
                                    Add Offer
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AddOffers;
