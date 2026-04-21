import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import axios from "axios";
import DataTable from "react-data-table-component";
import { showSuccessToast, showErrorToast } from "../../utils/customToast";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import Select from "react-select";
export default function CollateralHistoryPage() {


  const { id } = useParams();
  const [historyDetails, setHistoryDetails] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedHistory, setSelectedHistory] = useState(null);

  // Filter states
  const [filterType, setFilterType] = useState([]);
  const [tempFilterType, setTempFilterType] = useState([]);
  const filterSelectStyles = {
    control: (base) => ({
      ...base,
      borderColor: "#e5e7eb",
      boxShadow: "none",
      "&:hover": { borderColor: "var(--bs-primary)" },
      minHeight: "38px",
    }),
    option: (base, state) => ({
      ...base,
      backgroundColor: state.isSelected
        ? "rgba(var(--bs-primary-rgb), 0.15)"
        : state.isFocused
          ? "rgba(var(--bs-primary-rgb), 0.08)"
          : "#fff",
      color: "#111827",
    }),
    menu: (base) => ({
      ...base,
      zIndex: 9999,
    }),
  };

  useEffect(() => {
    const fetchHistory = async () => {
      if (!id) return;

      setLoading(true); // ✅ start loading

      try {
        const res = await axios.get(
          `http://localhost:7000/api/collaterals_inventory/get/${id}`
          , { withCredentials: true });

        setHistoryDetails(res.data || []);
      } catch (err) {
        console.error("Error fetching history:", err);
        // ❌ DO NOT clear existing data
      } finally {
        setLoading(false); // ✅ stop loading
      }
    };

    fetchHistory();
  }, [id]);


  const handleSearch = (e) => setSearchTerm(e.target.value || "");

  // Apply filters
  const applyFilters = () => {
    setFilterType(tempFilterType);
  };

  // Reset filters
  const resetFilters = () => {
    setTempFilterType([]);
    setFilterType([]);
  };

  const filtered = historyDetails.filter((h) => {
    const matchesSearch = [h.collateral_name, h.collateral_id, h.transaction_type, h.reference, h.notes]
      .join(" ")
      .toLowerCase()
      .includes(searchTerm.toLowerCase());

    const matchesType = filterType.length > 0 ? filterType.includes(h.transaction_type) : true;

    return matchesSearch && matchesType;
  });

  const exportToPDF = () => {
    const doc = new jsPDF();
    doc.text("Collateral Stock History", 14, 22);
    const tableData = filtered.map((h, i) => [
      i + 1,
      h.collateral_name,
      h.collateral_id,
      new Date(h.created_at).toLocaleString(),
      h.transaction_type,
      h.qty_adj,
      h.qty_before,
      h.qty_after,
      h.reference || "-",
      h.notes || "-",
    ]);
    autoTable(doc, {
      head: [["S.No", "Name", "Code", "Date", "Type", "Adj", "Stock Before", "Current Stock", "Reference", "Notes"]],
      body: tableData,
      startY: 28,
    });
    doc.save(`collateral_history_${id}.pdf`);
    showSuccessToast("PDF Exported!");
  };

  const exportToExcel = () => {
    const data = filtered.map((h, i) => ({
      "S.No": i + 1,
      Name: h.collateral_name,
      Code: h.collateral_id,
      Date: new Date(h.created_at).toLocaleString(),
      Type: h.transaction_type,
      Adj: h.qty_adj,
      "Stock Before": h.qty_before,
      "Current Stock": h.qty_after,
      Reference: h.reference || "-",
      Notes: h.notes || "-",
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "History");
    XLSX.writeFile(wb, `collateral_history_${id}.xlsx`);
    showSuccessToast("Excel Exported!");
  };

  const columns = [
    { name: "S.No", selector: (row, i) => i + 1, width: "70px" },
    { name: "Name", selector: (row) => row.collateral_name, sortable: true, width: "150px" },
    { name: "Code", selector: (row) => row.collateral_id, sortable: true, width: "140px" },
    { name: "Date", selector: (row) => new Date(row.created_at).toLocaleString(), sortable: true, width: "220px" },
    {
      name: "Type",
      cell: (row) => (
        <span className={`badge ${row.transaction_type === 'IN' ? 'badge-soft-success' : 'badge-soft-danger'}`}>
          {row.transaction_type}
        </span>
      ),
      width: "90px"
    },
    { name: "Qty Adj", selector: (row) => row.qty_adj, width: "120px" },
    { name: "Current Stock", selector: (row) => row.qty_after, width: "180px" },
    {
      name: "Action",
      width: "80px",
      cell: (row) => (
        <div className="d-flex action-item">
          <button
            className="dropdown-item d-flex align-items-center"
            data-bs-toggle="modal"
            data-bs-target="#viewHistoryModal"
            onClick={() => setSelectedHistory(row)}
            title="View Details"
          >
            <i className="isax isax-eye" />
          </button>
        </div>
      ),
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
      <div className="content content-two">
        <div className="card">

          <div className="card-header d-flex align-items-center justify-content-between">
            <h5 className="mb-0"><i className="isax isax-clock5 me-2"></i>Collateral History</h5>
          </div>
          <div className="card-body">
            <div className="d-flex align-items-center justify-content-between mb-2">
              <div className="d-flex align-items-center gap-2">
                <div className="position-relative">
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
                  className="btn btn-outline-white fw-normal d-flex align-items-center"
                  data-bs-toggle="offcanvas"
                  data-bs-target="#filterOffcanvas"
                >
                  <i className="isax isax-filter me-1"></i>
                  Filter
                </button>
              </div>
              <div className="d-flex gap-2">
                <button onClick={exportToPDF} className="btn btn-outline-danger">
                  <i className="isax isax-document me-2"></i>
                  Export PDF</button>
                <button onClick={exportToExcel} className="btn btn-outline-success">
                  <i className="isax isax-document-text me-2"></i>
                  Export Excel</button>
              </div>
            </div>

            {loading ? (
              <div className="text-center py-5">
                <div className="spinner-border text-primary" />
                <div className="mt-2">Loading history...</div>
              </div>
            ) : (
              <DataTable
                columns={columns}
                data={filtered}
                pagination
                highlightOnHover
                responsive
                customStyles={customStyles}
                noDataComponent="No history found"
              />
            )}


          </div>
        </div>
      </div>

      {/* Filter Offcanvas */}
      <div
        className="offcanvas offcanvas-offset offcanvas-end"
        tabIndex="-1"
        id="filterOffcanvas"
        aria-labelledby="filterOffcanvasLabel"
      >
        {/* Header */}
        <div className="offcanvas-header d-block pb-0">
          <div className="border-bottom d-flex align-items-center justify-content-between pb-3">
            <h6 className="offcanvas-title">Filter History</h6>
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

        {/* Body */}
        <div className="offcanvas-body pt-3">
          {/* Transaction Type */}
          <div className="mb-3">
            <label className="form-label fw-semibold">
              Transaction Type
            </label>

            <Select
              isMulti
              options={[
                { value: "IN", label: "IN" },
                { value: "OUT", label: "OUT" },
              ]}
              value={
                tempFilterType.length > 0
                  ? tempFilterType.map((type) => ({
                    value: type,
                    label: type,
                  }))
                  : []
              }
              onChange={(selected) => {
                setTempFilterType(selected ? selected.map((s) => s.value) : []);
              }}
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


          {/* Footer */}
          <div className="offcanvas-footer d-flex gap-2 mt-4">
            <button
              type="button"
              className="btn btn-outline-white flex-fill"
              onClick={resetFilters}
            >
              Reset
            </button>

            <button
              type="button"
              className="btn btn-primary flex-fill"
              onClick={() => {
                applyFilters();
                const offcanvas =
                  document.getElementById("filterOffcanvas");
                const bsOffcanvas =
                  window.bootstrap.Offcanvas.getInstance(offcanvas);
                if (bsOffcanvas) bsOffcanvas.hide();
              }}
            >
              Submit
            </button>
          </div>
        </div>
      </div>


      {/* View History Modal */}
      <div className="modal fade" id="viewHistoryModal" tabIndex="-1" aria-labelledby="viewHistoryModalLabel" aria-hidden="true">
        <div className="modal-dialog modal-dialog-centered modal-lg">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title fw-bold" id="viewHistoryModalLabel">Transaction Details</h5>
              <button type="button" className="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div className="modal-body">
              {selectedHistory && (
                <div>
                  {/* Header with Name and Type */}
                  <div className="d-flex justify-content-between align-items-center mb-4 pb-3 border-bottom">
                    <div>
                      <h4 className="mb-1 fw-bold text-primary">{selectedHistory.collateral_name}</h4>
                      <div className="d-flex align-items-center gap-2">
                        <span className="text-muted">Code:</span>
                        <code className="text-dark fw-bold">{selectedHistory.collateral_id}</code>
                      </div>
                    </div>
                    <span
                      className={`badge ${selectedHistory.transaction_type === 'IN' ? 'bg-success' : 'bg-danger'}`}
                      style={{ padding: "10px 20px", fontSize: "15px" }}
                    >
                      {selectedHistory.transaction_type}
                    </span>
                  </div>

                  <div className="row">
                    {/* Stock Information */}
                    <div className="col-md-6">
                      <h6 className="mb-3 fw-bold text-primary">Stock Information</h6>
                      <div className="table-responsive">
                        <table className="table table-bordered table-sm mb-0">
                          <tbody>
                            <tr>
                              <td className="bg-light fw-semibold" style={{ width: "45%" }}>Stock Before</td>
                              <td>{selectedHistory.qty_before}</td>
                            </tr>
                            <tr>
                              <td className="bg-light fw-semibold">Qty Adjusted</td>
                              <td className={selectedHistory.transaction_type === 'IN' ? 'text-success fw-bold' : 'text-danger fw-bold'}>
                                {selectedHistory.transaction_type === 'IN' ? '+' : ''}{selectedHistory.qty_adj}
                              </td>
                            </tr>
                            <tr>
                              <td className="bg-light fw-semibold">Current Stock</td>
                              <td className="fw-bold text-dark">{selectedHistory.qty_after}</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Transaction Details */}
                    <div className="col-md-6">
                      <h6 className="mb-3 fw-bold text-info">Transaction Details</h6>
                      <div className="table-responsive">
                        <table className="table table-bordered table-sm mb-0">
                          <tbody>
                            <tr>
                              <td className="bg-light fw-semibold" style={{ width: "45%" }}>Date</td>
                              <td>{new Date(selectedHistory.created_at).toLocaleString()}</td>
                            </tr>
                            <tr>
                              <td className="bg-light fw-semibold">Reference</td>
                              <td>{selectedHistory.reference || "-"}</td>
                            </tr>
                            <tr>
                              <td className="bg-light fw-semibold">Notes</td>
                              <td>{selectedHistory.notes || "-"}</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
            <div className="modal-footer border-0 pt-0">
              <button type="button" className="btn btn-outline-secondary" data-bs-dismiss="modal">Close</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
