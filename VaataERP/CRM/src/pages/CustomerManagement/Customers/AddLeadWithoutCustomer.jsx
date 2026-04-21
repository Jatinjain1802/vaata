import React, { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import Select from "react-select";

const AddLeadWithoutCustomer = () => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    shop_name: "",
    person_name: "",
    phone: "",
    email: "",
    address: "",
    city: "",
    state: "",
    postal_code: "",
    industry_type: "",
    status: "New",
    source: "Other",
    next_followup_date: "",
    followup_status: "Pending",
    notes: "",
  });

  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handleSelectChange = (name, selectedOption) => {
    setFormData((prev) => ({ ...prev, [name]: selectedOption?.value || "" }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    // Shop Name - Required
    if (!formData.shop_name.trim()) {
      newErrors.shop_name = "Shop name is required";
    }

    // Address - Required
    if (!formData.address.trim()) {
      newErrors.address = "Address is required";
    }

    // City - Required
    if (!formData.city.trim()) {
      newErrors.city = "City is required";
    }

    // State - Required
    if (!formData.state.trim()) {
      newErrors.state = "State is required";
    }

    // Person Name - Optional (but validate format if provided)
    if (formData.person_name && formData.person_name.trim().length < 2) {
      newErrors.person_name = "Person name must be at least 2 characters";
    }

    // Phone - Optional (but validate format if provided)
    if (formData.phone && formData.phone.trim()) {
      if (!/^\d{10}$/.test(formData.phone)) {
        newErrors.phone = "Enter a valid 10-digit number";
      }
    }

    // Email - Optional (but validate format if provided)
    if (formData.email && formData.email.trim() && !/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = "Enter a valid email";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      toast.error("Please fill all required fields correctly");
      return;
    }

    try {
      const payload = {
        ...formData,
        customer_id: null, // Explicitly set to null
        // Convert empty strings to null for optional fields
        email: formData.email || null,
        address: formData.address || null,
        city: formData.city || null,
        state: formData.state || null,
        postal_code: formData.postal_code || null,
        country: null, // Always null for leads without customer
        industry_type: formData.industry_type || null,
        next_followup_date: formData.next_followup_date || null,
        notes: formData.notes || null,
      };

      await axios.post("http://localhost:7000/api/leads/create", payload, { withCredentials: true });
      toast.success("Lead added successfully!");
      setTimeout(() => navigate("/viewLeads"), 800);
    } catch (err) {
      console.error("Error creating lead:", err);
      const errorMessage = err.response?.data?.message || err.response?.data?.error || "Failed to add lead!";
      toast.error(errorMessage);
    }
  };

  const stateOptions = [
    { value: "Andhra Pradesh", label: "Andhra Pradesh" },
    { value: "Arunachal Pradesh", label: "Arunachal Pradesh" },
    { value: "Assam", label: "Assam" },
    { value: "Bihar", label: "Bihar" },
    { value: "Chhattisgarh", label: "Chhattisgarh" },
    { value: "Goa", label: "Goa" },
    { value: "Gujarat", label: "Gujarat" },
    { value: "Haryana", label: "Haryana" },
    { value: "Himachal Pradesh", label: "Himachal Pradesh" },
    { value: "Jharkhand", label: "Jharkhand" },
    { value: "Karnataka", label: "Karnataka" },
    { value: "Kerala", label: "Kerala" },
    { value: "Madhya Pradesh", label: "Madhya Pradesh" },
    { value: "Maharashtra", label: "Maharashtra" },
    { value: "Manipur", label: "Manipur" },
    { value: "Meghalaya", label: "Meghalaya" },
    { value: "Mizoram", label: "Mizoram" },
    { value: "Nagaland", label: "Nagaland" },
    { value: "Odisha", label: "Odisha" },
    { value: "Punjab", label: "Punjab" },
    { value: "Rajasthan", label: "Rajasthan" },
    { value: "Sikkim", label: "Sikkim" },
    { value: "Tamil Nadu", label: "Tamil Nadu" },
    { value: "Telangana", label: "Telangana" },
    { value: "Tripura", label: "Tripura" },
    { value: "Uttar Pradesh", label: "Uttar Pradesh" },
    { value: "Uttarakhand", label: "Uttarakhand" },
    { value: "West Bengal", label: "West Bengal" },
    { value: "Delhi", label: "Delhi" },
    { value: "Jammu and Kashmir", label: "Jammu and Kashmir" },
    { value: "Ladakh", label: "Ladakh" },
    { value: "Puducherry", label: "Puducherry" },
  ];

  const statusOptions = [
    { value: "New", label: "New" },
    { value: "Contacted", label: "Contacted" },
    { value: "Converted", label: "Converted" },
    { value: "Lost", label: "Lost" },
  ];

  const sourceOptions = [
    { value: "Referral", label: "Referral" },
    { value: "Cold Call", label: "Cold Call" },
    { value: "Website", label: "Website" },
    { value: "Other", label: "Other" },
  ];

  const followupStatusOptions = [
    { value: "Pending", label: "Pending" },
    { value: "Done", label: "Done" },
  ];

  return (
    <div className="page-wrapper">
      <div className="content content-two">
        <div className="card">
          <div className="card-body">
            <div className="d-flex align-items-center justify-content-between mb-3">
              <h5 className="mb-0">Add Lead without Customer</h5>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="row g-3">
                {/* Shop Name - Required */}
                <div className="col-md-4">
                  <label className="form-label">
                    Shop Name <span className="text-danger">*</span>
                  </label>
                  <input
                    type="text"
                    className={`form-control ${errors.shop_name ? "is-invalid" : ""}`}
                    name="shop_name"
                    value={formData.shop_name}
                    onChange={handleChange}
                    required
                  />
                  {errors.shop_name && (
                    <div className="invalid-feedback">{errors.shop_name}</div>
                  )}
                </div>

                {/* Person Name - Optional */}
                <div className="col-md-4">
                  <label className="form-label">
                    Person Name
                  </label>
                  <input
                    type="text"
                    className={`form-control ${errors.person_name ? "is-invalid" : ""}`}
                    name="person_name"
                    value={formData.person_name}
                    onChange={handleChange}
                  />
                  {errors.person_name && (
                    <div className="invalid-feedback">{errors.person_name}</div>
                  )}
                </div>

                {/* Phone - Optional */}
                <div className="col-md-4">
                  <label className="form-label">
                    Phone
                  </label>
                  <input
                    type="tel"
                    className={`form-control ${errors.phone ? "is-invalid" : ""}`}
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                  />
                  {errors.phone && (
                    <div className="invalid-feedback">{errors.phone}</div>
                  )}
                </div>

                {/* Email - Optional */}
                <div className="col-md-4">
                  <label className="form-label"> Email</label>
                  <input
                    type="email"
                    className={`form-control ${errors.email ? "is-invalid" : ""}`}
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                  />
                  {errors.email && (
                    <div className="invalid-feedback">{errors.email}</div>
                  )}
                </div>

                {/* Address - Required */}
                <div className="col-md-4">
                  <label className="form-label">
                    Address <span className="text-danger">*</span>
                  </label>
                  <input
                    type="text"
                    className={`form-control ${errors.address ? "is-invalid" : ""}`}
                    name="address"
                    value={formData.address}
                    onChange={handleChange}
                    required
                  />
                  {errors.address && (
                    <div className="invalid-feedback">{errors.address}</div>
                  )}
                </div>

                {/* City - Required */}
                <div className="col-md-4">
                  <label className="form-label">
                    City <span className="text-danger">*</span>
                  </label>
                  <input
                    type="text"
                    className={`form-control ${errors.city ? "is-invalid" : ""}`}
                    name="city"
                    value={formData.city}
                    onChange={handleChange}
                    required
                  />
                  {errors.city && (
                    <div className="invalid-feedback">{errors.city}</div>
                  )}
                </div>

                {/* State - Required */}
                <div className="col-md-4">
                  <label className="form-label">
                    State <span className="text-danger">*</span>
                  </label>
                  <Select
                    options={stateOptions}
                    value={stateOptions.find(opt => opt.value === formData.state) || null}
                    onChange={(option) => handleSelectChange("state", option)}
                    className={errors.state ? "is-invalid" : ""}
                    placeholder="Select State"
                  />
                  {errors.state && (
                    <div className="invalid-feedback">{errors.state}</div>
                  )}
                </div>

                {/* Postal Code */}
                <div className="col-md-4">
                  <label className="form-label">Postal Code</label>
                  <input
                    type="text"
                    className="form-control"
                    name="postal_code"
                    value={formData.postal_code}
                    onChange={handleChange}
                  />
                </div>

                {/* Industry Type */}
                <div className="col-md-4">
                  <label className="form-label">Industry Type</label>
                  <input
                    type="text"
                    className="form-control"
                    name="industry_type"
                    value={formData.industry_type}
                    onChange={handleChange}
                  />
                </div>

                {/* Status */}
                <div className="col-md-4">
                  <label className="form-label">Status</label>
                  <Select
                    options={statusOptions}
                    value={statusOptions.find(opt => opt.value === formData.status) || null}
                    onChange={(option) => handleSelectChange("status", option)}
                    placeholder="Select Status"
                  />
                </div>

                {/* Source */}
                <div className="col-md-4">
                  <label className="form-label">Source</label>
                  <Select
                    options={sourceOptions}
                    value={sourceOptions.find(opt => opt.value === formData.source) || null}
                    onChange={(option) => handleSelectChange("source", option)}
                    placeholder="Select Source"
                  />
                </div>

                {/* Next Follow-up Date */}
                <div className="col-md-4">
                  <label className="form-label">Next Follow-up Date</label>
                  <input
                    type="date"
                    className="form-control"
                    name="next_followup_date"
                    value={formData.next_followup_date}
                    onChange={handleChange}
                  />
                </div>

                {/* Follow-up Status */}
                <div className="col-md-4">
                  <label className="form-label">Follow-up Status</label>
                  <Select
                    options={followupStatusOptions}
                    value={followupStatusOptions.find(opt => opt.value === formData.followup_status) || null}
                    onChange={(option) => handleSelectChange("followup_status", option)}
                    placeholder="Select Follow-up Status"
                  />
                </div>

                {/* Notes */}
                <div className="col-md-12">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-control"
                    name="notes"
                    value={formData.notes}
                    onChange={handleChange}
                    rows="3"
                  />
                </div>

                {/* Buttons */}
                <div className="col-12 d-flex justify-content-end gap-2 mt-3">
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => navigate(-1)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Add Lead
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AddLeadWithoutCustomer;

