import React, { useState, useEffect } from "react";
import { toast } from "react-hot-toast";
import axios from "axios";
import { useNavigate, useLocation } from "react-router-dom";

const MidRouteEditForm = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { agentData } = location.state || {};

  const [formData, setFormData] = useState({
    agent_name: agentData?.agent_name || "",
    order_id: agentData?.order_id || "",
    customer_name: agentData?.customer_name || "",
    delivery_address: agentData?.delivery_address || "",
    delivery_time: agentData?.delivery_time || "",
    reassign_agent: agentData?.reassign_agent || "",
    delivery_status: agentData?.status || "Pending",
    remarks: agentData?.remarks || "",
    lat: agentData?.lat || "",
    lng: agentData?.lng || "",
    eta: agentData?.eta || "",
  });

  useEffect(() => {
    if (!agentData) {
      toast.error("No agent data found");
      navigate("/LiveTrackingTable");
    }
  }, [agentData, navigate]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSave = async () => {
    try {
      await axios.put(`http://localhost:7000/api/live-tracking/${agentData.id}`, formData, { withCredentials: true });
      toast.success("Delivery details updated successfully!");
      navigate("/LiveTrackingTable");
    } catch (error) {
      console.error(error);
      toast.error("Failed to update delivery details");
    }
  };

  const handleCancel = () => {
    navigate("/LiveTrackingTable");
  };

  return (
    <div className="page-wrapper">
      <div className="content content-two">
        {/* Page Header */}
        <div className="d-flex align-items-center justify-content-between flex-wrap gap-3 mb-4">
          <div>
            <h6>
              <a href="/LiveTrackingTable" onClick={(e) => { e.preventDefault(); handleCancel(); }}>
                <i className="isax isax-arrow-left fs-16 me-2" />
                Mid-Route Edit Form
              </a>
            </h6>
          </div>
          {/* <div className="d-flex gap-2">
            <button className="btn btn-outline-secondary" onClick={handleCancel}>
              <i className="isax isax-close-circle me-1" />
              Cancel
            </button>
            <button className="btn btn-primary" onClick={handleSave}>
              <i className="isax isax-tick-circle me-1" />
              Save Changes
            </button>
          </div> */}
        </div>

        <div className="row">
          <div className="col-xl-12">
            {/* Main Card */}
            <div className="card bg-light customer-details-info position-relative overflow-hidden">
              <div className="card-body position-relative z-1">

                {/* Order Information Section */}
                <div className="card shadow-sm mb-3 bg-white">
                  <div className="card-header bg-cust-vaata text-white fw-semibold">
                    <i className="isax isax-box me-2" />
                    Order Information
                  </div>
                  <div className="card-body border-0 shadow-none">
                    <div className="row">
                      <div className="col-md-4 mb-4">
                        <div className="mb-1 fs-14 d-flex align-items-center">
                          <i className="isax isax-user text-primary fs-14 me-2" />
                          <small className="text-muted d-block">Agent Name</small>
                        </div>
                        <p className="fw-semibold text-black">{formData.agent_name || "-"}</p>
                      </div>
                      <div className="col-md-4 mb-4">
                        <div className="mb-1 fs-14 d-flex align-items-center">
                          <i className="isax isax-receipt-text text-success fs-14 me-2" />
                          <small className="text-muted d-block">Order ID</small>
                        </div>
                        <p className="fw-semibold text-black">{formData.order_id || "-"}</p>
                      </div>
                      <div className="col-md-4 mb-4">
                        <div className="mb-1 fs-14 d-flex align-items-center">
                          <i className="isax isax-profile-2user text-info fs-14 me-2" />
                          <small className="text-muted d-block">Customer Name</small>
                        </div>
                        <p className="fw-semibold text-black">{formData.customer_name || "-"}</p>
                      </div>
                      <div className="col-md-4">
                        <div className="mb-1 fs-14 d-flex align-items-center">
                          <i className="isax isax-location text-warning fs-14 me-2" />
                          <small className="text-muted d-block">Current Location</small>
                        </div>
                        <p className="fw-semibold text-black">
                          {formData.lat && formData.lng ? (
                            <a
                              href={`https://www.google.com/maps?q=${formData.lat},${formData.lng}`}
                              target="_blank"
                              rel="noreferrer"
                              className="badge bg-info text-white rounded-pill text-decoration-none"
                              style={{ fontSize: "13px", padding: "6px 12px" }}
                            >
                              <i className="isax isax-location me-1" />
                              View on Map
                            </a>
                          ) : (
                            <span className="badge bg-secondary" style={{ fontSize: "13px", padding: "6px 12px" }}>
                              No Location
                            </span>
                          )}
                        </p>
                      </div>
                      <div className="col-md-4">
                        <div className="mb-1 fs-14 d-flex align-items-center">
                          <i className="isax isax-clock text-danger fs-14 me-2" />
                          <small className="text-muted d-block">ETA</small>
                        </div>
                        <p className="fw-semibold text-black">{formData.eta || "-"}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Editable Delivery Details */}
                <div className="card shadow-sm mb-3 bg-white">
                  {/* <div className="card-header  text-dark fw-semibold">
                    Delivery Details
                  </div> */}
                  <div className="card-header d-flex align-items-center justify-content-between">
                    <h5 className="mb-0"><i className="isax isax-edit me-2"></i>Mid Route Edit Forms</h5>
                  </div>
                  <div className="card-body border-0 shadow-none">
                    <div className="row gx-3">
                      <div className="col-lg-4 col-md-6">
                        <div className="mb-3">
                          <label className="form-label">
                            Delivery Address <span className="text-danger ms-1">*</span>
                          </label>
                          <textarea
                            name="delivery_address"
                            className="form-control"
                            rows="3"
                            value={formData.delivery_address}
                            onChange={handleChange}
                            placeholder="Enter delivery address"
                          />
                        </div>
                      </div>
                      <div className="col-lg-4 col-md-6">
                        <div className="mb-3">
                          <label className="form-label">
                            Remarks <span className="text-danger ms-1">*</span>
                          </label>
                          <textarea
                            name="remarks"
                            className="form-control"
                            rows="3"
                            value={formData.remarks}
                            onChange={handleChange}
                            placeholder="Add any remarks or notes"
                          />
                        </div>
                      </div>
                      <div className="col-lg-4 col-md-6">
                        <div className="mb-3">
                          <label className="form-label">
                            Delivery Time Slot <span className="text-danger ms-1">*</span>
                          </label>
                          <input
                            type="datetime-local"
                            name="delivery_time"
                            className="form-control"
                            value={formData.delivery_time}
                            onChange={handleChange}
                          />
                        </div>
                      </div>
                      <div className="col-lg-4 col-md-6">
                        <div className="mb-3">
                          <label className="form-label">
                            Reassign Agent <span className="text-danger ms-1">*</span>
                          </label>
                          <select
                            name="reassign_agent"
                            className="form-control"
                            value={formData.reassign_agent}
                            onChange={handleChange}
                          >
                            <option value="">Select Agent</option>
                            <option value="Agent 1">Agent 1</option>
                            <option value="Agent 2">Agent 2</option>
                            <option value="Agent 3">Agent 3</option>
                          </select>
                        </div>
                      </div>
                      <div className="col-lg-4 col-md-6">
                        <div className="mb-3">
                          <label className="form-label">
                            Delivery Status <span className="text-danger ms-1">*</span>
                          </label>
                          <select
                            name="delivery_status"
                            className="form-control"
                            value={formData.delivery_status}
                            onChange={handleChange}
                          >
                            <option value="Pending">Pending</option>
                            <option value="In Progress">In Progress</option>
                            <option value="Completed">Completed</option>
                            <option value="Cancelled">Cancelled</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Action Buttons at Bottom */}
                <div className="d-flex justify-content-end gap-2 mt-3">
                  <button className="btn btn-outline-secondary btn-lg" onClick={handleCancel}>
                    <i className="isax isax-close-circle me-2" />
                    Cancel
                  </button>
                  <button className="btn btn-primary btn-lg" onClick={handleSave}>
                    <i className="isax isax-tick-circle me-2" />
                    Save Changes
                  </button>
                </div>

              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MidRouteEditForm;
