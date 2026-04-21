import { useLocation } from "react-router-dom";
import React, { useState, useEffect } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import DataTable from "react-data-table-component";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";

const ExpenseClaimsFrom = () => {
  const location = useLocation();
  let { agentId, startDate, endDate } = location.state || {};
  const [data, setData] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedExpense, setSelectedExpense] = useState(null);
  const [showReceipt, setShowReceipt] = useState(false);
  const [viewExpense, setViewExpense] = useState(null);
  const [dataLoaded, setDataLoaded] = useState(false);
  const [filter, setFilter] = useState("all");


  if (!agentId) {
    const stored = sessionStorage.getItem("expenseFilter");
    if (stored) {
      ({ agentId, startDate, endDate } = JSON.parse(stored));

    }
  }

  // Fetch data from API
  useEffect(() => {
    if (!agentId) {
      toast.error("Please select an agent first");
      return;
    }

    fetchExpenses(filter);
  }, [filter, agentId, startDate, endDate]);

  const fetchExpenses = async (filter = "all") => {
    setDataLoaded(false);
    try {
      const staticData = [
        {
          id: 1,
          agent_id: "EMP001",
          expense_code: "EXP-101",
          expense_date: "2025-09-01",
          category: "Travel",
          amount: 2500,
          description: "Taxi fare for client meeting",
          status: "pending",
          approved_by: null,
          approved_by_name: null,
          rejection_reason: null,
          receipt_image_urls: "receipt1.jpg",
        },
        {
          id: 2,
          agent_id: "EMP002",
          expense_code: "EXP-102",
          expense_date: "2025-09-02",
          category: "Food",
          amount: 1200,
          description: "Team lunch",
          status: "approved",
          approved_by: 1,
          approved_by_name: "Manager",
          rejection_reason: null,
          receipt_image_urls: "receipt2.jpg",
        },

        {
          id: 3,
          agent_id: "EMP003",
          expense_code: "EXP-103",
          expense_date: "2025-09-03",
          category: "Stationary",
          amount: 500,
          description: "Office supplies",
          status: "rejected",
          approved_by: 1,
          approved_by_name: "Manager",
          rejection_reason: "Not business-related",
          receipt_image_urls: null,
        },
      ];

      setData(staticData);
      setDataLoaded(true);
    } catch (error) {
      console.error("Failed to load static data:", error);
      toast.error("Error loading static data");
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

  // Approve/Reject
  const handleApproveReject = async (id, approved, rejection_reason = "") => {
    try {
      const payload = {
        approved,
        approved_by: 1, // TODO: replace with logged-in manager/agent ID
      };
      if (!approved) {
        payload.rejection_reason = rejection_reason;
      }

      const response = await axios.post(`http://localhost:7000/api/expenses/${id}/approve`, payload, { withCredentials: true });
      toast.success(response.data.message);

      setData((prev) =>
        prev.map((exp) =>
          exp.id === id
            ? {
              ...exp,
              status: approved ? "approved" : "rejected",
              rejection_reason: rejection_reason || null,
            }
            : exp

        )
      );
      setSelectedExpense(null);
    } catch (error) {
      console.error("Error approving/rejecting expense:", error.response?.data || error);
      toast.error("Action failed");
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
      selector: (row) => row.agent_id,
      sortable: true,
      width: "110px",
    },
    {
      name: "Expense Code",
      selector: (row) => row.expense_code,
      sortable: true,
      width: "160px",
    },
    {
      name: "Date",
      selector: (row) => row.expense_date,
      sortable: true,
    },
    {
      name: "Category",
      selector: (row) => row.category,
      sortable: true,
    },
    {
      name: "Amount",
      selector: (row) => `₹${row.amount}`,
      sortable: true,
    },
    {
      name: "Description",
      selector: (row) => row.description,
    },
    {
      name: "Status",
      cell: (row) =>
        row.status === "pending" ? (
          <div className="dropdown">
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
                  className="dropdown-item text-success"
                  onClick={() => handleApproveReject(row.id, true)}
                >
                  <i className="bi bi-check-circle me-2"></i> Approve
                </button>
              </li>
              <li>
                <button
                  className="dropdown-item text-danger"
                  data-bs-toggle="modal"
                  data-bs-target="#reject_modal"
                  onClick={() => setSelectedExpense(row)}
                >
                  <i className="bi bi-x-circle me-2"></i> Reject
                </button>
              </li>
            </ul>
          </div>
        ) : (
          <span
            className={`badge px-3 py-2 fw-semibold ${row.status === "approved"
              ? "bg-success"
              : row.status === "rejected"
                ? "bg-danger"
                : "bg-secondary"
              }`}
          >
            {row.status.charAt(0).toUpperCase() + row.status.slice(1)}
          </span>
        ),
      width: "160px",
    },
    {
      name: "Action",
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
      width: "100px",
      center: true,
    },
  ];

  const exportToPDF = () => {
    try {
      const doc = new jsPDF();
      doc.setFontSize(20);
      doc.text('Expense Claims', 14, 22);
      doc.setFontSize(10);
      doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 30);

      const tableColumns = [
        'S.No',
        'Agent ID',
        'Expense Code',
        'Date',
        'Category',
        'Amount',
        'Description',
        'Status'
      ];

      const tableData = filteredData.map((expense, index) => [
        index + 1,
        expense.agent_id || '',
        expense.expense_code || '',
        expense.expense_date || '',
        expense.category || '',
        `₹${expense.amount}` || '',
        expense.description || '',
        expense.status || ''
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

      doc.save(`expenses_${new Date().toISOString().split('T')[0]}.pdf`);
      toast.success("PDF exported successfully!");

    } catch (error) {
      console.error('Error exporting PDF:', error);
      toast.error("Failed to export PDF!");
    }
  };

  const exportToExcel = () => {
    try {

      const excelData = filteredData.map((expense, index) => ({
        'S.No': index + 1,
        'Agent ID': expense.agent_id || '',
        'Expense Code': expense.expense_code || '',
        'Date': expense.expense_date || '',
        'Category': expense.category || '',
        'Amount': `₹${expense.amount}` || '',
        'Description': expense.description || '',
        'Status': expense.status || ''
      }));

      const ws = XLSX.utils.json_to_sheet(excelData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Expenses');

      const colWidths = Object.keys(excelData[0] || {}).map(key => ({ wch: key.length + 5 }));
      ws['!cols'] = colWidths;

      XLSX.writeFile(wb, `expenses_${new Date().toISOString().split('T')[0]}.xlsx`);
      toast.success("Excel file exported successfully!");

    } catch (error) {
      console.error('Error exporting Excel:', error);
      toast.error("Failed to export Excel file!");
    }
  };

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
          <div className="card-body">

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
                <div className="d-flex gap-2">

                  <button onClick={exportToPDF} className="btn btn-outline-danger d-flex align-items-center">
                    <i className="isax isax-document me-2"></i> Export PDF
                  </button>
                  <button onClick={exportToExcel} className="btn btn-outline-success d-flex align-items-center">
                    <i className="isax isax-document-text me-2"></i> Export Excel
                  </button>
                  <div className="dropdown">
                    <button
                      className="btn btn-outline-primary dropdown-toggle d-flex align-items-center"
                      type="button"
                      id="filterDropdown"
                      data-bs-toggle="dropdown"
                      aria-expanded="false"
                    >
                      {filter === "all" ? "All" : filter === "weekly" ? "Weekly" : "Monthly"}
                    </button>
                    <ul className="dropdown-menu" aria-labelledby="filterDropdown">
                      <li>
                        <a
                          className={`dropdown-item ${filter === "all" ? "active" : ""}`}
                          href="javascript:void(0);"
                          onClick={(e) => {
                            e.preventDefault();
                            setFilter("all");
                            const dropdown = window.bootstrap.Dropdown.getInstance(document.querySelector("#filterDropdown"));
                            dropdown?.hide();
                          }}
                        >
                          All
                        </a>
                      </li>
                      <li>
                        <a
                          className={`dropdown-item ${filter === "weekly" ? "active" : ""}`}
                          href="javascript:void(0);"
                          onClick={(e) => {
                            e.preventDefault();
                            setFilter("weekly");
                            const dropdown = window.bootstrap.Dropdown.getInstance(document.querySelector("#filterDropdown"));
                            dropdown?.hide();
                          }}
                        >
                          Weekly
                        </a>
                      </li>
                      <li>
                        <a
                          className={`dropdown-item ${filter === "monthly" ? "active" : ""}`}
                          href="javascript:void(0);"
                          onClick={(e) => {
                            e.preventDefault();
                            setFilter("monthly");
                            const dropdown = window.bootstrap.Dropdown.getInstance(document.querySelector("#filterDropdown"));
                            dropdown?.hide();
                          }}
                        >
                          Monthly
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
          <form action="#">
            <div className="mb-3">
              <label className="form-label">Agent Id</label>
              <div className="dropdown">
                <a
                  href="javascript:void(0);"
                  className="dropdown-toggle btn btn-lg bg-light d-flex align-items-center justify-content-start fs-13 fw-normal border"
                  data-bs-toggle="dropdown"
                  data-bs-auto-close="outside"
                  aria-expanded="true"
                >
                  Select
                </a>
                <div className="dropdown-menu shadow-lg w-100 dropdown-info">
                  <div className="mb-3">
                    <div className="input-icon-start position-relative">
                      <span className="input-icon-addon fs-12">
                        <i className="isax isax-search-normal"></i>
                      </span>
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        placeholder="Search"
                      />
                    </div>
                  </div>

                  <ul className="mb-3">
                    <li className="d-flex align-items-center justify-content-between mb-3">
                      <label className="d-inline-flex align-items-center text-gray-9">
                        <input
                          className="form-check-input select-all m-0 me-2"
                          type="checkbox"
                        />
                        Select All
                      </label>
                      <a
                        href="javascript:void(0);"
                        className="link-danger fw-medium text-decoration-underline"
                      >
                        Reset
                      </a>
                    </li>

                    <li>
                      <label className="dropdown-item px-2 d-flex align-items-center text-dark">
                        <input className="form-check-input m-0 me-2" type="checkbox" />
                        <span className="avatar avatar-sm rounded-circle me-2">
                          <img
                            src="assets/img/products/product-01.jpg"
                            className="flex-shrink-0 rounded-circle"
                            alt="img"
                          />
                        </span>
                        Apple iPhone 15
                      </label>
                    </li>

                    <li>
                      <label className="dropdown-item px-2 d-flex align-items-center text-dark">
                        <input className="form-check-input m-0 me-2" type="checkbox" />
                        <span className="avatar avatar-sm rounded-circle me-2">
                          <img
                            src="assets/img/products/product-02.jpg"
                            className="flex-shrink-0 rounded-circle"
                            alt="img"
                          />
                        </span>
                        Dell XPS 13 9310
                      </label>
                    </li>

                    <li>
                      <label className="dropdown-item px-2 d-flex align-items-center text-dark">
                        <input className="form-check-input m-0 me-2" type="checkbox" />
                        <span className="avatar avatar-sm rounded-circle me-2">
                          <img
                            src="assets/img/products/product-03.jpg"
                            className="flex-shrink-0 rounded-circle"
                            alt="img"
                          />
                        </span>
                        Bose QuietComfort 45
                      </label>
                    </li>

                    <li>
                      <label className="dropdown-item px-2 d-flex align-items-center text-dark">
                        <input className="form-check-input m-0 me-2" type="checkbox" />
                        <span className="avatar avatar-sm rounded-circle me-2">
                          <img
                            src="assets/img/products/product-04.jpg"
                            className="flex-shrink-0 rounded-circle"
                            alt="img"
                          />
                        </span>
                        Nike Dri-FIT T-shirt
                      </label>
                    </li>

                    <li>
                      <label className="dropdown-item px-2 d-flex align-items-center text-dark">
                        <input className="form-check-input m-0 me-2" type="checkbox" />
                        <span className="avatar avatar-sm rounded-circle me-2">
                          <img
                            src="assets/img/products/product-05.jpg"
                            className="flex-shrink-0 rounded-circle"
                            alt="img"
                          />
                        </span>
                        Adidas Ultraboost 22 Running Shoe
                      </label>
                    </li>

                    <li>
                      <label className="dropdown-item px-2 d-flex align-items-center text-dark">
                        <input className="form-check-input m-0 me-2" type="checkbox" />
                        <span className="avatar avatar-sm rounded-circle me-2">
                          <img
                            src="assets/img/products/product-06.jpg"
                            className="flex-shrink-0 rounded-circle"
                            alt="img"
                          />
                        </span>
                        Samsung French Door Refrigerator
                      </label>
                    </li>
                  </ul>

                  <div className="row g-2">
                    <div className="col-6">
                      <a
                        href="#"
                        className="btn btn-outline-white w-100 close-filter"
                      >
                        Cancel
                      </a>
                    </div>
                    <div className="col-6">
                      <a href="#" className="btn btn-primary w-100">
                        Select
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </div>



            <div>
              <label className="form-label">Date Range</label>
              <div className="input-group position-relative">
                <input
                  type="text"
                  className="form-control date-range bookingrange rounded-end"
                />
                <span className="input-icon-addon fs-16 text-gray-9">
                  <i className="isax isax-calendar-2"></i>
                </span>
              </div>
            </div>

            <div className="offcanvas-footer">
              <div className="row g-2">
                <div className="col-6">
                  <a href="#" className="btn btn-outline-white w-100">
                    Reset
                  </a>
                </div>
                <div className="col-6">
                  <button
                    data-bs-dismiss="offcanvas"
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


      {/* Reject Modal */}
      <div id="reject_modal" className="modal fade">
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">Reject Expense</h5>
              <button type="button" className="btn-close" data-bs-dismiss="modal"></button>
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

      {/* View Expense Modal (styled like Vehicle Details) */}
      <div
        className="modal fade"
        id="viewExpenseModal"
        tabIndex="-1"
        aria-hidden="true"
      >
        <div className="modal-dialog modal-dialog-centered modal-lg">
          <div className="modal-content shadow border-0 rounded-3">

            {/* HEADER - compact spacing */}
            <div className="d-flex justify-content-between align-items-center px-3 py-2 border-bottom">
              <h5 className="fw-bold mb-0">Expense Details</h5>
              <button
                type="button"
                className="btn-close btn-close-modal custom-btn-close"
                data-bs-dismiss="modal"
              >
                <i className="fa-solid fa-x"></i>
              </button>
            </div>

            {/* EXPENSE CODE + AMOUNT + STATUS */}
            <div className="px-4 py-3 border-bottom d-flex align-items-center gap-3">
              <div
                className="rounded-circle bg-primary d-flex justify-content-center align-items-center"
                style={{ width: 50, height: 50, color: "#fff", fontSize: "20px" }}
              >
                <i className="isax isax-receipt"></i>
              </div>
              <div>
                <h6 className="mb-0 fw-semibold">{viewExpense?.expense_code}</h6>
                <small className="text-muted">{viewExpense?.category}</small>
              </div>
              <div className="ms-auto d-flex gap-2 align-items-center">
                <span className="badge bg-light text-dark">₹{viewExpense?.amount}</span>
                <span
                  className={`badge ${viewExpense?.status === "approved"
                    ? "bg-success-subtle text-success"
                    : viewExpense?.status === "rejected"
                      ? "bg-danger-subtle text-danger"
                      : "bg-warning-subtle text-warning"
                    }`}
                >
                  {viewExpense?.status || "-"}
                </span>
              </div>
            </div>

            {/* TABLE DATA */}
            <div className="table-responsive px-4 py-2">
              <table className="table mb-0 align-middle">
                <tbody>
                  <tr>
                    <th className="w-25 text-muted">Expense Date</th>
                    <td>{viewExpense?.expense_date ? new Date(viewExpense.expense_date).toLocaleDateString("en-IN") : "-"}</td>
                  </tr>

                  <tr>
                    <th className="text-muted">Approved By</th>
                    <td>{viewExpense?.approved_by_name || "---"}</td>
                  </tr>

                  <tr>
                    <th className="text-muted">Description</th>
                    <td>{viewExpense?.description || "—"}</td>
                  </tr>

                  {viewExpense?.status === "rejected" && (
                    <tr>
                      <th className="text-muted">Rejection Reason</th>
                      <td className="text-danger fw-semibold">{viewExpense?.rejection_reason}</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* ATTACHMENT + VIEW RECEIPT - below description */}
            <div className="px-4 py-3 border-top d-flex justify-content-between align-items-center">
              <div className="col-md-3 ">

                <h6 className="mb-0 fw-semibold">Attachment</h6>
              </div>

              {viewExpense?.receipt_image_urls ? (
                <div className="col-md-9 gap-2 cust-height-01">
                  <button
                    onClick={() => setShowReceipt(true)}
                    className="btn btn-view-receipt mb-2">

                    <i className="isax isax-attach me-2"></i> View Receipt
                  </button>
                </div>
              ) : (
                <span className="text-muted small">No Receipt Available</span>
              )}

            </div>

            {/* FOOTER */}
            <div className="modal-footer py-2">
              <button
                type="button"
                className="btn btn-secondary"
                data-bs-dismiss="modal"
              >
                Close
              </button>
            </div>

          </div>
        </div>
      </div>

      {/* Receipt Modal */}
      {
        viewExpense && showReceipt && viewExpense.receipt_image_urls && (
          <div
            className="modal fade show d-block"
            tabIndex="-1"
            aria-hidden="true"
            style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
          >
            <div className="modal-dialog modal-dialog-centered modal-md">
              <div className="modal-content border-0 shadow">
                <div className="modal-header">
                  <h5 className="modal-title">Receipt</h5>
                  <button
                    type="button"
                    className="btn-close"
                    onClick={() => setShowReceipt(false)}
                  ></button>
                </div>
                <div className="modal-body text-center">
                  <img
                    src={`http://localhost:3000/uploads/expenses/${cleanFileName(
                      viewExpense.receipt_image_urls
                    )}`}
                    alt="Receipt"
                    className="img-fluid border rounded"
                    style={{ maxHeight: "500px" }}
                  />
                </div>
              </div>
            </div>
          </div>
        )
      }
    </div >
  );
};

export default ExpenseClaimsFrom;
