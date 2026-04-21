import React, { useState, useEffect } from "react";
import axios from "axios";
import DataTable from "react-data-table-component";
import { showSuccessToast, showErrorToast } from "../../utils/customToast";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import Select from "react-select";

const getStoredUser = () => {
  try {
    const raw = localStorage.getItem("data");
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    console.warn("Failed parsing localStorage user:", e);
    return null;
  }
};



const normalizeRole = (role) => {
  if (!role) return "";

  const r = role.toString().toLowerCase().trim();

  if (r === "sa" || r === "superadmin" || r === "super admin") {
    return "super admin";
  }

  return r;
};


const VehicleManageTable = () => {
  const [vehicles, setVehicles] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [editVehicle, setEditVehicle] = useState(null);
  const [loading, setLoading] = useState(true);

  // Filter States
  const [filterDateRange, setFilterDateRange] = useState([null, null]);
  const [startDate, endDate] = filterDateRange;
  const [filterVehicleTypes, setFilterVehicleTypes] = useState([]);
  const [filterStatus, setFilterStatus] = useState([]);
  const [isFilterActive, setIsFilterActive] = useState(false);

  // Temp Filter States
  const [tempDateRange, setTempDateRange] = useState([null, null]);
  const [tempStartDate, tempEndDate] = tempDateRange;
  const [tempVehicleTypes, setTempVehicleTypes] = useState([]);
  const [tempStatus, setTempStatus] = useState([]);
  const ACTION_MAP = {
    create: "can_create",
    update: "can_update",
    delete: "can_delete",
    read: "can_read",
  };



  const storedUser = getStoredUser();

  const currentRole = normalizeRole(storedUser?.role);

  const modulePermissions = storedUser?.module_permissions || [];

  const isSuperAdmin = currentRole === "super admin";

  // Form inside modal
  const [formData, setFormData] = useState({
    vehicle_number: "",
    vehicle_type: "Car",
    brand: "",
    model: "",
    year: "",
    insurance_expiry: "",
    status: "active",
  });
  const [editFormData, setEditFormData] = useState({
    vehicle_number: "",
    vehicle_type: "Car",
    brand: "",
    model: "",
    year: "",
    insurance_expiry: "",
    status: "inactive",
  });

  // Validation error states for Add modal
  const [addErrors, setAddErrors] = useState({});
  // Validation error states for Edit modal
  const [editErrors, setEditErrors] = useState({});

  // Initial form data for reset
  const initialFormData = {
    vehicle_number: "",
    vehicle_type: "Car",
    brand: "",
    model: "",
    year: "",
    insurance_expiry: "",
    status: "active",
  };

  const initialEditFormData = {
    vehicle_number: "",
    vehicle_type: "Car",
    brand: "",
    model: "",
    year: "",
    insurance_expiry: "",
    status: "inactive",
  };

  // Reset Add modal when closed
  useEffect(() => {
    const addModal = document.getElementById("add_modal");
    const handleAddModalHidden = () => {
      setFormData(initialFormData);
      setAddErrors({});
    };
    if (addModal) {
      addModal.addEventListener("hidden.bs.modal", handleAddModalHidden);
    }
    return () => {
      if (addModal) {
        addModal.removeEventListener("hidden.bs.modal", handleAddModalHidden);
      }
    };
  }, []);

  // Reset Edit modal when closed
  useEffect(() => {
    const editModal = document.getElementById("edit_modal");
    const handleEditModalHidden = () => {
      setEditFormData(initialEditFormData);
      setEditErrors({});
    };
    if (editModal) {
      editModal.addEventListener("hidden.bs.modal", handleEditModalHidden);
    }
    return () => {
      if (editModal) {
        editModal.removeEventListener("hidden.bs.modal", handleEditModalHidden);
      }
    };
  }, []);




  const hasPermission = (moduleName, action) => {
    // ✅ SUPER ADMIN → FULL ACCESS
    if (isSuperAdmin) return true;

    if (!moduleName || !action) return false;

    const permission = modulePermissions.find(
      (p) => p.module?.toLowerCase() === moduleName.toLowerCase()
    );

    if (!permission) return false;

    const permissionKey = ACTION_MAP[action.toLowerCase()];
    if (!permissionKey) return false;

    return Number(permission[permissionKey]) === 1;
  };

  const canAddVehicle = hasPermission("vehicles", "create");
  const canEditVehicle = hasPermission("vehicles", "update");
  const canDeleteVehicle = hasPermission("vehicles", "delete");

  useEffect(() => {
    fetchVehicles();
  }, []);

  const fetchVehicles = async () => {
    try {
      setLoading(true);
      const response = await axios.get("http://localhost:7000/api/vehicles/get", { withCredentials: true });
      setVehicles(response.data || []);
    } catch (error) {
      console.error("Error fetching vehicles:", error);
      showErrorToast("Failed to fetch vehicles");
    } finally {
      setLoading(false);
    }
  };

  // ------------------ Form handlers ------------------
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    // Clear error for this field when user starts typing
    if (addErrors[name]) {
      setAddErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };
  const handleEditChange = (e) => {
    const { name, value } = e.target;
    setEditFormData((prev) => ({ ...prev, [name]: value }));
    // Clear error for this field when user starts typing
    if (editErrors[name]) {
      setEditErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validate all fields
    const errors = {};
    if (!formData.vehicle_number?.trim()) errors.vehicle_number = "Vehicle Number is required";
    if (!formData.vehicle_type?.trim()) errors.vehicle_type = "Vehicle Type is required";
    if (!formData.brand?.trim()) errors.brand = "Brand is required";
    if (!formData.model?.trim()) errors.model = "Model is required";
    if (!formData.year) errors.year = "Year is required";
    if (!formData.insurance_expiry?.trim()) errors.insurance_expiry = "Insurance Expiry is required";

    if (Object.keys(errors).length > 0) {
      setAddErrors(errors);
      return;
    }

    try {
      const response = await axios.post("http://localhost:7000/api/vehicles/create", formData, { withCredentials: true });
      setFormData(initialFormData);
      setAddErrors({});
      fetchVehicles();
      showSuccessToast(response.data?.message || "Vehicle created successfully");
      const modalEl = document.getElementById("add_modal");
      if (modalEl) window.bootstrap.Modal.getInstance(modalEl).hide();
    } catch (error) {
      console.error(error);
      showErrorToast(error?.response?.data?.message || "Something went wrong!");
    }
  };

  const handleEditFormSubmit = async (e) => {
    e.preventDefault();

    // Validate all fields
    const errors = {};
    if (!editFormData.vehicle_number?.trim()) errors.vehicle_number = "Vehicle Number is required";
    if (!editFormData.vehicle_type?.trim()) errors.vehicle_type = "Vehicle Type is required";
    if (!editFormData.brand?.trim()) errors.brand = "Brand is required";
    if (!editFormData.model?.trim()) errors.model = "Model is required";
    if (!editFormData.year) errors.year = "Year is required";
    if (!editFormData.insurance_expiry?.trim()) errors.insurance_expiry = "Insurance Expiry is required";
    if (!editFormData.status?.trim()) errors.status = "Status is required";

    if (Object.keys(errors).length > 0) {
      setEditErrors(errors);
      return;
    }

    const { id, ...payload } = editFormData;
    try {
      const response = await axios.put(`http://localhost:7000/api/vehicles/update/${id}`, payload, { withCredentials: true });
      setEditFormData(initialEditFormData);
      setEditErrors({});
      fetchVehicles();
      showSuccessToast(response.data?.message || "Vehicle updated successfully");
      const modalEl = document.getElementById("edit_modal");
      if (modalEl) window.bootstrap.Modal.getInstance(modalEl).hide();
    } catch (error) {
      console.error(error);
      showErrorToast(error?.response?.data?.message || "Something went wrong!");
    }
  };

  const handleDelete = async () => {
    if (!selectedVehicle) return;
    try {
      const response = await axios.delete(`http://localhost:7000/api/vehicles/delete/${selectedVehicle.id}`, { withCredentials: true });
      setVehicles((prev) => prev.filter((v) => v.id !== selectedVehicle.id));
      setSelectedVehicle(null);
      showSuccessToast(response.data?.message || "Vehicle deleted successfully");
      const modalEl = document.getElementById("delete_modal");
      if (modalEl) window.bootstrap.Modal.getInstance(modalEl).hide();
    } catch (error) {
      console.error("Error deleting vehicle:", error);
      showErrorToast(error?.response?.data?.message || "Failed to delete vehicle");
    }
  };

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    setFilterDateRange(tempDateRange);
    setFilterVehicleTypes(tempVehicleTypes);
    setFilterStatus(tempStatus);
    setIsFilterActive(true);

    const offcanvasEl = document.getElementById("customcanvas");
    if (offcanvasEl) {
      const bsOffcanvas = window.bootstrap?.Offcanvas?.getInstance(offcanvasEl) || new window.bootstrap.Offcanvas(offcanvasEl);
      bsOffcanvas?.hide();
    }
  };

  const handleFilterReset = () => {
    setTempDateRange([null, null]);
    setTempVehicleTypes([]);
    setTempStatus([]);
    setFilterDateRange([null, null]);
    setFilterVehicleTypes([]);
    setFilterStatus([]);
    setIsFilterActive(false);
  };

  const filteredVehicles = vehicles.filter((v) => {
    // 1. Search Logic
    const matchesSearch = [v.vehicle_number, v.brand, v.model]
      .join(" ")
      .toLowerCase()
      .includes(searchTerm.toLowerCase());
    if (!matchesSearch) return false;

    // 2. Filter Active Logic
    if (isFilterActive) {
      // Filter by Vehicle Type
      if (filterVehicleTypes.length > 0 && !filterVehicleTypes.includes(v.vehicle_type)) {
        return false;
      }
      // Filter by Status
      if (filterStatus.length > 0 && !filterStatus.includes(v.status)) {
        return false;
      }
      // Filter by Date (Created)
      if (startDate || endDate) {
        // Fallback for date fields
        const dateStr = v.created_on || v.created_at || v.createdAt || v.date;
        if (!dateStr) return false;

        const rDate = new Date(dateStr);
        if (isNaN(rDate.getTime())) return false;

        if (startDate) {
          const sDate = new Date(startDate);
          sDate.setHours(0, 0, 0, 0);
          if (rDate < sDate) return false;
        }
        if (endDate) {
          const eDate = new Date(endDate);
          eDate.setHours(23, 59, 59, 999);
          if (rDate > eDate) return false;
        }
      }
    }
    return true;
  });


  const columns = [
    { name: "S.No", selector: (row, i) => i + 1, width: "70px" },
    { name: "Vehicle Number", selector: (row) => row.vehicle_number, sortable: true },
    { name: "Vehicle Type", selector: (row) => row.vehicle_type, sortable: true },
    {
      name: "Insurance Expiry",
      selector: (row) => (row.insurance_expiry ? new Date(row.insurance_expiry).toLocaleDateString("en-GB") : "-"),
      cell: (row) => {
        if (!row.insurance_expiry) return "-";
        const expiryDate = new Date(row.insurance_expiry);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const isExpired = expiryDate < today;
        return <span className={isExpired ? "text-danger fw-bold" : ""}>{expiryDate.toLocaleDateString("en-GB")}</span>;
      }
    },
    {
      name: "Status",
      selector: (row) => row.status,
      sortable: true,
      cell: (row) => {
        let badgeClass = "";
        let text = "";
        switch (row.status) {
          case "active": badgeClass = "badge badge-soft-success d-inline-flex align-items-center"; text = "Active"; break;
          case "inactive": badgeClass = "badge badge-soft-danger d-inline-flex align-items-center"; text = "Inactive"; break;
          case "under_maintenance": badgeClass = "badge badge-soft-warning d-inline-flex align-items-center"; text = "Under Maintenance"; break;
          default: badgeClass = "bg-secondary"; text = row.status;
        }
        return <span className={`badge ${badgeClass}`}>{text}</span>;
      }
    },
    {
      name: "Action",
      cell: (row) => (
        <div className="d-flex action-item">

          {/* EDIT */}
          <button
            className="dropdown-item d-flex align-items-center me-2"
            data-bs-toggle={canEditVehicle ? "modal" : undefined}
            data-bs-target={canEditVehicle ? "#edit_modal" : undefined}
            onClick={() => {
              if (!canEditVehicle) return;
              setEditFormData(row);
            }}
            disabled={!canEditVehicle}
          >
            <i className="isax isax-edit"></i>
          </button>

          {/* VIEW (sabke liye allowed – unchanged) */}
          <button
            className="dropdown-item d-flex align-items-center me-2"
            data-bs-toggle="modal"
            data-bs-target="#view_modal"
            onClick={() => setSelectedVehicle(row)}
          >
            <i className="isax isax-eye"></i>
          </button>

          {/* DELETE */}
          <button
            className="dropdown-item d-flex align-items-center me-2"
            data-bs-toggle={canDeleteVehicle ? "modal" : undefined}
            data-bs-target={canDeleteVehicle ? "#delete_modal" : undefined}
            onClick={() => {
              if (!canDeleteVehicle) return;
              setSelectedVehicle(row);
            }}
            disabled={!canDeleteVehicle}
          >
            <i className="isax isax-trash"></i>
          </button>

        </div>
      )
    }

  ];

  // ------------------ Exports (kept same as original) ------------------
  const buildExportHeaders = () => ["S.No", "Vehicle Number", "Vehicle Type", "Insurance Expiry", "Status"];
  const buildExportRows = () => filteredVehicles.map((row, idx) => {
    const insuranceExpiry = row.insurance_expiry ? new Date(row.insurance_expiry).toLocaleDateString("en-GB") : "-";
    const statusText = row.status === "active" ? "Active" : row.status === "inactive" ? "Inactive" : row.status === "under_maintenance" ? "Under Maintenance" : row.status || "-";
    return [idx + 1, row.vehicle_number || "-", row.vehicle_type || "-", insuranceExpiry, statusText];
  });

  const handleExportPDF = () => {
    try {
      const doc = new jsPDF();
      doc.setFontSize(20);
      doc.text("Vehicle List", 14, 22);
      doc.setFontSize(10);
      doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 30);
      const headers = buildExportHeaders();
      const rows = buildExportRows();
      autoTable(doc, { head: [headers], body: rows, startY: 40, styles: { fontSize: 8, cellPadding: 3 }, headStyles: { fillColor: [79, 172, 254], textColor: 255, fontStyle: "bold" }, alternateRowStyles: { fillColor: [245, 245, 245] } });
      doc.save(`vehicles_${new Date().toISOString().split("T")[0]}.pdf`);
      showSuccessToast("PDF exported successfully!");
    } catch (e) { console.error(e); showErrorToast("Failed to export PDF!"); }
  };

  const handleExportExcel = () => {
    try {
      const headers = buildExportHeaders();
      const rows = buildExportRows();
      const worksheetData = [headers, ...rows];
      const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Vehicles");
      XLSX.writeFile(workbook, "vehicles.xlsx");
      showSuccessToast("Excel exported");
    } catch (e) { console.error(e); showErrorToast("Failed to export Excel"); }
  };

  const handleCopyData = async () => {
    try {
      const headers = buildExportHeaders();
      const rows = buildExportRows();
      const serialize = (value) => {
        const str = String(value ?? "");
        if (str.includes("	") || str.includes("") || str.includes('"')) return '"' + str.replaceAll('"', '""') + '"';
        return str;
      };
      const tsv = [headers, ...rows].map((r) => r.map(serialize).join("	")).join("");
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(tsv);
        showSuccessToast("Data copied to clipboard");
      } else {
        const textarea = document.createElement("textarea");
        textarea.value = tsv; document.body.appendChild(textarea); textarea.select(); document.execCommand("copy"); document.body.removeChild(textarea);
        showSuccessToast("Data copied to clipboard");
      }
    } catch (e) { console.error(e); showErrorToast("Failed to copy data"); }
  };

  const customStyles = {
    table: { style: { border: "1px solid #e5e7eb", borderRadius: "8px", backgroundColor: "#fff" } },
    headCells: { style: { backgroundColor: "#f9fafb", color: "#111827", fontWeight: "600", fontSize: "14px", borderBottom: "1px solid #e5e7eb", paddingTop: "4px", paddingBottom: "4px", lineHeight: "1.2" } },
    rows: { style: { borderBottom: "1px solid #f1f1f1", fontSize: "14px", "&:hover": { backgroundColor: "#f9fafb", minHeight: "35px" } } },
    cells: { style: { paddingTop: "12px", paddingBottom: "12px" } },
    pagination: { style: { borderTop: "1px solid #e5e7eb", backgroundColor: "#fff", padding: "10px" } }
  };

  return (
    <div className="page-wrapper">
      <div className="content content-two">
        <div className="card">
          <div className="card-header d-flex align-items-center justify-content-between">
            <h5 className="mb-0"><i className="isax isax-car isax-fill me-2"></i>All Vehicles</h5>


          </div>

          <div className="card-body">
            <div className="mb-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
              <div className="d-flex align-items-center flex-wrap gap-2 flex-grow-1">
                <div className="position-relative" style={{ minWidth: "200px", maxWidth: "300px" }}>
                  <input type="text" id="customSearchInput" className="form-control ps-5" placeholder="Search vehicles..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
                  <i className="isax isax-search-normal position-absolute top-50 start-0 translate-middle-y ms-3 text-muted"></i>
                </div>

                <button type="button" className="btn btn-outline-white fw-normal d-inline-flex align-items-center" data-bs-toggle="offcanvas" data-bs-target="#customcanvas">
                  <i className="isax isax-filter me-1"></i>
                  Filter
                </button>
              </div>

              <div className="d-flex align-items-center flex-wrap gap-2">
                <div className="d-flex align-items-center flex-wrap gap-2">
                  <div className="d-flex gap-2 ">
                    <button onClick={handleExportPDF} className="btn btn-outline-danger d-flex align-items-center">
                      <i className="isax isax-document me-2"></i> Export PDF
                    </button>
                    <button onClick={handleExportExcel} className="btn btn-outline-success d-flex align-items-center">
                      <i className="isax isax-document-text me-2"></i> Export Excel
                    </button>
                  </div>

                  {/* Add New Vehicle button: only attach bootstrap modal attributes when allowed */}
                  <button
                    className={`btn btn-primary d-flex align-items-center ${!canAddVehicle ? "disabled" : ""}`}
                    {...(canAddVehicle ? { "data-bs-toggle": "modal", "data-bs-target": "#add_modal" } : {})}
                    disabled={!canAddVehicle}
                    style={!canAddVehicle ? { pointerEvents: "none", opacity: 0.6 } : {}}
                  >
                    <i className="isax isax-add-circle5 me-1" />
                    Add New Vehicle
                  </button>
                </div>
              </div>
            </div>

            <DataTable
              columns={columns}
              data={filteredVehicles}
              progressPending={loading}
              progressComponent={
                <div className="text-center py-4">
                  <div className="spinner-border text-primary" role="status">
                    <span className="visually-hidden">Loading...</span>
                  </div>
                  <p className="mt-2 text-muted">Fetching Vehicles Data...</p>
                </div>
              }
              pagination
              highlightOnHover
              responsive
              noDataComponent={<div className="text-center py-4"><p className="text-muted">No vehicles found</p></div>}
              customStyles={customStyles}
            />
          </div>
        </div>
      </div>

      {/* Add Vehicle Modal */}
      <div id="add_modal" className="modal fade">
        <div className="modal-dialog modal-dialog-centered modal-lg">
          <div className="modal-content">
            <div className="modal-header">
              <h4 className="modal-title">Add Vehicle</h4>
              <button type="button" className="btn-close" data-bs-dismiss="modal"></button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="row gx-3">
                  <div className="col-lg-6 mb-3">
                    <label className="form-label">Vehicle Number <span className="text-danger">*</span></label>
                    <input type="text" name="vehicle_number" value={formData.vehicle_number} onChange={handleChange} className="form-control" />
                    {addErrors.vehicle_number && <small className="text-danger">{addErrors.vehicle_number}</small>}
                  </div>
                  <div className="col-lg-6 mb-3">
                    <label className="form-label">Vehicle Type <span className="text-danger">*</span></label>
                    <select className="form-control" name="vehicle_type" value={formData.vehicle_type} onChange={handleChange}>
                      <option value="">Select</option>
                      <option value="Car">Car</option>
                      <option value="Bike">Bike</option>
                      <option value="Scooty">Scooty</option>
                      <option value="Van">Van</option>
                      <option value="Truck">Truck</option>
                      <option value="Other">Other</option>
                    </select>
                    {addErrors.vehicle_type && <small className="text-danger">{addErrors.vehicle_type}</small>}
                  </div>
                  <div className="col-lg-6 mb-3">
                    <label className="form-label">Brand <span className="text-danger">*</span></label>
                    <input type="text" name="brand" value={formData.brand} onChange={handleChange} className="form-control" />
                    {addErrors.brand && <small className="text-danger">{addErrors.brand}</small>}
                  </div>
                  <div className="col-lg-6 mb-3">
                    <label className="form-label">Model <span className="text-danger">*</span></label>
                    <input type="text" name="model" value={formData.model} onChange={handleChange} className="form-control" />
                    {addErrors.model && <small className="text-danger">{addErrors.model}</small>}
                  </div>
                  <div className="col-lg-6 mb-3">
                    <label className="form-label">Year <span className="text-danger">*</span></label>
                    <input type="number" name="year" value={formData.year} onChange={handleChange} className="form-control" />
                    {addErrors.year && <small className="text-danger">{addErrors.year}</small>}
                  </div>
                  <div className="col-lg-6 mb-3">
                    <label className="form-label">Insurance Expiry <span className="text-danger">*</span></label>
                    <input type="date" name="insurance_expiry" value={formData.insurance_expiry} onChange={handleChange} className="form-control" />
                    {addErrors.insurance_expiry && <small className="text-danger">{addErrors.insurance_expiry}</small>}
                  </div>
                </div>
              </div>
              <div className="modal-footer d-flex align-items-center justify-content-end">
                <button type="button" className="btn btn-outline-white" data-bs-dismiss="modal">Cancel</button>
                <button type="submit" className="btn btn-primary">Add Vehicle</button>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* Edit Modal */}
      <div id="edit_modal" className="modal fade">
        <div className="modal-dialog modal-dialog-centered modal-lg">
          <div className="modal-content">
            <div className="modal-header">
              <h4 className="modal-title">Edit Vehicle</h4>
              <button type="button" className="btn-close" data-bs-dismiss="modal"></button>
            </div>
            <form onSubmit={handleEditFormSubmit}>
              <div className="modal-body">
                <div className="row gx-3">
                  <div className="col-lg-6 mb-3">
                    <label className="form-label">Vehicle Number <span className="text-danger">*</span></label>
                    <input type="text" name="vehicle_number" value={editFormData.vehicle_number} onChange={handleEditChange} className="form-control" />
                    {editErrors.vehicle_number && <small className="text-danger">{editErrors.vehicle_number}</small>}
                  </div>
                  <div className="col-lg-6 mb-3">
                    <label className="form-label">Vehicle Type <span className="text-danger">*</span></label>
                    <select className="form-control" name="vehicle_type" value={editFormData.vehicle_type} onChange={handleEditChange}>
                      <option value="">Select</option>
                      <option value="Car">Car</option>
                      <option value="Bike">Bike</option>
                      <option value="Scooty">Scooty</option>
                      <option value="Van">Van</option>
                      <option value="Truck">Truck</option>
                      <option value="Other">Other</option>
                    </select>
                    {editErrors.vehicle_type && <small className="text-danger">{editErrors.vehicle_type}</small>}
                  </div>
                  <div className="col-lg-6 mb-3">
                    <label className="form-label">Brand <span className="text-danger">*</span></label>
                    <input type="text" name="brand" value={editFormData.brand} onChange={handleEditChange} className="form-control" />
                    {editErrors.brand && <small className="text-danger">{editErrors.brand}</small>}
                  </div>
                  <div className="col-lg-6 mb-3">
                    <label className="form-label">Model <span className="text-danger">*</span></label>
                    <input type="text" name="model" value={editFormData.model} onChange={handleEditChange} className="form-control" />
                    {editErrors.model && <small className="text-danger">{editErrors.model}</small>}
                  </div>
                  <div className="col-lg-6 mb-3">
                    <label className="form-label">Year <span className="text-danger">*</span></label>
                    <input type="number" name="year" value={editFormData.year} onChange={handleEditChange} className="form-control" />
                    {editErrors.year && <small className="text-danger">{editErrors.year}</small>}
                  </div>
                  <div className="col-lg-6 mb-3">
                    <label className="form-label">Insurance Expiry <span className="text-danger">*</span></label>
                    <input type="date" name="insurance_expiry" value={editFormData.insurance_expiry} onChange={handleEditChange} className="form-control" />
                    {editErrors.insurance_expiry && <small className="text-danger">{editErrors.insurance_expiry}</small>}
                  </div>
                  <div className="col-lg-6 mb-3">
                    <label className="form-label">Status <span className="text-danger">*</span></label>
                    <select className="form-control" name="status" value={editFormData.status} onChange={handleEditChange}>
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                      <option value="under_maintenance">Under Maintenance</option>
                    </select>
                    {editErrors.status && <small className="text-danger">{editErrors.status}</small>}
                  </div>
                </div>
              </div>
              <div className="modal-footer d-flex align-items-center">
                <button type="button" className="btn btn-outline-white" data-bs-dismiss="modal">Cancel</button>
                <button type="submit" className="btn btn-primary">Edit Vehicle</button>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* Start Filter */}
      <div
        className="offcanvas offcanvas-offset offcanvas-end"
        tabIndex="-1"
        id="customcanvas"
      >
        <div className="offcanvas-header d-block pb-0">
          <div className="border-bottom d-flex align-items-center justify-content-between pb-3">
            <h6 className="offcanvas-title">Filter</h6>
            <button
              type="button"
              className="btn-close btn-close-modal custom-btn-close"
              data-bs-dismiss="offcanvas"
              aria-label="Close"
            >
              <i className="fa-solid fa-x"></i>
            </button>
          </div>
        </div>

        <div className="offcanvas-body pt-3">
          <form onSubmit={handleFilterSubmit}>
            {/* Filter by Vehicle Type */}
            <div className="mb-3">
              <label className="form-label">Select Vehicle Type</label>
              <Select
                isMulti
                options={[...new Set(vehicles.map((v) => v.vehicle_type))].map(type => ({
                  value: type,
                  label: type,
                }))}
                value={
                  tempVehicleTypes && tempVehicleTypes.length > 0
                    ? tempVehicleTypes.map((type) => ({
                      value: type,
                      label: type,
                    }))
                    : []
                }
                onChange={(selected) => {
                  setTempVehicleTypes(selected ? selected.map((s) => s.value) : []);
                }}
                placeholder="Select Vehicle Type..."
                classNamePrefix="react-select"
                styles={{
                  control: (base) => ({
                    ...base,
                    borderColor: "#e5e7eb",
                    boxShadow: "none",
                    "&:hover": { borderColor: "var(--bs-primary)" },
                  }),
                  multiValue: (base) => ({
                    ...base,
                    backgroundColor: "rgba(var(--bs-primary-rgb), 0.1)",
                    borderRadius: "4px",
                  }),
                  multiValueLabel: (base) => ({
                    ...base,
                    color: "var(--bs-primary)",
                    fontWeight: "500",
                  }),
                  menu: (base) => ({
                    ...base,
                    zIndex: 9999,
                  }),
                }}
              />
            </div>

            {/* Filter by Status */}
            <div className="mb-3">
              <label className="form-label">Select Status</label>
              <Select
                isMulti
                options={[
                  { value: "active", label: "Active" },
                  { value: "inactive", label: "Inactive" },
                  { value: "under_maintenance", label: "Under Maintenance" }
                ]}
                value={
                  tempStatus && tempStatus.length > 0
                    ? [
                      { value: "active", label: "Active" },
                      { value: "inactive", label: "Inactive" },
                      { value: "under_maintenance", label: "Under Maintenance" }
                    ].filter(s => tempStatus.includes(s.value))
                    : []
                }
                onChange={(selected) => {
                  setTempStatus(selected ? selected.map((s) => s.value) : []);
                }}
                placeholder="Select Status..."
                classNamePrefix="react-select"
                styles={{
                  control: (base) => ({
                    ...base,
                    borderColor: "#e5e7eb",
                    boxShadow: "none",
                    "&:hover": { borderColor: "var(--bs-primary)" },
                  }),
                  multiValue: (base) => ({
                    ...base,
                    backgroundColor: "rgba(var(--bs-primary-rgb), 0.1)",
                    borderRadius: "4px",
                  }),
                  multiValueLabel: (base) => ({
                    ...base,
                    color: "var(--bs-primary)",
                    fontWeight: "500",
                  }),
                  menu: (base) => ({
                    ...base,
                    zIndex: 9999,
                  }),
                }}
              />
            </div>

            {/* Filter by Date */}
            <div className="mb-4">
              <label className="form-label" style={{ fontWeight: 500 }}>Filter by Date (Created)</label>
              <div className="row g-2">
                <div className="col-6">
                  <label className="form-label small text-muted mb-1">From Date</label>
                  <div className="position-relative">
                    <DatePicker
                      selected={tempStartDate}
                      onChange={(date) => setTempDateRange([date, tempEndDate])}
                      selectsStart
                      startDate={tempStartDate}
                      endDate={tempEndDate}
                      placeholderText="Select"
                      className="form-control"
                      dateFormat="dd MMM yyyy"
                    />
                  </div>
                </div>
                <div className="col-6">
                  <label className="form-label small text-muted mb-1">To Date</label>
                  <div className="position-relative">
                    <DatePicker
                      selected={tempEndDate}
                      onChange={(date) => setTempDateRange([tempStartDate, date])}
                      selectsEnd
                      startDate={tempStartDate}
                      endDate={tempEndDate}
                      minDate={tempStartDate}
                      placeholderText="Select"
                      className="form-control"
                      dateFormat="dd MMM yyyy"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="offcanvas-footer">
              <div className="row g-2">
                <div className="col-6">
                  <button type="button" onClick={handleFilterReset} className="btn btn-outline-white w-100">
                    Reset
                  </button>
                </div>
                <div className="col-6">
                  <button
                    type="submit"
                    className="btn btn-primary w-100"
                    id="filter-submit"
                  >
                    Submit
                  </button>
                </div>
              </div>
            </div>
          </form>
        </div>
      </div>
      {/* End Filter */}
      {/* Delete Modal */}
      <div className="modal fade" id="delete_modal" tabIndex="-1" aria-hidden="true">
        <div className="modal-dialog modal-dialog-centered modal-sm">
          <div className="modal-content">
            <div className="modal-body text-center">
              <div className="mb-3">
                <img src="assets/img/icons/delete.svg" alt="delete" />
              </div>
              <h6 className="mb-1">Delete Vehicle</h6>
              <p className="mb-3">Are you sure, you want to delete <strong>
              </strong>?
              </p>
              <div className="d-flex justify-content-center">
                <button
                  type="button"
                  className="btn btn-outline-white me-3"
                  data-bs-dismiss="modal">
                  Cancel</button>
                <button
                  type="button"
                  className="btn btn-primary"
                  data-bs-dismiss="modal" onClick={handleDelete}>
                  Yes, Delete</button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* View Modal (kept same visuals) */}
      {/* View Modal */}
      {/* View Modal */}
      <div
        className="modal fade"
        id="view_modal"
        tabIndex="-1"
        aria-labelledby="viewModalLabel"
        aria-hidden="true"
      >
        <div className="modal-dialog modal-dialog-centered modal-lg">
          <div
            className="modal-content border-0 shadow-lg"
            style={{ borderRadius: "16px", overflow: "hidden" }}
          >
            <div className="modal-body p-0">
              {selectedVehicle ? (
                <div className="row g-0">

                  {/* Left Side - Vehicle Icon with Creative Background */}
                  <div
                    className="col-md-5 p-4 position-relative"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      minHeight: "450px",
                      overflow: "hidden",
                      background: "#29323b",
                    }}
                  >
                    {/* Decorative circles */}
                    <div
                      style={{
                        position: "absolute",
                        width: "120px",
                        height: "120px",
                        background: "rgba(255, 255, 255, 0.1)",
                        borderRadius: "50%",
                        top: "-40px",
                        right: "-40px",
                      }}
                    ></div>

                    <div
                      style={{
                        position: "absolute",
                        width: "80px",
                        height: "80px",
                        background: "rgba(255, 255, 255, 0.08)",
                        borderRadius: "50%",
                        bottom: "-30px",
                        left: "-30px",
                      }}
                    ></div>

                    <div className="text-center position-relative z-1">
                      <div
                        style={{
                          background: "rgba(255, 255, 255, 0.15)",
                          borderRadius: "16px",
                          padding: "40px",
                          boxShadow: "0 10px 40px rgba(0, 0, 0, 0.2)",
                          backdropFilter: "blur(10px)",
                          border: "1px solid rgba(255, 255, 255, 0.2)",
                        }}
                      >
                        <i
                          className="isax isax-car"
                          style={{
                            fontSize: "120px",
                            color: "#fff",
                            display: "block",
                            marginBottom: "20px",
                          }}
                        ></i>

                        <h5 className="text-white fw-bold mb-0">
                          {selectedVehicle.vehicle_type}
                        </h5>
                      </div>
                    </div>
                  </div>

                  {/* Right Side - Content with Enhanced Design */}
                  <div className="col-md-7 p-4" style={{ backgroundColor: "#fff" }}>

                    {/* Title Section */}
                    <div className="mb-3 pb-3" style={{ borderBottom: "2px solid #f0f0f0" }}>
                      <div className="d-flex align-items-center justify-content-between">
                        <div>
                          <h4 className="mb-1 fw-bold text-dark">
                            {selectedVehicle.vehicle_number}
                          </h4>
                          <p className="text-muted mb-0" style={{ fontSize: "13px" }}>
                            Vehicle Details
                          </p>
                        </div>

                        <button
                          type="button"
                          className="btn-close"
                          data-bs-dismiss="modal"
                          aria-label="Close"
                        ></button>
                      </div>
                    </div>

                    {/* Details Grid */}
                    <div className="row g-3">

                      {/* Vehicle Type */}
                      <div className="col-6">
                        <div
                          style={{
                            background: "#f8f9ff",
                            borderLeft: "4px solid #34495e",
                            padding: "12px",
                            borderRadius: "8px",
                          }}
                        >
                          <small
                            className="text-muted d-block mb-1 fw-semibold"
                            style={{ fontSize: "11px", letterSpacing: "0.5px" }}
                          >
                            VEHICLE TYPE
                          </small>
                          <div className="d-flex align-items-center">
                            <i className="isax isax-category"
                              style={{ color: "#667eea", marginRight: "8px" }}
                            ></i>
                            <span className="fw-semibold text-dark">
                              {selectedVehicle.vehicle_type}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Brand */}
                      <div className="col-6">
                        <div
                          style={{
                            background: "#f8f9ff",
                            borderLeft: "4px solid #34495e",
                            padding: "12px",
                            borderRadius: "8px",
                          }}
                        >
                          <small
                            className="text-muted d-block mb-1 fw-semibold"
                            style={{ fontSize: "11px", letterSpacing: "0.5px" }}
                          >
                            BRAND
                          </small>
                          <div className="d-flex align-items-center">
                            <i
                              className="isax isax-tag"
                              style={{ color: "#667eea", marginRight: "8px" }}
                            ></i>
                            <span className="fw-semibold text-dark">
                              {selectedVehicle.brand || "—"}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Model */}
                      <div className="col-6">
                        <div
                          style={{
                            background: "#f8f9ff",
                            borderLeft: "4px solid #34495e",
                            padding: "12px",
                            borderRadius: "8px",
                          }}
                        >
                          <small
                            className="text-muted d-block mb-1 fw-semibold"
                            style={{ fontSize: "11px", letterSpacing: "0.5px" }}
                          >
                            MODEL
                          </small>
                          <div className="d-flex align-items-center">
                            <i
                              className="isax isax-box"
                              style={{ color: "#764ba2", marginRight: "8px" }}
                            ></i>
                            <span className="fw-semibold text-dark">
                              {selectedVehicle.model || "—"}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Year */}
                      <div className="col-6">
                        <div
                          style={{
                            background: "#f8f9ff",
                            borderLeft: "4px solid #34495e",
                            padding: "12px",
                            borderRadius: "8px",
                          }}
                        >
                          <small
                            className="text-muted d-block mb-1 fw-semibold"
                            style={{ fontSize: "11px", letterSpacing: "0.5px" }}
                          >
                            YEAR
                          </small>
                          <div className="d-flex align-items-center">
                            <i
                              className="isax isax-calendar"
                              style={{ color: "#764ba2", marginRight: "8px" }}
                            ></i>
                            <span className="fw-semibold text-dark">
                              {selectedVehicle.year || "—"}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Status */}
                      <div className="col-6">
                        <div
                          style={{
                            background: "#f8f9ff",
                            borderLeft: "4px solid #34495e",
                            padding: "12px",
                            borderRadius: "8px",
                          }}
                        >
                          <small
                            className="text-muted d-block mb-1 fw-semibold"
                            style={{ fontSize: "11px", letterSpacing: "0.5px" }}
                          >
                            STATUS
                          </small>

                          <span
                            className={`badge ${selectedVehicle.status
                              ?.toLowerCase()
                              .replace(/\s+/g, "_") === "active"
                              ? "badge-soft-success"
                              : selectedVehicle.status
                                ?.toLowerCase()
                                .replace(/\s+/g, "_") === "inactive"
                                ? "badge-soft-danger"
                                : "badge-soft-warning"
                              }`}
                            style={{ fontSize: "12px", padding: "6px 12px" }}
                          >
                            {selectedVehicle.status
                              ?.charAt(0)
                              .toUpperCase() +
                              selectedVehicle.status
                                ?.slice(1)
                                .replace(/_/g, " ")}
                          </span>
                        </div>
                      </div>

                      {/* Insurance Expiry */}
                      <div className="col-6">
                        <div
                          style={{
                            background: "#f8f9ff",
                            borderLeft: "4px solid #34495e",
                            padding: "12px",
                            borderRadius: "8px",
                          }}
                        >
                          <small
                            className="text-muted d-block mb-1 fw-semibold"
                            style={{ fontSize: "11px", letterSpacing: "0.5px" }}
                          >
                            INSURANCE EXPIRY
                          </small>

                          <div className="d-flex align-items-center">
                            <i
                              className="isax isax-shield-tick"
                              style={{
                                color:
                                  selectedVehicle.insurance_expiry &&
                                    new Date(selectedVehicle.insurance_expiry) <
                                    new Date().setHours(0, 0, 0, 0)
                                    ? "#dc3545"
                                    : "#764ba2",
                                marginRight: "8px",
                              }}
                            ></i>

                            <span
                              className={`fw-semibold ${selectedVehicle.insurance_expiry &&
                                new Date(selectedVehicle.insurance_expiry) <
                                new Date().setHours(0, 0, 0, 0)
                                ? "text-danger"
                                : "text-dark"
                                }`}
                              style={{ fontSize: "13px" }}
                            >
                              {selectedVehicle.insurance_expiry
                                ? new Date(
                                  selectedVehicle.insurance_expiry
                                ).toLocaleDateString("en-GB", {
                                  day: "numeric",
                                  month: "short",
                                  year: "numeric",
                                })
                                : "—"}

                              {selectedVehicle.insurance_expiry &&
                                new Date(selectedVehicle.insurance_expiry) <
                                new Date().setHours(0, 0, 0, 0) && (
                                  <span
                                    className="badge badge-soft-danger ms-2"
                                    style={{ fontSize: "10px" }}
                                  >
                                    Expired
                                  </span>
                                )}
                            </span>
                          </div>
                        </div>
                      </div>

                    </div>
                  </div>

                </div>
              ) : (
                <div className="text-center py-5">
                  <i className="isax isax-car fs-1 text-muted mb-3 d-block"></i>
                  <p className="text-muted mb-0">No vehicle selected</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>



    </div>
  );
};

export default VehicleManageTable;
