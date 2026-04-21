import React, { useEffect, useState } from "react";
import axios from "axios";
import { showSuccessToast, showErrorToast } from "../../utils/customToast";
import { useNavigate } from "react-router-dom";
import Select from "react-select";
import usePermission from "../../hooks/usePermission";

const CreatePlan = () => {
    const { canCreate } = usePermission("day_plan");
    const [employees, setEmployees] = useState([]);
    const [leads, setLeads] = useState([]);
    const [vehicles, setVehicles] = useState([]);
    const [selectedLead, setSelectedLead] = useState(null);
    const [selectedLeads, setSelectedLeads] = useState([]);

    const [formData, setFormData] = useState({
        employee_id: "",
        plan_date: "",
        lead_id: "",
        vehicle_id: "",
        remarks: "",
        status: "Pending",
    });

    const [formErrors, setFormErrors] = useState({});

    const navigate = useNavigate();

    // Dropdown data fetch
    const fetchDropdowns = async () => {
        try {
            const [empRes, leadRes, vehicleRes] = await Promise.all([
                axios.get("http://localhost:7000/api/employees/get", { withCredentials: true }),
                axios.get("http://localhost:7000/api/leads/get", { withCredentials: true }),
                axios.get("http://localhost:7000/api/vehicles/available", { withCredentials: true }),
            ]);
            setEmployees(empRes.data || []);
            setLeads(leadRes.data || []);
            setVehicles(vehicleRes.data || []);
        } catch (err) {
            showErrorToast("Failed to load dropdowns");
        }
    };

    useEffect(() => {
        fetchDropdowns();
    }, []);

    // Lead details fetch
    const handleLeadChange = async (leadId) => {
        setFormData({ ...formData, lead_id: leadId });
        if (!leadId) {
            setSelectedLead(null);
            return;
        }
        try {
            const res = await axios.get(`http://localhost:7000/api/leads/get/id/${leadId}`); // fixed
            setSelectedLead(res.data);
        } catch (err) {
            showErrorToast("Failed to fetch lead details");
            setSelectedLead(null);
        }
    };

    const handleRemoveLead = (leadId) => {
        // remove from selectedLeads (react-select values)
        setSelectedLeads((prev) => (Array.isArray(prev) ? prev.filter((l) => l.value != leadId) : prev));
        // remove from selectedLead (detailed objects)
        setSelectedLead((prev) => {
            if (!prev) return prev;
            if (Array.isArray(prev)) {
                return prev.filter((l) => (l.id || l._id || l.lead_id) != leadId);
            }
            // single object: if it matches, clear it
            if ((prev.id || prev._id || prev.lead_id) == leadId) return null;
            return prev;
        });
    };

    // Submit plan
    // const handleSubmit = async (e) => {
    //     e.preventDefault();
    //     try {
    //         await axios.post(`http://localhost:7000/api/dayPlan/create`, formData);
    //         toast.success("Day Plan Created Successfully");
    //         navigate("/planning"); // redirect back to planning page
    //     } catch (err) {
    //         toast.error(err.response?.data?.error || "Error saving plan");
    //     }
    // };

    const leadOptions = leads.map((lead) => ({
        value: `lead-${lead.id}`,
        label: `Lead: ${lead.shop_name} - ${lead.person_name}`,
        type: "lead",
    }));


    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!canCreate) return;

        // Custom validation
        const errors = {};
        if (!formData.employee_id) errors.employee_id = "Sales Agent is required";
        if (selectedLeads.length === 0) errors.leads = "At least one Lead is required";
        if (!formData.plan_date) errors.plan_date = "Plan Date is required";
        if (!formData.vehicle_id) errors.vehicle_id = "Vehicle is required";
        if (!formData.status) errors.status = "Status is required";

        if (Object.keys(errors).length > 0) {
            setFormErrors(errors);
            return;
        }
        setFormErrors({});

        const payload = selectedLeads.map((item) => ({
            ...formData,
            lead_id: item.value.split("-")[1],
        }));
        ;

        try {
            await axios.post(`http://localhost:7000/api/dayPlan/create_multiple`, payload, { withCredentials: true });
            showSuccessToast("Day Plans Created Successfully");
            navigate("/planning");
        } catch (err) {
            showErrorToast(err.response?.data?.error || "Error saving plans");
        }
    };

    return (
        <div className="page-wrapper">
            <div className="content content-two">
                <div className="card">
                    <div className="card-header d-flex align-items-center justify-content-between">
                        <h5 className="mb-0"><i className="isax isax-calendar-add me-2"></i>Create Day Plan</h5>
                        <button className="btn btn-sm btn-outline-white me-1" onClick={() => navigate("/planning")}>
                            <i className="isax isax-arrow-left me-1"></i>Back
                        </button>
                    </div>
                    <div className="card-body">

                        <form onSubmit={handleSubmit} className="row g-3" noValidate>
                            <div className="col-md-4">
                                <label>Select Sales Agent <span style={{ color: 'red' }}>*</span></label>
                                <Select
                                    options={employees
                                        .filter((emp) => Number(emp.status) === 1 && emp.role === "Sales Agent") // only active sales agents
                                        .map((emp) => ({
                                            value: emp.id,
                                            label: emp.name,
                                        }))
                                    }
                                    value={
                                        employees
                                            .filter((emp) => Number(emp.status) === 1 && emp.role === "Sales Agent")
                                            .map((emp) => ({
                                                value: emp.id,
                                                label: emp.name,
                                            }))
                                            .find((opt) => opt.value === formData.employee_id) || null
                                    }
                                    onChange={(selected) => {
                                        setFormData({ ...formData, employee_id: selected?.value || "" });
                                        if (selected?.value) setFormErrors((prev) => ({ ...prev, employee_id: undefined }));
                                    }}
                                    placeholder="Select Sales Agent"
                                    isSearchable
                                />
                                {formErrors.employee_id && <small style={{ color: 'red' }}>{formErrors.employee_id}</small>}
                            </div>

                            <div className="col-md-4">
                                <label>Leads <span style={{ color: 'red' }}>*</span></label>
                                <Select
                                    isMulti
                                    options={leadOptions}
                                    value={selectedLeads}
                                    onChange={async (selected) => {
                                        setSelectedLeads(selected);
                                        if (selected && selected.length > 0) setFormErrors((prev) => ({ ...prev, leads: undefined }));

                                        if (selected.length === 0) {
                                            setSelectedLead([]);
                                            return;
                                        }

                                        try {
                                            const details = await Promise.all(
                                                selected.map((item) => {
                                                    const leadId = item.value.split("-")[1];
                                                    if (!leadId) {
                                                        throw new Error(`Invalid lead ID format: ${item.value}`);
                                                    }
                                                    return axios.get(`http://localhost:7000/api/dayPlan/lead-details/${leadId}`, { withCredentials: true });
                                                })
                                            );

                                            setSelectedLead(details.map((res) => res.data));
                                        } catch (err) {
                                            console.error("Error fetching lead details:", err);
                                            const errorMessage = err.response?.data?.error || err.response?.data?.message || err.message || "Failed to fetch lead details";
                                            showErrorToast(errorMessage);
                                            setSelectedLead([]);
                                        }
                                    }}
                                    placeholder="Select Leads"
                                />
                                {formErrors.leads && <small style={{ color: 'red' }}>{formErrors.leads}</small>}
                            </div>

                            <div className="col-md-4">
                                <label>Plan Date <span style={{ color: 'red' }}>*</span></label>
                                <input
                                    type="date"
                                    className="form-control"
                                    value={formData.plan_date}
                                    onChange={(e) => {
                                        setFormData({ ...formData, plan_date: e.target.value });
                                        if (e.target.value) setFormErrors((prev) => ({ ...prev, plan_date: undefined }));
                                    }}
                                />
                                {formErrors.plan_date && <small style={{ color: 'red' }}>{formErrors.plan_date}</small>}
                            </div>

                            <div className="col-md-4">
                                <label>Vehicle <span style={{ color: 'red' }}>*</span></label>
                                <Select
                                    options={vehicles.map((veh) => ({
                                        value: veh.id,
                                        label: `${veh.vehicle_number} (${veh.vehicle_type})`,
                                    }))}

                                    value={
                                        vehicles
                                            .map((veh) => ({
                                                value: veh.id,
                                                label: `${veh.vehicle_number} (${veh.vehicle_type})`,
                                            }))
                                            .find((item) => item.value === formData.vehicle_id) || null
                                    }

                                    onChange={(selectedOption) => {
                                        setFormData({ ...formData, vehicle_id: selectedOption?.value || "" });
                                        if (selectedOption?.value) setFormErrors((prev) => ({ ...prev, vehicle_id: undefined }));
                                    }}

                                    placeholder="Select Vehicle"
                                    isSearchable={true}
                                    classNamePrefix="react-select"
                                />
                                {formErrors.vehicle_id && <small style={{ color: 'red' }}>{formErrors.vehicle_id}</small>}
                            </div>

                            <div className="col-md-4">
                                <label>Status <span style={{ color: 'red' }}>*</span></label>
                                <Select
                                    options={[
                                        { value: "Pending", label: "Pending" },
                                        { value: "In Progress", label: "In Progress" },
                                        { value: "Completed", label: "Completed" },
                                        { value: "Cancelled", label: "Cancelled" },
                                    ]}

                                    value={
                                        [
                                            { value: "Pending", label: "Pending" },
                                            { value: "In Progress", label: "In Progress" },
                                            { value: "Completed", label: "Completed" },
                                            { value: "Cancelled", label: "Cancelled" },
                                        ].find((opt) => opt.value === formData.status) || null
                                    }

                                    onChange={(selectedOption) => {
                                        setFormData({ ...formData, status: selectedOption?.value || "" });
                                        if (selectedOption?.value) setFormErrors((prev) => ({ ...prev, status: undefined }));
                                    }}

                                    placeholder="Select Status"
                                    isSearchable={true}
                                    classNamePrefix="react-select"
                                />
                                {formErrors.status && <small style={{ color: 'red' }}>{formErrors.status}</small>}
                            </div>

                            <div className="col-12">
                                <label>Remarks</label>
                                <textarea
                                    className="form-control"
                                    value={formData.remarks}
                                    onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
                                />
                            </div>

                            <div className="col-12 text-end">
                                <button type="submit" className="btn btn-primary" disabled={!canCreate} style={{ opacity: !canCreate ? 0.6 : 1, cursor: !canCreate ? "not-allowed" : "pointer" }}>
                                    Create Plan
                                </button>
                            </div>
                        </form>

                        {/* {selectedLead && selectedLead.length > 0 && (
                            <div className="mt-4 p-3 border rounded bg-light">
                                <h6>Selected Leads Details</h6>
                                <hr />
                                        <div className="row g-3">
                                            {selectedLead.map((lead, index) => {
                                                const id = lead.id || lead._id || lead.lead_id || index;
                                                return (
                                                    <div key={id} className="col-md-6">
                                                        <div className="card h-100">
                                                            <div className="card-body">
                                                                <div className="d-flex justify-content-between align-items-start">
                                                                    <div>
                                                                        <h6 className="mb-1">{lead.shop_name || '—'}</h6>
                                                                        <small className="text-muted">{lead.person_name || '—'}</small>
                                                                    </div>
                                                                    <div>
                                                                        <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => handleRemoveLead(id)}>
                                                                            <i className="isax isax-trash me-1"></i>Remove
                                                                        </button>
                                                                    </div>
                                                                </div>

                                                                <div className="mt-2">
                                                                    <div className="mb-1">
                                                                        <i className="isax isax-call me-1"></i>
                                                                        {lead.phone ? (
                                                                            <a href={`tel:${lead.phone}`}>{lead.phone}</a>
                                                                        ) : (
                                                                            <span className="text-muted">N/A</span>
                                                                        )}
                                                                    </div>
                                                                    <div className="mb-1">
                                                                        <i className="isax isax-message me-1"></i>
                                                                        {lead.email ? (
                                                                            <a href={`mailto:${lead.email}`}>{lead.email}</a>
                                                                        ) : (
                                                                            <span className="text-muted">N/A</span>
                                                                        )}
                                                                    </div>
                                                                    <div className="mb-1 text-truncate">
                                                                        <i className="isax isax-location me-1"></i>
                                                                        {lead.address || <span className="text-muted">N/A</span>}
                                                                    </div>
                                                                </div>

                                                                <div className="mt-2 d-flex gap-2">
                                                                    <span className={`badge ${lead.status === 'Completed' ? 'bg-success' : lead.status === 'In Progress' ? 'bg-warning text-dark' : 'bg-secondary'}`}>
                                                                        {lead.status || 'Unknown'}
                                                                    </span>
                                                                    {lead.source && <span className="badge bg-info text-dark">{lead.source}</span>}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                            </div>
                        )} */}
                        {selectedLead && selectedLead.length > 0 && (
                            <div className="mt-4">
                                {/* Header Section */}
                                <div className="card shadow-sm mb-4 bg-white">
                                    <div className="card-header bg-cust-vaata text-white fw-semibold">
                                        <div className="d-flex align-items-center justify-content-between">
                                            <div className="d-flex align-items-center gap-2">
                                                <i className="isax isax-routing-2" style={{ fontSize: '20px' }}></i>
                                                <span>Route Plan Sequence</span>
                                            </div>
                                            <div className="bg-white bg-opacity-25 rounded px-2 py-1">
                                                <small style={{ fontSize: '11px' }}>Total Stops: </small>
                                                <strong style={{ fontSize: '15px' }}>{selectedLead.length}</strong>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Grid Layout for Leads Cards - 3 columns */}
                                <div className="row g-3">
                                    {selectedLead.map((lead, index) => {
                                        const leadId = lead.id || lead._id || lead.lead_id;
                                        return (
                                            <div key={index} className="col-lg-4 col-md-6 col-12">
                                                <div className="card shadow-sm bg-white h-100">
                                                    {/* Card Header */}
                                                    <div className="card-header bg-cust-vaata text-white fw-semibold">
                                                        <div className="d-flex align-items-center gap-2">
                                                            <div
                                                                className="rounded-circle bg-white text-primary fw-bold d-flex align-items-center justify-content-center"
                                                                style={{ width: '28px', height: '28px', fontSize: '12px' }}
                                                            >
                                                                {index + 1}
                                                            </div>
                                                            <span>Stop #{index + 1}</span>
                                                        </div>
                                                    </div>

                                                    {/* Card Body */}
                                                    <div className="card-body border-0 shadow-none">
                                                        <div className="row">
                                                            {/* Shop Name */}
                                                            <div className="col-12 mb-3">
                                                                <div className="mb-1 fs-14 d-flex align-items-center">
                                                                    <i className="isax isax-shop text-primary fs-14 me-2"></i>
                                                                    <small className="text-muted d-block">Shop Name</small>
                                                                </div>
                                                                <p className="fw-semibold text-black">{lead.shop_name || "Not provided"}</p>
                                                            </div>

                                                            {/* Person Name */}
                                                            <div className="col-12 mb-3">
                                                                <div className="mb-1 fs-14 d-flex align-items-center">
                                                                    <i className="isax isax-user text-info fs-14 me-2"></i>
                                                                    <small className="text-muted d-block">Contact Person</small>
                                                                </div>
                                                                <p className="fw-semibold text-black">{lead.person_name || "Not provided"}</p>
                                                            </div>

                                                            {/* Phone */}
                                                            <div className="col-md-6 mb-3">
                                                                <div className="mb-1 fs-14 d-flex align-items-center">
                                                                    <i className="isax isax-call text-success fs-14 me-2"></i>
                                                                    <small className="text-muted d-block">Phone</small>
                                                                </div>
                                                                <p className="fw-semibold text-black">
                                                                    {lead.phone ? <a href={`tel:${lead.phone}`}>{lead.phone}</a> : "Not provided"}
                                                                </p>
                                                            </div>

                                                            {/* Email */}
                                                            <div className="col-md-6 mb-3">
                                                                <div className="mb-1 fs-14 d-flex align-items-center">
                                                                    <i className="isax isax-sms text-danger fs-14 me-2"></i>
                                                                    <small className="text-muted d-block">Email</small>
                                                                </div>
                                                                <p className="fw-semibold text-black text-truncate" style={{ maxWidth: '150px' }}>
                                                                    {lead.email ? <a href={`mailto:${lead.email}`} title={lead.email}>{lead.email}</a> : "Not provided"}
                                                                </p>
                                                            </div>

                                                            {/* Address */}
                                                            <div className="col-12 mb-3">
                                                                <div className="mb-1 fs-14 d-flex align-items-center">
                                                                    <i className="isax isax-location text-warning fs-14 me-2"></i>
                                                                    <small className="text-muted d-block">Address</small>
                                                                </div>
                                                                <p className="fw-semibold text-black">{lead.address || "Not provided"}</p>
                                                            </div>

                                                            {/* Status */}
                                                            <div className="col-12">
                                                                <div className="mb-1 fs-14 d-flex align-items-center">
                                                                    <i className="isax isax-status fs-14 me-2 text-muted"></i>
                                                                    <small className="text-muted d-block">Status</small>
                                                                </div>
                                                                <span className={`badge ${lead.status === 'Completed' ? 'bg-success' :
                                                                    lead.status === 'In Progress' ? 'bg-warning text-dark' :
                                                                        'bg-secondary'
                                                                    }`} style={{ padding: '6px 12px', fontSize: '11px' }}>
                                                                    {lead.status || 'Pending'}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CreatePlan;
