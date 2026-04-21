import React, { useEffect, useState } from "react";
import axios from "axios";
import DataTable from "react-data-table-component";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import { showSuccessToast, showErrorToast } from "../../../utils/customToast";
import Select from "react-select";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import toast, { Toaster } from "react-hot-toast";

const RejectedLeaves = () => {
  const [tableData, setTableData] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [employeeData, setEmployeeData] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filter States (Active) - matching ManageUsers.jsx pattern
  const [filterDateRange, setFilterDateRange] = useState([null, null]);
  const [startDate, endDate] = filterDateRange;
  const [filterEmployeeIds, setFilterEmployeeIds] = useState([]);
  const [filterLeaveTypes, setFilterLeaveTypes] = useState([]);
  const [isFilterActive, setIsFilterActive] = useState(false);

  // Modal States
  const [showModal, setShowModal] = useState(false);
  const [selectedLeave, setSelectedLeave] = useState(null);

  // Offcanvas Temp States
  const [tempDateRange, setTempDateRange] = useState([null, null]);
  const [tempStartDate, tempEndDate] = tempDateRange;
  const [tempEmployeeIds, setTempEmployeeIds] = useState([]);
  const [tempLeaveTypes, setTempLeaveTypes] = useState([]);

  // Available leave types
  const leaveTypes = [
    { value: "Sick Leave", label: "Sick Leave" },
    { value: "Casual Leave", label: "Casual Leave" },
    { value: "Earned Leave", label: "Earned Leave" },
    { value: "Maternity Leave", label: "Maternity Leave" },
    { value: "Paternity Leave", label: "Paternity Leave" },
    { value: "Compensatory Leave", label: "Compensatory Leave" }
  ];

  useEffect(() => {
    getLeaves();
    getAllEmployees();
  }, []);

  const getLeaves = async () => {
    try {
      setLoading(true);
      const res = await axios.get("http://localhost:7000/api/leaves/status/Rejected", { withCredentials: true });
      setTableData(res.data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const getAllEmployees = async () => {
    try {
      const response = await axios.get("http://localhost:7000/api/employees/details/allemployees", {
        withCredentials: true,
      });
      const employees = response.data;

      setEmployeeData(employees);
    } catch (error) {
      console.error("Error fetching employees:", error);
    }
  };

  const handleViewClick = (row) => {
    setSelectedLeave(row);
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setSelectedLeave(null);
  };


  const columns = [
    { name: "S.No", selector: (row, index) => index + 1, width: "80px" },
    {
      name: "Employee ID",
      cell: (row) => (
        <span className="badge bg-soft-primary text-primary" style={{ fontWeight: 600, pointerEvents: "none" }}>
          {row.employee_id}
        </span>
      ),
      width: "140px",
      sortable: true,
    },
    {
      name: "Employee Name",
      cell: (row) => (
        <div className="d-flex align-items-center gap-2">
          <img
            src={`http://localhost:7000//uploads/profile/${row.profile_pic}`}
            className="avatar-sm-cust rounded-circle flex-shrink-0"
            alt="user"
            style={{ width: "40px", height: "40px", objectFit: "cover" }}
            onError={(e) => (e.currentTarget.src = "/assets/img/profile.png")}
          />
          <span>{row.employee_name}</span>
        </div>
      ),
      width: "200px",
      sortable: true,
    },
    {
      name: "Type",
      cell: (row) => {
        const isHalfDay = row.half_day && row.half_day !== "None";
        const displayType = isHalfDay ? `Half Day (${row.half_day})` : row.type;
        return (
          <span className={`badge ${row.type === "Sick" ? "bg-soft-danger text-danger" :
            row.type === "Sick Leave" ? "bg-soft-danger text-danger" :
              row.type === "Casual" ? "bg-soft-warning text-warning" :
                row.type === "Casual Leave" ? "bg-soft-warning text-warning" :
                  row.type === "Earned Leave" ? "bg-soft-success text-success" :
                    "bg-soft-info text-info"
            }`} style={{ fontWeight: 600 }}>
            {displayType}
          </span>
        );
      },
      width: "130px",
      sortable: true,
    },
    { name: "Start Date", selector: (row) => row.startDate, width: "120px", sortable: true },
    { name: "End Date", selector: (row) => row.endDate, width: "120px", sortable: true },
    {
      name: "Status",
      cell: (row) => <span className="badge text-capitalize badge badge-soft-danger">{row.status}</span>,
      width: "100px",
      sortable: true,
    },
    {
      name: "Action",
      cell: (row) => (
        <div className="d-flex action-item">
          <button
            className="dropdown-item d-flex align-items-center"
            onClick={() => handleViewClick(row)}
            title="View Details"
          >
            <i className="isax isax-eye" />
          </button>
        </div>
      ),
      width: "100px",
      center: true,
    },
  ];


  // Enhanced filtering with multiple criteria - matching ManageUsers.jsx pattern
  const filteredData = tableData.filter((item) => {
    // 1. Search Term
    const matchesSearch = Object.values(item).some(
      (value) => value && typeof value === "string" && value.toLowerCase().includes(searchTerm.toLowerCase())
    );
    if (!matchesSearch) return false;

    // 2. Filter Active Checks
    if (isFilterActive) {
      // Filter by Employee ID
      if (filterEmployeeIds.length > 0 && !filterEmployeeIds.includes(item.employee_id)) {
        return false;
      }
      // Filter by Leave Type
      if (filterLeaveTypes.length > 0 && !filterLeaveTypes.includes(item.type)) {
        return false;
      }
      // Filter by Date Range (Start Date)
      if (startDate && endDate) {
        const leaveStartDate = new Date(item.startDate);
        const sDate = new Date(startDate);
        const eDate = new Date(endDate);
        sDate.setHours(0, 0, 0, 0);
        eDate.setHours(23, 59, 59, 999);

        if (leaveStartDate < sDate || leaveStartDate > eDate) return false;
      }
    }
    return true;
  });

  const customStyles = {
    table: { style: { border: "1px solid #e5e7eb", borderRadius: "4px", backgroundColor: "#fff" } },
    headCells: { style: { backgroundColor: "#f9fafb", color: "#111827", fontWeight: "600", fontSize: "14px", borderBottom: "1px solid #e5e7eb", paddingTop: "4px", paddingBottom: "4px", lineHeight: "1.2" } },
    rows: { style: { borderBottom: "1px solid #f1f1f1", fontSize: "14px" } },
    cells: { style: { paddingTop: "12px", paddingBottom: "12px" } },
    pagination: { style: { borderTop: "1px solid #e5e7eb", backgroundColor: "#fff", padding: "10px" } },
  };

  // Export functions
  const buildExportHeaders = () => {
    return columns.map(col => col.name);
  };

  const buildExportRows = () => {
    const data = filteredData;
    return data.map((row, idx) => {
      return columns.map(col => {
        if (col.selector) {
          const value = col.selector(row, idx);
          if (typeof value === "string" || typeof value === "number") return value;
          return ""; // For complex selectors like images or badges
        }
        return "";
      });
    });
  };

  const handleExportPDF = () => {
    try {
      const doc = new jsPDF();
      doc.setFontSize(20);
      doc.text("Rejected Leaves List", 14, 22);
      doc.setFontSize(10);
      doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 30);

      const headers = buildExportHeaders();
      const rows = buildExportRows();

      autoTable(doc, {
        head: [headers],
        body: rows,
        startY: 40,
        styles: {
          fontSize: 8,
          cellPadding: 3,
        },
        headStyles: {
          fillColor: [79, 172, 254],
          textColor: 255,
          fontStyle: "bold",
        },
        alternateRowStyles: {
          fillColor: [245, 245, 245],
        },
      });

      doc.save(`rejected_leaves_${new Date().toISOString().split("T")[0]}.pdf`);
      showSuccessToast("PDF exported successfully!");
    } catch (e) {
      console.error(e);
      showErrorToast("Failed to export PDF!");
    }
  };

  const handleExportExcel = () => {
    try {
      const headers = buildExportHeaders();
      const rows = buildExportRows();
      const worksheetData = [headers, ...rows];
      const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Rejected Leaves");
      XLSX.writeFile(workbook, `rejected_leaves.xlsx`);
      showSuccessToast("Excel exported successfully!");
    } catch (e) {
      console.error(e);
      showErrorToast("Failed to export Excel!");
    }
  };

  // Filter handlers - matching ManageUsers.jsx pattern
  const handleFilterSubmit = (e) => {
    e.preventDefault();
    setFilterDateRange(tempDateRange);
    setFilterEmployeeIds(tempEmployeeIds);
    setFilterLeaveTypes(tempLeaveTypes);
    setIsFilterActive(true);

    // Close offcanvas
    const offcanvasEl = document.getElementById("customcanvas");
    if (offcanvasEl) {
      const bsOffcanvas = window.bootstrap?.Offcanvas?.getInstance(offcanvasEl) || new window.bootstrap.Offcanvas(offcanvasEl);
      bsOffcanvas?.hide();
    }
  };

  const handleFilterReset = () => {
    setTempDateRange([null, null]);
    setTempEmployeeIds([]);
    setTempLeaveTypes([]);

    setFilterDateRange([null, null]);
    setFilterEmployeeIds([]);
    setFilterLeaveTypes([]);
    setIsFilterActive(false);
  };

  return (
    <>
      <Toaster position="top-right" reverseOrder={false} />
      <div className="page-wrapper">
        <div className="content content-two">
          <div className="card">
            <div className="card-header d-flex align-items-center justify-content-between">
              <h5 className="mb-0"><i className="isax isax-close-circle me-2"></i>Rejected Leaves</h5>
            </div>
            <div className="card-body">
              <div className="mb-3">
                <div className="d-flex align-items-center justify-content-between flex-wrap gap-3">
                  <div className="d-flex align-items-center flex-wrap gap-2">
                    <div className="position-relative">
                      <input
                        type="text"
                        id="customSearchInput"
                        className="form-control ps-5"
                        placeholder="Search users..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                      />
                      <i className="isax isax-search-normal position-absolute top-50 start-0 translate-middle-y ms-3 text-muted"></i>
                    </div>

                    <a
                      className="btn btn-outline-white fw-normal d-inline-flex align-items-center"
                      href="#"
                      data-bs-toggle="offcanvas"
                      data-bs-target="#customcanvas"
                    >
                      <i className="isax isax-filter me-1"></i>
                      Filter
                    </a>
                  </div>

                  <div className="d-flex gap-2">
                    <button
                      className="btn btn-outline-danger d-flex align-items-center"
                      onClick={handleExportPDF}
                      title="Export to PDF"
                    >
                      <i className="isax isax-document me-2"></i> Export PDF
                    </button>
                    <button
                      className="btn btn-outline-success d-flex align-items-center"
                      onClick={handleExportExcel}
                      title="Export to Excel"
                    >
                      <i className="isax isax-document-text me-2"></i> Export Excel
                    </button>
                  </div>
                </div>
              </div>
              <DataTable
                columns={columns}
                data={filteredData}
                progressPending={loading}
                progressComponent={
                  <div className="text-center py-4">
                    <div className="spinner-border text-primary" role="status">
                      <span className="visually-hidden">Loading...</span>
                    </div>
                    <p className="mt-2 text-muted">Fetching Rejected Leaves...</p>
                  </div>
                }
                pagination
                highlightOnHover
                responsive
                noDataComponent={<div className="text-center py-4"><p className="text-muted">No results found</p></div>}
                customStyles={customStyles}
              />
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
              {/* Employee Select */}
              <div className="mb-3">
                <label className="form-label">Select Employees</label>
                <Select
                  isMulti
                  options={employeeData.map((u) => ({
                    value: u.employee_id,
                    label: u.name,
                    profile_pic: u.profile_pic,
                  }))}
                  value={
                    tempEmployeeIds && tempEmployeeIds.length > 0
                      ? employeeData
                        .filter((u) => tempEmployeeIds.includes(u.employee_id))
                        .map((u) => ({
                          value: u.employee_id,
                          label: u.name,
                          profile_pic: u.profile_pic,
                        }))
                      : []
                  }
                  onChange={(selected) => {
                    setTempEmployeeIds(selected ? selected.map((s) => s.value) : []);
                  }}
                  formatOptionLabel={(option) => (
                    <div className="d-flex align-items-center">
                      <img
                        src={`http://localhost:7000//uploads/profile/${option.profile_pic}`}
                        alt=""
                        className="rounded-circle me-2"
                        style={{ width: "24px", height: "24px", objectFit: "cover" }}
                        onError={(e) => (e.currentTarget.src = "/assets/img/profile.png")}
                      />
                      <span>{option.label}</span>
                    </div>
                  )}
                  placeholder="Search & Select Employees..."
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
                <div className="form-text text-muted">
                  Leave empty to show all.
                </div>
              </div>

              {/* Leave Type Select */}
              <div className="mb-3">
                <label className="form-label">Select Leave Type</label>
                <Select
                  isMulti
                  options={leaveTypes}
                  value={
                    tempLeaveTypes && tempLeaveTypes.length > 0
                      ? leaveTypes.filter((t) => tempLeaveTypes.includes(t.value))
                      : []
                  }
                  onChange={(selected) => {
                    setTempLeaveTypes(selected ? selected.map((s) => s.value) : []);
                  }}
                  placeholder="Select Leave Type..."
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

              {/* Date Range */}
              <div className="mb-4">
                <label className="form-label" style={{ fontWeight: 500 }}>Filter by Date (Leave Start Date)</label>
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

        {/* View Modal */}
        {showModal && selectedLeave && (
          <div className="modal fade show" style={{ display: "block", backgroundColor: "rgba(0,0,0,0.5)" }} tabIndex="-1" role="dialog">
            <div className="modal-dialog modal-dialog-centered modal-lg" role="document">
              <div className="modal-content">
                <div className="modal-header">
                  <h5 className="modal-title">Leave Details</h5>
                  <button type="button" className="btn-close" onClick={handleCloseModal} aria-label="Close"></button>
                </div>
                <div className="modal-body">
                  {/* Employee Name and Status */}
                  <div className="d-flex justify-content-between align-items-center mb-2 pb-2 border-bottom">
                    <div className="d-flex align-items-center gap-3">
                      <img
                        src={`http://localhost:7000//uploads/profile/${selectedLeave.profile_pic}`}
                        className="rounded-circle"
                        alt="user"
                        style={{ width: "50px", height: "50px", objectFit: "cover" }}
                        onError={(e) => (e.currentTarget.src = "/assets/img/profile.png")}
                      />
                      <div>
                        <small className="text-muted d-block mb-1">Employee Name</small>
                        <h4 className="mb-0 text-primary fw-bold">{selectedLeave.employee_name}</h4>
                      </div>
                    </div>
                    <span
                      className={`badge ${selectedLeave.status === "Approved"
                        ? "bg-success"
                        : "bg-danger"
                        }`}
                      style={{ padding: "10px 20px", fontSize: "15px" }}
                    >
                      {selectedLeave.status}
                    </span>
                  </div>

                  {/* Side by Side Tables */}
                  <div className="row mt-3">
                    {/* Personal Information */}
                    <div className="col-md-6">
                      <h6 className="mb-3 fw-bold text-primary">Personal Information</h6>
                      <div className="table-responsive">
                        <table className="table table-bordered table-sm">
                          <tbody>
                            <tr>
                              <td className="bg-light fw-semibold" style={{ width: '45%' }}>Employee ID</td>
                              <td>{selectedLeave.employee_id}</td>
                            </tr>
                            <tr>
                              <td className="bg-light fw-semibold">Rejected By</td>
                              <td>{selectedLeave.rejecter_name || '—'}</td>
                            </tr>
                            <tr>
                              <td className="bg-light fw-semibold">Leave Type</td>
                              <td>
                                <strong className="text-primary">
                                  {selectedLeave.half_day && selectedLeave.half_day !== "None"
                                    ? `Half Day (${selectedLeave.half_day})`
                                    : selectedLeave.type}
                                </strong>
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Leave Details */}
                    <div className="col-md-6">
                      <h6 className="mb-3 fw-bold text-info">Leave Details</h6>
                      <div className="table-responsive">
                        <table className="table table-bordered table-sm">
                          <tbody>
                            <tr>
                              <td className="bg-light fw-semibold" style={{ width: '45%' }}>Duration</td>
                              <td>
                                {selectedLeave.startDate} <span className="text-muted mx-1">to</span> {selectedLeave.endDate}
                              </td>
                            </tr>
                            <tr>
                              <td className="bg-light fw-semibold">Reason</td>
                              <td style={{ whiteSpace: "pre-wrap" }}>{selectedLeave.reason || '—'}</td>
                            </tr>
                            <tr>
                              <td className="bg-light fw-semibold">Rejection Remarks</td>
                              <td className="text-danger">{selectedLeave.remarks || '—'}</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-outline-secondary" onClick={handleCloseModal}>Close</button>
                </div>
              </div>
            </div>
          </div>
        )}


        <div className="footer d-sm-flex align-items-center justify-content-between bg-white py-2 px-4 border-top">
          <p className="text-dark mb-0">
            © {new Date().getFullYear()} <a href="javascript:void(0);" className="link-primary">Vaata</a>, All Rights Reserved
          </p>
          <p className="text-dark">Developed by geek theory</p>
        </div>
      </div>
    </>
  );
};

export default RejectedLeaves;
