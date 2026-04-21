

import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { showSuccessToast, showErrorToast } from "../../utils/customToast";
import DataTable from "react-data-table-component";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import { io } from "socket.io-client";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import Select from "react-select";
import usePermission from "../../hooks/usePermission";


const StockApproval = () => {
  const navigate = useNavigate();

  // Permission control for stocks module
  const { canCreate, canUpdate, canDelete } = usePermission('stocks');
  const [data, setData] = useState([]);
  const [dataLoaded, setDataLoaded] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedStock, setSelectedStock] = useState(null);
  const [approveStock, setApproveStock] = useState(null);
  const [statusFilter, setStatusFilter] = useState([]);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectReasonError, setRejectReasonError] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  // Temp states for filter design
  const [tempStatusFilter, setTempStatusFilter] = useState([]);
  const [tempDateFrom, setTempDateFrom] = useState("");
  const [tempDateTo, setTempDateTo] = useState("");
  const [filter, setFilter] = useState("all");

  const [transactionDetails, setTransactionDetails] = useState([]);
  const [loadingDetails, setLoadingDetails] = useState(false);

  // ✅ Socket Listener
  useEffect(() => {
    const socket = io(`http://localhost:7000`);

    socket.on("connect", () => {
      console.log("Socket connected");
    });

    socket.on("new_stock_request", () => {
      fetchPendingStocks(filter);
    });

    socket.on("stock_update", () => {
      fetchPendingStocks(filter);
    });

    socket.on("notification_update", (data) => {
      if (data?.entity_type === "stock" && data?.action === "delete") {
        fetchPendingStocks(filter);
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [filter]);

  // Reset reject modal when it's hidden
  useEffect(() => {
    const modalEl = document.getElementById('reject_modal');
    const handleModalHidden = () => {
      setRejectReason("");
      setRejectReasonError("");
      setSelectedStock(null);
    };

    modalEl?.addEventListener('hidden.bs.modal', handleModalHidden);

    return () => {
      modalEl?.removeEventListener('hidden.bs.modal', handleModalHidden);
    };
  }, []);

  // ✅ Fetch Pending Stock Requests
  useEffect(() => {
    fetchPendingStocks(filter);
  }, [filter]);



  const fetchPendingStocks = async (filter) => {
    setDataLoaded(false);
    try {
      const res = await axios.get(`http://localhost:7000/api/stocks/all?filterType=${filter}`, { withCredentials: true });
      setData(res.data.data || []);
      setDataLoaded(true);
    } catch (err) {
      console.error("Error fetching pending stock:", err);
      showErrorToast("Failed to fetch stock requests");
      setDataLoaded(true);
    }
  };

  // ✅ Open Approve Modal
  const handleApprove = (stock) => {
    setApproveStock(stock);
  };

  // ✅ Confirm Approve Stock Request
  const confirmApprove = async () => {
    if (!approveStock) return;
    try {
      const res = await axios.put(`http://localhost:7000/api/stocks/approve/${approveStock.transaction_id}`, null, { withCredentials: true });
      showSuccessToast(res.data.message || "Stock approved");
      fetchPendingStocks(filter);
      // Close modal after successful approval
      const modal = window.bootstrap?.Modal.getInstance(document.getElementById('approve_modal'));
      modal?.hide();
      setApproveStock(null);
    } catch (err) {
      showErrorToast(err.response?.data?.message || "Approval failed");
    }
  };

  // ❌ Reject Stock Request with Reason
  const handleReject = async () => {
    if (!rejectReason.trim()) {
      setRejectReasonError("This field is required");
      return;
    }

    try {
      const res = await axios.put(
        `http://localhost:7000/api/stocks/reject/${selectedStock.transaction_id}`,
        { reason: rejectReason },
        { withCredentials: true }
      );
      showSuccessToast(res.data.message || "Stock rejected");
      setRejectReason("");
      setRejectReasonError("");
      setSelectedStock(null);
      fetchPendingStocks(filter);
      // Close modal after successful rejection
      const modal = window.bootstrap?.Modal.getInstance(document.getElementById('reject_modal'));
      modal?.hide();
    } catch (err) {
      console.error("Reject error:", err);
      showErrorToast(err.response?.data?.message || "Rejection failed");
    }
  };

  // Handle reject reason change - clear error when user types
  const handleRejectReasonChange = (e) => {
    setRejectReason(e.target.value);
    if (e.target.value.trim()) {
      setRejectReasonError("");
    }
  };

  // Reset reject modal state when modal is closed
  const handleRejectModalClose = () => {
    setRejectReason("");
    setRejectReasonError("");
    setSelectedStock(null);
  };
  const statusOptions = [
    { value: "PENDING", label: "Pending" },
    { value: "APPROVED", label: "Approved" },
    { value: "REJECTED", label: "Rejected" },
  ];

  // 👁️ Fetch Transaction Details
  const fetchTransactionDetails = async (transaction_id) => {
    setLoadingDetails(true);
    try {
      const res = await axios.get(`http://localhost:7000/api/stocks/details/${transaction_id}`, { withCredentials: true });

      setTransactionDetails(res.data.data || []);
    } catch (err) {
      console.error("Error fetching transaction details:", err);
      showErrorToast("Failed to fetch transaction details");
    } finally {
      setLoadingDetails(false);
    }
  };

  const handleFilterSubmit = () => {
    setStatusFilter(tempStatusFilter);
    setDateFrom(tempDateFrom);
    setDateTo(tempDateTo);

    const offcanvasEl = document.getElementById("filterCanvas");
    if (offcanvasEl) {
      const bsOffcanvas = window.bootstrap?.Offcanvas.getInstance(offcanvasEl);
      bsOffcanvas?.hide();
    }
  };

  const handleClearFilters = () => {
    setTempStatusFilter([]);
    setTempDateFrom(null);
    setTempDateTo(null);

    setStatusFilter([]);
    setDateFrom(null);
    setDateTo(null);
  };


  // ✅ Search
  const handleSearch = (e) => {
    setSearchTerm(e.target.value.toLowerCase());
  };

  const filteredData = data.filter((item) => {
    const matchesSearch = ["transaction_id", "agent_name", "sales_agent_id"].some(
      (key) =>
        (item[key] || "").toString().toLowerCase().includes(searchTerm)
    );

    const matchesStatus =
      statusFilter.length === 0 ||
      statusFilter.includes(item.status);

    const matchesDate =
      (!dateFrom && !dateTo) ||
      (item.transaction_date &&
        new Date(item.transaction_date) >= new Date(dateFrom || "1900-01-01") &&
        new Date(item.transaction_date) <= new Date(dateTo || "9999-12-31"));

    return matchesSearch && matchesStatus && matchesDate;
  });


  // Export to PDF function
  const exportToPDF = () => {
    try {
      const doc = new jsPDF();
      doc.setFontSize(20);
      doc.text('Stock Approval', 14, 22);
      doc.setFontSize(10);
      doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 30);

      const tableColumns = [
        'S.No',
        'Transaction ID',
        'Agent Name',
        'Agent ID',
        'Date',
        'Type',
        'Status'
      ];

      const tableData = filteredData.map((row, index) => [
        index + 1,
        row.transaction_id || '',
        row.agent_name || '',
        row.sales_agent_id || '',
        row.transaction_date || '',
        row.type || 'OUT',
        row.status || ''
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

      doc.save(`stock_approval_${new Date().toISOString().split('T')[0]}.pdf`);
      showSuccessToast("PDF exported successfully!");

    } catch (error) {
      console.error('Error exporting PDF:', error);
      showErrorToast("Failed to export PDF!");
    }
  };

  // Export to Excel function
  const exportToExcel = () => {
    try {
      const excelData = filteredData.map((row, index) => ({
        'S.No': index + 1,
        'Transaction ID': row.transaction_id,
        'Agent Name': row.agent_name || '',
        'Agent ID': row.sales_agent_id,
        'Date': row.transaction_date,
        'Type': row.type || 'OUT',
        'Status': row.status
      }));

      const ws = XLSX.utils.json_to_sheet(excelData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Stock Approval');

      const colWidths = Object.keys(excelData[0] || {}).map(key => ({ wch: key.length + 5 }));
      ws['!cols'] = colWidths;

      XLSX.writeFile(wb, `stock_approval_${new Date().toISOString().split('T')[0]}.xlsx`);
      showSuccessToast("Excel file exported successfully!");
    } catch (error) {
      console.error('Error exporting Excel:', error);
      showErrorToast("Failed to export Excel file!");
    }
  };


  // ✅ DataTable Columns
  const columns = [
    {
      name: "S.No",
      selector: (row, index) => index + 1,
      width: "70px",
    },
    {
      name: "Transaction ID",
      selector: (row) => row.transaction_id,
      sortable: true,
    },
    {
      name: "Agent Name",
      selector: (row) => row.agent_name || "---",
      sortable: true,
    },
    {
      name: "Agent ID",
      selector: (row) => row.sales_agent_id,
      sortable: true,
    },
    {
      name: "Date",
      selector: (row) => row.transaction_date,
      sortable: true,
    },
    {
      name: "Type",
      sortable: true,
      selector: (row) => row.type || "OUT",
      cell: (row) => (
        <span
          className={`badge ${row.type === "IN" ? "bg-success" : "bg-danger"
            }`}
        >
          {row.type === "IN" ? "STOCK IN" : "STOCK OUT"}
        </span>
      ),
      width: "120px",
    },
    {
      name: "Status",
      cell: (row) =>
        row.status === "PENDING" ? (
          <div className="dropdown">
            <button
              className="btn btn-sm btn-outline-primary dropdown-toggle"
              type="button"
              id={`dropdownMenuButton-${row.transaction_id}`}
              data-bs-toggle="dropdown"
              aria-expanded="false"
            >
              Actions
            </button>

            <ul
              className="dropdown-menu"
              aria-labelledby={`dropdownMenuButton-${row.transaction_id}`}
            >
              <li>
                <button
                  className={`dropdown-item text-success ${!canUpdate ? 'disabled' : ''}`}
                  onClick={(e) => {
                    if (!canUpdate) {
                      e.preventDefault();
                      e.stopPropagation();
                      showErrorToast('You do not have permission to approve stock requests');
                      return;
                    }
                    handleApprove(row);
                  }}
                  data-bs-toggle={canUpdate ? "modal" : undefined}
                  data-bs-target={canUpdate ? "#approve_modal" : undefined}
                  disabled={!canUpdate}
                  style={{
                    opacity: !canUpdate ? 0.5 : 1,
                    cursor: !canUpdate ? 'not-allowed' : 'pointer',
                    pointerEvents: !canUpdate ? 'none' : 'auto'
                  }}
                >
                  <i className="bi bi-check-circle me-2"></i> Approve
                </button>
              </li>
              <li>
                <button
                  className={`dropdown-item text-danger ${!canUpdate ? 'disabled' : ''}`}
                  onClick={(e) => {
                    if (!canUpdate) {
                      e.preventDefault();
                      e.stopPropagation();
                      showErrorToast('You do not have permission to reject stock requests');
                      return;
                    }
                    setSelectedStock(row);
                  }}
                  data-bs-toggle={canUpdate ? "modal" : undefined}
                  data-bs-target={canUpdate ? "#reject_modal" : undefined}
                  disabled={!canUpdate}
                  style={{
                    opacity: !canUpdate ? 0.5 : 1,
                    cursor: !canUpdate ? 'not-allowed' : 'pointer',
                    pointerEvents: !canUpdate ? 'none' : 'auto'
                  }}
                >
                  <i className="bi bi-x-circle me-2"></i> Reject
                </button>
              </li>
            </ul>
          </div>
        ) : (
          <span
            className={`badge fw-semibold ${row.status === "APPROVED"
              ? "badge-soft-success"
              : row.status === "REJECTED"
                ? "badge-soft-danger"
                : "bg-secondary"
              }`}
          >
            {row.status}
          </span>
        ),
      width: "160px",
    },
    {
      name: "Action",
      cell: (row) => (
        <div className="d-flex action-item align-items-center">
          <button
            className="dropdown-item d-flex align-items-center me-2"
            onClick={() => navigate("/viewStockApproval", { state: { stockData: row } })}
          >
            <i className="isax isax-eye"></i>
          </button>
        </div>
      ),
      width: "90px",
      center: true,
    },
  ];

  // ✅ Table style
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
      },
    },
  };

  return (
    <div className="page-wrapper">
      <div className="content content-two">
        <div className="card">
          <div className="card-header d-flex align-items-center justify-content-between">
            <h5 className="mb-0"><i className="isax isax-box isax-fill me-2"></i>Stock Approvals</h5>
          </div>
          <div className="card-body">
            {/* Search & Filter */}
            <div className="mb-3">
              <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
                <div className="d-flex gap-2">
                  <div className="position-relative">
                    <input
                      type="text"
                      className="form-control ps-5"
                      placeholder="Search by Transaction ID / Agent Name / Agent ID..."
                      value={searchTerm}
                      onChange={handleSearch}
                    />
                    <i className="isax isax-search-normal position-absolute top-50 start-0 translate-middle-y ms-3 text-muted"></i>
                  </div>

                  <a
                    className="btn btn-outline-white fw-normal d-inline-flex align-items-center"
                    href="javascript:void(0);"
                    data-bs-toggle="offcanvas"
                    data-bs-target="#filterCanvas"
                  >
                    <i className="isax isax-filter me-1"></i>
                    Filter
                  </a>
                </div>
                <div className="d-flex gap-2">

                  <button onClick={exportToPDF} className="btn btn-outline-danger d-flex align-items-center">
                    <i className="isax isax-document me-2"></i> Export PDF
                  </button>
                  <button onClick={exportToExcel} className="btn btn-outline-success d-flex align-items-center">
                    <i className="isax isax-document-text me-2"></i> Export Excel
                  </button>
                  <div className="dropdown">
                    <button
                      className="btn btn-primary dropdown-toggle d-flex align-items-center"
                      type="button"
                      id="filterDropdown"
                      data-bs-toggle="dropdown"
                      aria-expanded="false"
                    >
                      {filter === "all"
                        ? "All"
                        : filter === "today"
                          ? "Today"
                          : filter === "yesterday"
                            ? "Yesterday"
                            : filter === "weekly"
                              ? "Weekly"
                              : "Monthly"}
                    </button>

                    <ul className="dropdown-menu" aria-labelledby="filterDropdown">

                      {["all", "today", "yesterday", "weekly", "monthly"].map((item) => (
                        <li key={item}>
                          <a
                            className={`dropdown-item ${filter === item ? "active" : ""}`}
                            href="javascript:void(0);"
                            onClick={(e) => {
                              e.preventDefault();
                              setFilter(item);
                              const dropdown = window.bootstrap.Dropdown.getInstance(
                                document.querySelector("#filterDropdown")
                              );
                              dropdown?.hide();
                            }}
                          >
                            {item.charAt(0).toUpperCase() + item.slice(1)}
                          </a>
                        </li>
                      ))}

                    </ul>


                  </div>
                </div>
              </div>
            </div>

            {/* DataTable */}
            <DataTable
              columns={columns}
              data={dataLoaded ? filteredData : []}
              noDataComponent={
                dataLoaded ? "No pending stock requests" : "Loading..."
              }
              responsive
              striped
              pagination
              persistTableHead
              customStyles={customStyles}
            />
          </div>
        </div>
      </div>

      {/* Offcanvas Filter */}
      <div
        className="offcanvas offcanvas-offset offcanvas-end"
        tabIndex="-1"
        id="filterCanvas"
      >
        <div className="offcanvas-header d-block pb-0">
          <div className="border-bottom d-flex align-items-center justify-content-between pb-3">
            <h6 className="offcanvas-title">Filter Stock Approvals</h6>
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
          {/* Status Filter */}
          <div className="mb-3">
            <label className="form-label">Status</label>
            <Select
              isMulti
              options={[
                { value: "PENDING", label: "Pending" },
                { value: "APPROVED", label: "Approved" },
                { value: "REJECTED", label: "Rejected" }
              ]}
              value={["PENDING", "APPROVED", "REJECTED"].filter(s => tempStatusFilter.includes(s))
                .map(s => ({ value: s, label: s.charAt(0).toUpperCase() + s.slice(1).toLowerCase() }))}
              onChange={(selected) =>
                setTempStatusFilter(selected ? selected.map(s => s.value) : [])
              }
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
                  Submit
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Reject Modal */}
      <div id="reject_modal" className="modal fade" data-bs-backdrop="static">
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">Reject Stock Request</h5>
              <button
                type="button"
                className="btn-close"
                data-bs-dismiss="modal"
                onClick={handleRejectModalClose}
              ></button>
            </div>
            <div className="modal-body">
              <label>
                Reason for rejection <span style={{ color: 'red' }}>*</span>
              </label>
              <textarea
                className="form-control"
                placeholder="Enter reason"
                value={rejectReason}
                onChange={handleRejectReasonChange}
              />
              {rejectReasonError && (
                <div style={{ color: 'red', fontSize: '12px', marginTop: '4px' }}>
                  {rejectReasonError}
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-outline-white me-3"
                data-bs-dismiss="modal"
                onClick={handleRejectModalClose}
              >
                Cancel
              </button>
              <button
                className="btn btn-danger"
                onClick={handleReject}
              >
                Reject
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Approve Modal */}
      <div className="modal fade" id="approve_modal" tabIndex="-1" aria-hidden="true">
        <div className="modal-dialog modal-dialog-centered modal-sm">
          <div className="modal-content">
            <div className="modal-body text-center">
              <div className="mb-3">
                <img src="assets/img/icons/confirme.svg" alt="confirm" width="50" />
              </div>
              <h6 className="mb-1">Approve Request</h6>
              <p>
                Are you sure you want to approve request <br />
                <strong>{approveStock ? `#${approveStock.transaction_id}` : ""}</strong>?
              </p>
              <div className="d-flex justify-content-center">
                <button
                  type="button"
                  className="btn btn-outline-white me-3"
                  data-bs-dismiss="modal"
                  onClick={() => setApproveStock(null)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-success"
                  onClick={confirmApprove}
                >
                  Yes, Approve
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StockApproval;
