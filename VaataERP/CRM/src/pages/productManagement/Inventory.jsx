import React, { useState, useEffect } from "react";
import axios from "axios";
import DataTable from "react-data-table-component";
import { showSuccessToast, showErrorToast } from "../../utils/customToast";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import { useNavigate } from "react-router-dom";
import Select from "react-select";
import usePermission from "../../hooks/usePermission";

const Inventory = () => {
  // Permission control for inventory module
  const { canCreate, canUpdate, canDelete } = usePermission('inventory');

  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedItem, setSelectedItem] = useState(null);
  const [historyDetails, setHistoryDetails] = useState(null);

  // Validation states for Stock In/Out modals
  const [stockInErrors, setStockInErrors] = useState({});
  const [stockOutErrors, setStockOutErrors] = useState({});

  // Filter States
  const [typeFilter, setTypeFilter] = useState([]);
  const [tempTypeFilter, setTempTypeFilter] = useState([]);
  const [productFilter, setProductFilter] = useState([]);
  const [tempProductFilter, setTempProductFilter] = useState([]);
  const [isFilterActive, setIsFilterActive] = useState(false);
  const navigate = useNavigate();
  // Fetch data from backend
  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await axios.get("http://localhost:7000/api/inventory/get", { withCredentials: true });
      setData(res.data);
    } catch (err) {
      console.error("Error fetching inventory data:", err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Helper function for product image
  const SERVER_URL = import.meta.env.VITE_SERVER_URL || '';

  const getProductImage = (product) => {
    if (!product?.product_images || product.product_images === "") {
      return "assets/img/placeholder-product.png";
    }
    return `${SERVER_URL}/uploads/products/${product.product_images}?t=${new Date().getTime()}`;
  };




  // Handle search
  const handleSearch = (e) => {
    setSearchTerm(e.target.value);
  };

  // Handle filters
  // Handle filters
  const handleFilterSubmit = (e) => {
    e.preventDefault();
    setTypeFilter(tempTypeFilter);
    setProductFilter(tempProductFilter);
    setIsFilterActive(true);

    const offcanvas = document.getElementById("filter_offcanvas");
    if (offcanvas) {
      const bsOffcanvas = window.bootstrap.Offcanvas.getInstance(offcanvas);
      bsOffcanvas?.hide();
    }
  };

  const handleFilterReset = () => {
    setTempTypeFilter([]);
    setTypeFilter([]);
    setTempProductFilter([]);
    setProductFilter([]);
    setIsFilterActive(false);
  };

  // Filtered data
  const filteredData = data.filter((item) => {
    const search = searchTerm.toLowerCase();

    const matchesSearch =
      (item.product_name || "").toLowerCase().includes(search) ||
      (item.product_code || "").toLowerCase().includes(search) ||
      (item.notes || "").toLowerCase().includes(search);

    const matchesType =
      typeFilter.length > 0
        ? typeFilter.some(
          (t) =>
            t.toLowerCase() ===
            (item.transaction_type || "").toLowerCase()
        )
        : true;

    const matchesProduct =
      productFilter.length > 0
        ? productFilter.includes(item.product_name)
        : true;

    return matchesSearch && matchesType && matchesProduct;
  });

  // Handle Edit
  const handleEdit = async () => {
    try {
      await axios.put(`http://localhost:7000/api/inventory/update/${selectedItem.id}`, {
        reference: selectedItem.reference,
        notes: selectedItem.notes,
      }, { withCredentials: true });

      fetchData();
      setSelectedItem(null);

      window.bootstrap.Modal.getInstance(
        document.getElementById("edit_modal")
      )?.hide();

      // ✅ SUCCESS TOAST
      showSuccessToast("Inventory updated successfully!");
    } catch (err) {
      console.error("Error updating inventory:", err.message);

      // ❌ ERROR TOAST
      showErrorToast("Failed to update inventory!");
    }
  };

  // Handle Delete
  const handleDelete = async () => {
    try {
      await axios.delete(`http://localhost:7000/api/inventory/delete/${selectedItem.id}`, { withCredentials: true });
      fetchData();
      setSelectedItem(null);
      window.bootstrap.Modal.getInstance(
        document.getElementById("delete_modal")
      )?.hide();
    } catch (err) {
      console.error("Error deleting inventory:", err.message);
    }
  };

  const showHistory = async (code) => {
    try {
      const res = await axios.get(`http://localhost:7000/api/products/history/get/${code}`, { withCredentials: true });
      setHistoryDetails(res.data);
    } catch (err) {
      console.error("Error fetching history:", err.message);
    }
  };

  // Export PDF
  const exportToPDF = () => {
    try {
      const doc = new jsPDF();
      doc.setFontSize(20);
      doc.text("Inventory List", 14, 22);
      doc.setFontSize(10);
      doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 30);

      const tableColumns = [
        "S.No",
        "Product Name",
        "Product Code",
        "Type",
        "Qty Adj",
        "Stock Before",
        "Current Stock",
      ];
      const tableData = filteredData.map((row, i) => [
        i + 1,
        row.product_name,
        row.product_code,
        row.transaction_type,
        row.stock_qty_adj,
        row.stock_before,
        row.stock_after,
      ]);

      autoTable(doc, {
        head: [tableColumns],
        body: tableData,
        startY: 40,
        styles: { fontSize: 8, cellPadding: 3 },
        headStyles: { fillColor: [79, 172, 254], textColor: 255, fontStyle: "bold" },
        alternateRowStyles: { fillColor: [245, 245, 245] },
      });

      doc.save(`inventory_${new Date().toISOString().split("T")[0]}.pdf`);
      showSuccessToast("PDF exported successfully!");
    } catch (error) {
      console.error("Error exporting PDF:", error);
      showErrorToast("Failed to export PDF!");
    }
  };

  // Export Excel
  const exportToExcel = () => {
    try {
      const excelData = filteredData.map((row, i) => ({
        "S.No": i + 1,
        "Product Name": row.product_name,
        "Product Code": row.product_code,
        "Type": row.transaction_type,
        "Qty Adj": row.stock_qty_adj,
        "Stock Before": row.stock_before,
        "Current Stock": row.stock_after,
      }));

      const ws = XLSX.utils.json_to_sheet(excelData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Inventory");
      ws["!cols"] = Object.keys(excelData[0] || {}).map((key) => ({ wch: key.length + 5 }));

      XLSX.writeFile(wb, `inventory_${new Date().toISOString().split("T")[0]}.xlsx`);
      showSuccessToast("Excel file exported successfully!");
    } catch (error) {
      console.error("Error exporting Excel:", error);
      showErrorToast("Failed to export Excel file!");
    }
  };

  // Copy to Clipboard
  const copyToClipboard = async () => {
    try {
      const columns = [
        "S.No",
        "Product Name",
        "Product Code",
        "Type",
        "Qty Adj",
        "Stock Before",
        "Current Stock",
      ];
      const data = filteredData.map((row, i) => [
        i + 1,
        row.product_name,
        row.product_code,
        row.transaction_type,
        row.stock_qty_adj,
        row.stock_before,
        row.stock_after,
      ]);
      const csvContent = [columns.join("\t"), ...data.map((row) => row.join("\t"))].join("\n");
      await navigator.clipboard.writeText(csvContent);
      showSuccessToast("Data copied to clipboard!");
    } catch (error) {
      console.error("Error copying data:", error);
      showErrorToast("Failed to copy data!");
    }
  };

  // Table Columns
  const columns = [
    {
      name: "S.No",
      selector: (row, index) => index + 1,
      width: "70px",
    },
    // { name: "ID", selector: (row) => row.id, sortable: true },
    {
      name: "Product Name ", cell: (row) => (
        // row.product_name, sortable: true 
        <div className="d-flex align-items-center gap-2" >
          <img
            src={getProductImage(row)}
            className="avatar-sm-cust rounded-circle flex-shrink-0"
            alt="Product"
            style={{ width: "30px", height: "30px", objectFit: "cover" }}
            onError={(e) => {
              if (!e.currentTarget.src.includes("placeholder-product.png")) {
                e.currentTarget.src = "assets/img/placeholder-product.png";
              }
            }}
          />
          <span>{row.product_name}</span>
        </div>
      ),
      width: "200px",
    },
    { name: "Product Code", selector: (row) => row.product_code, sortable: true },
    {
      name: "Type",
      width: "90px",
      cell: (row) => {
        const type = (row.transaction_type || "").toUpperCase();

        return (
          <span
            className={`badge ${type === "IN" || type === "STOCK IN"
              ? "badge-soft-success"
              : type === "OUT" || type === "STOCK OUT"
                ? "badge-soft-danger"
                : "badge-soft-warning"
              }`}
          >
            {type}
          </span>
        );
      },
    },

    { name: "Stock Qty Adj", selector: (row) => row.stock_qty_adj },
    { name: "Stock Before", selector: (row) => row.stock_before },
    { name: "Current Stock", selector: (row) => row.stock_after },
    // { name: "Reference", selector: (row) => row.reference || "-" },
    // { name: "Notes", selector: (row) => row.notes || "-" },
    {
      name: "Stock Handling",
      cell: (row) => (

        <div className="d-flex gap-2">
          <button
            className="btn btn-sm btn-soft-primary border-0 d-inline-flex align-items-center me-1 fs-12 fw-regular"
            style={{ writingMode: "horizontal-tb", transform: "rotate(0deg)", whiteSpace: "nowrap" }}
            onClick={() => navigate(`/inventory/history/${row.product_code}`)}
          >
            History
          </button>

          <button
            className={`btn btn-sm btn-soft-success border-0 d-inline-flex align-items-center me-1 fs-12 fw-regular ${row.product_deleted === 1 || !canUpdate ? "disabled-row-btn" : ""}`}
            disabled={row.product_deleted === 1 || !canUpdate}
            style={{
              writingMode: "horizontal-tb",
              transform: "rotate(0deg)",
              whiteSpace: "nowrap",
              opacity: row.product_deleted === 1 || !canUpdate ? 0.6 : 1,
              cursor: row.product_deleted === 1 || !canUpdate ? "not-allowed" : "pointer"
            }}
            onClick={(e) => {
              if (!canUpdate) {
                showErrorToast('You do not have permission to adjust stock');
                return;
              }
              if (row.product_deleted !== 1) {
                setSelectedItem(row);
                const modal = new bootstrap.Modal(document.getElementById('add_stockin'));
                modal.show();
              }
            }}
          >
            Stock In
          </button>

          <button
            className={`btn btn-sm btn-soft-danger border-0 d-inline-flex align-items-center fs-12 fw-regular ${row.product_deleted === 1 || !canUpdate ? "disabled-row-btn" : ""}`}
            disabled={row.product_deleted === 1 || !canUpdate}
            style={{
              writingMode: "horizontal-tb",
              transform: "rotate(0deg)",
              whiteSpace: "nowrap",
              opacity: row.product_deleted === 1 || !canUpdate ? 0.6 : 1,
              cursor: row.product_deleted === 1 || !canUpdate ? "not-allowed" : "pointer"
            }}
            onClick={(e) => {
              if (!canUpdate) {
                showErrorToast('You do not have permission to adjust stock');
                return;
              }
              if (row.product_deleted !== 1) {
                setSelectedItem(row);
                const modal = new bootstrap.Modal(document.getElementById('add_stockout'));
                modal.show();
              }
            }}
          >
            Stock Out
          </button>
        </div>
      ),
      minWidth: "260px",
    },
    {
      name: "Action",
      cell: (row) => (
        <div className="d-flex action-item">
          <button
            className={`dropdown-item d-flex align-items-center me-2 ${!canUpdate || row.product_deleted === 1 ? "disabled-row-btn" : ""}`}
            disabled={!canUpdate || row.product_deleted === 1}
            onClick={(e) => {
              if (!canUpdate) {
                e.preventDefault();
                e.stopPropagation();
                showErrorToast('You do not have permission to edit inventory');
                return;
              }
              if (row.product_deleted !== 1) {
                setSelectedItem({ ...row });
                const modal = new bootstrap.Modal(document.getElementById('edit_modal'));
                modal.show();
              }
            }}
            title={canUpdate ? "Edit" : "No permission to edit"}
            style={{
              opacity: !canUpdate || row.product_deleted === 1 ? 0.5 : 1,
              cursor: !canUpdate || row.product_deleted === 1 ? 'not-allowed' : 'pointer',
              pointerEvents: !canUpdate || row.product_deleted === 1 ? 'none' : 'auto'
            }}
          >
            <i className="isax isax-edit" />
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
    <>
      <div className="page-wrapper">
        <div className="content content-two">
          <div className="card">
            <div className="card-header d-flex align-items-center justify-content-between">
              <h5 className="mb-0"><i className="isax isax-archive-2 me-2"></i>Inventory</h5>
            </div>
            <div className="card-body">
              {/* Page Header */}

              <div className="d-flex align-items-center justify-content-between flex-wrap gap-3 mb-3">
                <div className="d-flex align-items-center flex-wrap gap-2">
                  <div className="position-relative">
                    <input
                      type="text"
                      className="form-control ps-5"
                      placeholder="Search by product code or notes..."
                      value={searchTerm}
                      onChange={handleSearch}
                    />
                    <i className="isax isax-search-normal position-absolute top-50 start-0 translate-middle-y ms-3 text-muted"></i>
                  </div>
                  <button
                    class="btn btn-outline-white fw-normal d-inline-flex align-items-center"
                    data-bs-toggle="offcanvas"
                    data-bs-target="#filter_offcanvas"
                  >
                    <i className="isax isax-filter me-1"></i> Filter
                  </button>
                </div>
                <div className="d-flex my-xl-auto right-content align-items-center flex-wrap gap-2">
                  <div className="d-flex gap-2">

                    <button onClick={exportToPDF} className="btn btn-outline-danger d-flex align-items-center">
                      <i className="isax isax-document me-2"></i> Export PDF
                    </button>
                    <button onClick={exportToExcel} className="btn btn-outline-success d-flex align-items-center">
                      <i className="isax isax-document-text me-2"></i> Export Excel
                    </button>

                  </div>
                </div>
              </div>



              {/* DataTable */}
              <DataTable
                columns={columns}
                data={filteredData}
                progressPending={loading}
                progressComponent={
                  <div className="text-center py-4">
                    <div className="spinner-border text-primary" role="status">
                      <span className="visually-hidden">Loading...</span>
                    </div>
                    <p className="mt-2 text-muted">Fetching Inventory Data...</p>
                  </div>
                }
                pagination
                highlightOnHover
                responsive
                noDataComponent={<div className="text-center py-4"><p className="text-muted">No inventory found</p></div>}
                customStyles={customStyles}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Edit Modal */}
      <div className="modal fade" id="edit_modal" tabIndex="-1">
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">Edit Inventory</h5>
              <button
                type="button"
                className="btn-close"
                data-bs-dismiss="modal"
              />
            </div>
            <div className="modal-body">
              {selectedItem && (
                <>
                  <div className="mb-3">
                    <label className="form-label">Reference</label>
                    <input
                      type="text"
                      className="form-control"
                      value={selectedItem.reference || ""}
                      onChange={(e) =>
                        setSelectedItem({
                          ...selectedItem,
                          reference: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Notes</label>
                    <textarea
                      className="form-control"
                      value={selectedItem.notes || ""}
                      onChange={(e) =>
                        setSelectedItem({
                          ...selectedItem,
                          notes: e.target.value,
                        })
                      }
                    />
                  </div>
                </>
              )}
            </div>
            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-outline-secondary"
                data-bs-dismiss="modal"
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleEdit}
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      </div>



      {/* Stock In Modal */}
      <div className="modal fade" id="add_stockin" tabIndex="-1">
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">Add Stock In</h5>
              <button
                type="button"
                className="btn-close"
                data-bs-dismiss="modal"
                onClick={() => setStockInErrors({})}
              ></button>
            </div>
            <div className="modal-body">
              {selectedItem && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const quantity = e.target.quantity.value;
                    const reference = e.target.reference.value;
                    const notes = e.target.notes.value;

                    // Validate mandatory fields
                    const errors = {};
                    if (!quantity || quantity.trim() === "") {
                      errors.quantity = "Quantity is required";
                    }
                    if (!reference || reference.trim() === "") {
                      errors.reference = "Reference is required";
                    }
                    if (!notes || notes.trim() === "") {
                      errors.notes = "Notes is required";
                    }

                    if (Object.keys(errors).length > 0) {
                      setStockInErrors(errors);
                      return;
                    }

                    setStockInErrors({});

                    try {
                      await axios.post(`http://localhost:7000/api/inventory/create-by-stock/${selectedItem.product_code}`, {
                        stock_quantity: parseInt(quantity),
                        reference: reference,
                        notes: notes,
                      }, { withCredentials: true });
                      fetchData();
                      showSuccessToast("Stock added successfully!");
                      e.target.reset();
                      window.bootstrap.Modal.getInstance(
                        document.getElementById("add_stockin")
                      )?.hide();
                    } catch (err) {
                      showErrorToast("Failed to add stock in");
                    }
                  }}
                >
                  <div className="mb-3">
                    <label className="form-label">
                      Quantity <span style={{ color: "red" }}>*</span>
                    </label>
                    <input
                      type="number"
                      name="quantity"
                      className="form-control"
                      onChange={() => {
                        if (stockInErrors.quantity) {
                          setStockInErrors(prev => ({ ...prev, quantity: "" }));
                        }
                      }}
                    />
                    {stockInErrors.quantity && (
                      <small style={{ color: "red", fontSize: "12px" }}>
                        {stockInErrors.quantity}
                      </small>
                    )}
                  </div>
                  <div className="mb-3">
                    <label className="form-label">
                      Reference <span style={{ color: "red" }}>*</span>
                    </label>
                    <input
                      type="text"
                      name="reference"
                      className="form-control"
                      onChange={() => {
                        if (stockInErrors.reference) {
                          setStockInErrors(prev => ({ ...prev, reference: "" }));
                        }
                      }}
                    />
                    {stockInErrors.reference && (
                      <small style={{ color: "red", fontSize: "12px" }}>
                        {stockInErrors.reference}
                      </small>
                    )}
                  </div>
                  <div className="mb-3">
                    <label className="form-label">
                      Notes <span style={{ color: "red" }}>*</span>
                    </label>
                    <textarea
                      name="notes"
                      className="form-control"
                      onChange={() => {
                        if (stockInErrors.notes) {
                          setStockInErrors(prev => ({ ...prev, notes: "" }));
                        }
                      }}
                    />
                    {stockInErrors.notes && (
                      <small style={{ color: "red", fontSize: "12px" }}>
                        {stockInErrors.notes}
                      </small>
                    )}
                  </div>
                  <button type="submit" className="btn btn-primary">Add Quantity</button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Stock Out Modal */}
      <div className="modal fade" id="add_stockout" tabIndex="-1">
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">Add Stock Out</h5>
              <button
                type="button"
                className="btn-close"
                data-bs-dismiss="modal"
                onClick={() => setStockOutErrors({})}
              ></button>
            </div>
            <div className="modal-body">
              {selectedItem && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const quantity = e.target.quantity.value;
                    const reference = e.target.reference.value;
                    const notes = e.target.notes.value;

                    // Validate mandatory fields
                    const errors = {};
                    if (!quantity || quantity.trim() === "") {
                      errors.quantity = "Quantity is required";
                    }
                    if (!reference || reference.trim() === "") {
                      errors.reference = "Reference is required";
                    }
                    if (!notes || notes.trim() === "") {
                      errors.notes = "Notes is required";
                    }

                    if (Object.keys(errors).length > 0) {
                      setStockOutErrors(errors);
                      return;
                    }

                    setStockOutErrors({});

                    try {
                      await axios.post(`http://localhost:7000/api/inventory/create-by-stock/${selectedItem.product_code}`, {
                        stock_quantity: -Math.abs(parseInt(quantity)), // negative
                        reference: reference,
                        notes: notes,
                      }, { withCredentials: true });
                      fetchData();
                      showSuccessToast("Stock removed successfully!");
                      e.target.reset();
                      window.bootstrap.Modal.getInstance(
                        document.getElementById("add_stockout")
                      )?.hide();
                    } catch (err) {
                      showErrorToast("Failed to add stock out");
                    }
                  }}
                >
                  <div className="mb-3">
                    <label className="form-label">
                      Quantity <span style={{ color: "red" }}>*</span>
                    </label>
                    <input
                      type="number"
                      name="quantity"
                      className="form-control"
                      onChange={() => {
                        if (stockOutErrors.quantity) {
                          setStockOutErrors(prev => ({ ...prev, quantity: "" }));
                        }
                      }}
                    />
                    {stockOutErrors.quantity && (
                      <small style={{ color: "red", fontSize: "12px" }}>
                        {stockOutErrors.quantity}
                      </small>
                    )}
                  </div>
                  <div className="mb-3">
                    <label className="form-label">
                      Reference <span style={{ color: "red" }}>*</span>
                    </label>
                    <input
                      type="text"
                      name="reference"
                      className="form-control"
                      onChange={() => {
                        if (stockOutErrors.reference) {
                          setStockOutErrors(prev => ({ ...prev, reference: "" }));
                        }
                      }}
                    />
                    {stockOutErrors.reference && (
                      <small style={{ color: "red", fontSize: "12px" }}>
                        {stockOutErrors.reference}
                      </small>
                    )}
                  </div>
                  <div className="mb-3">
                    <label className="form-label">
                      Notes <span style={{ color: "red" }}>*</span>
                    </label>
                    <textarea
                      name="notes"
                      className="form-control"
                      onChange={() => {
                        if (stockOutErrors.notes) {
                          setStockOutErrors(prev => ({ ...prev, notes: "" }));
                        }
                      }}
                    />
                    {stockOutErrors.notes && (
                      <small style={{ color: "red", fontSize: "12px" }}>
                        {stockOutErrors.notes}
                      </small>
                    )}
                  </div>
                  <button type="submit" className="btn btn-danger">Remove Quantity</button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* History Modal */}
      <div className="modal fade" id="view_history" tabIndex="-1">
        <div className="modal-dialog modal-lg modal-dialog-centered">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">Stock History</h5>
              <button type="button" className="btn-close" data-bs-dismiss="modal"></button>
            </div>
            <div className="modal-body">
              <table className="table table-bordered">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Code</th>
                    <th>Date</th>
                    <th>Type</th>
                    <th>Adj</th>
                    <th>Stock Before</th>
                    <th>Current Stock</th>
                    <th>Reference</th>
                    <th>Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {historyDetails && historyDetails.length > 0 ? (
                    historyDetails.map((history) => (
                      <tr key={history.id}>
                        <td>{history.product_name}</td>
                        <td>{history.product_code}</td>
                        <td>{new Date(history.created_at).toLocaleString()}</td>
                        <td>{history.transaction_type}</td>
                        <td>{history.stock_qty_adj}</td>
                        <td>{history.stock_before}</td>
                        <td>{history.stock_after}</td>
                        <td>{history.reference || "-"}</td>
                        <td>{history.notes || "-"}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={9} className="text-center">
                        No History for this table
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Filter Offcanvas */}
      <div className="offcanvas offcanvas-offset offcanvas-end"
        id="filter_offcanvas"
        tabIndex="-1"
        aria-labelledby="filterOffcanvasLabel">
        <div className="offcanvas-header d-block pb-0">
          <div className="border-bottom d-flex align-items-center justify-content-between pb-3">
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
        </div>
        <div className="offcanvas-body pt-3">
          <form onSubmit={handleFilterSubmit}>
            <div className="mb-3">
              <label className="form-label">Product Name</label>
              <Select
                isMulti
                options={[...new Set(data.map(item => item.product_name))].map(name => ({ value: name, label: name }))}
                value={
                  tempProductFilter.length > 0
                    ? tempProductFilter.map(name => ({ value: name, label: name }))
                    : []
                }
                onChange={(selected) => {
                  setTempProductFilter(selected ? selected.map(s => s.value) : []);
                }}
                placeholder="Select Products..."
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

            <div className="mb-3">
              <label className="form-label">Type</label>
              <Select
                isMulti
                options={[
                  { value: "IN", label: "IN" },
                  { value: "OUT", label: "OUT" },
                ]}
                value={
                  tempTypeFilter.length > 0
                    ? [
                      { value: "IN", label: "IN" },
                      { value: "OUT", label: "OUT" },
                    ].filter(t => tempTypeFilter.includes(t.value))
                    : []
                }
                onChange={(selected) =>
                  setTempTypeFilter(selected ? selected.map(s => s.value) : [])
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

            <div className="offcanvas-footer">
              <div className="row g-2">
                <div className="col-6">
                  <button type="button" className="btn btn-outline-white w-100" onClick={handleFilterReset}>
                    Reset
                  </button>
                </div>
                <div className="col-6">
                  <button type="submit" className="btn btn-primary w-100">
                    Submit
                  </button>
                </div>
              </div>
            </div>
          </form>
        </div>

      </div>

    </>
  );
};


export default Inventory;
