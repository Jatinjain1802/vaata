import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import axios from "axios";

const VehicleManageForm = () => {
  const [formData, setFormData] = useState({
    vehicle_number: "",
    vehicle_type: "Car", // default select value
    brand: "",
    model: "",
    year: "",
    insurance_expiry: "",
    status: "active", // default select value
  });

  const [vehicles, setVehicles] = useState([]); // Table data

  // MODALS: Edit & Delete
  const [showEditModal, setShowEditModal] = useState(false);
  const [editData, setEditData] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteId, setDeleteId] = useState(null);

  // 🔹 Load all vehicles when component mounts
  useEffect(() => {
    fetchVehicles();
    x;
  }, []);

  const fetchVehicles = async () => {
    try {
      const res = await axios.get("http://localhost:7000/api/vehicles/get", { withCredentials: true });
      setVehicles(res.data);
    } catch (error) {
      console.error("Error fetching vehicles:", error);
    }
  };

  // Handle input change
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  // Submit form (create vehicle)
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.vehicle_number || !formData.vehicle_type) {
      alert("Please fill all required fields");
      return;
    }

    try {
      const res = await axios.post("http://localhost:7000/api/vehicles/create", formData, { withCredentials: true });

      // Backend returns { message, vehicleId }, so refetch to sync full row
      await fetchVehicles();

      // Reset form
      setFormData({
        vehicle_number: "",
        vehicle_type: "Car",
        brand: "",
        model: "",
        year: "",
        insurance_expiry: "",
        status: "active",
      });

      alert("Vehicle created successfully");
    } catch (error) {
      console.error(error);
      alert("Something went wrong!");
    }
  };

  // OPEN EDIT MODAL
  const openEdit = (v) => {
    setEditData({
      id: v.id,
      vehicle_number: v.vehicle_number || "",
      vehicle_type: v.vehicle_type || "Car",
      brand: v.brand || "",
      model: v.model || "",
      year: v.year || "",
      insurance_expiry: v.insurance_expiry
        ? v.insurance_expiry.slice(0, 10)
        : "",
      status: v.status || "active",
    });
    setShowEditModal(true);
  };

  const handleEditChange = (e) => {
    const { name, value } = e.target;
    setEditData((prev) => ({ ...prev, [name]: value }));
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editData?.id) return;
    try {
      // Use absolute API as requested
      await axios.put(`http://localhost:7000/api/vehicles/update/${editData.id}`, {
        vehicle_number: editData.vehicle_number,
        vehicle_type: editData.vehicle_type,
        brand: editData.brand,
        model: editData.model,
        year: editData.year,
        insurance_expiry: editData.insurance_expiry || null,
        status: editData.status,
      }, { withCredentials: true });
      await fetchVehicles();
      setShowEditModal(false);
      setEditData(null);
      alert("Vehicle updated");
    } catch (error) {
      console.error(error);
      alert("Update failed");
    }
  };

  // OPEN DELETE MODAL
  const openDelete = (id) => {
    setDeleteId(id);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    try {
      // Use absolute API as requested
      await axios.delete(`http://localhost:7000/api/vehicles/delete/${deleteId}`, { withCredentials: true });
      await fetchVehicles();
      setShowDeleteModal(false);
      setDeleteId(null);
    } catch (error) {
      console.error(error);
      alert("Delete failed");
    }
  };

  const cancelDelete = () => {
    setShowDeleteModal(false);
    setDeleteId(null);
  };

  const scrollToAddForm = () => {
    const el = document.getElementById("addVehicleForm");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="page-wrapper">
      <div className="content">
        <div className="row">
          <div className="col-12">
            <div>
              <div className="d-flex align-items-center justify-content-between mb-3">
                <h6>
                  <Link to="/vehicles">
                    <i className="isax isax-arrow-left me-2"></i>Vehicles
                  </Link>
                </h6>
              </div>
              <div className="card">
                <div className="card-body">
                  <h5 id="addVehicleForm" className="mb-3">
                    Add Vehicle
                  </h5>
                  <form onSubmit={handleSubmit}>
                    <div className="row gx-3">
                      {/* Vehicle Number */}
                      <div className="col-lg-4 col-md-6">
                        <div className="mb-3">
                          <label className="form-label">
                            Vehicle Number{" "}
                            <span className="text-danger">*</span>
                          </label>
                          <input
                            type="text"
                            name="vehicle_number"
                            value={formData.vehicle_number}
                            onChange={handleChange}
                            className="form-control"
                            required
                          />
                        </div>
                      </div>

                      {/* Vehicle Type */}
                      <div className="col-lg-4 col-md-6">
                        <div className="mb-3">
                          <label className="form-label">Vehicle Type</label>
                          <select
                            className="form-control"
                            name="vehicle_type"
                            value={formData.vehicle_type}
                            onChange={handleChange}
                            required
                          >
                            <option value="">Select</option>
                            <option value="Car">Car</option>
                            <option value="Bike">Bike</option>
                            <option value="Van">Van</option>
                            <option value="Truck">Truck</option>
                            <option value="Other">Other</option>
                          </select>
                        </div>
                      </div>

                      {/* Brand */}
                      <div className="col-lg-4 col-md-6">
                        <div className="mb-3">
                          <label className="form-label">Brand</label>
                          <input
                            type="text"
                            name="brand"
                            value={formData.brand}
                            onChange={handleChange}
                            className="form-control"
                          />
                        </div>
                      </div>

                      {/* Model */}
                      <div className="col-lg-4 col-md-6">
                        <div className="mb-3">
                          <label className="form-label">Model</label>
                          <input
                            type="text"
                            name="model"
                            value={formData.model}
                            onChange={handleChange}
                            className="form-control"
                          />
                        </div>
                      </div>

                      {/* Year */}
                      <div className="col-lg-4 col-md-6">
                        <div className="mb-3">
                          <label className="form-label">Year</label>
                          <input
                            type="number"
                            name="year"
                            value={formData.year}
                            onChange={handleChange}
                            className="form-control"
                          />
                        </div>
                      </div>

                      {/* Insurance Expiry */}
                      <div className="col-lg-4 col-md-6">
                        <div className="mb-3">
                          <label className="form-label">Insurance Expiry</label>
                          <input
                            type="date"
                            name="insurance_expiry"
                            value={formData.insurance_expiry}
                            onChange={handleChange}
                            className="form-control"
                          />
                        </div>
                      </div>

                      {/* Status */}
                      <div className="col-lg-4 col-md-6">
                        <div className="mb-3">
                          <label className="form-label">Status</label>
                          <select
                            className="form-control"
                            name="status"
                            value={formData.status}
                            onChange={handleChange}
                          >
                            <option value="active">Active</option>
                            <option value="inactive">Inactive</option>
                            <option value="under_maintenance">
                              Under Maintenance
                            </option>
                          </select>
                        </div>
                      </div>
                    </div>

                    {/* Buttons */}
                    <div className="d-flex align-items-center justify-content-between pt-4 border-top">
                      <button type="button" className="btn btn-outline-white">
                        Cancel
                      </button>
                      <button type="submit" className="btn btn-primary">
                        Create Vehicle
                      </button>
                    </div>
                  </form>
                </div>
              </div>

              {/* Table to show created vehicles */}
              <div className="card mt-4">
                <div className="card-body">
                  <div className="d-flex align-items-center justify-content-between mb-3">
                    <h5 className="mb-0">Vehicle List</h5>
                    {/* <button type="button" onClick={scrollToAddForm} className="btn btn-primary">
                      <i className="isax isax-add me-1"></i> Add Vehicle
                    </button> */}
                  </div>
                  <table className="table table-bordered">
                    <thead>
                      <tr>
                        <th>Number</th>
                        <th>Type</th>
                        <th>Brand</th>
                        <th>Model</th>
                        <th>Year</th>
                        <th>Status</th>
                        <th style={{ width: 140 }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {vehicles.length > 0 ? (
                        vehicles.map((v, i) => (
                          <tr key={v.id ?? i}>
                            <td>{v.vehicle_number}</td>
                            <td>{v.vehicle_type}</td>
                            <td>{v.brand}</td>
                            <td>{v.model}</td>
                            <td>{v.year}</td>
                            <td>{v.status}</td>
                            <td>
                              <button
                                type="button"
                                className="btn btn-danger btn-sm"
                                onClick={() => openDelete(v.id)}
                              >
                                Delete
                              </button>

                              <button
                                type="button"
                                className="btn btn-danger btn-sm"
                                onClick={() => openEdit(v)}
                              >
                                edit
                              </button>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan="7" className="text-center">
                            No vehicles added yet
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Edit Modal */}
              {showEditModal && editData && (
                <div
                  className="modal fade show"
                  style={{ display: "block", background: "rgba(0,0,0,0.4)" }}
                >
                  <div className="modal-dialog modal-lg">
                    <div className="modal-content">
                      <div className="modal-header">
                        <h5 className="modal-title">Edit Vehicle</h5>
                        <button
                          type="button"
                          className="btn-close"
                          onClick={() => setShowEditModal(false)}
                        ></button>
                      </div>
                      <form onSubmit={handleEditSubmit}>
                        <div className="modal-body">
                          <div className="row gx-3">
                            <div className="col-md-6">
                              <div className="mb-3">
                                <label className="form-label">
                                  Vehicle Number
                                </label>
                                <input
                                  type="text"
                                  name="vehicle_number"
                                  value={editData.vehicle_number}
                                  onChange={handleEditChange}
                                  className="form-control"
                                  required
                                />
                              </div>
                            </div>
                            <div className="col-md-6">
                              {/* <div className="mb-3">
                              
                                <label className="form-label">Vehicle Type</label>
                                <select
                                  className="form-control"
                                  name="vehicle_type"
                                  value={editData.vehicle_type}
                                  onChange={handleEditChange}
                                  required
                                >
                                  <option value="Car">Car</option>
                                  <option value="Bike">Bike</option>
                                  <option value="Van">Van</option>
                                  <option value="Truck">Truck</option>
                                  <option value="Other">Other</option>
                                </select>
                              </div> */}
                            </div>

                            <div className="col-md-6">
                              <div className="mb-3">
                                <label className="form-label">Brand</label>
                                <input
                                  type="text"
                                  name="brand"
                                  value={editData.brand}
                                  onChange={handleEditChange}
                                  className="form-control"
                                />
                              </div>
                            </div>
                            <div className="col-md-6">
                              <div className="mb-3">
                                <label className="form-label">Model</label>
                                <input
                                  type="text"
                                  name="model"
                                  value={editData.model}
                                  onChange={handleEditChange}
                                  className="form-control"
                                />
                              </div>
                            </div>

                            <div className="col-md-6">
                              <div className="mb-3">
                                <label className="form-label">Year</label>
                                <input
                                  type="number"
                                  name="year"
                                  value={editData.year}
                                  onChange={handleEditChange}
                                  className="form-control"
                                />
                              </div>
                            </div>

                            <div className="col-md-6">
                              <div className="mb-3">
                                <label className="form-label">
                                  Insurance Expiry
                                </label>
                                <input
                                  type="date"
                                  name="insurance_expiry"
                                  value={editData.insurance_expiry}
                                  onChange={handleEditChange}
                                  className="form-control"
                                />
                              </div>
                            </div>

                            <div className="col-md-6">
                              <div className="mb-3">
                                <label className="form-label">Status</label>
                                <select
                                  className="form-control"
                                  name="status"
                                  value={editData.status}
                                  onChange={handleEditChange}
                                >
                                  <option value="active">Active</option>
                                  <option value="inactive">Inactive</option>
                                  <option value="under_maintenance">
                                    Under Maintenance
                                  </option>
                                </select>
                              </div>
                            </div>
                          </div>
                        </div>
                        <div className="modal-footer">
                          <button
                            type="button"
                            className="btn btn-outline-white"
                            onClick={() => setShowEditModal(false)}
                          >
                            Cancel
                          </button>
                          <button type="submit" className="btn btn-primary">
                            Save Changes
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                </div>
              )}

              {/* Delete Confirm Modal */}
              {showDeleteModal && (
                <div
                  className="modal fade show"
                  style={{ display: "block", background: "rgba(0,0,0,0.4)" }}
                >
                  <div className="modal-dialog">
                    <div className="modal-content">
                      <div className="modal-header">
                        <h5 className="modal-title">Confirm Delete</h5>
                        <button
                          type="button"
                          className="btn-close"
                          onClick={cancelDelete}
                        ></button>
                      </div>
                      <div className="modal-body">
                        Are you sure you want to delete this vehicle?
                      </div>
                      <div className="modal-footer">
                        <button
                          type="button"
                          className="btn btn-outline-white"
                          onClick={cancelDelete}
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger"
                          onClick={confirmDelete}
                        >
                          Delete
                        </button>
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
  );
};

export default VehicleManageForm;
