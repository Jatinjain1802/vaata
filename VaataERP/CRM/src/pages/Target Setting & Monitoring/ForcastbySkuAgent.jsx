import React, { useState, useEffect } from "react";
import axios from "axios";
import DataTable from "react-data-table-component";
import Select from "react-select";
import { Toaster } from "react-hot-toast";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import { showSuccessToast, showErrorToast } from "../../utils/customToast";
import usePermission from "../../hooks/usePermission";

const Targets = () => {
  const { canCreate, canUpdate, canDelete } = usePermission("targets");
  const [targets, setTargets] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [selectedTarget, setSelectedTarget] = useState(null);
  const [newTarget, setNewTarget] = useState({
    employee_id: "",
    month: "",
    target_visits: "",
    notes: "",
    status: "Active",
  });
  const [report, setReport] = useState(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [weekly, setWeekly] = useState(null);
  const [viewRowData, setViewRowData] = useState(null);

  // Validation error states
  const [createErrors, setCreateErrors] = useState({});
  const [editErrors, setEditErrors] = useState({});

  // React-Select States
  const [reportEmp, setReportEmp] = useState(null);
  const [weeklyEmp, setWeeklyEmp] = useState(null);

  // Active Filter States
  const [filterEmp, setFilterEmp] = useState([]);
  const [filterStatus, setFilterStatus] = useState([]);
  const [dateFrom, setDateFrom] = useState(null);
  const [dateTo, setDateTo] = useState(null);

  // Temp Filter States (Visual)
  const [tempFilterEmp, setTempFilterEmp] = useState([]);
  const [tempFilterStatus, setTempFilterStatus] = useState([]);
  const [tempDateFrom, setTempDateFrom] = useState(null);
  const [tempDateTo, setTempDateTo] = useState(null);

  const employeeOptions = employees.map((e) => ({
    value: e.id,
    label: e.name || e.id,
  }));

  const statusOptions = [
    { value: "Active", label: "Active" },
    { value: "Inactive", label: "Inactive" },
  ];

  useEffect(() => {
    fetchTargets();
    fetchEmployees();
  }, []);

  const fetchTargets = async () => {
    try {
      const res = await axios.get("http://localhost:7000/api/targets/get", { withCredentials: true });
      setTargets(res.data);
    } catch (err) {
      console.error(err);
      showErrorToast("Failed to fetch targets");
    }
  };

  const fetchEmployees = async () => {
    try {
      const res = await axios.get("http://localhost:7000/api/employees/get", { withCredentials: true });
      setEmployees(res.data);
    } catch (err) {
      console.error(err);
      showErrorToast("Failed to fetch employees");
    }
  };

  // CREATE
  const handleNewChange = (e) => {
    const { name, value } = e.target;
    setNewTarget((p) => ({ ...p, [name]: value }));
    // Clear error for this field when user types
    if (value && value.toString().trim() !== "") {
      setCreateErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!canCreate) return;

    // Custom validation
    const errors = {};
    if (!newTarget.employee_id) errors.employee_id = "Employee is required";
    if (!newTarget.month) errors.month = "Month is required";
    if (!newTarget.target_visits) errors.target_visits = "Target Visits is required";
    if (!newTarget.status) errors.status = "Status is required";
    if (Object.keys(errors).length > 0) {
      setCreateErrors(errors);
      return;
    }

    try {
      await axios.post("http://localhost:7000/api/targets/create", newTarget, { withCredentials: true });
      showSuccessToast("Target created successfully!");
      fetchTargets();
      setNewTarget({ employee_id: "", month: "", target_visits: "", notes: "", status: "Active" });
      setCreateErrors({});
      const modal = window.bootstrap.Modal.getInstance(document.getElementById("add_modal"));
      if (modal) modal.hide();
    } catch (err) {
      console.error(err);
      showErrorToast(err.response?.data?.error || "Failed to create target");
    }
  };

  // UPDATE
  const handleEditChange = (e) => {
    const { name, value } = e.target;
    setSelectedTarget((p) => ({ ...p, [name]: value }));
    // Clear error for this field when user types
    if (value && value.toString().trim() !== "") {
      setEditErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  // before sending, build payload without id/target_code
  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!canUpdate) return;

    // Custom validation
    const errors = {};
    if (!selectedTarget.employee_id) errors.employee_id = "Employee is required";
    if (!selectedTarget.month) errors.month = "Month is required";
    if (!selectedTarget.target_visits) errors.target_visits = "Target Visits is required";
    if (!selectedTarget.status) errors.status = "Status is required";
    if (Object.keys(errors).length > 0) {
      setEditErrors(errors);
      return;
    }

    try {
      const payload = {
        employee_id: selectedTarget.employee_id,
        month: selectedTarget.month,
        target_visits: Number(selectedTarget.target_visits || 0),
        notes: selectedTarget.notes || "",
        status: selectedTarget.status || "Active",
      };
      await axios.put(`http://localhost:7000/api/targets/update/${selectedTarget.id}`, payload, { withCredentials: true });
      showSuccessToast("Target updated successfully!");
      fetchTargets();
      setEditErrors({});
      const modal = window.bootstrap.Modal.getInstance(document.getElementById("edit_modal"));
      if (modal) modal.hide();
    } catch (err) {
      console.error(err);
      showErrorToast(err.response?.data?.error || "Failed to update target");
    }
  };

  // DELETE
  const handleDelete = async () => {
    if (!selectedTarget) return;
    if (!canDelete) return;
    try {
      await axios.delete(`http://localhost:7000/api/targets/delete/${selectedTarget.id}`, { withCredentials: true });
      showSuccessToast("Target deleted successfully!");
      setTargets((prev) => prev.filter((t) => t.id !== selectedTarget.id));
      setSelectedTarget(null);
      const modal = window.bootstrap.Modal.getInstance(document.getElementById("delete_modal"));
      if (modal) modal.hide();
    } catch (err) {
      console.error(err);
      showErrorToast("Failed to delete target");
    }
  };

  // Monthly Report (single employee)
  const generateReport = async (employee_id, month) => {
    setReportLoading(true);
    setReport(null);
    try {
      const res = await axios.get("http://localhost:7000/api/targets/report/monthly", {
        params: { employee_id, month },
        withCredentials: true,
      });
      setReport(res.data);
    } catch (err) {
      console.error(err);
      showErrorToast("Failed to fetch report");
    } finally {
      setReportLoading(false);
    }
  };

  // Export to PDF
  const exportToPDF = () => {
    try {
      const doc = new jsPDF();
      doc.setFontSize(20);
      doc.text('Targets List', 14, 22);
      doc.setFontSize(10);
      doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 30);

      const tableColumns = ['S.No', 'Code', 'Employee', 'Month', 'Target Visits', 'Status'];

      const tableData = filtered.map((target, index) => {
        const emp = employees.find(e => e.id === target.employee_id);
        return [
          index + 1,
          target.target_code || '',
          emp?.name || target.employee_id || '',
          target.month || '',
          target.target_visits || 0,
          target.status || 'Inactive'
        ];
      });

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

      doc.save(`targets_${new Date().toISOString().split('T')[0]}.pdf`);
      showSuccessToast("PDF exported successfully!");

    } catch (error) {
      console.error('Error exporting PDF:', error);
      showErrorToast("Failed to export PDF!");
    }
  };

  // Export to Excel
  const exportToExcel = () => {
    try {
      const worksheet = XLSX.utils.json_to_sheet(filtered.map((target, index) => {
        const emp = employees.find(e => e.id === target.employee_id);
        return {
          "S.No": index + 1,
          "Target Code": target.target_code || '',
          "Employee ID": target.employee_id || '',
          "Employee Name": emp?.name || '',
          "Month": target.month || '',
          "Target Visits": target.target_visits || 0,
          "Status": target.status || 'Inactive',
          "Notes": target.notes || ''
        };
      }));

      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Targets");
      XLSX.writeFile(workbook, `targets_${new Date().toISOString().split('T')[0]}.xlsx`);
      showSuccessToast("Excel exported successfully!");
    } catch (error) {
      console.error('Error exporting Excel:', error);
      showErrorToast("Failed to export Excel!");
    }
  };

  const handleFilterSubmit = () => {
    setFilterEmp(tempFilterEmp);
    setFilterStatus(tempFilterStatus);
    setDateFrom(tempDateFrom);
    setDateTo(tempDateTo);

    const offcanvasEl = document.getElementById("filter_offcanvas");
    if (offcanvasEl) {
      const bsOffcanvas = window.bootstrap?.Offcanvas.getInstance(offcanvasEl);
      bsOffcanvas?.hide();
    }
  };

  const handleClearFilters = () => {
    setTempFilterEmp([]);
    setTempFilterStatus([]);
    setTempDateFrom(null);
    setTempDateTo(null);

    setFilterEmp([]);
    setFilterStatus([]);
    setDateFrom(null);
    setDateTo(null);
    setSearch("");
  };

  const filtered = targets.filter((t) => {
    const q = search.toLowerCase();
    const emp = employees.find(e => e.id === t.employee_id);
    const empName = (emp?.name || "").toLowerCase();

    // 1. Search Query
    const matchesSearch =
      t.target_code?.toLowerCase().includes(q) ||
      t.employee_id?.toLowerCase().includes(q) ||
      empName.includes(q) ||
      (t.month || "").toLowerCase().includes(q) ||
      String(t.target_visits || "").includes(q) ||
      (t.status || "").toLowerCase().includes(q) ||
      (t.notes || "").toLowerCase().includes(q);

    // 2. Employee Filter (Multi-Select)
    let matchesEmp = true;
    if (filterEmp && filterEmp.length > 0) {
      // filterEmp is array of {value, label}
      const selectedIds = filterEmp.map(opt => opt.value);
      matchesEmp = selectedIds.includes(t.employee_id);
    }

    // 3. Status Filter (Multi-Select)
    let matchesStatus = true;
    if (filterStatus && filterStatus.length > 0) {
      const selectedStatuses = filterStatus.map(opt => opt.value);
      matchesStatus = selectedStatuses.includes(t.status);
    }

    // 4. Date Range Filter
    let matchesDate = true;
    if (dateFrom || dateTo) {
      // t.month is "YYYY-MM"
      const targetDate = new Date(t.month + "-01");
      targetDate.setHours(0, 0, 0, 0);

      if (dateFrom) {
        const from = new Date(dateFrom);
        from.setHours(0, 0, 0, 0);
        if (targetDate < from) matchesDate = false;
      }
      if (matchesDate && dateTo) {
        const to = new Date(dateTo);
        to.setHours(23, 59, 59, 999);
        if (targetDate > to) matchesDate = false;
      }
    }

    return matchesSearch && matchesEmp && matchesStatus && matchesDate;
  });

  const columns = [
    { name: "S.No", selector: (r, i) => i + 1, width: "70px" },
    {
      name: "Code",
      cell: (r) => (
        <span className="badge bg-soft-info text-info" style={{ fontWeight: 600, pointerEvents: "none" }}>
          {r.target_code}
        </span>
      ),
      width: "120px",
      sortable: true,
    },
    {
      name: "Employee ID",
      cell: (r) => (
        <span className="badge bg-soft-primary text-primary" style={{ fontWeight: 600, pointerEvents: "none" }}>
          {r.employee_id}
        </span>
      ),
      width: "140px",
      sortable: true,
    },
    {
      name: "Employee Name",
      width: "200px",
      cell: (r) => {
        const emp = employees.find(e => e.id === r.employee_id);
        return (
          <div className="d-flex align-items-center gap-2">
            <img
              src={`http://localhost:7000//uploads/profile/${emp?.profile_pic}`}
              className="rounded-circle"
              alt="user"
              style={{ width: "35px", height: "35px", objectFit: "cover" }}
              onError={(e) => (e.currentTarget.src = "assets/img/profile.png")}
            />
            <span>{emp?.name || "—"}</span>
          </div>
        );
      },
      sortable: true,
    },
    { name: "Month", selector: (r) => r.month, sortable: true },
    {
      name: "Target Visits",
      width: "140px",
      cell: (r) => <span className="fw-bold text-dark">{r.target_visits}</span>,
      sortable: true
    },
    {
      name: "Status",
      cell: (r) => (
        <span className={`badge ${r.status === "Active" ? "badge-soft-success" : "badge-soft-danger"}`}>
          {r.status}
        </span>
      ),
      sortable: true,
    },
    {
      name: "Action",
      width: "160px",
      cell: (row) => (
        <div className="d-flex action-item">

          <button
            className="dropdown-item d-flex align-items-center me-2"
            data-bs-toggle={canUpdate ? "modal" : ""}
            data-bs-target="#edit_modal"
            onClick={() => canUpdate && setSelectedTarget(row)}
            title="Edit"
            disabled={!canUpdate}
            style={{ opacity: !canUpdate ? 0.5 : 1, cursor: !canUpdate ? "not-allowed" : "pointer" }}
          >
            <i className="isax isax-edit"></i>
          </button>
          <button
            className="dropdown-item d-flex align-items-center me-2"
            data-bs-toggle="modal"
            data-bs-target="#view_modal"
            onClick={() => {
              setViewRowData(row);
              // Load both reports for this row
              generateReport(row.employee_id, row.month);
              axios
                .get("http://localhost:7000/api/targets/report/weekly", {
                  params: { employee_id: row.employee_id, month: row.month },

                  withCredentials: true,
                })
                .then((res) => setWeekly(res.data))
                .catch(() => toast.error("Failed to load weekly report"));
            }}
            title="View"
          >
            <i className="isax isax-eye"></i>
          </button>
          <button
            className="dropdown-item d-flex align-items-center me-2"
            data-bs-toggle={canDelete ? "modal" : ""}
            data-bs-target="#delete_modal"
            onClick={() => canDelete && setSelectedTarget(row)}
            title="Delete"
            disabled={!canDelete}
            style={{ opacity: !canDelete ? 0.5 : 1, cursor: !canDelete ? "not-allowed" : "pointer" }}
          >
            <i className="isax isax-trash"></i>
          </button>
        </div>
      ),
      ignoreRowClick: true,
      allowOverflow: true,
      button: true,
    },
  ];

  const customStyles = {
    table: { style: { border: "1px solid #e5e7eb", borderRadius: "4px", backgroundColor: "#fff" } },
    headCells: { style: { backgroundColor: "#f9fafb", color: "#111827", fontWeight: "600", fontSize: "14px", borderBottom: "1px solid #e5e7eb", paddingTop: "4px", paddingBottom: "4px", lineHeight: "1.2" } },
    rows: { style: { borderBottom: "1px solid #f1f1f1", fontSize: "14px" } },
    cells: { style: { paddingTop: "12px", paddingBottom: "12px" } },
    pagination: { style: { borderTop: "1px solid #e5e7eb", backgroundColor: "#fff", padding: "10px" } },
  };

  return (
    <div className="page-wrapper">
      <Toaster position="top-right" />
      <div className="content content-two">

        <div className="card">
          <div className="card-header d-flex align-items-center justify-content-between">
            <h5 className="mb-0"><i className="isax isax-chart-1 me-2"></i>Forecast by SKU Agent</h5>
          </div>
          <div className="card-body">
            {/* Search and Action Buttons */}
            <div className="d-flex align-items-center justify-content-between flex-wrap gap-3 mb-2">
              <div className="d-flex align-items-center gap-2 flex-wrap">
                <div className="position-relative">
                  <input
                    type="text"
                    className="form-control ps-5"
                    placeholder="Search targets..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                  <i className="isax isax-search-normal position-absolute top-50 start-0 translate-middle-y ms-3 text-muted"></i>
                </div>
                <button
                  className="btn btn-outline-white fw-normal d-flex align-items-center"
                  data-bs-toggle="offcanvas"
                  data-bs-target="#filter_offcanvas"
                >
                  <i className="isax isax-filter me-1"></i> Filter
                </button>
              </div>
              <div className="d-flex align-items-center gap-2">
                <button className="btn btn-outline-danger d-flex align-items-center" onClick={exportToPDF}>
                  <i className="isax isax-document me-2"></i> Export PDF
                </button>
                <button className="btn btn-outline-success d-flex align-items-center" onClick={exportToExcel}>
                  <i className="isax isax-document-text me-2"></i> Export Excel
                </button>
                <button
                  className="btn btn-primary d-flex align-items-center"
                  data-bs-toggle={canCreate ? "modal" : ""}
                  data-bs-target="#add_modal"
                  disabled={!canCreate}
                  style={{ opacity: !canCreate ? 0.6 : 1, cursor: !canCreate ? "not-allowed" : "pointer" }}
                > <i className="isax isax-add-circle5 me-1" />Create Target
                </button>
              </div>
            </div>

            <DataTable
              columns={columns}
              data={filtered}
              pagination
              highlightOnHover
              persistTableHead
              customStyles={customStyles}
            />
          </div>
        </div>

        {/* Add Modal */}
        <div className="modal fade" id="add_modal" tabIndex="-1" aria-hidden="true"
          ref={(el) => {
            if (el && !el._listenerAttached) {
              el.addEventListener("hidden.bs.modal", () => {
                setNewTarget({ employee_id: "", month: "", target_visits: "", notes: "", status: "Active" });
                setCreateErrors({});
              });
              el._listenerAttached = true;
            }
          }}
        >
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <form className="modal-content" onSubmit={handleCreate} noValidate>
              <div className="modal-header border-bottom">
                <h5 className="modal-title fw-semibold">Create Target</h5>
                <button className="btn-close" data-bs-dismiss="modal" />
              </div>
              <div className="modal-body p-4">
                <div className="row">
                  <div className="col-md-6 mb-3">
                    <label className="form-label fw-semibold">
                      Employee <span className="text-danger">*</span>
                    </label>
                    <Select
                      options={employeeOptions}
                      value={employeeOptions.find((opt) => opt.value === newTarget.employee_id) || null}
                      onChange={(opt) => {
                        setNewTarget((p) => ({ ...p, employee_id: opt?.value || "" }));
                        if (opt?.value) setCreateErrors((prev) => ({ ...prev, employee_id: "" }));
                      }}
                      placeholder="Select Employee"
                      isSearchable
                      classNamePrefix="react-select"
                      styles={{
                        control: (base) => ({
                          ...base,
                          borderColor: "#e5e7eb",
                          boxShadow: "none",
                          "&:hover": { borderColor: "var(--bs-primary)" },
                        }),
                      }}
                    />
                    {createErrors.employee_id && <small className="text-danger">{createErrors.employee_id}</small>}
                  </div>
                  <div className="col-md-6 mb-3">
                    <label className="form-label fw-semibold">
                      Month <span className="text-danger">*</span>
                    </label>
                    <input
                      type="month"
                      name="month"
                      className="form-control"
                      value={newTarget.month}
                      onChange={(e) => {
                        handleNewChange({ target: { name: "month", value: e.target.value } });
                      }}
                    />
                    {createErrors.month && <small className="text-danger">{createErrors.month}</small>}
                  </div>
                </div>

                <div className="row">
                  <div className="col-md-6 mb-3">
                    <label className="form-label fw-semibold">
                      Target Visits <span className="text-danger">*</span>
                    </label>
                    <input
                      type="number"
                      name="target_visits"
                      className="form-control"
                      placeholder="Enter target visits"
                      value={newTarget.target_visits}
                      onChange={handleNewChange}
                      min="1"
                    />
                    {createErrors.target_visits && <small className="text-danger">{createErrors.target_visits}</small>}
                  </div>
                  <div className="col-md-6 mb-3">
                    <label className="form-label fw-semibold">
                      Status <span className="text-danger">*</span>
                    </label>
                    <Select
                      options={statusOptions}
                      value={statusOptions.find((opt) => opt.value === newTarget.status) || statusOptions[0]}
                      onChange={(opt) => {
                        setNewTarget((p) => ({ ...p, status: opt?.value || "Active" }));
                        if (opt?.value) setCreateErrors((prev) => ({ ...prev, status: "" }));
                      }}
                      placeholder="Select Status"
                      isSearchable={false}
                      classNamePrefix="react-select"
                      styles={{
                        control: (base) => ({
                          ...base,
                          borderColor: "#e5e7eb",
                          boxShadow: "none",
                          "&:hover": { borderColor: "var(--bs-primary)" },
                        }),
                      }}
                    />
                    {createErrors.status && <small className="text-danger">{createErrors.status}</small>}
                  </div>
                </div>

                <div className="row">
                  <div className="col-md-12 mb-3">
                    <label className="form-label fw-semibold">Notes</label>
                    <textarea
                      name="notes"
                      className="form-control"
                      value={newTarget.notes}
                      onChange={handleNewChange}
                      rows="3"
                      placeholder="Enter any additional notes (optional)"
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer bg-light border-top">
                <button className="btn btn-outline-white" type="button" data-bs-dismiss="modal">
                  Cancel
                </button>
                <button className="btn btn-primary" type="submit">
                  Create Target
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Edit Modal */}
        <div className="modal fade" id="edit_modal" tabIndex="-1" aria-hidden="true"
          ref={(el) => {
            if (el && !el._listenerAttached) {
              el.addEventListener("hidden.bs.modal", () => {
                setEditErrors({});
              });
              el._listenerAttached = true;
            }
          }}
        >
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <form className="modal-content" onSubmit={handleUpdate} noValidate>
              <div className="modal-header border-bottom">
                <h5 className="modal-title fw-semibold">Edit Target</h5>
                <button className="btn-close" data-bs-dismiss="modal" />
              </div>
              <div className="modal-body p-4">
                {selectedTarget && (
                  <>
                    <div className="row">
                      <div className="col-md-6 mb-3">
                        <label className="form-label fw-semibold">
                          Employee <span className="text-danger">*</span>
                        </label>
                        <Select
                          options={employeeOptions}
                          value={employeeOptions.find((opt) => opt.value === selectedTarget.employee_id) || null}
                          onChange={(opt) => {
                            setSelectedTarget((p) => ({ ...p, employee_id: opt?.value || "" }));
                            if (opt?.value) setEditErrors((prev) => ({ ...prev, employee_id: "" }));
                          }}
                          placeholder="Select Employee"
                          isSearchable
                          classNamePrefix="react-select"
                          styles={{
                            control: (base) => ({
                              ...base,
                              borderColor: "#e5e7eb",
                              boxShadow: "none",
                              "&:hover": { borderColor: "var(--bs-primary)" },
                            }),
                          }}
                        />
                        {editErrors.employee_id && <small className="text-danger">{editErrors.employee_id}</small>}
                      </div>
                      <div className="col-md-6 mb-3">
                        <label className="form-label fw-semibold">
                          Month <span className="text-danger">*</span>
                        </label>
                        <input
                          type="month"
                          name="month"
                          className="form-control"
                          value={selectedTarget.month}
                          onChange={(e) => handleEditChange({ target: { name: "month", value: e.target.value } })}
                        />
                        {editErrors.month && <small className="text-danger">{editErrors.month}</small>}
                      </div>
                    </div>

                    <div className="row">
                      <div className="col-md-6 mb-3">
                        <label className="form-label fw-semibold">
                          Target Visits <span className="text-danger">*</span>
                        </label>
                        <input
                          type="number"
                          name="target_visits"
                          className="form-control"
                          placeholder="Enter target visits"
                          value={selectedTarget.target_visits}
                          onChange={handleEditChange}
                          min="1"
                        />
                        {editErrors.target_visits && <small className="text-danger">{editErrors.target_visits}</small>}
                      </div>
                      <div className="col-md-6 mb-3">
                        <label className="form-label fw-semibold">
                          Status <span className="text-danger">*</span>
                        </label>
                        <Select
                          options={statusOptions}
                          value={statusOptions.find((opt) => opt.value === selectedTarget.status) || statusOptions[0]}
                          onChange={(opt) => {
                            setSelectedTarget((p) => ({ ...p, status: opt?.value || "Active" }));
                            if (opt?.value) setEditErrors((prev) => ({ ...prev, status: "" }));
                          }}
                          placeholder="Select Status"
                          isSearchable={false}
                          classNamePrefix="react-select"
                          styles={{
                            control: (base) => ({
                              ...base,
                              borderColor: "#e5e7eb",
                              boxShadow: "none",
                              "&:hover": { borderColor: "var(--bs-primary)" },
                            }),
                          }}
                        />
                        {editErrors.status && <small className="text-danger">{editErrors.status}</small>}
                      </div>
                    </div>

                    <div className="row">
                      <div className="col-md-12 mb-3">
                        <label className="form-label fw-semibold">Notes</label>
                        <textarea
                          name="notes"
                          className="form-control"
                          value={selectedTarget.notes || ""}
                          onChange={handleEditChange}
                          rows="3"
                          placeholder="Enter any additional notes (optional)"
                        />
                      </div>
                    </div>
                  </>
                )}
              </div>
              <div className="modal-footer bg-light border-top">
                <button className="btn btn-outline-white" type="button" data-bs-dismiss="modal">
                  Cancel
                </button>
                <button className="btn btn-primary" type="submit">
                  Edit Target
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Delete Modal */}
        <div className="modal fade" id="delete_modal" tabIndex="-1">
          <div className="modal-dialog modal-dialog-centered modal-sm">
            <div className="modal-content">
              <div className="modal-body text-center">
                <div className="mb-3">
                  <img src="assets/img/icons/delete.svg" alt="delete" />
                </div>
                <h6 className="mb-1">Delete Target</h6>
                <p>
                  Are you sure you want to delete?
                </p>
                <div className="d-flex justify-content-center">
                  <button
                    type="button"
                    className="btn btn-outline-white me-3"
                    data-bs-dismiss="modal"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary"
                    data-bs-dismiss="modal"
                    onClick={handleDelete}
                  >
                    Yes, Delete
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* View Modal */}
        <div className="modal fade" id="view_modal" tabIndex="-1" aria-hidden="true">
          <div className="modal-dialog modal-dialog-centered modal-xl">
            <div className="modal-content">
              <div className="modal-header">
                <h5>Target Reports - {viewRowData?.target_code}</h5>
                <button className="btn-close" data-bs-dismiss="modal" />
              </div>
              <div className="modal-body">
                <div className="row">
                  <div className="col-md-6">
                    {/* Monthly Report Card */}
                    <div className="card shadow-sm mb-0">
                      <div className="card-header bg-cust-vaata text-white fw-semibold">
                        Monthly Report
                      </div>
                      <div className="card-body">
                        <div className="row g-2 align-items-end">
                          <div className="col-md-5">
                            <label className="form-label">
                              Employee<span className="text-danger ">*</span>
                            </label>
                            <Select
                              options={employeeOptions}
                              value={reportEmp}
                              onChange={setReportEmp}
                              placeholder="Select Employee"
                              isSearchable
                            />
                          </div>
                          <div className="col-md-5">
                            <label className="form-label">
                              Month<span className="text-danger ">*</span>
                            </label>
                            <input id="report_month_modal" type="month" className="form-control" defaultValue={viewRowData?.month} />
                          </div>
                          <div className="col-md-2">
                            <button
                              className="btn btn-outline-primary "
                              onClick={() => {
                                const emp = reportEmp?.value;
                                const month = document.getElementById("report_month_modal").value;
                                if (!month) return showErrorToast("Select month");
                                generateReport(emp || undefined, month);
                              }}
                            >
                              Generate
                            </button>
                          </div>
                        </div>

                        <div className="">
                          {reportLoading && <div className="text-center py-4"><div className="spinner-border spinner-border-sm text-primary me-2"></div>Loading...</div>}
                          {report && (
                            <div className="row mt-3">
                              <div className="col-md-6">
                                <div className="card mb-2 p-2">
                                  <div>Target Visits</div>
                                  <div className="h4">{report.target}</div>
                                </div>
                              </div>
                              <div className="col-md-6">
                                <div className="card mb-2 p-2">
                                  <div>Completed Visits</div>
                                  <div className="h4">{report.completed}</div>
                                </div>
                              </div>
                              <div className="col-md-6">
                                <div className="card mb-2 p-2">
                                  <div>Remaining Visits</div>
                                  <div className="h4">{report.remaining}</div>
                                </div>
                              </div>
                              <div className="col-md-6">
                                <div className="card mb-2 p-2">
                                  <div>Achievement %</div>
                                  <div className="h4">{report.achievement_percent}%</div>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="col-md-6">
                    {/* Weekly Report Card */}
                    <div className="card shadow-sm mb-0">
                      <div className="card-header bg-cust-vaata text-white fw-semibold">
                        Weekly Report
                      </div>
                      <div className="card-body">
                        <div className="row g-2 align-items-end">
                          <div className="col-md-5">
                            <label className="form-label">
                              Employee<span className="text-danger ">*</span>
                            </label>
                            <Select
                              options={employeeOptions}
                              value={weeklyEmp}
                              onChange={setWeeklyEmp}
                              placeholder="Select Employee"
                              isSearchable
                            />
                          </div>
                          <div className="col-md-5">
                            <label className="form-label">
                              Month<span className="text-danger ">*</span>
                            </label>
                            <input id="weekly_month_modal" type="month" className="form-control" defaultValue={viewRowData?.month} />
                          </div>
                          <div className="col-md-2">
                            <button
                              className="btn btn-outline-primary"
                              onClick={async () => {
                                const emp = weeklyEmp?.value;
                                const month = document.getElementById("weekly_month_modal").value;
                                if (!month) return showErrorToast("Select month");

                                try {
                                  const res = await axios.get("http://localhost:7000/api/targets/report/weekly", {
                                    params: { employee_id: emp || undefined, month },
                                    withCredentials: true,
                                  });
                                  setWeekly(res.data);
                                } catch (err) {
                                  showErrorToast("Failed to load weekly report");
                                }
                              }}
                            >
                              Generate
                            </button>
                          </div>
                        </div>

                        {weekly && (
                          <div className="row mt-3 g-3">
                            {[
                              { label: "Week 1", data: weekly.week1 },
                              { label: "Week 2", data: weekly.week2 },
                              { label: "Week 3", data: weekly.week3 },
                              { label: "Week 4", data: weekly.week4 },
                            ].map((week, index) => {
                              const achieved = week.data?.achieved ?? 0;
                              const target = week.data?.target ?? 0;
                              const percent = target > 0 ? Math.round((achieved / target) * 100) : 0;
                              const isCompleted = achieved >= target && target > 0;

                              return (
                                <div className="col-md-6 mt-0" key={index}>
                                  <div className="card mb-2 p-2">
                                    <div>{week.label}</div>
                                    <div className="h4">
                                      {achieved} / {target}
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-outline-secondary" data-bs-dismiss="modal">
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>



        {/* Filter Offcanvas */}
        <div
          className="offcanvas offcanvas-offset offcanvas-end"
          tabIndex="-1"
          id="filter_offcanvas"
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
            <div>
              {/* Employee Filter */}
              <div className="mb-3">
                <label className="form-label">Employee</label>
                <Select
                  options={employeeOptions}
                  value={tempFilterEmp}
                  onChange={setTempFilterEmp}
                  placeholder="Select Employees"
                  isMulti
                  isSearchable
                  classNamePrefix="react-select"
                  styles={{
                    control: (base) => ({
                      ...base,
                      borderColor: "#e5e7eb",
                      boxShadow: "none",
                      "&:hover": { borderColor: "var(--bs-primary)" },
                    }),
                    menu: (base) => ({ ...base, zIndex: 9999 }),
                  }}
                  isClearable
                />
              </div>

              {/* Status Filter */}
              <div className="mb-3">
                <label className="form-label">Status</label>
                <Select
                  options={statusOptions}
                  value={tempFilterStatus}
                  onChange={setTempFilterStatus}
                  placeholder="Select Status"
                  isMulti
                  isSearchable={false}
                  classNamePrefix="react-select"
                  styles={{
                    control: (base) => ({
                      ...base,
                      borderColor: "#e5e7eb",
                      boxShadow: "none",
                      "&:hover": { borderColor: "var(--bs-primary)" },
                    }),
                    menu: (base) => ({ ...base, zIndex: 9999 }),
                  }}
                  isClearable
                />
              </div>

              {/* Month Filter */}
              <div className="mb-4">
                <label className="form-label" style={{ fontWeight: 500 }}>Filter by Date</label>
                <div className="row g-2">
                  <div className="col-6">
                    <label className="form-label small text-muted mb-1">From Month</label>
                    <div className="position-relative">
                      <DatePicker
                        selected={tempDateFrom}
                        onChange={(date) => setTempDateFrom(date)}
                        selectsStart
                        startDate={tempDateFrom}
                        endDate={tempDateTo}
                        dateFormat="MM/yyyy"
                        showMonthYearPicker
                        placeholderText="Select"
                        className="form-control"
                      />
                    </div>
                  </div>
                  <div className="col-6">
                    <label className="form-label small text-muted mb-1">To Month</label>
                    <div className="position-relative">
                      <DatePicker
                        selected={tempDateTo}
                        onChange={(date) => setTempDateTo(date)}
                        selectsEnd
                        startDate={tempDateFrom}
                        endDate={tempDateTo}
                        minDate={tempDateFrom}
                        dateFormat="MM/yyyy"
                        showMonthYearPicker
                        placeholderText="Select"
                        className="form-control"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="offcanvas-footer">
                <div className="row g-2">
                  <div className="col-6">
                    <button
                      type="button"
                      className="btn btn-outline-white w-100"
                      onClick={handleClearFilters}
                    >
                      Reset
                    </button>
                  </div>
                  <div className="col-6">
                    <button
                      type="button"
                      className="btn btn-primary w-100"
                      onClick={handleFilterSubmit}
                    >
                      Apply Filter
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>


    </div>
  );
};

export default Targets;
