import { useLocation } from "react-router-dom";
import React, { useState, useEffect } from "react";
import { toast } from "react-toastify";
import usePermission from "../../hooks/usePermission";

const RoutePlanForm = () => {
  const { canCreate, canUpdate } = usePermission("day_plan");
  const location = useLocation();
  const { planId } = location.state || {}; // if editing

  const [formData, setFormData] = useState({
    plan_name: "",
    route_id: "",
    plan_date: "",
    coverage_area: "",
    stops: "",
    estimated_start: "",
    estimated_end: "",
    assign_agent: "",
    assign_vehicle: "",
    backup_vehicle: "",
    midday_edits_allowed: false,
    replacement_vehicle: "",
    reassign_agent: "",
    remarks: "",
    actual_start: "",
    actual_end: "",
    completed_stops: "",
    missed_stops: "",
    missed_reason: "",
    fuel_usage: "",
    final_remarks: "",
  });

  // ✅ Static dummy data (avoid blank screen)
  const [routes, setRoutes] = useState([
    { id: 1, name: "Route A" },
    { id: 2, name: "Route B" },
  ]);
  const [agents, setAgents] = useState([
    { id: 1, name: "Amit Singh" },
    { id: 2, name: "Neha Gupta" },
  ]);
  const [vehicles, setVehicles] = useState([
    { id: 1, vehicle_name: "Truck 1" },
    { id: 2, vehicle_name: "Van 2" },
  ]);
  const [loading, setLoading] = useState(false);

  // ✅ Backend fetch abhi hata diya (agar backend ready ho tab hi lagana)
  useEffect(() => {
    if (planId) {
    }
  }, [planId]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (planId && !canUpdate) return;
    if (!planId && !canCreate) return;
    toast.success("Route Plan Saved Successfully");
  };

  return (
    <div className="page-wrapper">
      <div className="content content-two">
        <div className="card">
          <div className="card-body">
            <h5 className="mb-3 fw-bold">
              {planId ? "Edit Route Plan" : "Create Route Plan"}
            </h5>

            <form onSubmit={handleSubmit}>
              {/* Section A: Plan Details */}
              <div className="border-bottom pb-3 mb-4">
                <h6 className="fw-semibold mb-3">A. Plan Details</h6>

                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label">Plan Name</label>
                    <input
                      type="text"
                      name="plan_name"
                      value={formData.plan_name}
                      onChange={handleChange}
                      className="form-control"
                      required
                    />
                  </div>

                  <div className="col-md-6">
                    <label className="form-label">Route</label>
                    <select
                      name="route_id"
                      value={formData.route_id}
                      onChange={handleChange}
                      className="form-select"
                    >
                      <option value="">Select Route</option>
                      {routes.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="col-md-4">
                    <label className="form-label">Plan Date</label>
                    <input
                      type="date"
                      name="plan_date"
                      value={formData.plan_date}
                      onChange={handleChange}
                      className="form-control"
                    />
                  </div>

                  <div className="col-md-4">
                    <label className="form-label">Coverage Area</label>
                    <input
                      type="text"
                      name="coverage_area"
                      value={formData.coverage_area}
                      onChange={handleChange}
                      className="form-control"
                    />
                  </div>

                  <div className="col-md-4">
                    <label className="form-label">Stops / Customers</label>
                    <input
                      type="text"
                      name="stops"
                      value={formData.stops}
                      onChange={handleChange}
                      className="form-control"
                      placeholder="Enter stops"
                    />
                  </div>
                </div>
              </div>

              {/* Section B: Assignment Details */}
              <div className="border-bottom pb-3 mb-4">
                <h6 className="fw-semibold mb-3">B. Assignment Details</h6>
                <div className="row g-3">
                  <div className="col-md-4">
                    <label className="form-label">Assign Agent</label>
                    <select
                      name="assign_agent"
                      value={formData.assign_agent}
                      onChange={handleChange}
                      className="form-select"
                    >
                      <option value="">Select Agent</option>
                      {agents.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="col-md-4">
                    <label className="form-label">Assign Vehicle</label>
                    <select
                      name="assign_vehicle"
                      value={formData.assign_vehicle}
                      onChange={handleChange}
                      className="form-select"
                    >
                      <option value="">Select Vehicle</option>
                      {vehicles.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.vehicle_name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="col-md-4">
                    <label className="form-label">Backup Vehicle</label>
                    <select
                      name="backup_vehicle"
                      value={formData.backup_vehicle}
                      onChange={handleChange}
                      className="form-select"
                    >
                      <option value="">Optional</option>
                      {vehicles.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.vehicle_name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Submit Button */}
              <div className="mt-4 text-end">
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={loading || (planId ? !canUpdate : !canCreate)}
                  style={{ opacity: (planId ? !canUpdate : !canCreate) ? 0.6 : 1, cursor: (planId ? !canUpdate : !canCreate) ? "not-allowed" : "pointer" }}
                >
                  {loading ? "Saving..." : "Save Route Plan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RoutePlanForm;
