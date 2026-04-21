import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import axios from "axios";

const ViewLeadDetails = () => {
  const [loading, setLoading] = useState(true);
  const location = useLocation();
  const navigate = useNavigate();
  const [lead, setLead] = useState(null);

  useEffect(() => {
    const leadData = location.state?.leadData;
    if (leadData) {
      setLead(leadData);
      setLoading(false);
    } else {
      // If no data passed, try to fetch by ID
      const leadId = location.state?.id;
      if (leadId) {
        fetchLead(leadId);
      } else {
        setLoading(false);
      }
    }
  }, []);

  const fetchLead = async (id) => {
    try {
      const res = await axios.get(`http://localhost:7000/api/leads/get/id/${id}`, { withCredentials: true });
      setLead(res.data);
    } catch (err) {
      console.error("Error fetching lead:", err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="page-wrapper">
        <div className="content content-two">
          <div className="d-flex justify-content-center align-items-center" style={{ minHeight: "400px" }}>
            <div className="spinner-border text-primary" role="status">
              <span className="visually-hidden">Loading...</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!lead) {
    return (
      <div className="page-wrapper">
        <div className="content content-two">
          <div className="card">
            <div className="card-body text-center py-5">
              <i className="isax isax-danger text-muted" style={{ fontSize: "48px" }}></i>
              <p className="text-muted mt-3">Lead not found</p>
              <button className="btn btn-primary" onClick={() => navigate("/viewLeads")}>
                Back to Leads
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-wrapper">
      <div className="content content-two">
        {/* Page Header */}
        <div className="d-flex d-block align-items-center justify-content-between flex-wrap gap-3 mb-3">
          <div>
            <h6>
              <button
                onClick={() => navigate("/viewLeads")}
                className="btn btn-link text-decoration-none p-0"
                style={{ border: "none", background: "none" }}
              >
                <i className="isax isax-arrow-left fs-16 me-2" />
                Lead Details
              </button>
            </h6>
          </div>
        </div>

        <div className="row">
          <div className="col-xl-12">
            {/* Start Lead Card */}
            <div className="card bg-light customer-details-info position-relative overflow-hidden">
              <div className="card-body position-relative z-1">
                {/* Profile Header */}
                <div className="d-flex align-items-center justify-content-between mb-3 flex-wrap gap-3">
                  <div className="d-flex align-items-center justify-content-between flex-wrap gap-3">
                    <div className="avatar avatar-xxl rounded-circle flex-shrink-0 bg-primary d-flex align-items-center justify-content-center">
                      <i className="isax isax-user text-white" style={{ fontSize: "40px" }}></i>
                    </div>
                    <div>
                      <p className="text-dark fs-14 fw-medium mb-1">
                        <span className="fw-semibold">Lead ID:</span> &nbsp;
                        {lead.id ? lead.id : "-"}
                      </p>
                      <h6 className="mb-1 text-capitalize">
                        {lead.person_name ? lead.person_name : "-"}
                        <img
                          src="assets/img/icons/confirme.svg"
                          alt="confirme"
                          className="ms-1"
                        />
                      </h6>
                      <p className="text-muted mb-0 small">
                        {lead.shop_name || "No shop name"}
                      </p>
                    </div>
                  </div>
                  <div className="d-flex gap-2">
                    <span
                      className={`badge px-3 py-2 rounded-pill ${lead.status === "Converted"
                        ? "bg-success"
                        : lead.status === "Lost"
                          ? "bg-danger"
                          : lead.status === "Contacted"
                            ? "bg-info"
                            : "bg-secondary"
                        }`}
                    >
                      {lead.status || "-"}
                    </span>
                    <span className="badge bg-light text-dark px-3 py-2 rounded-pill">
                      {lead.source || "-"}
                    </span>
                  </div>
                </div>

                {/* Contact Details */}
                <div className="card shadow-sm mb-3 bg-white">
                  <div className="card-header bg-cust-vaata text-white fw-semibold">
                    Contact Details
                  </div>
                  <div className="card-body border-0 shadow-none">
                    <div className="row">
                      <div className="col-md-3">
                        <div className="mb-1 fs-14 d-flex align-items-center">
                          <i className="isax isax-sms text-danger fs-14 me-2" />
                          <small className="text-muted d-block">Email</small>
                        </div>
                        <p className="fw-semibold text-black">
                          {lead.email ? (
                            <a href={`mailto:${lead.email}`} className="text-decoration-none">
                              {lead.email}
                            </a>
                          ) : (
                            "-"
                          )}
                        </p>
                      </div>
                      <div className="col-md-3">
                        <div className="mb-1 fs-14 d-flex align-items-center">
                          <i className="isax isax-call text-success fs-14 me-2" />
                          <small className="text-muted d-block">Phone</small>
                        </div>
                        <p className="fw-semibold text-black">
                          {lead.phone ? (
                            <a href={`tel:${lead.phone}`} className="text-decoration-none">
                              {lead.phone}
                            </a>
                          ) : (
                            "-"
                          )}
                        </p>
                      </div>
                      <div className="col-md-3">
                        <div className="mb-1 fs-14 d-flex align-items-center">
                          <i className="isax isax-building text-info fs-14 me-2" />
                          <small className="text-muted d-block">Shop Name</small>
                        </div>
                        <p className="fw-semibold text-black">{lead.shop_name || "-"}</p>
                      </div>
                      <div className="col-md-3">
                        <div className="mb-1 fs-14 d-flex align-items-center">
                          <i className="isax isax-calendar text-primary fs-14 me-2" />
                          <small className="text-muted d-block">Next Follow-up</small>
                        </div>
                        <p className="fw-semibold text-black">
                          {lead.next_followup_date
                            ? new Date(lead.next_followup_date).toLocaleDateString("en-GB")
                            : "-"}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="row">
                  {/* Address Information */}
                  <div className="col-md-6">
                    <div className="card shadow-sm mb-3 bg-white">
                      <div className="card-header bg-cust-vaata text-white fw-semibold">
                        Address Information
                      </div>
                      <div className="card-body border-0 shadow-none">
                        <div className="row gy-3">
                          <div className="col-md-12">
                            <div className="mb-1 fs-14 d-flex align-items-center">
                              <i className="isax isax-location text-warning fs-14 me-2" />
                              <small className="text-muted d-block">Address</small>
                            </div>
                            <p className="fw-semibold text-black">{lead.address || "-"}</p>
                          </div>
                          <div className="col-md-6">
                            <div className="mb-1 fs-14 d-flex align-items-center">
                              <i className="isax isax-buildings text-info fs-14 me-2" />
                              <small className="text-muted d-block">City</small>
                            </div>
                            <p className="fw-semibold text-black">{lead.city || "-"}</p>
                          </div>
                          <div className="col-md-6">
                            <div className="mb-1 fs-14 d-flex align-items-center">
                              <i className="isax isax-map text-success fs-14 me-2" />
                              <small className="text-muted d-block">State</small>
                            </div>
                            <p className="fw-semibold text-black">{lead.state || "-"}</p>
                          </div>
                          <div className="col-md-6">
                            <div className="mb-1 fs-14 d-flex align-items-center">
                              <i className="isax isax-archive-tick text-primary fs-14 me-2" />
                              <small className="text-muted d-block">Postal Code</small>
                            </div>
                            <p className="fw-semibold text-black">{lead.postal_code || "-"}</p>
                          </div>
                          <div className="col-md-6">
                            <div className="mb-1 fs-14 d-flex align-items-center">
                              <i className="isax isax-flag text-danger fs-14 me-2" />
                              <small className="text-muted d-block">Country</small>
                            </div>
                            <p className="fw-semibold text-black">{lead.country || "-"}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Lead Details */}
                  <div className="col-md-6">
                    <div className="card shadow-sm mb-3 bg-white">
                      <div className="card-header bg-cust-vaata text-white fw-semibold">
                        Lead Details
                      </div>
                      <div className="card-body border-0 shadow-none">
                        <div className="row gy-3">
                          <div className="col-md-6">
                            <div className="mb-1 fs-14 d-flex align-items-center">
                              <i className="isax isax-briefcase text-primary fs-14 me-2" />
                              <small className="text-muted d-block">Industry Type</small>
                            </div>
                            <p className="fw-semibold text-black">{lead.industry_type || "-"}</p>
                          </div>
                          <div className="col-md-6">
                            <div className="mb-1 fs-14 d-flex align-items-center">
                              <i className="isax isax-status-up text-success fs-14 me-2" />
                              <small className="text-muted d-block">Follow-up Status</small>
                            </div>
                            <p className="fw-semibold text-black">{lead.followup_status || "-"}</p>
                          </div>
                          <div className="col-md-6">
                            <div className="mb-1 fs-14 d-flex align-items-center">
                              <i className="isax isax-chart text-info fs-14 me-2" />
                              <small className="text-muted d-block">Source</small>
                            </div>
                            <p className="fw-semibold text-black">{lead.source || "-"}</p>
                          </div>
                          <div className="col-md-6">
                            <div className="mb-1 fs-14 d-flex align-items-center">
                              <i className="isax isax-profile-tick text-warning fs-14 me-2" />
                              <small className="text-muted d-block">Created By</small>
                            </div>
                            <p className="fw-semibold text-black">
                              {lead.created_by_name ? (
                                <span
                                  className="text-primary cursor-pointer text-decoration-underline"
                                  onClick={() => navigate("/employeeLeadDetails", { state: { employeeId: lead.created_by, employeeName: lead.created_by_name } })}
                                  style={{ cursor: "pointer" }}
                                >
                                  {lead.created_by_name}
                                </span>
                              ) : (
                                lead.created_by || "-"
                              )}
                            </p>
                          </div>
                          <div className="col-md-6">
                            <div className="mb-1 fs-14 d-flex align-items-center">
                              <i className="isax isax-calendar text-danger fs-14 me-2" />
                              <small className="text-muted d-block">Created At</small>
                            </div>
                            <p className="fw-semibold text-black">
                              {lead.created_at
                                ? new Date(lead.created_at).toLocaleDateString("en-GB")
                                : "-"}
                            </p>
                          </div>
                          <div className="col-md-6">
                            <div className="mb-1 fs-14 d-flex align-items-center">
                              <i className="isax isax-edit-2 text-primary fs-14 me-2" />
                              <small className="text-muted d-block">Updated At</small>
                            </div>
                            <p className="fw-semibold text-black">
                              {lead.updated_at
                                ? new Date(lead.updated_at).toLocaleDateString("en-GB")
                                : "-"}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Notes Section */}
                {lead.notes && (
                  <div className="card shadow-sm mb-0 bg-white">
                    <div className="card-header bg-cust-vaata text-white fw-semibold">
                      Notes
                    </div>
                    <div className="card-body border-0 shadow-none">
                      <div className="d-flex align-items-start">
                        <div className="me-3">
                          <div
                            className="rounded-circle d-flex align-items-center justify-content-center"
                            style={{
                              width: 40,
                              height: 40,
                              background: "#f8f9fa",
                            }}
                          >
                            <i className="isax isax-note text-primary" style={{ fontSize: 20 }} />
                          </div>
                        </div>
                        <div className="flex-grow-1">
                          <p className="fw-semibold text-dark mb-0" style={{ whiteSpace: "pre-wrap" }}>
                            {lead.notes}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ViewLeadDetails;

