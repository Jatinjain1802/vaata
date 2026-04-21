import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import DataTable from "react-data-table-component";
import { useNavigate } from "react-router-dom";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import { toast } from "react-toastify";
import Select from "react-select";
import "react-toastify/dist/ReactToastify.css";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { io } from "socket.io-client";
import { showSuccessToast, showErrorToast } from "../../utils/customToast";
import usePermission from "../../hooks/usePermission";


const SERVER_URL = "http://localhost:7000/";

const ISSUE_TYPE_OPTIONS = [
  { label: "All Types", value: "" },
  { label: "App Related", value: "appRelated" },
  { label: "Sales Agent", value: "salesAgent" },
  { label: "Customer Related", value: "customerRelated" },
  { label: "Other", value: "other" },
];

const STATUS_OPTIONS = [
  { label: "All Status", value: "" },
  { label: "Pending", value: "pending" },
  { label: "Reviewed", value: "reviewed" },
];

const formatIssueType = (value) => {
  switch (value) {
    case "appRelated":
      return "App Related";
    case "salesAgent":
      return "Sales Agent";
    case "customerRelated":
      return "Customer Related";
    default:
      return "Other";
  }
};

const formatDate = (value) => {
  if (!value) return "—";
  return new Date(value).toLocaleString();
};

