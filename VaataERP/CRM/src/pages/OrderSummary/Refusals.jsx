import React, { useState, useEffect } from "react";
import { toast } from "react-toastify";
import DataTable from "react-data-table-component";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import Select from "react-select";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { showSuccessToast, showErrorToast } from "../../utils/customToast";

import axios from "axios";

const Refusals = () => {
  const [refusals, setRefusals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [showFilter, setShowFilter] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [selectedRefusal, setSelectedRefusal] = useState(null);
  const [filterAgent, setFilterAgent] = useState([]);
  const [filterRepeat, setFilterRepeat] = useState(null);
  const [filterDateRange, setFilterDateRange] = useState([null, null]);
  const [startDate, endDate] = filterDateRange;

  useEffect(() => {
    fetchRefusals();
  }, []);

  const fetchRefusals = async () => {
    setLoading(true);
    try {
      const res = await axios.get("http://localhost:7000/api/order-returns", { withCredentials: true });
      if (res.data.success) {
        setRefusals(res.data.data);
      }
    } catch (err) {
      console.error("Error fetching refusals:", err);
      showErrorToast("Failed to fetch refusals");
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetails = (row) => {
    setSelectedRefusal(row);
    setShowModal(true);
  };

  const handleSearch = (e) => setSearchTerm(e.target.value);

  // keys to search across
  const searchKeys = [
    "order_no",
    "employee_name",
    "reason",
    "return_type",
  ];

  const filteredData = refusals.filter((item) => {
    const matchesSearch = searchKeys.some((key) =>
      (item[key] || "")
        .toString()
        .toLowerCase()
        .includes(searchTerm.toLowerCase())
    );

    const matchesAgent =
      filterAgent.length === 0 ||
      filterAgent.includes(item.employee_name);

    const itemDate = item.created_at ? new Date(item.created_at) : null;

    const matchesDate =
      (!startDate || (itemDate && itemDate >= startDate)) &&
      (!endDate || (itemDate && itemDate <= endDate));

    return matchesSearch && matchesAgent && matchesDate;
  });

  const columns = [
    { name: "#", selector: (row, index) => index + 1, width: "60px" },
    { name: "Order No", selector: (row) => row.order_no, sortable: true },
    { name: "Product(s)", selector: (row) => row.product_names, sortable: true, wrap: true },
    {
      name: "Type",
      selector: (row) => row.return_type,
      sortable: true,
      cell: (row) => (
        <span className={`badge ${row.return_type === 'FULL' ? 'bg-danger' : 'bg-warning'}`}>
          {row.return_type}
        </span>
      )
    },
    { name: "Agent", selector: (row) => row.employee_name, sortable: true },
    { name: "Reason", selector: (row) => row.reason, sortable: true },
    {
      name: "Date",
      selector: (row) => row.created_at,
      sortable: true,
      format: (row) => new Date(row.created_at).toLocaleDateString()
    },
    {
      name: "Action",
      cell: (row) => (
        <div className="d-flex action-item">
          <button
            className="dropdown-item d-flex align-items-center"
            data-bs-toggle="modal"
            data-bs-target="#view_refusal_modal"
            onClick={() => setSelectedRefusal(row)}
            title="View Details"
          >
            <i className="isax isax-eye" style={{ fontSize: 14 }}></i>
          </button>
        </div>
      ),
      width: "100px",
      style: { textAlign: "right" }
    },
  ];

  const customStyles = {
    table: { style: { border: "1px solid #e5e7eb", borderRadius: "4px", backgroundColor: "#fff" } },
    headCells: { style: { backgroundColor: "#f9fafb", color: "#111827", fontWeight: "600", fontSize: "14px", borderBottom: "1px solid #e5e7eb", paddingTop: "4px", paddingBottom: "4px" } },
    rows: { style: { borderBottom: "1px solid #f1f1f1", fontSize: "14px", "": { backgroundColor: "#f9fafb" } } },
    cells: { style: { paddingTop: "12px", paddingBottom: "12px" } },
    pagination: { style: { borderTop: "1px solid #e5e7eb", backgroundColor: "#fff", padding: "10px" } },
  };

  // Export helpers
  const exportToPDF = () => {
    try {
      const doc = new jsPDF();
      doc.setFontSize(20);
      doc.text('Delivery Refusals List', 14, 22);
      doc.setFontSize(10);
      doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 30);

      const tableColumns = ['S.No', 'Order No', 'Type', 'Agent', 'Reason', 'Products', 'Date'];

      const tableData = filteredData.map((row, index) => [
        index + 1,
        row.order_no || '',
        row.return_type || '',
        row.employee_name || '',
        row.reason || '',
        row.product_names || '',
        new Date(row.created_at).toLocaleDateString()
      ]);

      autoTable(doc, {
        head: [tableColumns],
        body: tableData,
        startY: 40,
        styles: { fontSize: 8, cellPadding: 3 },
        headStyles: { fillColor: [79, 172, 254], textColor: 255, fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [245, 245, 245] }
      });

      doc.save(`refusals_${new Date().toISOString().split('T')[0]}.pdf`);
      showSuccessToast("PDF exported successfully!");
    } catch (error) {
      console.error('Error exporting PDF:', error);
      showErrorToast("Failed to export PDF!");
    }
  };


  const exportToExcel = () => {
    try {
      const excelData = filteredData.map((row, index) => ({
        "S.No": index + 1,
        "Order No": row.order_no || '',
        "Return Type": row.return_type || '',
        "Agent": row.employee_name || '',
        "Reason": row.reason || '',
        "Products": row.product_names || '',
        "Date": new Date(row.created_at).toLocaleDateString()
      }));

      const ws = XLSX.utils.json_to_sheet(excelData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Refusals");

      const colWidths = Object.keys(excelData[0] || {}).map(k => ({ wch: k.length + 5 }));
      ws["!cols"] = colWidths;

      XLSX.writeFile(wb, `refusals_${new Date().toISOString().split('T')[0]}.xlsx`);
      showSuccessToast("Excel file exported successfully!");
    } catch (error) {
      console.error('Error exporting Excel:', error);
      showErrorToast("Failed to export Excel!");
    }
  };


  const copyToClipboard = async () => {
    try {
      const headers = ["S.No", "Order No", "Type", "Agent", "Reason", "Products", "Date"];
      const rows = filteredData.map((row, i) => [
        i + 1,
        row.order_no || "",
        row.return_type || "",
        row.employee_name || "",
        row.reason || "",
        row.product_names || "",
        new Date(row.created_at).toLocaleDateString(),
      ]);
      const tsv = [headers.join("\t"), ...rows.map((r) => r.join("\t"))].join("\n");
      await navigator.clipboard.writeText(tsv);
      toast.success("Data copied to clipboard!");
    } catch (err) {
      console.error(err);
      toast.error("Failed to copy data to clipboard!");
    }
  };

  return (
    <div className="page-wrapper">
      <div className="content content-two">
        <div className="card">
          <div className="card-header d-flex align-items-center justify-content-between">
            <h5 className="mb-0"><i className="isax isax-close-circle me-2"></i>Refusals</h5>
          </div>
          <div className="card-body">
            <div className="d-flex align-items-center justify-content-between mb-3 flex-wrap gap-3">
              {/* <h6 className="mb-0">Refusals & Issues</h6> */}
              <div className="d-flex align-items-center gap-2">
                <div className="position-relative">
                  <input
                    type="text"
                    className="form-control ps-5"
                    placeholder="Search by Order, Product, Agent..."
                    value={searchTerm}
                    onChange={handleSearch}
                  />
                  <i className="isax isax-search-normal position-absolute top-50 start-0 translate-middle-y ms-3 text-muted"></i>
                </div>
                <button
                  className="btn btn-outline-white fw-normal d-inline-flex align-items-center"
                  data-bs-toggle="offcanvas"
                  data-bs-target="#refusal_offcanvas"
                >
                  <i className="isax isax-filter me-1"></i>
                  Filter
                </button>

              </div>
              <div className="d-flex gap-2 ms-2">
                <button onClick={exportToPDF} className="btn btn-outline-danger d-flex align-items-center">
                  <i className="isax isax-document me-2"></i> Export PDF
                </button>
                <button onClick={exportToExcel} className="btn btn-outline-success d-flex align-items-center">
                  <i className="isax isax-document-text me-2"></i> Export Excel
                </button>

              </div>
            </div>

            <div className="table-responsive">
              <DataTable
                columns={columns}
                data={loading ? [] : filteredData}
                noDataComponent={loading ? "Loading..." : "No refusals found"}
                responsive
                striped
                highlightOnHover
                pagination
                persistTableHead
                customStyles={customStyles}
              />
            </div>

            {/* Offcanvas Filter - follow ManageUsers offcanvas style */}
            {/* FILTER OFFCANVAS */}
            <div
              className="offcanvas offcanvas-offset offcanvas-end"
              tabIndex="-1"
              id="refusal_offcanvas"
            >
              {/* HEADER */}
              <div className="offcanvas-header d-block pb-0">
                <div className="border-bottom d-flex align-items-center justify-content-between pb-3">
                  <h6 className="offcanvas-title">Filter Refusals</h6>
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

              {/* BODY */}
              <div className="offcanvas-body pt-3">
                <form>

                  {/* AGENT FILTER */}
                  <div className="mb-3">
                    <label className="form-label">Agent</label>
                    <Select
                      isMulti
                      options={[...new Set(refusals.map(r => r.employee_name))].map(a => ({
                        value: a,
                        label: a
                      }))}
                      value={filterAgent.map(a => ({ value: a, label: a }))}
                      onChange={(selected) =>
                        setFilterAgent(selected ? selected.map(s => s.value) : [])
                      }
                      placeholder="Select Agent..."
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

                  {/* DATE RANGE */}
                  <div className="mb-3">
                    <label className="form-label d-block">Date Range</label>

                    <DatePicker
                      selectsRange
                      startDate={startDate}
                      endDate={endDate}
                      onChange={(update) => setFilterDateRange(update)}
                      placeholderText="Select date range"
                      className="form-control w-100"
                      dateFormat="dd MMM yyyy"
                      wrapperClassName="w-100 d-block"
                    />
                  </div>

                  {/* ISSUE TYPE */}
                  <div className="mb-3">
                    <label className="form-label">Issue Type</label>
                    <Select
                      options={[
                        { value: true, label: "Repeat Issue" },
                        { value: false, label: "New Issue" }
                      ]}
                      value={
                        filterRepeat === null
                          ? null
                          : {
                            value: filterRepeat,
                            label: filterRepeat ? "Repeat Issue" : "New Issue"
                          }
                      }
                      onChange={(selected) =>
                        setFilterRepeat(selected ? selected.value : null)
                      }
                      placeholder="Select Issue Type..."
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

                  {/* FOOTER */}
                  <div className="offcanvas-footer mt-3">
                    <div className="row g-2">
                      <div className="col-6">
                        <button
                          type="button"
                          className="btn btn-outline-white w-100"
                          onClick={() => {
                            setFilterAgent([]);
                            setFilterRepeat(null);
                            setFilterDateRange([null, null]);
                          }}
                        >
                          Reset
                        </button>
                      </div>
                      <div className="col-6">
                        <button
                          type="button"
                          className="btn btn-primary w-100"
                          data-bs-dismiss="offcanvas"
                        >
                          Apply
                        </button>
                      </div>
                    </div>
                  </div>

                </form>
              </div>
            </div>


            {/* View Details Modal */}
            {/* Refusal Modal */}
            <div className="modal fade" id="view_refusal_modal" tabIndex="-1" aria-hidden="true">
              <div className="modal-dialog modal-dialog-centered modal-lg">
                <div className="modal-content">
                  <div className="modal-header">
                    <h5>Refusal Details</h5>
                    <button type="button" className="btn-close" data-bs-dismiss="modal"></button>
                  </div>
                  <div className="modal-body">
                    {selectedRefusal ? (
                      <>
                        {/* Header Section */}
                        <div className="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom">
                          <div>
                            <small className="text-muted d-block mb-1">Order No</small>
                            <h4 className="mb-0 text-primary fw-bold">{selectedRefusal.order_no}</h4>
                          </div>
                          <span className={`badge ${selectedRefusal.return_type === 'FULL' ? "bg-danger" : "bg-warning"}`} style={{ padding: "10px 20px", fontSize: "15px" }}>
                            {selectedRefusal.return_type === 'FULL' ? "Full Refusal" : "Partial Return"}
                          </span>
                        </div>

                        <div className="row">
                          <div className="col-md-5">
                            <h6 className="mb-3 fw-bold text-primary">Return Information</h6>
                            <div className="table-responsive">
                              <table className="table table-bordered table-sm">
                                <tbody>
                                  <tr>
                                    <td className="bg-light fw-semibold" style={{ width: '40%' }}>Agent</td>
                                    <td>{selectedRefusal.employee_name}</td>
                                  </tr>
                                  <tr>
                                    <td className="bg-light fw-semibold">Date</td>
                                    <td>{new Date(selectedRefusal.created_at).toLocaleString()}</td>
                                  </tr>
                                  <tr>
                                    <td className="bg-light fw-semibold">Reason</td>
                                    <td>{selectedRefusal.reason}</td>
                                  </tr>
                                  <tr>
                                    <td className="bg-light fw-semibold">Status</td>
                                    <td>{selectedRefusal.status}</td>
                                  </tr>
                                </tbody>
                              </table>
                            </div>
                          </div>
                          <div className="col-md-7">
                            <h6 className="mb-3 fw-bold text-info">Returned Items</h6>
                            <div className="table-responsive">
                              <table className="table table-bordered table-sm">
                                <thead className="bg-light">
                                  <tr>
                                    <th>Product</th>
                                    <th>Qty</th>
                                    <th>Issue</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {selectedRefusal.items?.map((item, idx) => (
                                    <tr key={idx}>
                                      <td>{item.product_name}</td>
                                      <td>{item.quantity_returned}</td>
                                      <td>{item.reason}</td>
                                    </tr>
                                  ))}
                                  {(!selectedRefusal.items || selectedRefusal.items.length === 0) && (
                                    <tr>
                                      <td colSpan="3" className="text-center">No item details recorded</td>
                                    </tr>
                                  )}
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
                    <button type="button" className="btn btn-secondary" data-bs-dismiss="modal">Close</button>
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

export default Refusals;
