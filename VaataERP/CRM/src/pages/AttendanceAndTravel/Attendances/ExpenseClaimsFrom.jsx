import { useLocation } from "react-router-dom";
import React, { useState, useEffect } from "react";
import axios from "axios";

import DataTable from "react-data-table-component";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import { io } from "socket.io-client";
import { showSuccessToast, showErrorToast } from "../../../utils/customToast";
import usePermission from "../../../hooks/usePermission";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import Select from "react-select";

const ExpenseClaimsFrom = () => {
  // Permission control for attendance module
  const { canUpdate } = usePermission('attendance');

  const location = useLocation();
  let { agentId, startDate, endDate } = location.state || {};
  const [data, setData] = useState([]);
  const [selectedReceipt, setSelectedReceipt] = useState(null);
  const [previewImage, setPreviewImage] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedExpense, setSelectedExpense] = useState(null);
  const [showReceipt, setShowReceipt] = useState(false);
  const [viewExpense, setViewExpense] = useState(null);
  const [dataLoaded, setDataLoaded] = useState(false);
  const [filter, setFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [selectedPeriod, setSelectedPeriod] = useState("All");

  // Temporary Filter States (for Offcanvas)
  const [tempStatus, setTempStatus] = useState(null);
  const [tempCategory, setTempCategory] = useState(null);
  const [tempDateRange, setTempDateRange] = useState([null, null]);
  const [tempStartDate, tempEndDate] = tempDateRange;

  if (!agentId) {
    const stored = sessionStorage.getItem("expenseFilter");
    if (stored) {
      ({ agentId, startDate, endDate } = JSON.parse(stored));
    }
  }

  // Fetch data from API
  useEffect(() => {
    if (!agentId) {
      showErrorToast("Please select an agent first");
      return;
    };

    fetchExpenses(filter);

    const socket = io(`http://localhost:7000`);

    socket.on("connect", () => {
      console.log("Socket connected");
    });

    socket.on("new_expense", () => {
      fetchExpenses(filter);
    });

    socket.on("notification_update", (data) => {
      if (data?.entity_type === "expense") {
        fetchExpenses(filter);
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [filter, agentId, startDate, endDate, dateFrom, dateTo, statusFilter, categoryFilter]);

  const fetchExpenses = async (filter = "all") => {
    if (!agentId) return;
    setDataLoaded(false);

    try {
      let url;
      const effectiveStart = dateFrom || startDate;
      const effectiveEnd = dateTo || endDate;

      if (effectiveStart && effectiveEnd) {
        url = `http://localhost:7000/api/expenses/agent/${agentId}?startDate=${effectiveStart}&endDate=${effectiveEnd}`;
      } else {
        url = `http://localhost:7000/api/expenses/my/${agentId}?filter=${filter}`;
      }

      const response = await axios.get(url, { withCredentials: true });

      let filteredData = response.data;

      // Apply Client-side Filters
      if (statusFilter) {
        filteredData = filteredData.filter(
          (item) => item.status === statusFilter
        );
      }
      if (categoryFilter) {
        filteredData = filteredData.filter(
          (item) => item.category === categoryFilter
        );
      }
      const normalizedData = filteredData.map((item) => ({
        ...item,
        expense_date: item.expense_date ? item.expense_date.split("T")[0] : "",
      }));

      setData(normalizedData);
      setDataLoaded(true);
    } catch (error) {
      console.error("Failed to fetch expenses:", error);
      showErrorToast("Error fetching expenses");
      setDataLoaded(true);
    }
  };

  // Search filter
  const handleSearch = (e) => {
    setSearchTerm(e.target.value);
  };

  const filteredData = data.filter((item) =>
    ["expense_code", "category", "description", "status"].some((key) =>
      (item[key] || "").toLowerCase().includes(searchTerm.toLowerCase())
    )
  );

  const cleanFileName = (file) => {
    if (!file) return null;
    return file.replace(/^"|"$/g, "");
  };

  // Export to PDF
  const exportPDF = () => {
    try {
      const doc = new jsPDF();
      doc.setFontSize(20);
      doc.text("Expense Claims Report", 14, 22);
      doc.setFontSize(10);
      doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 30);

      const tableColumn = ["S.No", "Agent ID", "Expense Code", "Date", "Category", "Amount", "Description", "Status"];
      const tableRows = [];

      filteredData.forEach((item, index) => {
        const rowData = [
          index + 1,
          item.agent_id,
          item.expense_code,
          item.expense_date,
          item.category,
          `₹${item.amount}`,
          item.description || "N/A",
          item.status.charAt(0).toUpperCase() + item.status.slice(1),
        ];
        tableRows.push(rowData);
      });

      autoTable(doc, {
        head: [tableColumn],
        body: tableRows,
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
      doc.save("expense_claims.pdf");
      showSuccessToast("PDF exported successfully!");
    } catch (error) {
      console.error("Error exporting PDF:", error);
      showErrorToast("Failed to export PDF!");
    }
  };

  // Export to Excel
  const exportExcel = () => {
    try {
      const worksheet = XLSX.utils.json_to_sheet(filteredData.map((item, index) => ({
        "S.No": index + 1,
        "Agent ID": item.agent_id,
        "Expense Code": item.expense_code,
        "Date": item.expense_date,
        "Category": item.category,
        "Amount": item.amount,
        "Description": item.description || "N/A",
        "Status": item.status.charAt(0).toUpperCase() + item.status.slice(1),
      })));
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Expense Claims");

      // Adjust column widths
      const wscols = [
        { wch: 6 },  // S.No
        { wch: 15 }, // Agent ID
        { wch: 15 }, // Expense Code
        { wch: 15 }, // Date
        { wch: 15 }, // Category
        { wch: 10 }, // Amount
        { wch: 30 }, // Description
        { wch: 15 }, // Status
      ];
      worksheet['!cols'] = wscols;

      XLSX.writeFile(workbook, "expense_claims.xlsx");
      showSuccessToast("Excel file exported successfully!");
    } catch (error) {
      console.error("Error exporting Excel:", error);
      showErrorToast("Failed to export Excel file!");
    }
  };

  const getReceiptImages = (expense) => {
    if (!expense || !expense.receipt_image_urls) return [];
    try {
      const parsed = JSON.parse(expense.receipt_image_urls);
      return Array.isArray(parsed) ? parsed : [parsed];
    } catch {
      return [expense.receipt_image_urls];
    }
  };

  // Approve/Reject
  const handleApproveReject = async (id, approved, rejection_reason = "") => {
    try {
      const payload = {
        approved,
        approved_by: `EMSA002`, // Optional as backend uses token usually
      };
      if (!approved) {
        payload.rejection_reason = rejection_reason;
      }

      const response = await axios.post(`http://localhost:7000/api/expenses/${id}/approve`, payload, { withCredentials: true });

      // If we reach here, it's a success (2xx)
      showSuccessToast(response.data.message || (approved ? "Expense Approved" : "Expense Rejected"));

      // Refresh data from server to ensure sync
      fetchExpenses(filter);
      setSelectedExpense(null);
    } catch (error) {
      console.error("Error approving/rejecting expense:", error);
      // Even if it fails, sometimes it might be a partial success or network issue
      // We can try to refresh to see if state changed
      fetchExpenses(filter);

      const errMsg = error.response?.data?.message || "Action failed";
      showErrorToast(errMsg);
    }
  };

  // DataTable columns
  const columns = [
    {
      name: "S.No",
      selector: (row, index) => index + 1,
      width: "70px",
    },
    {
      name: "Agent ID",
      cell: (row) => (
        <span className="badge bg-soft-primary text-primary" style={{ fontWeight: 600, pointerEvents: "none" }}>
          {row.agent_id}
        </span>
      ),
      width: "120px",
      sortable: true,
    },
    {
      name: "Expense Code",
      cell: (row) => (
        <span className="badge bg-soft-info text-info" style={{ fontWeight: 600, pointerEvents: "none" }}>
          {row.expense_code}
        </span>
      ),
      width: "160px",
      sortable: true,
    },
    {
      name: "Date",
      selector: (row) => row.expense_date,
      sortable: true,
    },
    {
      name: "Category",
      cell: (row) => {
        const cat = row.category || "";
        let badgeClass = "bg-soft-secondary text-secondary";
        if (cat === "Travel") badgeClass = "bg-soft-primary text-primary";
        else if (cat === "Food") badgeClass = "bg-soft-warning text-warning";
        else if (cat === "Fuel") badgeClass = "bg-soft-danger text-danger";
        else if (cat === "Accommodation") badgeClass = "bg-soft-info text-info";
        else if (cat === "Other") badgeClass = "bg-soft-success text-success";

        return (
          <span className={`badge ${badgeClass}`} style={{ fontWeight: 600 }}>
            {row.category}
          </span>
        );
      },
      sortable: true,
    },
    {
      name: "Amount",
      cell: (row) => (
        <span className="fw-bold text-success">₹{row.amount}</span>
      ),
      sortable: true,
    },
    {
      name: "Description",
      selector: (row) => row.description || "N/A",
      wrap: true,
    },
    {
      name: "Status",
      selector: (row) => row.status,
      cell: (row) => {
        const isPending = row.status === "pending";

        if (!isPending) {
          return (
            <span
              className={`badge text-capitalize ${row.status === "approved"
                ? "badge-soft-success"
                : "badge-soft-danger"
                }`}
              style={{ fontSize: "13px", padding: "6px 12px" }}
            >
              {row.status}
            </span>
          );
        }

        return (
          <select
            className="form-select form-select-sm"
            value={row.status || "pending"}
            onChange={(e) => {
              if (!canUpdate) {
                showErrorToast('You do not have permission to change expense status');
                return;
              }
              const newStatus = e.target.value;
              if (newStatus === "approved") {
                handleApproveReject(row.id, true);
              } else if (newStatus === "rejected") {
                setSelectedExpense(row);
                // Trigger modal for rejection reason
                setTimeout(() => {
                  const modal = document.getElementById("reject_modal");
                  if (modal) {
                    const bsModal = new window.bootstrap.Modal(modal);
                    bsModal.show();
                  }
                }, 100);
              }
            }}
            disabled={!canUpdate}
            style={{ width: 120, fontSize: "13px" }}
          >
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        );
      },
      sortable: true,
      width: "140px",
    },
    {
      name: "Action",
      width: "100px",
      center: true,
      cell: (row) => (
        <div className="d-flex action-item">
          <button
            className="dropdown-item d-flex align-items-center me-2"
            data-bs-toggle="modal"
            data-bs-target="#viewExpenseModal"
            onClick={() => setViewExpense(row)}
          >
            <i className="isax isax-eye"></i>
          </button>
        </div>
      ),
    },
  ];

  // DataTable custom style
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
    rows: {
      style: {
        borderBottom: "1px solid #f1f1f1",
        fontSize: "14px",
      },
    },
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
            <h5 className="mb-0"><i className="isax isax-money-4 me-2"></i>Expense Claims</h5>
          </div>
          <div className="card-body">
            {/* Header */}
            {/* <div className="d-flex align-items-center justify-content-between mb-3">
          <h6>Expense Claims</h6>
          <button className="btn btn-primary" onClick={fetchExpenses}>
            Refresh
          </button>
        </div> */}

            {/* Search */}
            <div className="mb-3">
              <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
                <div className="d-flex gap-2">
                  <div className="position-relative">
                    <input
                      type="text"
                      className="form-control ps-5"
                      placeholder="Search by Code, Category, Description..."
                      value={searchTerm}
                      onChange={handleSearch}
                    />
                    <i className="isax isax-search-normal position-absolute top-50 start-0 translate-middle-y ms-3 text-muted"></i>
                  </div>
                  <a
                    className="btn btn-outline-white fw-normal d-inline-flex align-items-center"
                    href="javascript:void(0);"
                    data-bs-toggle="offcanvas"
                    data-bs-target="#customcanvas"
                  >
                    <i className="isax isax-filter me-1"></i>
                    Filter
                  </a>
                </div>

                <div className="d-flex align-items-center gap-2">
                  <button onClick={exportPDF} className="btn btn-outline-danger d-flex align-items-center">
                    <i className="isax isax-document me-2"></i> Export PDF
                  </button>
                  <button onClick={exportExcel} className="btn btn-outline-success d-flex align-items-center">
                    <i className="isax isax-document-text me-2"></i> Export Excel
                  </button>
                  <div className="dropdown">
                    <button
                      className="btn btn-primary dropdown-toggle d-flex align-items-center"
                      type="button"
                      id="expensePeriodDropdown"
                      data-bs-toggle="dropdown"
                      aria-expanded="false"
                    >
                      {selectedPeriod === "Today"
                        ? "Today"
                        : selectedPeriod === "Yesterday"
                          ? "Yesterday"
                          : selectedPeriod === "Weekly"
                            ? "Weekly"
                            : selectedPeriod === "Monthly"
                              ? "Monthly"
                              : "All"}
                    </button>

                    <ul className="dropdown-menu" aria-labelledby="expensePeriodDropdown">
                      {/* All */}
                      <li>
                        <a
                          className={`dropdown-item ${selectedPeriod === "All" ? "active" : ""}`}
                          href="javascript:void(0);"
                          onClick={(e) => {
                            e.preventDefault();
                            setSelectedPeriod("All");
                            fetchExpenses("all");
                            window.bootstrap.Dropdown.getInstance(
                              document.querySelector("#expensePeriodDropdown")
                            )?.hide();
                          }}
                        > All
                        </a>
                      </li>
                      {/* Today */}
                      <li>
                        <a
                          className={`dropdown-item ${selectedPeriod === "Today" ? "active" : ""}`}
                          href="javascript:void(0);"
                          onClick={(e) => {
                            e.preventDefault();
                            setSelectedPeriod("Today");
                            fetchExpenses("today");
                            window.bootstrap.Dropdown.getInstance(
                              document.querySelector("#expensePeriodDropdown")
                            )?.hide();
                          }}
                        >
                          Today
                        </a>
                      </li>

                      {/* Yesterday */}
                      <li>
                        <a
                          className={`dropdown-item ${selectedPeriod === "Yesterday" ? "active" : ""}`}
                          href="javascript:void(0);"
                          onClick={(e) => {
                            e.preventDefault();
                            setSelectedPeriod("Yesterday");
                            fetchExpenses("yesterday");
                            window.bootstrap.Dropdown.getInstance(
                              document.querySelector("#expensePeriodDropdown")
                            )?.hide();
                          }}
                        >
                          Yesterday
                        </a>
                      </li>

                      {/* Weekly */}
                      <li>
                        <a
                          className={`dropdown-item ${selectedPeriod === "Weekly" ? "active" : ""}`}
                          href="javascript:void(0);"
                          onClick={(e) => {
                            e.preventDefault();
                            setSelectedPeriod("Weekly");
                            fetchExpenses("weekly");
                            window.bootstrap.Dropdown.getInstance(
                              document.querySelector("#expensePeriodDropdown")
                            )?.hide();
                          }}
                        > Weekly
                        </a>
                      </li>

                      {/* Monthly */}
                      <li>
                        <a
                          className={`dropdown-item ${selectedPeriod === "Monthly" ? "active" : ""}`}
                          href="javascript:void(0);"
                          onClick={(e) => {
                            e.preventDefault();
                            setSelectedPeriod("Monthly");
                            fetchExpenses("monthly");
                            window.bootstrap.Dropdown.getInstance(
                              document.querySelector("#expensePeriodDropdown")
                            )?.hide();
                          }}
                        >Monthly
                        </a>
                      </li>
                    </ul>
                  </div>
                </div>

              </div>
            </div>

            {/* DataTable */}
            <DataTable
              columns={columns}
              data={dataLoaded ? filteredData : []}
              noDataComponent={dataLoaded ? "No expenses found" : "Loading..."}
              responsive
              striped
              pagination
              persistTableHead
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
          <form
            onSubmit={(e) => {
              e.preventDefault();
              // Apply Filters
              setStatusFilter(tempStatus ? tempStatus.value : "");
              setCategoryFilter(tempCategory ? tempCategory.value : "");

              const start = tempStartDate ? tempStartDate.toISOString().split('T')[0] : "";
              const end = tempEndDate ? tempEndDate.toISOString().split('T')[0] : "";

              setDateFrom(start);
              setDateTo(end);

              // Update global vars for fetch
              if (start && end) {
                // Update the logic to use these dates for fetching
                // Since fetchExpenses reads from local vars passed to it or scope, we need to ensure it uses these.
                // The original code modified 'startDate' and 'endDate' let variables.
                // We will simply pass them to fetchExpenses or trigger it.
              }

              // Trigger Fetch with new dates if present
              // We need to handle the case where fetchExpenses uses 'agentId' etc.
              // We will rely on the useEffect dependency or manual call.

              // Direct manipulation for compatibility with existing fetch
              // NOTE: In React, modifying 'startDate' let variable from props won't work well across renders. 
              // But strictly following original logic:
              if (start && end) {
                // We need to trigger a fetch. The existing useEffect depends on [filter, agentId, startDate, endDate].
                // But startDate/endDate are from location.state.
                // We should update the fetchExpenses to accept custom dates or use state.
                // For now, let's call fetch directly with the new params if possible, 
                // or update the route state? No, simply calling fetchExpenses with specific logic is better.
              }

              // Custom fetch logic:
              // The original logic was: startDate = dateFrom; endDate = dateTo; fetchExpenses();
              // I will preserve that behavior but cleanly.
              const fetchWithDates = async () => {
                // We need to set the internal state so useEffect might trigger? 
                // Actually the original code had a bug: mutating 'startDate' var wouldn't trigger useEffect.
                // It called fetchExpenses() explicitly.

                // We will do the same:
                // Construct url manually in fetchExpenses or pass args? 
                // fetchExpenses() uses module-scope startDate/endDate... wait, no.
                // startDate/endDate are variables in the component body line 18.
                // 'let { agentId, startDate, endDate } = location.state || {};'
                // modifying them works for the closure of that render? No.

                // To fix this properly and keep it dynamic:
                // We will pass the dates to fetchExpenses if available.
              };

              // Hacky but compatible fix:
              // We'll update the 'fetchExpenses' function to check direct args or state.
              // But here, let's just trigger the fetch.

              // Saving to session as per original code
              if (start && end) {
                sessionStorage.setItem(
                  "expenseFilter",
                  JSON.stringify({ agentId, startDate: start, endDate: end })
                );
                // Force a re-navigation or just call fetch?
                // Just call fetch. But fetch reads 'startDate' from scope.
                // We should change fetchExpenses to look at state 'dateFrom/dateTo' OR the props.
              }

              // Close offcanvas
              const offcanvasEl = document.getElementById("customcanvas");
              if (offcanvasEl) {
                const bsOffcanvas = window.bootstrap.Offcanvas.getInstance(offcanvasEl);
                bsOffcanvas?.hide();
              }

              // Trigger a data refresh
              // We will pass the specific dates to a modified fetchExpenses or rely on the updated session?
              // Let's modify fetchExpenses to prioritize 'dateFrom'/'dateTo' state if set.
              // See next step for fetchExpenses modification.
              // fetchExpenses(); // Relying on useEffect
            }}
          >
            {/* Status Filter */}
            <div className="mb-3">
              <label className="form-label">Status</label>
              <Select
                options={[
                  { value: "approved", label: "Approved" },
                  { value: "rejected", label: "Rejected" },
                  { value: "pending", label: "Pending" },
                ]}
                value={tempStatus}
                onChange={setTempStatus}
                placeholder="Select Status"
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

            {/* Category Filter */}
            <div className="mb-3">
              <label className="form-label">Category</label>
              <Select
                options={[
                  { value: "Travel", label: "Travel" },
                  { value: "Food", label: "Food" },
                  { value: "Fuel", label: "Fuel" },
                  { value: "Accommodation", label: "Accommodation" },
                  { value: "Other", label: "Other" },
                ]}
                value={tempCategory}
                onChange={setTempCategory}
                placeholder="Select Category"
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

            {/* Date Range Filter */}
            <div className="mb-4">
              <label className="form-label" style={{ fontWeight: 500 }}>Date Range</label>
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

            <div className="offcanvas-footer mt-3">
              <div className="row g-2">
                <div className="col-6">
                  <button
                    type="button"
                    className="btn btn-outline-white w-100"
                    onClick={() => {
                      setTempStatus(null);
                      setTempCategory(null);
                      setTempDateRange([null, null]);
                      setStatusFilter("");
                      setCategoryFilter("");
                      setDateFrom("");
                      setDateTo("");
                      fetchExpenses("all");
                    }}
                  >
                    Reset
                  </button>
                </div>
                <div className="col-6">
                  <button
                    type="submit"
                    className="btn btn-primary w-100"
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

      {/* Reject Modal */}
      <div id="reject_modal" className="modal fade">
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">Reject Expense</h5>
              <button
                type="button"
                className="btn-close"
                data-bs-dismiss="modal"
              ></button>
            </div>
            <div className="modal-body">
              <label>Reason for rejection</label>
              <textarea
                className="form-control"
                id="reject_reason"
                placeholder="Enter reason"
              />
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" data-bs-dismiss="modal">
                Cancel
              </button>
              <button
                className="btn btn-danger"
                data-bs-dismiss="modal"
                onClick={() => {
                  const reason = document.getElementById("reject_reason").value;
                  handleApproveReject(selectedExpense.id, false, reason);
                }}
              >
                Reject
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* View Expense Modal */}
      <div
        className="modal fade"
        id="viewExpenseModal"
        tabIndex="-1"
        aria-hidden="true"
      >
        <div className="modal-dialog modal-dialog-centered modal-lg">
          <div className="modal-content border-0 shadow rounded-4">
            <div className="modal-header bg-light border-bottom">
              <h4 className="modal-title fw-bold text-dark">Expense Details</h4>
              <button
                type="button"
                className="btn-close"
                data-bs-dismiss="modal"
              ></button>
            </div>

            <div className="modal-body bg-white p-4">
              {viewExpense ? (
                <>
                  <div className="row gy-3">
                    <div className="col-md-4 d-flex align-items-center">
                      <i className="isax isax-user-edit fs-cust-icon text-primary me-2"></i>
                      <div>
                        <small className="text-muted d-block">
                          {viewExpense.status === "rejected" ? "Rejected By" : "Approved By"}
                        </small>
                        <span className="fw-semibold text-black">
                          {viewExpense.status === "rejected"
                            ? viewExpense.rejected_by_name || viewExpense.approved_by || "---"
                            : viewExpense.approved_by_name || viewExpense.approved_by || "---"}
                        </span>
                      </div>
                    </div>
                    <div className="col-md-4 d-flex align-items-center">
                      <i className="isax isax-barcode fs-cust-icon text-primary me-2"></i>
                      <div>
                        <small className="text-muted d-block">
                          Expense Code
                        </small>
                        <span className="fw-semibold text-black">
                          {viewExpense.expense_code}
                        </span>
                      </div>
                    </div>

                    <div className="col-md-4 d-flex align-items-center">
                      <i className="isax isax-calendar-1 fs-cust-icon text-success me-2"></i>
                      <div>
                        <small className="text-muted d-block">
                          Expense Date
                        </small>
                        <span className="fw-semibold text-black">
                          {new Date(
                            viewExpense.expense_date
                          ).toLocaleDateString("en-IN")}
                        </span>
                      </div>
                    </div>

                    <div className="col-md-4 d-flex align-items-center">
                      <i
                        className={`isax ${viewExpense.status === "approved"
                          ? "isax-verify text-success"
                          : viewExpense.status === "rejected"
                            ? "isax-close-circle text-danger"
                            : "isax-clock text-warning"
                          } fs-cust-icon me-2`}
                      ></i>
                      <div>
                        <small className="text-muted d-block">Status</small>
                        <span
                          className={`fw-semibold text-capitalize ${viewExpense.status === "approved"
                            ? "text-success"
                            : viewExpense.status === "rejected"
                              ? "text-danger"
                              : "text-warning"
                            }`}
                        >
                          {viewExpense.status || "Pending"}
                        </span>
                      </div>
                    </div>






                    <div className="col-md-4 d-flex align-items-center">
                      <i className="isax isax-money-4 fs-cust-icon text-danger me-2"></i>
                      <div>
                        <small className="text-muted d-block">Amount</small>
                        <span className="fw-bold text-black">
                          ₹{viewExpense.amount}
                        </span>
                      </div>
                    </div>

                    <div className="col-md-8 d-flex align-items-start">
                      <i className="isax isax-document-text-1 fs-cust-icon text-secondary me-2 mt-1"></i>
                      <div>
                        <small className="text-muted d-block">
                          Description
                        </small>
                        <span className="fw-semibold text-black">
                          {viewExpense.description || "—"}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Rejection Reason */}
                  {viewExpense.status?.toUpperCase() === "REJECTED" &&
                    viewExpense.rejection_reason && (
                      <div className="alert alert-danger mt-3 py-2 px-3 rounded-2">
                        <strong>Rejection Reason:</strong>{" "}
                        {viewExpense.rejection_reason}
                      </div>
                    )}

                  {/* Attachment Section */}
                  {viewExpense && viewExpense.receipt_image_urls && (
                    <div className="mt-4">
                      <h6 className="fw-semibold mb-2">
                        <i className="isax isax-attachment text-primary me-2"></i>
                        View Attachments
                      </h6>

                      <div className="list-group">
                        {getReceiptImages(viewExpense).map((file, index) => {
                          const fileUrl = `http://localhost:3000/uploads/expenses/${file}`;
                          const isPdf = file.toLowerCase().endsWith(".pdf");

                          return (
                            <div
                              key={index}
                              className="list-group-item gap-2 d-flex justify-content-between align-items-center"
                            >
                              <div className="d-flex align-items-center">
                                <i
                                  className={`isax ${isPdf
                                    ? "isax-document-text"
                                    : "isax-gallery"
                                    }  text-secondary me-2`}
                                ></i>
                                <span
                                  className="text-truncate"
                                  style={{ maxWidth: "180px" }}
                                >
                                  {file}
                                </span>
                              </div>

                              <div className="d-flex gap-2">
                                {/* Preview Button */}
                                <button
                                  className="btn btn-sm btn-outline-primary"
                                  onClick={() =>
                                    setPreviewImage({ url: fileUrl, isPdf })
                                  }
                                >
                                  <i className="isax isax-eye"></i>
                                </button>

                                {/* Download Button */}
                                <button
                                  className="btn btn-sm btn-outline-success"
                                  onClick={() => {
                                    const link = document.createElement("a");
                                    link.href = fileUrl;
                                    link.download = file;
                                    document.body.appendChild(link);
                                    link.click();
                                    document.body.removeChild(link);
                                  }}
                                >
                                  <i className="isax isax-import"></i>
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Preview Modal */}
                  {previewImage && (
                    <div
                      className="modal fade show d-block"
                      tabIndex="-1"
                      aria-hidden="true"
                      style={{ backgroundColor: "rgba(0,0,0,0.6)" }}
                    >
                      <div className="modal-dialog modal-dialog-centered modal-lg">
                        <div className="modal-content border-0 shadow-lg">
                          <div className="modal-header">
                            <h5 className="modal-title">Attachment Preview</h5>
                            <button
                              type="button"
                              className="btn-close"
                              onClick={() => setPreviewImage(null)}
                            ></button>
                          </div>
                          <div className="modal-body text-center">
                            {previewImage.isPdf ? (
                              <iframe
                                src={previewImage.url}
                                title="PDF Preview"
                                className="w-100 border rounded"
                                style={{ height: "500px" }}
                              ></iframe>
                            ) : (
                              <img
                                src={previewImage.url}
                                alt="Preview"
                                className="img-fluid border rounded"
                                style={{ maxHeight: "500px" }}
                              />
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <p className="text-muted">No expense selected</p>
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
    </div>
  );
};

export default ExpenseClaimsFrom;