const ReportIssueList = () => {
  const { canUpdate, canDelete } = usePermission("reportAnIssue");
  const navigate = useNavigate();
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState([]);
  const [typeFilter, setTypeFilter] = useState([]);
  const [filterDateRange, setFilterDateRange] = useState([null, null]);
  const [startDate, endDate] = filterDateRange;
  const [isFilterActive, setIsFilterActive] = useState(false);

  // Temp Filter States
  const [tempStatusFilter, setTempStatusFilter] = useState([]);
  const [tempTypeFilter, setTempTypeFilter] = useState([]);
  const [tempDateRange, setTempDateRange] = useState([null, null]);
  const [tempStartDate, tempEndDate] = tempDateRange;

  const [refreshing, setRefreshing] = useState(false);
  const [approvingId, setApprovingId] = useState(null);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [selectedIssueId, setSelectedIssueId] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteIssueId, setDeleteIssueId] = useState(null);

  // View Modal State
  const [viewIssue, setViewIssue] = useState(null);
  const [viewAttachments, setViewAttachments] = useState([]);
  const [viewLoading, setViewLoading] = useState(false);
  const [previewFile, setPreviewFile] = useState(null);

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    setStatusFilter(tempStatusFilter);
    setTypeFilter(tempTypeFilter);
    setFilterDateRange(tempDateRange);
    setIsFilterActive(true);

    const offcanvasEl = document.getElementById("filterCanvas");
    if (offcanvasEl) {
      const bsOffcanvas = window.bootstrap?.Offcanvas?.getInstance(offcanvasEl) || new window.bootstrap.Offcanvas(offcanvasEl);
      bsOffcanvas?.hide();
    }
  };

  const handleFilterReset = () => {
    setTempStatusFilter([]);
    setTempTypeFilter([]);
    setTempDateRange([null, null]);

    setStatusFilter([]);
    setTypeFilter([]);
    setFilterDateRange([null, null]);

    setIsFilterActive(false);
  };


  useEffect(() => {
    fetchIssues();

    // Socket Listener for Auto-Refresh
    const socket = io(SERVER_URL);

    socket.on("connect", () => {
      console.log("Socket Connected");
    });

    socket.on("new_issue_report", () => {
      fetchIssues();
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  const fetchIssues = async () => {
    try {
      setRefreshing(true);
      setLoading(true);
      const { data } = await axios.get("http://localhost:7000/api/report-issues/get", { withCredentials: true });
      setIssues(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Failed to load report issues", error);
      toast.error(
        error.response?.data?.message || "Failed to load Report An Issue data"
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleDelete = async () => {
    if (!canDelete) return;
    try {
      await axios.delete(`http://localhost:7000/api/report-issues/delete/${deleteIssueId}`);
      showSuccessToast("Issue deleted successfully!");
      fetchIssues();
    } catch (error) {
      console.error("Failed to delete issue", error);
      showErrorToast(error.response?.data?.message || "Failed to delete issue");
    } finally {
      setShowDeleteModal(false);
      setDeleteIssueId(null);
    }
  };



  const handleApprove = async () => {
    if (!canUpdate) return;
    try {
      setApprovingId(selectedIssueId);

      await axios.put(
        `http://localhost:7000/api/report-issues/approve/${selectedIssueId}`,
        {},
        { withCredentials: true }
      );

      showSuccessToast("Issue approved successfully!");
      fetchIssues();
    } catch (error) {
      console.error("Failed to approve issue", error);
      showErrorToast(error.response?.data?.message || "Failed to approve issue");
    } finally {
      setApprovingId(null);
      setShowApproveModal(false);
      setSelectedIssueId(null);
    }
  };

  const filteredIssues = useMemo(() => {
    return issues.filter((issue) => {
      const matchesSearch =
        !searchTerm ||
        issue.subject?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        issue.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        issue.created_by?.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStatus =
        statusFilter.length === 0 || statusFilter.includes(issue.status);

      const matchesType =
        typeFilter.length === 0 || typeFilter.includes(issue.issue_type);


      let matchesDate = true;
      if (startDate || endDate) {
        const dateStr = issue.created_at || issue.createdAt;
        if (dateStr) {
          const issueDate = new Date(dateStr);
          if (!isNaN(issueDate.getTime())) {
            if (startDate) {
              const sDate = new Date(startDate);
              sDate.setHours(0, 0, 0, 0);
              if (issueDate < sDate) matchesDate = false;
            }
            if (endDate) {
              const eDate = new Date(endDate);
              eDate.setHours(23, 59, 59, 999);
              if (issueDate > eDate) matchesDate = false;
            }
          }
        }
      }

      return matchesSearch && matchesStatus && matchesType && matchesDate;
    });
  }, [issues, searchTerm, statusFilter, typeFilter, startDate, endDate]);

  const stats = useMemo(() => {
    const total = issues.length;
    const pending = issues.filter((issue) => issue.status === "pending").length;
    const reviewed = issues.filter(
      (issue) => issue.status === "reviewed"
    ).length;
    return { total, pending, reviewed };
  }, [issues]);



  const fetchIssueDetails = async (issueId) => {
    try {
      setViewLoading(true);
      const { data } = await axios.get(`http://localhost:7000/api/report-issues/get/${issueId}`, { withCredentials: true });
      setViewIssue(data);

      let imgs = [];
      try {
        imgs = Array.isArray(data.images)
          ? data.images
          : JSON.parse(data.images || "[]");
      } catch {
        imgs = [];
      }
      setViewAttachments(imgs);

      // Open Bootstrap Modal
      const modalEle = document.getElementById("view_issue_modal");
      if (modalEle && window.bootstrap) {
        const modal = new window.bootstrap.Modal(modalEle);
        modal.show();
      }
    } catch (error) {
      console.error("Failed to load issue details", error);
      toast.error("Unable to load issue details");
    } finally {
      setViewLoading(false);
    }
  };

  const handleView = (id) => {
    fetchIssueDetails(id);
  };

  const columns = [
    {
      name: "ID",
      selector: (row) => row.id,
      sortable: true,
      width: "80px",
    },
    {
      name: "Subject",
      selector: (row) => row.subject,
      sortable: true,
      grow: 1,
    },
    {
      name: "Type",
      selector: (row) => formatIssueType(row.issue_type),
      sortable: true,
      grow: 1,
    },
    // {
    //   name: "Status",
    //   cell: (row) => (
    //     <span
    //       className={`badge ${row.status === "reviewed"
    //         ? "badge-soft-success"
    //         : "badge-soft-warning"
    //         }`}
    //     >
    //       {row.status === "reviewed" ? "Reviewed" : "Pending"}
    //     </span>
    //   ),
    //   sortable: true,
    //   grow: 1,
    // },
    {
      name: "Created By",
      selector: (row) => row.created_by || "—",
      sortable: true,
      grow: 1,
    },
    {
      name: "Created At",
      selector: (row) => formatDate(row.created_at),
      sortable: true,
      grow: 1,
    },
    {
      name: "Status",
      cell: (row) =>
        row.status === "pending" ? (
          <div className="dropup">
            <button
              className="btn btn-sm btn-outline-primary dropdown-toggle"
              type="button"
              id={`dropdownMenuButton-${row.id}`}
              data-bs-toggle="dropdown"
              aria-expanded="false"
            >
              Actions
            </button>

            <ul
              className="dropdown-menu"
              aria-labelledby={`dropdownMenuButton-${row.id}`}
            >
              <li>
                <button
                  className={`dropdown-item text-success ${!canUpdate ? 'disabled' : ''}`}
                  data-bs-toggle={canUpdate ? "modal" : ""}
                  data-bs-target="#approve_issue_modal"
                  onClick={(e) => {
                    if (!canUpdate) {
                      e.preventDefault();
                      e.stopPropagation();
                      showErrorToast('You do not have permission to approve issues');
                      return;
                    }
                    setSelectedIssueId(row.id);
                  }}
                  disabled={approvingId === row.id || !canUpdate}
                  style={{
                    opacity: !canUpdate ? 0.5 : 1,
                    cursor: !canUpdate ? 'not-allowed' : 'pointer',
                    pointerEvents: !canUpdate ? 'none' : 'auto'
                  }}
                >
                  <i className="isax isax-tick-circle me-2"></i> Approve
                </button>
              </li>
            </ul>
          </div>
        ) : (
          <span
            className={`badge fw-semibold ${row.status === "reviewed"
              ? "badge-soft-success"
              : "bg-secondary"
              }`}
          >
            {row.status === "reviewed" ? "Reviewed" : row.status}
          </span>
        ),
      width: "160px",
    },
    {
      name: "Approved On",
      selector: (row) => formatDate(row.reviewed_date),
      sortable: true,
      grow: 1,
    },

    {
      name: "Actions",
      center: true,
      cell: (row) => (
        <div className="d-flex action-item">
          <button
            onClick={() => handleView(row.id)}
            className="dropdown-item d-flex align-items-center me-2"
            title="View Details"
          >
            <i className="isax isax-eye"></i>
          </button>
          <button
            className={`dropdown-item d-flex align-items-center me-2 ${!canDelete ? 'disabled' : ''}`}
            data-bs-toggle={canDelete ? "modal" : ""}
            data-bs-target="#delete_issue_modal"
            onClick={() => canDelete && setDeleteIssueId(row.id)}
            disabled={!canDelete}
            title="Delete Issue"
            style={{ opacity: !canDelete ? 0.5 : 1, cursor: !canDelete ? "not-allowed" : "pointer" }}
          >
            <i className="isax isax-trash" />
          </button>
        </div>
      ),
      ignoreRowClick: true,
      grow: 1,
      width: "120px",
    },
  ];




  const exportToPDF = () => {
    try {
      const doc = new jsPDF();
      doc.setFontSize(20);
      doc.text("Issue List", 14, 22);
      doc.setFontSize(10);
      doc.text(
        `Generated on: ${new Date().toLocaleDateString()}`,
        14,
        30
      );

      const tableColumns = [
        "ID",
        "Subject",
        "Type",
        "Created By",
        "Created At",
        "Approved On",
      ];

      const tableData = filteredIssues.map((issue) => [
        issue.id || "",
        issue.subject || "",
        formatIssueType(issue.issue_type) || "",
        issue.created_by || "",
        formatDate(issue.created_at) || "",
        formatDate(issue.reviewed_date) || "",
      ]);

      autoTable(doc, {
        head: [tableColumns],
        body: tableData,
        startY: 40,
        styles: { fontSize: 8, cellPadding: 3 },
        headStyles: {
          fillColor: [79, 172, 254],
          textColor: 255,
          fontStyle: "bold",
        },
        alternateRowStyles: { fillColor: [245, 245, 245] },
      });

      doc.save(`issues_${new Date().toISOString().split("T")[0]}.pdf`);
      showSuccessToast("PDF exported successfully!");
    } catch (error) {
      console.error("Error exporting PDF:", error);
      showErrorToast("Failed to export PDF!");
    }
  };



  const customStyles = {
    table: { style: { border: "1px solid #e5e7eb", borderRadius: "4px", backgroundColor: "#fff", overflow: "visible" } },
    tableWrapper: { style: { overflow: "visible" } },
    headCells: { style: { backgroundColor: "#f9fafb", color: "#111827", fontWeight: "600", fontSize: "14px", borderBottom: "1px solid #e5e7eb", paddingTop: "4px", paddingBottom: "4px", lineHeight: "1.2" } },
    rows: { style: { borderBottom: "1px solid #f1f1f1", fontSize: "14px", overflow: "visible", "&:hover": { backgroundColor: "#f9fafb", minHeight: "35px" } } },
    cells: { style: { paddingTop: "12px", paddingBottom: "12px", overflow: "visible" } },
    pagination: { style: { borderTop: "1px solid #e5e7eb", backgroundColor: "#fff", padding: "10px" } },
  };

  const exportToExcel = () => {
    try {
      const excelData = filteredIssues.map((issue) => ({
        ID: issue.id || "",
        Subject: issue.subject || "",
        Type: formatIssueType(issue.issue_type) || "",
        "Created By": issue.created_by || "",
        "Created At": formatDate(issue.created_at) || "",
        "Approved On": formatDate(issue.reviewed_date) || "",
      }));

      const ws = XLSX.utils.json_to_sheet(excelData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Issues");

      XLSX.writeFile(
        wb,
        `issues_${new Date().toISOString().split("T")[0]}.xlsx`
      );

      showSuccessToast("Excel exported successfully!");
    } catch (error) {
      console.error("Error exporting Excel:", error);
      showErrorToast("Failed to export Excel!");
    }
  };

  return (
    <div className="page-wrapper">
      <div className="content content-two">
        {/* STATS CARDS */}
        <div className="row g-3 mb-4">
          {[
            {
              label: "Total Issues",
              value: stats.total,
              icon: "isax-task-square",
              color: "#667eea",
              gradient: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
              lightBg: "rgba(102, 126, 234, 0.08)",
            },
            {
              label: "Pending",
              value: stats.pending,
              icon: "isax-timer",
              color: "#F59E0B",
              gradient: "linear-gradient(135deg, #F59E0B 0%, #D97706 100%)",
              lightBg: "rgba(245, 158, 11, 0.1)",
            },
            {
              label: "Reviewed",
              value: stats.reviewed,
              icon: "isax-tick-circle",
              color: "#22C55E",
              gradient: "linear-gradient(135deg, #22C55E 0%, #16A34A 100%)",
              lightBg: "rgba(34, 197, 94, 0.08)",
            },
          ].map((item, index) => (
            <div key={index} className="col-md-4">
              <div
                className="card h-100 position-relative overflow-hidden"
                style={{
                  border: "1px solid #e5e7eb",
                  borderRadius: "16px",
                  cursor: "default",
                  transition: "all 0.3s ease",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = "translateY(-4px)";
                  e.currentTarget.style.borderColor = "#cbd5e1";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = "translateY(0)";
                  e.currentTarget.style.borderColor = "#e5e7eb";
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    top: 0,
                    right: 0,
                    width: "80px",
                    height: "80px",
                    background: item.lightBg,
                    borderRadius: "0 16px 0 100%",
                    opacity: 0.6,
                  }}
                />
                <div className="card-body p-4 position-relative">
                  <div className="d-flex align-items-start justify-content-between">
                    <div className="flex-grow-1">
                      <p
                        className="mb-1 text-uppercase fw-semibold"
                        style={{
                          fontSize: "12px",
                          letterSpacing: "0.5px",
                          color: "#6b7280",
                        }}
                      >
                        {item.label}
                      </p>
                      <h3
                        className="mb-0 fw-bold"
                        style={{
                          fontSize: "28px",
                          color: "#1a1a2e",
                          lineHeight: 1.2,
                        }}
                      >
                        {item.value}
                      </h3>
                    </div>
                    <div
                      className="d-flex align-items-center justify-content-center flex-shrink-0"
                      style={{
                        width: "52px",
                        height: "52px",
                        borderRadius: "14px",
                        background: item.gradient,
                        boxShadow: `0 8px 20px ${item.color}30`,
                      }}
                    >
                      <i
                        className={`isax ${item.icon}`}
                        style={{ fontSize: "24px", color: "#fff" }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
        {/* SEARCH + FILTERS – PARENT CARD REMOVED */}
        <div className="card" style={{ overflow: 'visible' }}>
          <div className="card-header d-flex align-items-center justify-content-between">
            <h5 className="mb-0"><i className="isax isax-danger me-2"></i>Report Issue List</h5>
          </div>
          <div className="card-body" style={{ overflow: 'visible' }}>

            {/* SEARCH + FILTER LEFT | EXPORT BUTTONS RIGHT */}
            <div className="mb-3 d-flex flex-wrap justify-content-between align-items-center gap-2">

              {/* LEFT SIDE → Search + Filter */}
              <div className="d-flex align-items-center flex-wrap gap-2">

                {/* SEARCH */}
                <div className="position-relative">
                  <input
                    type="text"
                    id="customSearchInput"
                    className="form-control ps-5"
                    placeholder="Search subject..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                  <i className="isax isax-search-normal position-absolute top-50 start-0 translate-middle-y ms-3 text-muted"></i>
                </div>

                {/* FILTER BUTTON */}
                <button
                  className="btn btn-outline-white fw-normal d-inline-flex align-items-center"
                  data-bs-toggle="offcanvas"
                  data-bs-target="#filterCanvas"
                >
                  <i className="isax isax-filter me-1"></i> Filter
                </button>
              </div>

              {/* RIGHT SIDE → Export Buttons */}
              <div className="d-flex gap-2 flex-wrap">

                <button
                  onClick={exportToPDF}
                  className="btn btn-outline-danger d-flex align-items-center"
                >
                  <i className="isax isax-document me-2"></i> Export PDF
                </button>

                <button
                  onClick={exportToExcel}
                  className="btn btn-outline-success d-flex align-items-center"
                >
                  <i className="isax isax-document-text me-2"></i> Export Excel
                </button>
              </div>

            </div>

            {/* FILTER CANVAS */}
            <div
              className="offcanvas offcanvas-offset offcanvas-end"
              tabIndex="-1"
              id="filterCanvas"
            >
              <div className="offcanvas-header d-block pb-0">
                <div className="border-bottom d-flex align-items-center justify-content-between pb-3">
                  <h6 className="offcanvas-title">Filter</h6>
                  <button
                    type="button"
                    className="btn-close custom-btn-close"
                    data-bs-dismiss="offcanvas"
                    aria-label="Close"
                  >
                    <i className="fa-solid fa-x"></i>
                  </button>
                </div>
              </div>

              <div className="offcanvas-body pt-3">
                <form onSubmit={handleFilterSubmit}>
                  {/* Filter by Issue Type */}
                  <div className="mb-3">
                    <label className="form-label">Issue Type</label>
                    <Select
                      isMulti
                      options={ISSUE_TYPE_OPTIONS}
                      value={ISSUE_TYPE_OPTIONS.filter(opt =>
                        tempTypeFilter.includes(opt.value)
                      )}
                      onChange={(selected) =>
                        setTempTypeFilter(selected ? selected.map(opt => opt.value) : [])
                      }
                      placeholder="Select Issue Type..."
                      isSearchable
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
                    <label className="form-label">Status</label>
                    <Select
                      isMulti
                      options={STATUS_OPTIONS}
                      value={STATUS_OPTIONS.filter(opt =>
                        tempStatusFilter.includes(opt.value)
                      )}
                      onChange={(selected) =>
                        setTempStatusFilter(selected ? selected.map(opt => opt.value) : [])
                      }
                      placeholder="Select Status..."
                      isSearchable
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
                    <label className="form-label" style={{ fontWeight: 500 }}>
                      Filter by Date (Created)
                    </label>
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

                  {/* FOOTER BUTTONS */}
                  <div className="offcanvas-footer">
                    <div className="row g-2">
                      <div className="col-6">
                        <button
                          type="button"
                          onClick={handleFilterReset}
                          className="btn btn-outline-white w-100"
                        >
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

            {/* TABLE */}
            <div style={{ overflow: 'visible', position: 'relative' }}>
              <DataTable
                columns={columns}
                data={filteredIssues}
                progressPending={loading}
                pagination
                highlightOnHover
                responsive
                striped
                className="react-dataTable"
                customStyles={customStyles}
                persistTableHead
                progressComponent={
                  <div className="text-center py-4">
                    <div className="spinner-border text-primary" role="status">
                      <span className="visually-hidden">Loading...</span>
                    </div>
                    <p className="mt-2 text-muted">Fetching Issues...</p>
                  </div>
                }
                noDataComponent={
                  <div className="text-center py-4">
                    <p className="text-muted">No issues found</p>
                  </div>
                }
              />
            </div>

          </div>
        </div>
        {/* Delete Modal */}
        <div className="modal fade" id="delete_issue_modal" tabIndex="-1" aria-hidden="true">
          <div className="modal-dialog modal-dialog-centered modal-sm">
            <div className="modal-content">
              <div className="modal-body text-center">
                <div className="mb-3">
                  <img src="assets/img/icons/delete.svg" alt="delete" />
                </div>
                <h6 className="mb-1">Delete Issue</h6>
                <p>
                  Are you sure you want to delete ?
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


        {/* Approve Modal */}
        <div className="modal fade" id="approve_issue_modal" tabIndex="-1" aria-hidden="true">
          <div className="modal-dialog modal-dialog-centered modal-sm">
            <div className="modal-content">
              <div className="modal-body text-center">
                <div className="mb-3">
                  <div
                    className="d-inline-flex align-items-center justify-content-center rounded-circle"
                    style={{
                      width: "64px",
                      height: "64px",
                      background: "linear-gradient(135deg, #22C55E 0%, #16A34A 100%)",
                      boxShadow: "0 8px 20px rgba(34, 197, 94, 0.3)"
                    }}
                  >
                    <i className="isax isax-tick-circle" style={{ fontSize: "28px", color: "#fff" }}></i>
                  </div>
                </div>
                <h6 className="mb-1">Approve Issue</h6>
                <p>
                  Are you sure you want to approve this issue?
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
                    className="btn btn-success"
                    data-bs-dismiss="modal"
                    onClick={handleApprove}
                    disabled={approvingId === selectedIssueId}
                  >
                    {approvingId === selectedIssueId ? "Approving..." : "Yes, Approve"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* View Modal */}
        <div
          className="modal fade"
          id="view_issue_modal"
          tabIndex="-1"
          aria-hidden="true"
        >
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content border-0 shadow rounded-4">
              <div className="modal-header bg-light border-bottom">
                <h4 className="modal-title fw-bold text-dark">Issue Details</h4>
                <button
                  type="button"
                  className="btn-close"
                  data-bs-dismiss="modal"
                  aria-label="Close"
                ></button>
              </div>

              <div className="modal-body bg-white p-4">
                {viewLoading ? (
                  <div className="d-flex justify-content-center align-items-center py-5">
                    <div className="spinner-border text-primary"></div>
                  </div>
                ) : viewIssue ? (
                  <>
                    <div className="row gy-3">
                      <div className="col-md-4 d-flex align-items-center">
                        <i
                          className="isax isax-barcode text-primary me-2"
                          style={{ fontSize: "1.1rem" }}
                        ></i>
                        <div>
                          <small className="text-muted d-block">Issue ID</small>
                          <span className="fw-semibold text-dark">{viewIssue.id}</span>
                        </div>
                      </div>

                      <div className="col-md-4 d-flex align-items-center">
                        <i
                          className="isax isax-calendar-1 text-success me-2"
                          style={{ fontSize: "1.1rem" }}
                        ></i>
                        <div>
                          <small className="text-muted d-block">Created Date</small>
                          <span className="fw-semibold text-dark">
                            {formatDate(viewIssue.created_at)}
                          </span>
                        </div>
                      </div>

                      <div className="col-md-4 d-flex align-items-center">
                        <i
                          className="isax isax-user text-info me-2"
                          style={{ fontSize: "1.1rem" }}
                        ></i>
                        <div>
                          <small className="text-muted d-block">Created By</small>
                          <span className="fw-semibold text-dark">
                            {viewIssue.created_by || "---"}
                          </span>
                        </div>
                      </div>

                      <div className="col-md-4 d-flex align-items-center">
                        <i
                          className="isax isax-category text-warning me-2"
                          style={{ fontSize: "1.1rem" }}
                        ></i>
                        <div>
                          <small className="text-muted d-block">Issue Type</small>
                          <span className="fw-semibold text-dark">
                            {viewIssue.issue_type}
                          </span>
                        </div>
                      </div>

                      <div className="col-md-4 d-flex align-items-center">
                        <i
                          className={`isax ${viewIssue.status === "reviewed"
                            ? "isax-shield-tick text-success"
                            : "isax-timer text-warning"
                            } me-2`}
                          style={{ fontSize: "1.1rem" }}
                        ></i>
                        <div>
                          <small className="text-muted d-block">Status</small>
                          <span className="fw-semibold text-dark text-capitalize">
                            {viewIssue.status}
                          </span>
                        </div>
                      </div>

                      <div className="col-md-1 2 d-flex align-items-start">
                        <i
                          className="isax isax-message-text text-secondary me-2 mt-1"
                          style={{ fontSize: "1.1rem" }}
                        ></i>
                        <div>
                          <small className="text-muted d-block">Description</small>
                          <span className="fw-semibold text-dark">
                            {viewIssue.description || "—"}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Attachments */}
                    <div className="mt-4">
                      <h6 className="fw-semibold mb-2">
                        <i className="isax isax-attachment text-primary"></i>
                        View Attachments
                      </h6>

                      {viewAttachments.length === 0 ? (
                        <p className="text-muted">No attachments found</p>
                      ) : (
                        <div className="list-group">
                          {viewAttachments.map((file, idx) => {
                            const fileUrl = `${SERVER_URL}/uploads/report_issues/${file}`;
                            const isPdf = file.toLowerCase().endsWith(".pdf");

                            return (
                              <div
                                key={idx}
                                className="list-group-item d-flex justify-content-between align-items-center"
                              >
                                <div className="d-flex align-items-center">
                                  <i
                                    className={`isax ${isPdf
                                      ? "isax-document-text"
                                      : "isax-gallery"
                                      } text-secondary me-2`}
                                  ></i>
                                  <span
                                    className="text-truncate"
                                    style={{ maxWidth: "200px" }}
                                  >
                                    {file}
                                  </span>
                                </div>

                                <div className="d-flex gap-2">
                                  <button
                                    className="btn btn-sm btn-outline-primary"
                                    onClick={() =>
                                      setPreviewFile({ url: fileUrl, isPdf })
                                    }
                                  >
                                    <i className="isax isax-eye"></i>
                                  </button>

                                  <a
                                    href={fileUrl}
                                    download
                                    className="btn btn-sm btn-outline-success"
                                  >
                                    <i className="isax isax-import"></i>
                                  </a>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </>
                ) : (
                  <p className="text-center text-muted">No details available</p>
                )}
              </div>

              <div className="modal-footer bg-light border-top-0">
                <button
                  type="button"
                  className="btn btn-outline-secondary px-4"
                  data-bs-dismiss="modal"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Preview Attachment Modal */}
        {previewFile && (
          <div
            className="modal fade show d-block"
            tabIndex="-1"
            aria-hidden="true"
            style={{ backgroundColor: "rgba(0,0,0,0.6)", zIndex: 10000 }}
          >
            <div className="modal-dialog modal-dialog-centered modal-lg">
              <div className="modal-content border-0 shadow-lg">
                <div className="modal-header">
                  <h5 className="modal-title">Attachment Preview</h5>
                  <button
                    type="button"
                    className="btn-close"
                    onClick={() => setPreviewFile(null)}
                  ></button>
                </div>

                <div className="modal-body text-center">
                  {previewFile.isPdf ? (
                    <iframe
                      src={previewFile.url}
                      className="w-100 border rounded"
                      style={{ height: "500px" }}
                      title="Attachment Preview"
                    ></iframe>
                  ) : (
                    <img
                      src={previewFile.url}
                      className="img-fluid border rounded"
                      style={{ maxHeight: "500px" }}
                      alt="preview"
                    />
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ReportIssueList;