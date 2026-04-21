import React, { useEffect, useState } from "react";
import useDataTable from "../../../components/UseData";
import axios from "axios";
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { showSuccessToast, showErrorToast } from "../../../utils/customToast";
import Select from "react-select";
import DataTable from "react-data-table-component";
import { useNavigate } from "react-router-dom";
import { Link } from "react-router-dom";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import usePermission from "../../../hooks/usePermission";

import ApprovedLeaves from "./ApprovedLeaves";
import RejectedLeaves from "./RejectedLeaves";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { io } from "socket.io-client";

const LeaveRequest = () => {
  // Permission control for attendance module
  const { canUpdate } = usePermission('attendance');

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedUser, setSelectedUser] = useState(null); // for delete modal
  const [editUser, setEditUser] = useState(null);
  const [tableData, setTableData] = useState([]);
  const [dataLoaded, setDataLoaded] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectLeaveId, setRejectLeaveId] = useState(null);
  const [employeeData, setEmployeeData] = useState([]);
  const [dateFilter, setDateFilter] = useState("all");


  const [data, setData] = useState();
  const [form, setForm] = useState({
    action: "pending",
  });

  // 🔹 Filter States (Active)
  const [employeeFilter, setEmployeeFilter] = useState([]);
  const [statusFilter, setStatusFilter] = useState([]);
  const [filterDateRange, setFilterDateRange] = useState([null, null]);
  const [startDate, endDate] = filterDateRange;
  const [isFilterActive, setIsFilterActive] = useState(false);

  // 🔹 Offcanvas Temp States
  const [tempEmployeeFilter, setTempEmployeeFilter] = useState([]);
  const [tempStatusFilter, setTempStatusFilter] = useState([]);
  const [tempDateRange, setTempDateRange] = useState([null, null]);
  const [tempStartDate, tempEndDate] = tempDateRange;

  const [showViewModal, setShowViewModal] = useState(false); // View modal state
  const [viewLeaveData, setViewLeaveData] = useState(null); // Selected leave data for view
  useEffect(() => {
    getAllLeaves();
    getAllEmployees();

    const socket = io(`http://localhost:7000`);

    socket.on("connect", () => {
      console.log("Socket connected ");
    });

    socket.on("new_leave_request", () => {
      getAllLeaves();
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  const getAllLeaves = async () => {
    try {
      const res = await axios.get("http://localhost:7000/api/leaves/status/Pending", {
        withCredentials: true,
      });

      setDataLoaded(true);
      setTableData(res.data);
    } catch (error) {
      console.error("Error fetching attendance:", error);

      setDataLoaded(true);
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
  const columns = [
    {
      name: "S.No",
      selector: (row, index) => index + 1,
      width: "80px",
      sortable: false,
    },
    {
      name: "Employee ID",
      cell: (row) => (
        <span className="badge bg-soft-primary text-primary" style={{ fontWeight: 600, pointerEvents: "none" }}>
          {row.employee_id}
        </span>
      ),
      width: "150px",
      sortable: true,
    },
    {
      name: "Employee Name",
      width: "210px",
      cell: (row) => (
        <div className="d-flex align-items-center gap-2">
          <img
            src={`http://localhost:7000//uploads/profile/${row.profile_pic}`}
            className="avatar-sm-cust rounded-circle flex-shrink-0"
            alt="user"
            style={{ width: "40px", height: "40px", objectFit: "cover" }}
            onError={(e) => (e.currentTarget.src = "assets/img/profile.png")}
          />
          <span>{row.employee_name}</span>
        </div>
      ),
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
      sortable: true,
    },

    {
      name: "Status",
      cell: (row) => (
        <span
          className={`badge ${row.status === "Approved"
            ? "bg-success"
            : row.status === "Rejected"
              ? "bg-danger"
              : "bg-soft-warning text-warning"
            }`}
        >
          {row.status}
        </span>
      ),
      sortable: true,
    },
    {
      name: "Status Change",
      width: "140px",
      cell: (row) => {
        const options = [
          { value: "Approved", label: "Approved" },
          { value: "Rejected", label: "Rejected" },
        ];

        return (
          <Select
            value={options.find((option) => option.value === row.status)}
            onChange={(selectedOption) => {
              if (!canUpdate) {
                showErrorToast('You do not have permission to change leave status');
                return;
              }
              handleStatusChange(row.id, selectedOption.value);
            }}
            options={options}
            placeholder="Select"
            isSearchable
            isDisabled={!canUpdate}
            menuPortalTarget={document.body}
            menuPosition="fixed"
            styles={{
              container: (base) => ({ ...base, width: 140 }),
              menuPortal: (base) => ({ ...base, zIndex: 9999 }),
              control: (base, state) => ({
                ...base,
                minHeight: '32px',
                height: '32px',
                fontSize: '13px',
                borderColor: '#e5e7eb',
                boxShadow: 'none',
                '&:hover': { borderColor: '#d1d5db' },
              }),
              menu: (base) => ({
                ...base,
                fontSize: '13px',
                marginTop: '2px',
              }),
              option: (base, state) => ({
                ...base,
                padding: '8px 12px',
                backgroundColor: state.isSelected ? '#e5e7eb' : state.isFocused ? '#f3f4f6' : '#fff',
                color: '#374151',
                cursor: 'pointer',
                ':active': { backgroundColor: '#e5e7eb' },
              }),
              valueContainer: (base) => ({ ...base, padding: '0 8px', height: '32px' }),
              singleValue: (base) => ({ ...base, color: '#374151' }),
              dropdownIndicator: (base) => ({ ...base, padding: '4px', color: '#9ca3af' }),
              indicatorSeparator: () => ({ display: 'none' }),
            }}
          />
        );
      },
    },
    {
      name: "Action",
      width: "80px",
      cell: (row) => (
        <div className="d-flex action-item">
          <button
            className="dropdown-item d-flex align-items-center"
            onClick={() => handleView(row)}
            title="View Details"
          >
            <i className="isax isax-eye" />
          </button>
        </div>
      ),
      ignoreRowClick: true,
      allowOverflow: true,
      button: true,
    },
  ];

  const handleView = (row) => {
    setViewLeaveData(row);
    const modalEl = document.getElementById('view_leave_modal');
    if (modalEl) {
      const bsModal = new window.bootstrap.Modal(modalEl);
      bsModal.show();
    }
  };

  const handleStatusChange = (id, newStatus) => {
    if (newStatus === "Rejected") {
      // 🔴 Reject case → pehle modal open hoga
      setRejectLeaveId(id);
      setShowRejectModal(true);
    } else {
      // 🟢 Approved case → direct update
      updateLeaveStatus(id, newStatus);
    }
  };

  const updateLeaveStatus = async (id, status, reason = null) => {
    try {
      const payload = { status };
      if (reason) payload.remarks = reason; // ✅ correct key

      await axios.put(`http://localhost:7000/api/leaves/${id}/status`, payload, {
        withCredentials: true,
      });

      setTableData((prevData) =>
        prevData.map((leave) =>
          leave.id === id ? { ...leave, status, remarks: reason } : leave
        )
      );

      toast.success(`Leave ${status} successfully!`);
    } catch (error) {
      console.error("❌ Error updating status:", error.response?.data || error);
      toast.error("Failed to update leave status ❌");
    }
  };


  const customStyles = {
    table: {
      style: {
        border: "1px solid #e5e7eb",
        borderRadius: "4px",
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
    rows: { style: { borderBottom: "1px solid #f1f1f1", fontSize: "14px" } },
    cells: { style: { paddingTop: "12px", paddingBottom: "12px" } },
    pagination: {
      style: {
        borderTop: "1px solid #e5e7eb",
        backgroundColor: "#fff",
        padding: "10px",
      },
    },
  };
  // Handle search input change
  const handleSearch = (e) => {
    setSearchTerm(e.target.value);
  };

  const formatHeader = (key) => {
    return key
      .replace(/_/g, " ") // replace underscores with space
      .replace(/\b\w/g, (c) => c.toUpperCase()); // capitalize words
  };

  // 🔹 Filter Handlers
  const handleFilterSubmit = (e) => {
    e.preventDefault();
    setEmployeeFilter(tempEmployeeFilter);
    setStatusFilter(tempStatusFilter);
    setFilterDateRange(tempDateRange);
    setIsFilterActive(true);

    const offcanvasEl = document.getElementById("customcanvas");
    if (offcanvasEl) {
      const bsOffcanvas = window.bootstrap?.Offcanvas?.getInstance(offcanvasEl) || new window.bootstrap.Offcanvas(offcanvasEl);
      bsOffcanvas?.hide();
    }
  };

  const handleFilterReset = () => {
    setTempEmployeeFilter([]);
    setTempStatusFilter([]);
    setTempDateRange([null, null]);

    setEmployeeFilter([]);
    setStatusFilter([]);
    setFilterDateRange([null, null]);
    setIsFilterActive(false);
  };

  const filteredData = tableData
    .filter((item) => {





      if (employeeFilter.length > 0 && !employeeFilter.includes(item.employee_name))
        return false;

      if (statusFilter.length > 0 && !statusFilter.includes(item.status))
        return false;


      if (dateFilter !== "all") {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const itemDate = new Date(item.startDate);
        if (isNaN(itemDate)) return false;
        itemDate.setHours(0, 0, 0, 0);

        if (dateFilter === "today") {
          if (itemDate.getTime() !== today.getTime()) return false;
        }

        if (dateFilter === "yesterday") {
          const yesterday = new Date(today);
          yesterday.setDate(today.getDate() - 1);
          if (itemDate.getTime() !== yesterday.getTime()) return false;
        }

        if (dateFilter === "lastWeek") {
          const lastWeek = new Date(today);
          lastWeek.setDate(today.getDate() - 7);
          if (!(itemDate >= lastWeek && itemDate <= today)) return false;
        }

        if (dateFilter === "thisMonth") {
          if (
            itemDate.getMonth() !== today.getMonth() ||
            itemDate.getFullYear() !== today.getFullYear()
          )
            return false;
        }
      }

      // ===============================
      // ✅ DATE RANGE FILTER (Offcanvas)
      // ===============================
      if (startDate || endDate) {
        const itemDate = new Date(item.startDate);
        if (isNaN(itemDate)) return false;

        if (startDate) {
          const sDate = new Date(startDate);
          sDate.setHours(0, 0, 0, 0);
          if (itemDate < sDate) return false;
        }

        if (endDate) {
          const eDate = new Date(endDate);
          eDate.setHours(23, 59, 59, 999);
          if (itemDate > eDate) return false;
        }
      }

      return true;
    })
    // 🔍 Search filter LAST
    .filter((item) =>
      Object.values(item).some(
        (value) =>
          value &&
          typeof value === "string" &&
          value.toLowerCase().includes(searchTerm.toLowerCase())
      )
    );

  const handleDelete = () => {
    if (selectedUser) {
      setUsers(users.filter((u) => u.id !== selectedUser.id));
      setSelectedUser(null);
    }
  };
  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  // Export functions
  const getCurrentData = () => {
    return filteredData;
  };

  const getCurrentColumns = () => {
    return columns;
  };

  const buildExportHeaders = () => {
    const cols = getCurrentColumns();
    return cols.map(col => col.name);
  };

  const buildExportRows = () => {
    const data = getCurrentData();
    const cols = getCurrentColumns();
    return data.map((row, idx) => {
      return cols.map(col => {
        if (col.selector) {
          const value = col.selector(row, idx);
          if (typeof value === "string" || typeof value === "number") return value;
          return ""; // For complex selectors like badges
        }
        return "";
      });
    });
  };

  const handleExportPDF = () => {
    try {
      const doc = new jsPDF();
      doc.setFontSize(20);
      doc.text("Leave Requests List", 14, 22);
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

      doc.save(`leave_requests_${new Date().toISOString().split("T")[0]}.pdf`);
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
      XLSX.utils.book_append_sheet(workbook, worksheet, "Leave Requests");
      XLSX.writeFile(workbook, `leave_requests.xlsx`);
      showSuccessToast("Excel exported successfully!");
    } catch (e) {
      console.error(e);
      showErrorToast("Failed to export Excel!");
    }
  };
  return (
    <>
      <div className="page-wrapper">
        <div className="content content-two">
          <div className="card">
            <div className="card-header d-flex align-items-center justify-content-between">
              <h5 className="mb-0"><i className="isax isax-calendar-tick5 me-2"></i>Leave Request</h5>
            </div>
            <div className="card-body">
              <div className="d-flex align-items-center justify-content-between flex-wrap mb-3">
                <div className="d-flex align-items-center flex-wrap gap-2">
                  <div className="position-relative">
                    <input
                      type="text"
                      id="customSearchInput"
                      className="form-control ps-5"
                      placeholder="Search users..."
                      value={searchTerm}
                      onChange={handleSearch}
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
                <div className="ms-auto">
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
                    <div className="btn-group">
                      <Link to="/leaves/approved" className="btn btn-outline-success">
                        Approved Leaves
                      </Link>
                      <Link to="/leaves/rejected" className="btn btn-outline-danger">
                        Rejected Leaves
                      </Link>
                    </div>
                    <div className="dropdown">
                      <button
                        className="btn btn-primary dropdown-toggle d-flex align-items-center"
                        type="button"
                        id="leaveDateFilterDropdown"
                        data-bs-toggle="dropdown"
                        aria-expanded="false"
                      >
                        {dateFilter === "today"
                          ? "Today"
                          : dateFilter === "yesterday"
                            ? "Yesterday"
                            : dateFilter === "lastWeek"
                              ? "Last Week"
                              : dateFilter === "thisMonth"
                                ? "This Month"
                                : "All Dates"}
                      </button>

                      <ul
                        className="dropdown-menu"
                        aria-labelledby="leaveDateFilterDropdown"
                      >
                        <li>
                          <a
                            className={`dropdown-item ${dateFilter === "today" ? "active" : ""}`}
                            href="javascript:void(0);"
                            onClick={(e) => {
                              e.preventDefault();
                              setDateFilter("today");
                              window.bootstrap.Dropdown
                                .getInstance(document.getElementById("leaveDateFilterDropdown"))
                                ?.hide();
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
                              window.bootstrap.Dropdown
                                .getInstance(document.getElementById("leaveDateFilterDropdown"))
                                ?.hide();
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
                              window.bootstrap.Dropdown
                                .getInstance(document.getElementById("leaveDateFilterDropdown"))
                                ?.hide();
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
                              window.bootstrap.Dropdown
                                .getInstance(document.getElementById("leaveDateFilterDropdown"))
                                ?.hide();
                            }}
                          >
                            This Month
                          </a>
                        </li>

                        <li>
                          <a
                            className={`dropdown-item ${dateFilter === "all" ? "active" : ""}`}
                            href="javascript:void(0);"
                            onClick={(e) => {
                              e.preventDefault();
                              setDateFilter("all");
                              window.bootstrap.Dropdown
                                .getInstance(document.getElementById("leaveDateFilterDropdown"))
                                ?.hide();
                            }}
                          >
                            All Dates
                          </a>
                        </li>
                      </ul>
                    </div>

                  </div>
                </div>
              </div>


              <DataTable
                columns={columns}
                data={filteredData}
                pagination
                highlightOnHover
                striped
                noDataComponent="No results found"
                customStyles={customStyles}
              />
            </div>
          </div>
        </div>
        {showRejectModal && (
          <div
            className="modal fade show d-block"
            style={{ background: "rgba(0,0,0,0.5)" }}
          >
            <div className="modal-dialog modal-md modal-dialog-centered">
              <div className="modal-content">
                <div className="modal-header">
                  <h5 className="modal-title">Reject Leave</h5>
                  <button
                    type="button"
                    className="btn-close"
                    onClick={() => setShowRejectModal(false)}
                  />
                </div>
                <div className="modal-body">
                  <textarea
                    className="form-control"
                    placeholder="Enter reason for rejection..."
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                  />
                </div>
                <div className="modal-footer">
                  <button
                    className="btn btn-outline-secondary"
                    onClick={() => setShowRejectModal(false)}
                  >
                    Cancel
                  </button>
                  <button
                    className="btn btn-primary"
                    onClick={() => {
                      updateLeaveStatus(rejectLeaveId, "Rejected", rejectReason);
                      setShowRejectModal(false);
                      setRejectReason("");
                    }}
                  >
                    Reject
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
      <div id="edit_modal" className="modal fade">
        <div className="modal-dialog modal-dialog-centered modal-lg">
          <div className="modal-content">
            <div className="modal-header">
              <h4 className="modal-title">Edit User</h4>
              <button
                type="button"
                className="btn-close btn-close-modal custom-btn-close"
                data-bs-dismiss="modal"
                aria-label="Close"
              >
                <i className="fa-solid fa-x" />
              </button>
            </div>{" "}
          </div>{" "}
        </div>
      </div>

      {/* View Modal */}
      <div id="view_leave_modal" className="modal fade" tabIndex="-1">
        <div className="modal-dialog modal-dialog-centered modal-lg">
          <div className="modal-content">
            <div className="modal-header">
              <h5>Leave Request Details</h5>
              <button
                type="button"
                className="btn-close"
                data-bs-dismiss="modal"
                aria-label="Close"
              ></button>
            </div>

            <div className="modal-body">
              {viewLeaveData && (
                <>
                  {/* Employee Name and Status */}
                  <div className="d-flex justify-content-between align-items-center mb-2 pb-2 border-bottom">
                    <div className="d-flex align-items-center gap-3">
                      <img
                        src={`http://localhost:7000//uploads/profile/${viewLeaveData.profile_pic}`}
                        className="rounded-circle"
                        alt="user"
                        style={{ width: "50px", height: "50px", objectFit: "cover" }}
                        onError={(e) => (e.currentTarget.src = "assets/img/profile.png")}
                      />
                      <div>
                        <small className="text-muted d-block mb-1">Employee Name</small>
                        <h4 className="mb-0 text-primary fw-bold">{viewLeaveData.employee_name}</h4>
                      </div>
                    </div>
                    <span
                      className={`badge ${viewLeaveData.status === "Approved"
                        ? "bg-success"
                        : viewLeaveData.status === "Rejected"
                          ? "bg-danger"
                          : "bg-warning"
                        }`}
                      style={{ padding: "10px 20px", fontSize: "15px" }}
                    >
                      {viewLeaveData.status}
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
                              <td>{viewLeaveData.employee_id}</td>
                            </tr>
                            <tr>
                              <td className="bg-light fw-semibold">Designation</td>
                              <td>{viewLeaveData.designation || '—'}</td>
                            </tr>
                            <tr>
                              <td className="bg-light fw-semibold">Leave Type</td>
                              <td>
                                <strong className="text-primary">
                                  {viewLeaveData.half_day && viewLeaveData.half_day !== "None"
                                    ? `Half Day (${viewLeaveData.half_day})`
                                    : viewLeaveData.type}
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
                                {viewLeaveData.startDate} <span className="text-muted mx-1">to</span> {viewLeaveData.endDate}
                              </td>
                            </tr>
                            <tr>
                              <td className="bg-light fw-semibold">Reason</td>
                              <td style={{ whiteSpace: "pre-wrap" }}>{viewLeaveData.reason || '—'}</td>
                            </tr>
                            <tr>
                              <td className="bg-light fw-semibold">Remarks</td>
                              <td>{viewLeaveData.remarks || '—'}</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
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
            {/* Filter by Employee Name */}
            <div className="mb-3">
              <label className="form-label">Select Employee</label>
              <Select
                isMulti
                options={employeeData.map((emp) => ({
                  value: emp.name,
                  label: emp.name,
                }))}
                value={
                  tempEmployeeFilter.length > 0
                    ? employeeData
                      .filter((emp) => tempEmployeeFilter.includes(emp.name))
                      .map((emp) => ({
                        value: emp.name,
                        label: emp.name,
                      }))
                    : []
                }
                onChange={(selected) => {
                  setTempEmployeeFilter(selected ? selected.map((s) => s.value) : []);
                }}
                placeholder="Select Employee..."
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
                  { value: "Approved", label: "Approved" },
                  { value: "Rejected", label: "Rejected" },
                  { value: "Pending", label: "Pending" }
                ]}
                value={
                  tempStatusFilter.length > 0
                    ? [
                      { value: "Approved", label: "Approved" },
                      { value: "Rejected", label: "Rejected" },
                      { value: "Pending", label: "Pending" }
                    ].filter(s => tempStatusFilter.includes(s.value))
                    : []
                }
                onChange={(selected) => {
                  setTempStatusFilter(selected ? selected.map((s) => s.value) : []);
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
              <label className="form-label" style={{ fontWeight: 500 }}>Filter by Date (Start Date)</label>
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
    </>
  );
};
export default LeaveRequest;














