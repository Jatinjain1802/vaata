import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import axios from "axios";
import DataTable from "react-data-table-component";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import Select from "react-select";
import { showSuccessToast, showErrorToast } from "../../utils/customToast";


export default function InventoryHistory() {
  const { id } = useParams();

  const [historyDetails, setHistoryDetails] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);

  const [tempStartDate, setTempStartDate] = useState(null);
  const [tempEndDate, setTempEndDate] = useState(null);

  const [typeFilter, setTypeFilter] = useState([]);
  const [tempTypeFilter, setTempTypeFilter] = useState([]);

  const [isFilterActive, setIsFilterActive] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [selectedRow, setSelectedRow] = useState(null);

  useEffect(() => {
    const fetchHistory = async () => {
      if (!id) return;

      try {
        setLoading(true);
        const res = await axios.get(`http://localhost:7000/api/products/history/get/${id}`, { withCredentials: true });
        setHistoryDetails(res.data || []);
      } catch (err) {
        console.error("Error fetching history:", err);
        setHistoryDetails([]);
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, [id]);

  const handleSearch = (e) => {
    setSearchTerm(e.target.value || "");
  };

  const handleFilterSubmit = (e) => {
    e.preventDefault();

    setStartDate(tempStartDate);
    setEndDate(tempEndDate);
    setTypeFilter(tempTypeFilter);
    setIsFilterActive(true);

    const offcanvas = document.getElementById("filter_offcanvas");
    if (offcanvas) {
      const bsOffcanvas =
        window.bootstrap.Offcanvas.getInstance(offcanvas);
      bsOffcanvas?.hide();
    }
  };

  const handleView = (row) => {
    setSelectedRow(row);
    setShowModal(true);
  };

  const handleFilterReset = () => {
    setTempStartDate(null);
    setTempEndDate(null);
    setStartDate(null);
    setEndDate(null);
    setTempTypeFilter([]);
    setTypeFilter([]);
    setIsFilterActive(false);
  };

  const typeOptions = [
    { value: "IN", label: "IN" },
    { value: "OUT", label: "OUT" },
  ];

  const filtered = historyDetails.filter((h) => {
    const matchesSearch = [
      h.product_name,
      h.product_code,
      h.transaction_type,
      h.reference,
      h.notes,
    ]
      .join(" ")
      .toLowerCase()
      .includes(searchTerm.toLowerCase());

    const createdDate = new Date(h.created_at);

    const from = startDate
      ? new Date(
        startDate.getFullYear(),
        startDate.getMonth(),
        startDate.getDate(),
        0,
        0,
        0
      )
      : null;

    const to = endDate
      ? new Date(
        endDate.getFullYear(),
        endDate.getMonth(),
        endDate.getDate(),
        23,
        59,
        59
      )
      : null;

    const matchesFromDate = from ? createdDate >= from : true;
    const matchesToDate = to ? createdDate <= to : true;

    const matchesType =
      typeFilter.length > 0
        ? typeFilter.some((t) => {
          const type = (h.transaction_type || "").toLowerCase();

          if (t === "IN") return type.includes("in");
          if (t === "OUT") return type.includes("out");

          return false;
        })
        : true;

    return (
      matchesSearch &&
      matchesFromDate &&
      matchesToDate &&
      matchesType
    );
  });

  const exportToPDF = () => {
    try {
      const doc = new jsPDF();
      doc.text("Product Stock History", 14, 22);

      const tableData = filtered.map((h, i) => [
        i + 1,
        h.product_name,
        h.product_code,
        new Date(h.created_at).toLocaleString(),
        h.transaction_type,
        h.stock_qty_adj,
        h.stock_before,
        h.stock_after,
        h.reference || "-",
        h.notes || "-",
      ]);

      autoTable(doc, {
        head: [
          [
            "S.No",
            "Name",
            "Code",
            "Date",
            "Type",
            "Adj",
            "Stock Before",
            "Current Stock",
            "Reference",
            "Notes",
          ],
        ],
        body: tableData,
        startY: 28,
      });

      doc.save(`inventory_history_${id}.pdf`);

      // ✅ SHOW SUCCESS TOAST
      showSuccessToast("PDF exported successfully!");
    } catch (error) {
      console.error("Error exporting PDF:", error);

      // ❌ SHOW ERROR TOAST
      showErrorToast("Failed to export PDF!");
    }
  };


  const exportToExcel = () => {
    try {
      const data = filtered.map((h, i) => ({
        "S.No": i + 1,
        Name: h.product_name,
        Code: h.product_code,
        Date: new Date(h.created_at).toLocaleString(),
        Type: h.transaction_type,
        Adj: h.stock_qty_adj,
        "Stock Before": h.stock_before,
        "Current Stock": h.stock_after,
        Reference: h.reference || "-",
        Notes: h.notes || "-",
      }));

      const ws = XLSX.utils.json_to_sheet(data);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "History");
      XLSX.writeFile(wb, `inventory_history_${id}.xlsx`);

      // ✅ SHOW SUCCESS TOAST
      showSuccessToast("Excel file exported successfully!");
    } catch (error) {
      console.error("Error exporting Excel:", error);

      // ❌ SHOW ERROR TOAST
      showErrorToast("Failed to export Excel file!");
    }
  };


  const columns = [
    {
      name: "S.No",
      selector: (row, i) => i + 1,
      width: "80px",
    },
    {
      name: "Name",
      selector: (row) => row.product_name,
      sortable: true,
    },
    {
      name: "Code",
      selector: (row) => row.product_code,
      sortable: true,
    },
    {
      name: "Date",
      selector: (row) =>
        new Date(row.created_at).toLocaleString(),
      sortable: true,
    },
    {
      name: "Type",
      width: "90px",
      cell: (row) => (
        <span
          className={`badge ${row.transaction_type === "IN"
            ? "badge-soft-success"
            : "badge-soft-danger"
            }`}
        >
          {row.transaction_type}
        </span>
      ),
    },

    {
      name: "Adj",
      selector: (row) => row.stock_qty_adj,
    },
    {
      name: "Stock Before",
      selector: (row) => row.stock_before,
    },
    {
      name: "Current Stock",
      selector: (row) => row.stock_after,
    },
    {
      name: "Action",
      cell: (row) => (
        <div className="d-flex action-item">
          <button
            className="dropdown-item d-flex align-items-center"
            data-bs-toggle="modal"
            data-bs-target="#view_modal"
            onClick={() => handleView(row)}
            title="View"
          >
            <i className="isax isax-eye me-0"></i>
          </button>
        </div>
      ),
    }

  ];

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
    cells: {
      style: {
        paddingTop: "12px",
        paddingBottom: "12px",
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
            <h5 className="mb-0">
              <i className="isax isax-clock5 me-2"></i>
              Product Stock History
            </h5>

            <div>
              <Link
                to="/inventory"
                className="btn btn-sm btn-outline-white me-2"
              >
                <i className="isax isax-arrow-left me-1"></i>Back
              </Link>
            </div>
          </div>

          <div className="card-body">
            <div className="d-flex align-items-center justify-content-between mb-3">
              <div className="d-flex align-items-center flex-wrap gap-2">
                <div
                  className="position-relative"
                  style={{ maxWidth: 400 }}
                >
                  <input
                    type="text"
                    className="form-control ps-5"
                    placeholder="Search..."
                    value={searchTerm}
                    onChange={handleSearch}
                  />
                  <i className="isax isax-search-normal position-absolute top-50 start-0 translate-middle-y ms-3 text-muted"></i>
                </div>

                <button
                  className="btn btn-outline-white fw-normal d-inline-flex align-items-center"
                  data-bs-toggle="offcanvas"
                  data-bs-target="#filter_offcanvas"
                >
                  <i className="isax isax-filter me-1"></i>
                  Filter
                </button>
              </div>

              <div className="d-flex gap-2">
                <button
                  onClick={exportToPDF}
                  className="btn btn-outline-danger"
                >
                  <i className="isax isax-document me-2"></i>
                  Export PDF
                </button>

                <button
                  onClick={exportToExcel}
                  className="btn btn-outline-success"
                >
                  <i className="isax isax-document-text me-2"></i>
                  Export Excel
                </button>
              </div>
            </div>

            <DataTable
              columns={columns}
              data={filtered}
              progressPending={loading}
              pagination
              highlightOnHover
              responsive
              customStyles={customStyles}
            />
          </div>
        </div>
      </div>

      {/* Filter Offcanvas */}
      <div
        className="offcanvas offcanvas-offset offcanvas-end"
        id="filter_offcanvas"
        tabIndex="-1"
      >
        <div className="offcanvas-header border-bottom">
          <h6 className="offcanvas-title">Filters</h6>
          <button
            type="button"
            className="btn-close btn-close-modal custom-btn-close"
            data-bs-dismiss="offcanvas"
            aria-label="Close"
          >
            <i className="fa-solid fa-x"></i>
          </button>
        </div>

        <div className="offcanvas-body">
          <form onSubmit={handleFilterSubmit}>
            <div className="mb-3">
              <label className="form-label">Type</label>

              <Select
                isMulti
                options={typeOptions}
                value={
                  tempTypeFilter.length > 0
                    ? typeOptions.filter((t) =>
                      tempTypeFilter.includes(t.value)
                    )
                    : []
                }
                onChange={(selected) =>
                  setTempTypeFilter(
                    selected ? selected.map((s) => s.value) : []
                  )
                }
                placeholder="Select Type..."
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

            <div className="mb-4">
              <label className="form-label fw-medium">
                Filter by Date
              </label>

              <div className="row g-2">
                <div className="col-6">
                  <label className="form-label small text-muted mb-1">
                    From Date
                  </label>

                  <DatePicker
                    selected={tempStartDate}
                    onChange={(date) => setTempStartDate(date)}
                    selectsStart
                    startDate={tempStartDate}
                    endDate={tempEndDate}
                    placeholderText="Select"
                    className="form-control"
                    dateFormat="dd MMM yyyy"
                  />
                </div>

                <div className="col-6">
                  <label className="form-label small text-muted mb-1">
                    To Date
                  </label>

                  <DatePicker
                    selected={tempEndDate}
                    onChange={(date) => setTempEndDate(date)}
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

            <div className="offcanvas-footer">
              <div className="row g-2 mt-4">
                <div className="col-6">
                  <button
                    type="button"
                    className="btn btn-outline-white w-100"
                    onClick={handleFilterReset}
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

      {/* View Modal */}
      {showModal && selectedRow && (
        <div className="modal fade show d-block" tabIndex="-1" style={{ backgroundColor: "rgba(0,0,0,0.5)" }}>
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content border-0 shadow rounded-4">

              {/* Header */}
              <div className="modal-header  border-bottom">
                <h5 className="modal-title fw-bold">Inventory History Details</h5>
                <button type="button" className="btn-close" onClick={() => setShowModal(false)}></button>
              </div>

              {/* Body */}
              <div className="modal-body">

                {/* Order No / Product Name Highlight */}
                <div className="d-flex justify-content-between align-items-center mb-4 pb-2 border-bottom">
                  <div>
                    <small className="text-muted d-block">Product ID</small>
                    <h4 className="mb-0 text-primary fw-bold">
                      {selectedRow.product_name}
                    </h4>
                  </div>

                  {/* IN / OUT Badge */}
                  <span
                    className={`badge ${selectedRow.transaction_type?.toUpperCase() === "IN"
                      ? "bg-success"
                      : selectedRow.transaction_type?.toUpperCase() === "OUT"
                        ? "bg-danger"
                        : "bg-secondary"
                      }`}
                    style={{ padding: "10px 20px", fontSize: "15px" }}
                  >
                    {selectedRow.transaction_type?.toUpperCase()}
                  </span>
                </div>

                <div className="row">

                  {/* Left Column */}
                  <div className="col-md-6">
                    <h6 className="mb-3 fw-bold text-primary">Product Information</h6>
                    <div className="table-responsive">
                      <table className="table table-bordered table-sm">
                        <tbody>
                          <tr>
                            <td className="bg-light fw-semibold" style={{ width: '40%' }}>Product Code</td>
                            <td>{selectedRow.product_code}</td>
                          </tr>
                          <tr>
                            <td className="bg-light fw-semibold">Date</td>
                            <td>{new Date(selectedRow.created_at).toLocaleString()}</td>
                          </tr>
                          <tr>
                            <td className="bg-light fw-semibold">Type</td>
                            <td>{selectedRow.transaction_type}</td>
                          </tr>
                          <tr>
                            <td className="bg-light fw-semibold">Adjustment</td>
                            <td>{selectedRow.stock_qty_adj}</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Right Column */}
                  <div className="col-md-6">
                    <h6 className="mb-3 fw-bold text-info">Stock Information</h6>
                    <div className="table-responsive">
                      <table className="table table-bordered table-sm">
                        <tbody>
                          <tr>
                            <td className="bg-light fw-semibold" style={{ width: '40%' }}>Stock Before</td>
                            <td>{selectedRow.stock_before}</td>
                          </tr>
                          <tr>
                            <td className="bg-light fw-semibold">Current Stock</td>
                            <td>{selectedRow.stock_after}</td>
                          </tr>
                          <tr>
                            <td className="bg-light fw-semibold">Reference</td>
                            <td>{selectedRow.reference || "-"}</td>
                          </tr>
                          <tr>
                            <td className="bg-light fw-semibold">Notes</td>
                            <td>{selectedRow.notes || "-"}</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>

                </div>
              </div>

              {/* Footer */}
              <div className="modal-footer">
                <button type="button" className="btn btn-outline-secondary" onClick={() => setShowModal(false)}>Close</button>
              </div>

            </div>
          </div>
        </div>
      )}

    </div>
  );

}
