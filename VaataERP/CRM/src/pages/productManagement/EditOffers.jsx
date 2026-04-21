import React, { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Select from "react-select";
import axios from "axios";
import { showSuccessToast, showErrorToast } from "../../utils/customToast";

const EditOffers = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [selectedProducts, setSelectedProducts] = useState([]);
    const [selectedCategories, setSelectedCategories] = useState([]);
    const [errors, setErrors] = useState({});

    const [editOffer, setEditOffer] = useState(location.state?.offer || {});
    const [editForm, setEditForm] = useState({
        title: location.state?.offer?.title || "",
        status: location.state?.offer?.status || "Active",
        offer_type: location.state?.offer?.offer_type || "",
        description: location.state?.offer?.description || "",
        discount_type: location.state?.offer?.discount_type || "",
        discount_value: location.state?.offer?.discount_value || "",
        start_date: location.state?.offer?.start_date || "",
        end_date: location.state?.offer?.end_date || "",
        territory: location.state?.offer?.territory || "",
        referral_condition: location.state?.offer?.referral_condition || "",
    });

    useEffect(() => {
        fetchProducts();
        fetchCategories();
    }, []);

    useEffect(() => {
        if (products.length > 0 && editOffer.product_ids) {
            setSelectedProducts(
                products
                    .filter((p) => editOffer.product_ids.includes(p.id))
                    .map((p) => ({ value: p.id, label: p.product_name }))
            );
        }
    }, [products, editOffer]);

    useEffect(() => {
        if (categories.length > 0 && editOffer.category_ids) {
            setSelectedCategories(
                categories
                    .filter((c) => editOffer.category_ids.includes(c.id))
                    .map((c) => ({ value: c.id, label: c.name }))
            );
        }
    }, [categories, editOffer]);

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

        if (!editForm.title.trim()) newErrors.title = "Offer Title is required";
        if (!editForm.description.trim()) newErrors.description = "Description is required";
        if (!editForm.offer_type) newErrors.offer_type = "Offer Type is required";

        if (editForm.offer_type === "product" && selectedProducts.length === 0) {
            newErrors.selectedProducts = "At least one product is required";
        }
        if (editForm.offer_type === "category" && selectedCategories.length === 0) {
            newErrors.selectedCategories = "Category Name is required";
        }
        if (editForm.offer_type === "territory" && !editForm.territory.trim()) {
            newErrors.territory = "Territory is required";
        }
        if (editForm.offer_type === "referral" && !editForm.referral_condition.trim()) {
            newErrors.referral_condition = "Referral Condition is required";
        }

        if (!editForm.discount_type) newErrors.discount_type = "Discount Type is required";
        if (!editForm.discount_value) newErrors.discount_value = "Discount Value is required";
        if (!editForm.start_date) newErrors.start_date = "Start Date is required";
        if (!editForm.end_date) newErrors.end_date = "End Date is required";
        if (!editForm.status) newErrors.status = "Status is required";

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleEditSubmit = async (e) => {
        e.preventDefault();

        if (!validateForm()) {
            return;
        }

        const normalizedOffer = editForm.title
            .trim()
            .toLowerCase()
            .replace(/\s+/g, "");
        if (normalizedOffer === "superadmin") {
            showErrorToast("You do not have permission to do this");
            return;
        }

        const payload = {
            ...editForm,
            product_ids: selectedProducts.map((p) => p.value),
            category_ids: selectedCategories.map((c) => c.value),
        };

        try {
            const response = await axios.put(
                `http://localhost:7000/api/offers/update/${editOffer.id}`,
                payload,
                {
                    withCredentials: true,
                }
            );

            if (response.status === 200) {
                showSuccessToast("Offer updated successfully!");
                navigate("/offers"); // Navigate back to offers list
            }
        } catch (error) {
            console.error("Error updating offer:", error);
            showErrorToast(error.response?.data?.message || "Failed to update offer");
        }
    };

    const handleInputChange = (field, value) => {
        setEditForm({ ...editForm, [field]: value });
        if (value) {
            setErrors((prev) => ({ ...prev, [field]: "" }));
        }
    };

    return (
        <div className="page-wrapper">
            <div className="content">
                <div className="card">
                    <div className="card-header">
                        <h5 className="card-title"><i className="isax isax-edit me-2"></i>Edit Offer</h5>
                    </div>
                    <div className="card-body">
                        <form onSubmit={handleEditSubmit}>
                            <div className="row g-3">
                                {/* Offer Title */}
                                <div className="col-md-4">
                                    <label className="form-label">Offer Title <span className="text-danger">*</span></label>
                                    <input
                                        type="text"
                                        value={editForm.title || ""}
                                        onChange={(e) => handleInputChange("title", e.target.value)}
                                        className="form-control"
                                        name="title"
                                    />
                                    {errors.title && <small className="text-danger">{errors.title}</small>}
                                </div>
                                {/* Description */}
                                <div className="col-md-4">
                                    <label className="form-label">Description <span className="text-danger">*</span></label>
                                    <textarea
                                        value={editForm.description || ""}
                                        onChange={(e) => handleInputChange("description", e.target.value)}
                                        className="form-control"
                                        name="description"
                                    />
                                    {errors.description && <small className="text-danger">{errors.description}</small>}
                                </div>
                                {/* Offer Type */}
                                <div className="col-md-4">
                                    <label className="form-label">Offer Type <span className="text-danger">*</span></label>
                                    <select
                                        value={editForm.offer_type || ""}
                                        onChange={(e) => handleInputChange("offer_type", e.target.value)}
                                        className="form-control"
                                        name="offer_type"
                                    >
                                        <option value="">Select Type</option>
                                        <option value="product">Product</option>
                                        <option value="category">Category</option>
                                        <option value="territory">Territory</option>
                                        <option value="referral">Referral</option>
                                    </select>
                                    {errors.offer_type && <small className="text-danger">{errors.offer_type}</small>}
                                </div>
                                {/* Product Selection */}
                                {editForm.offer_type === "product" && (
                                    <div className="col-md-4">
                                        <label className="form-label">Select Products <span className="text-danger">*</span></label>
                                        <Select
                                            isMulti
                                            options={products.map((p) => ({
                                                value: p.id,
                                                label: p.product_name,
                                            }))}
                                            value={selectedProducts}
                                            onChange={(selected) => {
                                                setSelectedProducts(selected);
                                                if (selected.length > 0) setErrors((prev) => ({ ...prev, selectedProducts: "" }));
                                            }}
                                            className="basic-multi-select"
                                            classNamePrefix="select"
                                        />
                                        {errors.selectedProducts && <small className="text-danger">{errors.selectedProducts}</small>}
                                    </div>
                                )}
                                {/* Category Selection */}
                                {editForm.offer_type === "category" && (
                                    <div className="col-md-4">
                                        <label className="form-label">Select Categories <span className="text-danger">*</span></label>
                                        <Select
                                            isMulti
                                            options={categories.map((c) => ({
                                                value: c.id,
                                                label: c.name,
                                            }))}
                                            value={selectedCategories}
                                            onChange={(selected) => {
                                                setSelectedCategories(selected);
                                                if (selected.length > 0) setErrors((prev) => ({ ...prev, selectedCategories: "" }));
                                            }}
                                            className="basic-multi-select"
                                            classNamePrefix="select"
                                        />
                                        {errors.selectedCategories && <small className="text-danger">{errors.selectedCategories}</small>}
                                    </div>
                                )}
                                {/* Territory */}
                                {editForm.offer_type === "territory" && (
                                    <div className="col-md-4">
                                        <label className="form-label">Territory <span className="text-danger">*</span></label>
                                        <input
                                            type="text"
                                            value={editForm.territory || ""}
                                            onChange={(e) => handleInputChange("territory", e.target.value)}
                                            className="form-control"
                                            name="territory"
                                        />
                                        {errors.territory && <small className="text-danger">{errors.territory}</small>}
                                    </div>
                                )}
                                {/* Referral */}
                                {editForm.offer_type === "referral" && (
                                    <div className="col-md-4">
                                        <label className="form-label">Referral Condition <span className="text-danger">*</span></label>
                                        <input
                                            type="text"
                                            value={editForm.referral_condition || ""}
                                            onChange={(e) => handleInputChange("referral_condition", e.target.value)}
                                            className="form-control"
                                            name="referral_condition"
                                        />
                                        {errors.referral_condition && <small className="text-danger">{errors.referral_condition}</small>}
                                    </div>
                                )}
                                {/* Discount Type */}
                                <div className="col-md-4">
                                    <label className="form-label">Discount Type <span className="text-danger">*</span></label>
                                    <select
                                        value={editForm.discount_type || ""}
                                        onChange={(e) => handleInputChange("discount_type", e.target.value)}
                                        className="form-control"
                                        name="discount_type"
                                    >
                                        <option value="">Select Discount Type</option>
                                        <option value="percentage">Percentage</option>
                                        <option value="fixed">Fixed</option>
                                    </select>
                                    {errors.discount_type && <small className="text-danger">{errors.discount_type}</small>}
                                </div>
                                {/* Discount Value */}
                                <div className="col-md-4">
                                    <label className="form-label">Discount Value <span className="text-danger">*</span></label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        value={editForm.discount_value || ""}
                                        onChange={(e) => handleInputChange("discount_value", e.target.value)}
                                        className="form-control"
                                        name="discount_value"
                                    />
                                    {errors.discount_value && <small className="text-danger">{errors.discount_value}</small>}
                                </div>
                                {/* Start Date */}
                                <div className="col-md-4">
                                    <label className="form-label">Start Date <span className="text-danger">*</span></label>
                                    <input
                                        type="date"
                                        value={editForm.start_date || ""}
                                        onChange={(e) => handleInputChange("start_date", e.target.value)}
                                        className="form-control"
                                        name="start_date"
                                    />
                                    {errors.start_date && <small className="text-danger">{errors.start_date}</small>}
                                </div>
                                {/* End Date */}
                                <div className="col-md-4">
                                    <label className="form-label">End Date <span className="text-danger">*</span></label>
                                    <input
                                        type="date"
                                        value={editForm.end_date || ""}
                                        onChange={(e) => handleInputChange("end_date", e.target.value)}
                                        className="form-control"
                                        name="end_date"
                                    />
                                    {errors.end_date && <small className="text-danger">{errors.end_date}</small>}
                                </div>
                                {/* Status */}
                                <div className="col-md-4">
                                    <label className="form-label">Status <span className="text-danger">*</span></label>
                                    <select
                                        value={editForm.status || "Active"}
                                        onChange={(e) => handleInputChange("status", e.target.value)}
                                        className="form-control"
                                        name="status"
                                    >
                                        <option value="Active">Active</option>
                                        <option value="Inactive">Inactive</option>
                                    </select>
                                    {errors.status && <small className="text-danger">{errors.status}</small>}
                                </div>
                            </div>
                            <div className="mt-4 text-end">
                                <button
                                    type="button"
                                    className="btn btn-outline-white me-2"
                                    onClick={() => navigate("/offers")}
                                >
                                    Cancel
                                </button>
                                <button type="submit" className="btn btn-primary">
                                    Edit Offers
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default EditOffers;
