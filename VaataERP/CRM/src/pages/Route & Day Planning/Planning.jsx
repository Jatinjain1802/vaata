import React, { useState, useEffect } from "react";
import DataTable from "react-data-table-component";
import axios from "axios";
import { showSuccessToast, showErrorToast } from "../../utils/customToast";
import { useNavigate } from "react-router-dom";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import Select from "react-select";
import usePermission from "../../hooks/usePermission";


const Planning = () => {
  const { canCreate, canUpdate, canDelete } = usePermission("day_plan");
  const navigate = useNavigate();
  const [plans, setPlans] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState("Latest");
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [planToDelete, setPlanToDelete] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [leads, setLeads] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [dateFilter, setDateFilter] = useState("");
  // Filter states (FINAL)
  const [filterEmployee, setFilterEmployee] = useState([]);
  const [filterStatus, setFilterStatus] = useState([]);

  // TEMP states (Offcanvas ke liye)
  const [tempEmployee, setTempEmployee] = useState([]); // use empty array
  const [tempStatus, setTempStatus] = useState([]);     // use empty array
  const [tempDateFilter, setTempDateFilter] = useState("");
  const dateOptions = [
    { value: "all", label: "All Plans" },
    { value: "today", label: "Today" },
    { value: "yesterday", label: "Yesterday" },
    { value: "lastWeek", label: "Last Week" },
    { value: "thisMonth", label: "This Month" },
  ];

  const [formData, setFormData] = useState({
    employee_id: "",
    plan_date: "",
    lead_id: "",
    vehicle_id: "",
    remarks: "",
    status: "Pending",
    // created_by: "",
  });

  const [formErrors, setFormErrors] = useState({});

  // Fetch plans
  const fetchPlans = async () => {
    try {
      const res = await axios.get(`http://localhost:7000/api/dayPlan/get`, { withCredentials: true });
      setPlans(res.data);
    } catch (err) {
      showErrorToast("Failed to load plans");
    }
  };
  const handleApplyFilters = () => {
    setFilterEmployee(tempEmployee);
    setFilterStatus(tempStatus);
    setDateFilter(tempDateFilter);

    const offcanvasEl = document.getElementById("filterCanvas");
    const offcanvas = window.bootstrap.Offcanvas.getInstance(offcanvasEl);
    offcanvas?.hide();
  };

  const handleResetFilters = () => {
    setTempEmployee([]);
    setTempStatus([]);
    setTempDateFilter("");  // blank

    setFilterEmployee([]);
    setFilterStatus([]);
    setDateFilter("");      // blank or "all" depending on your logic
  };


  // Fetch dropdown data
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
      console.error(err);
      showErrorToast("Failed to load dropdowns");
    }
  };

  useEffect(() => {
    fetchPlans();
    fetchDropdowns();
  }, []);

  // Clear selection when delete modal is fully hidden
  useEffect(() => {
    const modalEl = document.getElementById("delete_modal");
    if (!modalEl) return;
    const onHidden = () => setPlanToDelete(null);
    modalEl.addEventListener("hidden.bs.modal", onHidden);
    return () => {
      modalEl.removeEventListener("hidden.bs.modal", onHidden);
    };
  }, []);

  // Reset form and errors when add/edit modal is closed
  useEffect(() => {
    const modalEl = document.getElementById("add_plan_modal");
    if (!modalEl) return;
    const onHidden = () => {
      setSelectedPlan(null);
      setFormData({
        employee_id: "",
        plan_date: "",
        lead_id: "",
        vehicle_id: "",
        remarks: "",
        status: "Pending",
      });
      setFormErrors({});
    };
    modalEl.addEventListener("hidden.bs.modal", onHidden);
    return () => {
      modalEl.removeEventListener("hidden.bs.modal", onHidden);
    };
  }, []);

  // Create / Update plan
  const handleSubmit = async (e) => {
    e.preventDefault();

    // Custom validation
    const errors = {};
    if (!formData.employee_id) errors.employee_id = "Employee is required";
    if (!formData.lead_id) errors.lead_id = "Lead is required";
    if (!formData.plan_date) errors.plan_date = "Plan Date is required";
    if (!formData.vehicle_id) errors.vehicle_id = "Vehicle is required";
    if (!formData.status) errors.status = "Status is required";

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }
    setFormErrors({});

    try {
      if (selectedPlan) {
        if (!canUpdate) return;
        await axios.put(`http://localhost:7000/api/dayPlan/update/${selectedPlan.id}`, formData, { withCredentials: true });
      } else {
        if (!canCreate) return;
        await axios.post(`http://localhost:7000/api/dayPlan/create`, formData, { withCredentials: true });
      }

      fetchPlans();
      setFormData({
        employee_id: "",
        plan_date: "",
        lead_id: "",
        vehicle_id: "",
        remarks: "",
        status: "Pending",
      });
      setFormErrors({});

      const modalEl = document.getElementById("add_plan_modal");
      const modal = window.bootstrap.Modal.getInstance(modalEl);

      // Show toast AFTER modal fully hides
      modalEl.addEventListener("hidden.bs.modal", function onHidden() {
        showSuccessToast(selectedPlan ? "Day Plan Updated" : "Day Plan Created");
        modalEl.removeEventListener("hidden.bs.modal", onHidden);
      });

      modal.hide(); // Close the modal

      setSelectedPlan(null);

    } catch (err) {
      showErrorToast("Error saving plan");
    }
  };


  // Delete plan
  const handleDelete = async () => {
    if (!planToDelete) return;
    if (!canDelete) return;
    try {
      await axios.delete(`http://localhost:7000/api/dayPlan/delete/${planToDelete.id}`, { withCredentials: true });
      showSuccessToast("Plan deleted successfully");
      fetchPlans();
      setPlanToDelete(null);
    } catch (err) {
      showErrorToast("Error deleting plan");
    }
  };

  // Show delete confirmation
  const showDeleteConfirmation = (plan) => {
    setPlanToDelete(plan);
    const modalEl = document.getElementById("delete_modal");
    const modal = window.bootstrap.Modal.getOrCreateInstance(modalEl);
    modal.show();
  };

  // Edit plan
  const handleEdit = (plan) => {
    if (!canUpdate) return;
    setSelectedPlan(plan);
    setFormData({
      employee_id: plan.employee_id,
      plan_date: plan.plan_date.split("T")[0],
      lead_id: plan.lead_id || "",
      vehicle_id: plan.vehicle_id || "",
      remarks: plan.remarks || "",
      status: plan.status,
      // created_by: plan.created_by,
    });
    new window.bootstrap.Modal(document.getElementById("add_plan_modal")).show();
  };

  // View plan
  const handleView = (plan) => {
    setSelectedPlan(plan);
    new window.bootstrap.Modal(document.getElementById("view_modal")).show();
  };

  // Edit from view modal: hide view modal first then open edit modal
  const handleEditFromView = (plan) => {
    const vmEl = document.getElementById("view_modal");
    const vm = window.bootstrap.Modal.getOrCreateInstance(vmEl);
    vm.hide();
    handleEdit(plan);
  };

  const exportToPDF = () => {
    try {
      const doc = new jsPDF();
      doc.setFontSize(20);
      doc.text('Day Plans List', 14, 22);
      doc.setFontSize(10);
      doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 30);

      const tableColumns = [
        'S.No',
        'Employee',
        'Plan Date',
        'Vehicle',
        'Lead',
        'Status'
      ];

      const tableData = filteredData.map((plan, index) => [
        index + 1,
        plan.employee_name || plan.employee_id || '',
        plan.plan_date || '',
        plan.vehicle_number || '-',
        plan.lead_name || '-',
        plan.status || ''
      ]);

      autoTable(doc, {
        head: [tableColumns],
        body: tableData,
        startY: 40,
        styles: {
          fontSize: 8,
          cellPadding: 3,
        },
        headStyles: {
          fillColor: [79, 172, 254],
          textColor: 255,
          fontStyle: 'bold'
        },
        alternateRowStyles: {
          fillColor: [245, 245, 245]
        }
      });

      doc.save(`day_plans_${new Date().toISOString().split('T')[0]}.pdf`);
      showSuccessToast("PDF exported successfully!");

    } catch (error) {
      console.error('Error exporting PDF:', error);
      showErrorToast("Failed to export PDF!");
    }
  };

  const exportToExcel = () => {
    try {

      const excelData = filteredData.map((plan, index) => ({
        'S.No': index + 1,
        'Employee': plan.employee_name || plan.employee_id || '',
        'Plan Date': plan.plan_date || '',
        'Vehicle': plan.vehicle_number || '-',
        'Lead': plan.lead_name || '-',
        'Status': plan.status || ''
      }));

      const ws = XLSX.utils.json_to_sheet(excelData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Day Plans');

      const colWidths = Object.keys(excelData[0] || {}).map(key => ({ wch: key.length + 5 }));
      ws['!cols'] = colWidths;

      XLSX.writeFile(wb, `day_plans_${new Date().toISOString().split('T')[0]}.xlsx`);
      showSuccessToast("Excel file exported successfully!");

    } catch (error) {
      console.error('Error exporting Excel:', error);
      showErrorToast("Failed to export Excel file!");
    }
  };

  const copyToClipboard = async () => {
    try {
      const headers = ['S.No', 'Employee', 'Plan Date', 'Vehicle', 'Lead', 'Status'];
      const csvData = filteredData.map((plan, index) => [
        index + 1,
        plan.employee_name || plan.employee_id || '',
        plan.plan_date || '',
        plan.vehicle_number || '-',
        plan.lead_name || '-',
        plan.status || ''
      ]);

      const csvContent = [
        headers.join('\t'),
        ...csvData.map(row => row.join('\t'))
      ].join('\n');

      // Copy to clipboard
      await navigator.clipboard.writeText(csvContent);
      showSuccessToast("Data copied to clipboard!");

    } catch (error) {
      console.error('Error copying to clipboard:', error);
      showErrorToast("Failed to copy data to clipboard!");
    }
  };

  const filteredData = plans
    // Date filter
    .filter((item) => {
      const planDate = new Date(item.plan_date);
      const today = new Date();

      switch (dateFilter) {
        case "today":
          return planDate.toDateString() === today.toDateString();
        case "yesterday":
          const y = new Date(today);
          y.setDate(today.getDate() - 1);
          return planDate.toDateString() === y.toDateString();
        case "lastWeek":
          const w = new Date(today);
          w.setDate(today.getDate() - 7);
          return planDate >= w && planDate <= today;
        case "thisMonth":
          return (
            planDate.getMonth() === today.getMonth() &&
            planDate.getFullYear() === today.getFullYear()
          );
        default:
          return true;
      }
    })
    // Employee filter
    .filter((item) =>
      filterEmployee.length > 0 ? filterEmployee.includes(item.employee_id) : true
    )
    // Status filter
    .filter((item) =>
      filterStatus.length > 0 ? filterStatus.includes(item.status) : true
    )
    // Search
    .filter((item) =>
      Object.values(item).some((val) =>
        (val || "")
          .toString()
          .toLowerCase()
          .includes(searchTerm.toLowerCase())
      )
    )
    // Sort
    .sort((a, b) =>
      sortBy === "Latest"
        ? new Date(b.plan_date) - new Date(a.plan_date)
        : new Date(a.plan_date) - new Date(b.plan_date)
    );

  const columns = [
    {
      name: "S.No",
      cell: (row, index) => index + 1,
      width: "65px",
    },
    { name: "Employee", selector: (row) => row.employee_name || row.employee_id, sortable: true },
    { name: "Plan Date", selector: (row) => row.plan_date, sortable: true },
    { name: "Vehicle", selector: (row) => row.vehicle_number || "-", sortable: true },
    { name: "Lead", selector: (row) => row.lead_name || "-", sortable: true },
    {
      name: "Status",
      cell: (row) => {
        let color =
          row.status === "Pending"
            ? "badge-soft-warning"
            : row.status === "In Progress"
              ? "badge-soft-info"
              : row.status === "Completed"
                ? "badge-soft-success"
                : "badge-soft-secondary";
        return <span className={`badge ${color}`}>{row.status}</span>;
      },
    },
    // { name: "Created By", selector: (row) => row.created_by, sortable: true },
    {
      name: "Action",
      cell: (row) => (
        <div className="d-flex action-item">
          <button
            className="dropdown-item d-flex align-items-center me-2"
            onClick={() => handleEdit(row)}
            title="Edit"
            disabled={!canUpdate}
            style={{ opacity: !canUpdate ? 0.5 : 1, cursor: !canUpdate ? "not-allowed" : "pointer" }}
          >
            <i className="isax isax-edit"></i>
          </button>

          <button
            className="dropdown-item d-flex align-items-center me-2"
            onClick={() => handleView(row)}
            title="View"
          >
            <i className="isax isax-eye"></i>
          </button>

          <button
            className="dropdown-item d-flex align-items-center"
            onClick={() => showDeleteConfirmation(row)}
            title="Delete"
            disabled={!canDelete}
            style={{ opacity: !canDelete ? 0.5 : 1, cursor: !canDelete ? "not-allowed" : "pointer" }}
          >
            <i className="isax isax-trash"></i>
          </button>
        </div>
      ),
    },
  ];
  const customStyles = {
    table: {
      style: {
        border: "1px solid #e5e7eb",
        borderRadius: "8px",
        backgroundColor: "#fff",
      },
    },
    headCells: {
      style: {
        backgroundColor: "#f9fafb",
        color: "#111827",
        fontWeight: "600",
        fontSize: "14px",
        borderBottom: "1px solid #e5e7eb",
        paddingTop: "4px",
        paddingBottom: "4px",
        lineHeight: "1.2",
      },
    },
    rows: {
      style: {
        borderBottom: "1px solid #f1f1f1",
        fontSize: "14px",
        "&:hover": { backgroundColor: "#f9fafb", minHeight: "35px" },
      },
    },
    cells: { style: { paddingTop: "12px", paddingBottom: "12px" } },
    pagination: {
      style: {
        borderTop: "1px solid #e5e7eb",
        backgroundColor: "#fff",
        padding: "10px",
      },
    },
  };
  return (
    <div className="page-wrapper">
      <div className="content content-two">
        <div className="card">
          <div className="card-header d-flex align-items-center justify-content-between">
            <h5 className="mb-0"><i className="isax isax-calendar isax-fill me-2"></i>Day Plans</h5>
          </div>
          <div className="card-body">
            {/*  Search */}
            <div className="d-flex justify-content-between align-items-center mb-2 flex-wrap gap-3">
              <div className="d-flex gap-2">
                <div className="position-relative">
                  <input
                    type="text"
                    className="form-control ps-5"
                    placeholder="Search..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                  <i className="isax isax-search-normal position-absolute top-50 start-0 translate-middle-y ms-3 text-muted"></i>
                </div>
                <a
                  className="btn btn-outline-white fw-normal d-inline-flex align-items-center"
                  href="#"
                  data-bs-toggle="offcanvas"
                  data-bs-target="#filterCanvas"
                >
                  <i className="isax isax-filter me-1"></i> Filter
                </a>

              </div>

              <div className="d-flex gap-2">

                <button onClick={exportToPDF} className="btn btn-outline-danger d-flex align-items-center">
                  <i className="isax isax-document me-2"></i> Export PDF
                </button>
                <button onClick={exportToExcel} className="btn btn-outline-success d-flex align-items-center">
                  <i className="isax isax-document-text me-2"></i> Export Excel
                </button>

                {/* Date Range Filter */}
                <div className="dropdown">
                  <button
                    className="btn btn-primary dropdown-toggle d-flex align-items-center"
                    type="button"
                    id="dateFilterDropdown"
                    data-bs-toggle="dropdown"
                    aria-expanded="false"
                  >
                    {dateFilter === "today" ? "Today" :
                      dateFilter === "yesterday" ? "Yesterday" :
                        dateFilter === "lastWeek" ? "Last Week" :
                          dateFilter === "thisMonth" ? "This Month" : "All Plans"}
                  </button>
                  <ul className="dropdown-menu" aria-labelledby="dateFilterDropdown">
                    <li>
                      <a
                        className={`dropdown-item ${dateFilter === "all" ? "active" : ""}`}
                        href="javascript:void(0);"
                        onClick={(e) => {
                          e.preventDefault();
                          setDateFilter("all");
                          const dropdown = window.bootstrap.Dropdown.getInstance(document.querySelector("#dateFilterDropdown"));
                          dropdown?.hide();
                        }}
                      >
                        All Plans
                      </a>
                    </li>
                    <li>
                      <a
                        className={`dropdown-item ${dateFilter === "today" ? "active" : ""}`}
                        href="javascript:void(0);"
                        onClick={(e) => {
                          e.preventDefault();
                          setDateFilter("today");
                          const dropdown = window.bootstrap.Dropdown.getInstance(document.querySelector("#dateFilterDropdown"));
                          dropdown?.hide();
                        }}
                      >
                        Today
                      </a>
                    </li>
                    <li>
                      <a
                        className={`dropdown-item ${dateFilter === "yesterday" ? "active" : ""}`}
                        href="javascript:void(0);"
                        onClick={(e) => {
                          e.preventDefault();
                          setDateFilter("yesterday");
                          const dropdown = window.bootstrap.Dropdown.getInstance(document.querySelector("#dateFilterDropdown"));
                          dropdown?.hide();
                        }}
                      >
                        Yesterday
                      </a>
                    </li>
                    <li>
                      <a
                        className={`dropdown-item ${dateFilter === "lastWeek" ? "active" : ""}`}
                        href="javascript:void(0);"
                        onClick={(e) => {
                          e.preventDefault();
                          setDateFilter("lastWeek");
                          const dropdown = window.bootstrap.Dropdown.getInstance(document.querySelector("#dateFilterDropdown"));
                          dropdown?.hide();
                        }}
                      >
                        Last Week
                      </a>
                    </li>
                    <li>
                      <a
                        className={`dropdown-item ${dateFilter === "thisMonth" ? "active" : ""}`}
                        href="javascript:void(0);"
                        onClick={(e) => {
                          e.preventDefault();
                          setDateFilter("thisMonth");
                          const dropdown = window.bootstrap.Dropdown.getInstance(document.querySelector("#dateFilterDropdown"));
                          dropdown?.hide();
                        }}
                      >
                        This Month
                      </a>
                    </li>
                  </ul>
                </div>
                <button
                  className="btn btn-primary d-flex align-items-center"
                  onClick={() => navigate("/create-plan")}
                  disabled={!canCreate}
                  style={{ opacity: !canCreate ? 0.6 : 1, cursor: !canCreate ? "not-allowed" : "pointer" }}
                >
                  <i className="isax isax-add-circle5 me-1"></i>
                  Create Plan
                </button>
              </div>

            </div>

            {/*  Data Table */}
            <DataTable
              columns={columns}
              data={filteredData}
              noDataComponent="No plans found"
              responsive
              striped
              pagination
              persistTableHead
              customStyles={customStyles}
            />
          </div>
        </div>
      </div>

      {/*  Modal - Add/Edit */}
      <div className="modal fade" id="add_plan_modal" tabIndex="-1" aria-hidden="true">
        <div className="modal-dialog modal-dialog-centered modal-lg">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">{selectedPlan ? "Edit Day Plan" : "Create Day Plan"}</h5>
              <button type="button" className="btn-close" id="close_modal_btn" data-bs-dismiss="modal"></button>
            </div>
            <div className="modal-body">
              <form onSubmit={handleSubmit} className="row g-3" noValidate>
                <div className="col-md-4">
                  <label>Employee <span style={{ color: 'red' }}>*</span></label>
                  <select
                    className="form-select"
                    value={formData.employee_id}
                    onChange={(e) => {
                      setFormData({ ...formData, employee_id: e.target.value });
                      if (e.target.value) setFormErrors((prev) => ({ ...prev, employee_id: undefined }));
                    }}
                  >
                    <option value="">Select Employee</option>
                    {employees.map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.name || emp.id}</option>
                    ))}
                  </select>
                  {formErrors.employee_id && <small style={{ color: 'red' }}>{formErrors.employee_id}</small>}
                </div>
                <div className="col-md-4">
                  <label>Lead <span style={{ color: 'red' }}>*</span></label>
                  <select
                    className="form-select"
                    value={formData.lead_id}
                    onChange={(e) => {
                      setFormData({ ...formData, lead_id: e.target.value });
                      if (e.target.value) setFormErrors((prev) => ({ ...prev, lead_id: undefined }));
                    }}
                  >
                    <option value="">Select Lead</option>
                    {leads.map((lead) => (
                      <option key={lead.id} value={lead.id}>{lead.customer_name || lead.id}</option>
                    ))}
                  </select>
                  {formErrors.lead_id && <small style={{ color: 'red' }}>{formErrors.lead_id}</small>}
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
                  <select
                    className="form-select"
                    value={formData.vehicle_id}
                    onChange={(e) => {
                      setFormData({ ...formData, vehicle_id: e.target.value });
                      if (e.target.value) setFormErrors((prev) => ({ ...prev, vehicle_id: undefined }));
                    }}
                  >
                    <option value="">Select Vehicle</option>
                    {vehicles.length > 0 ? (
                      vehicles.map((veh) => (
                        <option key={veh.id} value={veh.id}>
                          {veh.vehicle_number} ({veh.vehicle_type})
                        </option>
                      ))
                    ) : (
                      <option disabled>No available vehicles</option>
                    )}
                  </select>
                  {formErrors.vehicle_id && <small style={{ color: 'red' }}>{formErrors.vehicle_id}</small>}
                </div>


                <div className="col-md-4">
                  <label>Status <span style={{ color: 'red' }}>*</span></label>
                  <select
                    className="form-select"
                    value={formData.status}
                    onChange={(e) => {
                      setFormData({ ...formData, status: e.target.value });
                      if (e.target.value) setFormErrors((prev) => ({ ...prev, status: undefined }));
                    }}
                  >
                    <option value="Pending">Pending</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                  {formErrors.status && <small style={{ color: 'red' }}>{formErrors.status}</small>}
                </div>
                {/* <div className="col-md-4">
                  <label>Created By</label>
                  <input
                    type="text"
                    className="form-control"
                    value={formData.created_by}
                    onChange={(e) => setFormData({ ...formData, created_by: e.target.value })}
                    required
                  />
                </div> */}
                <div className="col-12">
                  <label>Remarks</label>
                  <textarea
                    className="form-control"
                    value={formData.remarks}
                    onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
                  />
                </div>
                <div className="col-12 text-end">
                  <button type="submit" className="btn btn-primary">{selectedPlan ? "Edit Plan" : "Create"}</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>

      {/*  Modal - View */}
      <div className="modal fade" id="view_modal" tabIndex="-1" aria-hidden="true">
        <div className="modal-dialog modal-dialog-centered modal-lg">
          <div className="modal-content">
            <div className="modal-header">
              <h5>Plan Details</h5>
              <button type="button" className="btn-close" data-bs-dismiss="modal"></button>
            </div>
            <div className="modal-body">
              {selectedPlan ? (
                <>
                  {/* Header Section */}
                  <div className="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom">
                    <div>
                      <small className="text-muted d-block mb-1">Plan ID</small>
                      <h4 className="mb-0 text-primary fw-bold">#{selectedPlan.id || '—'}</h4>
                    </div>
                    <span
                      className={`badge ${selectedPlan.status === 'Completed' ? 'bg-success' :
                        selectedPlan.status === 'In Progress' ? 'bg-info' :
                          selectedPlan.status === 'Pending' ? 'bg-warning' :
                            'bg-secondary'
                        }`}
                      style={{ padding: "10px 20px", fontSize: "15px" }}
                    >
                      {selectedPlan.status}
                    </span>
                  </div>

                  <div className="row">
                    {/* Left Column */}
                    <div className="col-md-6">
                      <h6 className="mb-2 fw-bold text-primary">Plan Information</h6>
                      <div className="table-responsive">
                        <table className="table table-bordered table-sm">
                          <tbody>
                            <tr>
                              <td className="bg-light fw-semibold" style={{ width: '40%' }}>Employee</td>
                              <td>{selectedPlan.employee_name || selectedPlan.employee_id || '—'}</td>
                            </tr>
                            <tr>
                              <td className="bg-light fw-semibold">Plan Date</td>
                              <td>{selectedPlan.plan_date ? new Date(selectedPlan.plan_date).toLocaleDateString() : '—'}</td>
                            </tr>
                            <tr>
                              <td className="bg-light fw-semibold">Vehicle</td>
                              <td>{selectedPlan.vehicle_number || '-'}</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Right Column */}
                    <div className="col-md-6">
                      <h6 className="mb-2 fw-bold text-info">Additional Details</h6>
                      <div className="table-responsive">
                        <table className="table table-bordered table-sm">
                          <tbody>
                            <tr>
                              <td className="bg-light fw-semibold" style={{ width: '40%' }}>Lead</td>
                              <td>{selectedPlan.lead_name || '-'}</td>
                            </tr>
                            <tr>
                              <td className="bg-light fw-semibold">Created By</td>
                              <td>{selectedPlan.created_by || '—'}</td>
                            </tr>
                            <tr>
                              <td className="bg-light fw-semibold">Remarks</td>
                              <td>{selectedPlan.remarks || '-'}</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <div className="text-center text-muted">No details available</div>
              )}
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-outline-white" data-bs-dismiss="modal">Close</button>
            </div>
          </div>
        </div>
      </div>

      {/* Delete Plan Modal */}
      <div className="modal fade" id="delete_modal" tabIndex="-1" aria-hidden="true">
        <div className="modal-dialog modal-dialog-centered modal-sm">
          <div className="modal-content">

            <div className="modal-body text-center">
              <div className="mb-3">
                <img src="/assets/img/icons/delete.svg" alt="delete" />
              </div>
              <h6 className="mb-1">Delete Plan</h6>
              <p className="mb-3">Are you sure you want to delete ?</p>

              <div className="d-flex justify-content-center">
                <button type="button" className="btn btn-outline-white me-2" data-bs-dismiss="modal">
                  Cancel
                </button>
                <button type="button" className="btn btn-primary" onClick={handleDelete} data-bs-dismiss="modal">
                  Yes, Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Filter Offcanvas */}
      <div
        className="offcanvas offcanvas-offset offcanvas-end"
        tabIndex="-1"
        id="filterCanvas"
      >
        <div className="offcanvas-header d-block pb-0">
          <div className="border-bottom d-flex align-items-center justify-content-between pb-3">
            <h6 className="offcanvas-title">Filters</h6>
            <button
              type="button"
              className="btn-close btn-close-modal custom-btn-close"
              data-bs-dismiss="offcanvas"
            >
              <i className="fa-solid fa-x"></i>
            </button>
          </div>
        </div>

        <div className="offcanvas-body pt-3">
          {/* Date Range */}
          <div className="mb-3">
            <label className="form-label">Date Range</label>

            <Select
              options={dateOptions}
              value={dateOptions.find(opt => opt.value === tempDateFilter) || null}
              onChange={(selected) => setTempDateFilter(selected?.value || "")}
              placeholder="Select Date Range..."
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
                menu: (base) => ({ ...base, zIndex: 9999 }),
              }}
            />

          </div>
          {/* Employee Filter */}
          <div className="mb-3">
            <label className="form-label">Employee</label>
            <Select
              isMulti
              options={employees.map(emp => ({ value: emp.id, label: emp.name || emp.id }))}
              value={tempEmployee.length > 0 ? tempEmployee.map(id => {
                const emp = employees.find(e => e.id === id);
                return { value: emp.id, label: emp.name || emp.id };
              }) : []}
              onChange={(selected) => setTempEmployee(selected ? selected.map(s => s.value) : [])}
              placeholder="Select Employees..."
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
                menu: (base) => ({ ...base, zIndex: 9999 }),
              }}
            />
          </div>

          {/* Status Filter */}
          <div className="mb-4">
            <label className="form-label">Status</label>
            <Select
              isMulti
              options={[
                { value: "Pending", label: "Pending" },
                { value: "In Progress", label: "In Progress" },
                { value: "Completed", label: "Completed" },
                { value: "Cancelled", label: "Cancelled" },
              ]}
              value={
                tempStatus.length > 0
                  ? tempStatus.map(s => ({ value: s, label: s }))
                  : []
              }
              onChange={(selected) => setTempStatus(selected ? selected.map(s => s.value) : [])}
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
                menu: (base) => ({ ...base, zIndex: 9999 }),
              }}
            />
          </div>

          {/* Footer Buttons */}
          <div className="offcanvas-footer">
            <div className="row g-2">
              <div className="col-6">
                <button className="btn btn-outline-white w-100" onClick={handleResetFilters}>
                  Reset
                </button>
              </div>
              <div className="col-6">
                <button className="btn btn-primary w-100" onClick={handleApplyFilters}>
                  Submit
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Planning;
