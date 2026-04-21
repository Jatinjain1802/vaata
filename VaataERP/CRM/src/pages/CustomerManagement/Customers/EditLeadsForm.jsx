import React, { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import axios from "axios";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

const initialLeadState = {
    shop_name: "",
    person_name: "",
    phone: "",
    email: "",
    address: "",
    city: "",
    state: "",
    postal_code: "",
    country: "",
    status: "New",
    source: "Website",
    industry_type: "",
    next_followup_date: "",
    followup_status: "Pending",
    notes: "",
    created_by: "",
};

const EditLeadsForm = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const [editForm, setEditForm] = useState(initialLeadState);

    useEffect(() => {
        // Get lead data from location state
        if (location.state && location.state.leadData) {
            const row = location.state.leadData;
            setEditForm({
                shop_name: row.shop_name || "",
                person_name: row.person_name || "",
                phone: row.phone || "",
                email: row.email || "",
                address: row.address || "",
                city: row.city || "",
                state: row.state || "",
                postal_code: row.postal_code || "",
                country: row.country || "",
                status: row.status || "New",
                source: row.source || "Website",
                industry_type: row.industry_type || "",
                next_followup_date: row.next_followup_date
                    ? row.next_followup_date.split("T")[0]
                    : "",
                followup_status: row.followup_status || "Pending",
                notes: row.notes || "",
                created_by: row.created_by || "",
                id: row.id,
            });
        } else {
            // If no data, redirect back
            toast.error("No lead data found!");
            navigate("/viewLeads");
        }
    }, [location, navigate]);

    const handleEditChange = (e) => {
        const { name, value } = e.target;
        setEditForm((prev) => ({ ...prev, [name]: value }));
    };

    const handleEditSubmit = async (e) => {
        e.preventDefault();
        try {
            const payload = { ...editForm };
            await axios.put(`http://localhost:7000/api/leads/update/${editForm.id}`, payload, { withCredentials: true });
            toast.success("Lead updated successfully!");
            setTimeout(() => navigate("/viewLeads"), 800);
        } catch (err) {
            console.error(err);
            toast.error("Failed to update lead!");
        }
    };

    return (
        <div className="page-wrapper">
            <div className="content content-two">
                <div className="card">
                    <div className="card-body">
                        <div className="mb-4">
                            <h4 className="mb-0">Edit Lead</h4>
                        </div>

                        <form onSubmit={handleEditSubmit}>
                            <div className="row g-3">
                                {/* Input fields: ALL FIELDS */}
                                {[
                                    ["shop_name", "Shop Name", "text"],
                                    ["person_name", "Owner Name", "text"],
                                    ["phone", "Phone", "text"],
                                    ["email", "Email", "email"],
                                    ["address", "Address", "text"],
                                    ["city", "City", "text"],
                                    ["state", "State", "text"],
                                    ["postal_code", "Postal Code", "text"],
                                    ["country", "Country", "text"],
                                    ["industry_type", "Industry Type", "text"],
                                    ["notes", "Notes", "textarea"],
                                    ["created_by", "Created By (Emp)", "text"],
                                ].map(([name, label, type]) => (
                                    <div
                                        className={
                                            ["notes", "address"].includes(name)
                                                ? "col-md-12"
                                                : "col-md-4"
                                        }
                                        key={name}
                                    >
                                        <label className="form-label">{label}</label>
                                        {type === "textarea" ? (
                                            <textarea
                                                className="form-control"
                                                name={name}
                                                value={editForm[name] || ""}
                                                onChange={handleEditChange}
                                            />
                                        ) : (
                                            <input
                                                className="form-control"
                                                name={name}
                                                type={type}
                                                value={editForm[name] || ""}
                                                onChange={handleEditChange}
                                            />
                                        )}
                                    </div>
                                ))}
                                <div className="col-md-4">
                                    <label className="form-label">Status</label>
                                    <select
                                        name="status"
                                        className="form-select"
                                        value={editForm.status}
                                        onChange={handleEditChange}
                                    >
                                        <option>New</option>
                                        <option>Contacted</option>
                                        <option>Converted</option>
                                        <option>Lost</option>
                                    </select>
                                </div>
                                <div className="col-md-4">
                                    <label className="form-label">Source</label>
                                    <select
                                        name="source"
                                        className="form-select"
                                        value={editForm.source}
                                        onChange={handleEditChange}
                                    >
                                        <option>Referral</option>
                                        <option>Cold Call</option>
                                        <option>Website</option>
                                        <option>Other</option>
                                    </select>
                                </div>
                                <div className="col-md-4">
                                    <label className="form-label">Follow-up Status</label>
                                    <select
                                        name="followup_status"
                                        className="form-select"
                                        value={editForm.followup_status}
                                        onChange={handleEditChange}
                                    >
                                        <option>Pending</option>
                                        <option>Done</option>
                                    </select>
                                </div>
                                <div className="col-md-4">
                                    <label className="form-label">Next Followup Date</label>
                                    <input
                                        className="form-control"
                                        name="next_followup_date"
                                        type="date"
                                        value={editForm.next_followup_date || ""}
                                        onChange={handleEditChange}
                                    />
                                </div>
                            </div>

                            <div className="d-flex align-items-center justify-content-end gap-2 mt-4">
                                <button
                                    type="button"
                                    className="btn btn-outline-white"
                                    onClick={() => navigate("/viewLeads")}
                                >
                                    Cancel
                                </button>
                                <button type="submit" className="btn btn-primary">
                                    Edit Leads
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
            <ToastContainer position="top-right" autoClose={3000} />
        </div>
    );
};

export default EditLeadsForm;
