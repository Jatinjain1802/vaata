import React, { useState, useEffect } from "react";
import axios from "axios";
import DataTable from "react-data-table-component";
import { showSuccessToast, showErrorToast } from "../../utils/customToast";
import usePermission from "../../hooks/usePermission";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { Link, useNavigate } from "react-router-dom";
import Select from "react-select";

const CollateralsInventory = () => {
  const { canCreate, canUpdate, canDelete } = usePermission("collaterals_inventory");
  const navigate = useNavigate();
  const [data, setData] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedItem, setSelectedItem] = useState(null);
  const [historyDetails, setHistoryDetails] = useState(null);

  // Filter states
  const [filterCollateralName, setFilterCollateralName] = useState([]);
  const [filterType, setFilterType] = useState([]);
  const [filterStockStatus, setFilterStockStatus] = useState([]);

  // Temporary filter states for offcanvas
  const [tempFilterCollateralName, setTempFilterCollateralName] = useState([]);
  const [tempFilterType, setTempFilterType] = useState([]);
  const [tempFilterStockStatus, setTempFilterStockStatus] = useState([]);

  // Pending requests for admin
  const [requests, setRequests] = useState([]);

  // Stock In form state and validation
  const [stockInQty, setStockInQty] = useState("");
  const [stockInRef, setStockInRef] = useState("");
  const [stockInNotes, setStockInNotes] = useState("");
  const [stockInErrors, setStockInErrors] = useState({});

  // Stock Out form state and validation
  const [stockOutQty, setStockOutQty] = useState("");
  const [stockOutRef, setStockOutRef] = useState("");
  const [stockOutNotes, setStockOutNotes] = useState("");
  const [stockOutErrors, setStockOutErrors] = useState({});

  // Fetch inventory
  const fetchData = async () => {
    try {
      const res = await axios.get("http://localhost:7000/api/collaterals_inventory/get", { withCredentials: true });
      setData(res.data);
    } catch (err) {
      console.error("Error fetching collaterals inventory:", err);
    }
  };




  // Fetch pending requests
  const fetchRequests = async () => {
    try {
      const res = await axios.get("http://localhost:7000/api/collateral_inventory_requests/get?status=Pending", { withCredentials: true });
      setRequests(res.data);
    } catch (err) {
      console.error("Error fetching requests:", err);
    }
  };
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
    fetchData();
    fetchRequests();

    // Add event listeners to reset forms when modals are shown
    const stockInModal = document.getElementById('stock_in_modal');
    const stockOutModal = document.getElementById('stock_out_modal');

    const handleStockInShow = () => {
      setStockInQty("");
      setStockInRef("");
      setStockInNotes("");
      setStockInErrors({});
    };

    const handleStockOutShow = () => {
      setStockOutQty("");
      setStockOutRef("");
      setStockOutNotes("");
      setStockOutErrors({});
    };

    if (stockInModal) {
      stockInModal.addEventListener('show.bs.modal', handleStockInShow);
    }
    if (stockOutModal) {
      stockOutModal.addEventListener('show.bs.modal', handleStockOutShow);
    }

    // Cleanup event listeners on unmount
    return () => {
      if (stockInModal) {
        stockInModal.removeEventListener('show.bs.modal', handleStockInShow);
      }
      if (stockOutModal) {
        stockOutModal.removeEventListener('show.bs.modal', handleStockOutShow);
      }
    };
  }, []);

  const handleSearch = (e) => setSearchTerm(e.target.value);

  // Apply filters
  const applyFilters = () => {
    setFilterCollateralName(tempFilterCollateralName);
    setFilterType(tempFilterType);
    setFilterStockStatus(tempFilterStockStatus);
  };

  // Reset filters
  const resetFilters = () => {
    setTempFilterCollateralName([]);
    setTempFilterType([]);
    setTempFilterStockStatus([]);
    setFilterCollateralName([]);
    setFilterType([]);
    setFilterStockStatus([]);
  };

  // Get stock status
  const getStockStatus = (qty) => {
    if (qty === 0) return "Out of Stock";
    if (qty < 10) return "Low Stock";
    return "In Stock";
  };

  const filteredData = data.filter((item) => {
    // Search filter
    const matchesSearch =
      item.collateral_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.collateral_name.toLowerCase().includes(searchTerm.toLowerCase());

    // Collateral name filter
    const matchesCollateralName = filterCollateralName.length > 0
      ? filterCollateralName.includes(item.collateral_name)
      : true;

    // Type filter
    const matchesType = filterType.length > 0 ? filterType.includes(item.type) : true;

    // Stock status filter
    const stockStatus = getStockStatus(item.qty_after || 0);
    const matchesStockStatus = filterStockStatus.length > 0
      ? filterStockStatus.includes(stockStatus)
      : true;

    return matchesSearch && matchesCollateralName && matchesType && matchesStockStatus;
  });

  const showHistory = async (collateral_id) => {
    try {
      const res = await axios.get(`http://localhost:7000/api/collaterals_inventory/get/${collateral_id}`, { withCredentials: true });
      setHistoryDetails(res.data);
    } catch (err) {
      console.error("Error fetching history:", err);
    }
  };

  // User: Create stock request
  const handleRequestSubmit = async (qty, type) => {
    if (!selectedItem) return;
    try {
      await axios.post("http://localhost:7000/api/collateral_inventory_requests/create", {
        collateral_id: selectedItem.collateral_id,
        transaction_type: type,
        qty: parseInt(qty),
        reference: document.getElementById(`${type}_ref`).value,
        notes: document.getElementById(`${type}_notes`).value,
      }, { withCredentials: true });
      showSuccessToast("Request created successfully");
      fetchData();
      fetchRequests();
      const modalId = type === "IN" ? "stock_in_modal" : "stock_out_modal";
      window.bootstrap.Modal.getInstance(document.getElementById(modalId))?.hide();
    } catch (err) {
      showErrorToast("Failed to create request: " + (err.response?.data?.message || err.message));
    }
  };

  const handleDirectStock = async (qty, type, ref, notes) => {
    if (!selectedItem) return;
    if (!canUpdate) return;

    try {
      await axios.post(`http://localhost:7000/api/collaterals_inventory/direct/${selectedItem.collateral_id}`, {
        qty: parseInt(qty),
        type,
        reference: document.getElementById(`${type}_ref`).value,
        notes: document.getElementById(`${type}_notes`).value,
      }, { withCredentials: true });

      showSuccessToast(`Stock ${type} updated successfully`);
      fetchData();

      // Reset the form
      if (type === "IN") {
        resetStockInForm();
      } else {
        resetStockOutForm();
      }

      const modalId = type === "IN" ? "stock_in_modal" : "stock_out_modal";
      window.bootstrap.Modal.getInstance(document.getElementById(modalId))?.hide();

    } catch (err) {
      showErrorToast(err.response?.data?.message || "Failed");
    }
  };

  // Reset Stock In form
  const resetStockInForm = () => {
    setStockInQty("");
    setStockInRef("");
    setStockInNotes("");
    setStockInErrors({});
  };

  // Reset Stock Out form
  const resetStockOutForm = () => {
    setStockOutQty("");
    setStockOutRef("");
    setStockOutNotes("");
    setStockOutErrors({});
  };

  // Validate Stock In form
  const validateStockInForm = () => {
    const errors = {};
    if (!stockInQty || stockInQty === "") {
      errors.quantity = "Quantity is required";
    }
    if (!stockInRef || stockInRef.trim() === "") {
      errors.reference = "Reference is required";
    }
    if (!stockInNotes || stockInNotes.trim() === "") {
      errors.notes = "Notes is required";
    }
    setStockInErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Validate Stock Out form
  const validateStockOutForm = () => {
    const errors = {};
    if (!stockOutQty || stockOutQty === "") {
      errors.quantity = "Quantity is required";
    }
    if (!stockOutRef || stockOutRef.trim() === "") {
      errors.reference = "Reference is required";
    }
    if (!stockOutNotes || stockOutNotes.trim() === "") {
      errors.notes = "Notes is required";
    }
    setStockOutErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Handle Stock In form submit
  const handleStockInSubmit = (e) => {
    e.preventDefault();
    if (validateStockInForm()) {
      handleDirectStock(stockInQty, "IN", stockInRef, stockInNotes);
    }
  };

  // Handle Stock Out form submit
  const handleStockOutSubmit = (e) => {
    e.preventDefault();
    if (validateStockOutForm()) {
      handleDirectStock(stockOutQty, "OUT", stockOutRef, stockOutNotes);
    }
  };

  // Admin: Approve/Reject request
  const handleApproveReject = async (id, status) => {
    try {
      await axios.put(`http://localhost:7000/api/collateral_inventory_requests/status/${id}`, { status }, { withCredentials: true });
      fetchRequests();
      fetchData(); // refresh inventory if approved
    } catch (err) {
      showErrorToast("Failed to process request: " + (err.response?.data?.message || err.message));
    }
  };
  const handleDelete = async () => {
    if (!selectedItem) return;
    if (!canDelete) return;

    try {
      await axios.delete(
        `http://localhost:7000/api/collaterals_inventory/delete/${selectedItem.collateral_id}`,
        { withCredentials: true }
      );

      showSuccessToast("Collateral deleted successfully");
      fetchData(); // table refresh
      setSelectedItem(null);
    } catch (err) {
      showErrorToast(
        err.response?.data?.message || "Failed to delete collateral"
      );
    }
  };

  // Create request from centralized form
  const createRequestFromForm = async (e) => {
    e.preventDefault();
    if (!canCreate) return;
    try {
      const formData = new FormData(e.target);
      await axios.post("http://localhost:7000/api/collateral_inventory_requests/create", {
        collateral_id: formData.get("collateral_id"),
        transaction_type: formData.get("transaction_type"),
        qty: parseInt(formData.get("quantity")),
        reference: formData.get("reference"),
        notes: formData.get("notes"),
      }, { withCredentials: true });
      showSuccessToast("Request created successfully");
      fetchData();
      fetchRequests();
      window.bootstrap.Modal.getInstance(document.getElementById("create_request_modal"))?.hide();
      e.target.reset();
    } catch (err) {
      showErrorToast("Failed to create request: " + err.response?.data?.message || err.message);
    }
  };

  // EXPORT FUNCTIONS
  const exportToPDF = () => {
    const doc = new jsPDF();
    doc.text("Collaterals Inventory", 14, 22);
    const tableData = filteredData.map((c, i) => [
      i + 1,
      c.collateral_name,
      c.collateral_id,
      c.type || "-",
      c.qty_adj || 0,
      c.qty_before || 0,
      c.qty_after || 0,
    ]);
    autoTable(doc, {
      head: [["S.No", "Collateral Name", "Code", "Type", "Qty Adj", "Stock Before", "Current Stock"]],
      body: tableData,
    });
    doc.save("collaterals_inventory.pdf");
    showSuccessToast("PDF Exported!");
  };

  const exportToExcel = () => {
    const data = filteredData.map((c, i) => ({
      "S.No": i + 1,
      "Collateral Name": c.collateral_name,
      "Code": c.collateral_id,
      "Type": c.type || "-",
      "Qty Adj": c.qty_adj || 0,
      "Stock Before": c.qty_before || 0,
      "Current Stock": c.qty_after || 0,
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Inventory");
    XLSX.writeFile(wb, "collaterals_inventory.xlsx");
    showSuccessToast("Excel Exported!");
  };

  const columns = [
    { name: "S.No", selector: (row, index) => index + 1, width: "70px" },
    {
      name: "Collateral Name",
      cell: (row) => (
        <div className="d-flex align-items-center gap-2">
          {/* If you have image, add here */}
          <span>{row.collateral_name}</span>
        </div>
      ),
      width: "150px",
    },
    { name: "Collateral Code", selector: (row) => row.collateral_id, sortable: true },
    { name: "Type", selector: (row) => row.type || "-" },
    { name: "Qty Adj", selector: (row) => row.qty_adj || 0 },
    { name: "Stock Before", selector: (row) => row.qty_before || 0 },
    { name: "Current Stock", selector: (row) => row.qty_after || 0 },
    {
      name: "Stock Handling",
      cell: (row) => {
        const isInactive = row.status === "Inactive";


        const reactSelectStyles = {
          control: (base, state) => ({
            ...base,
            borderColor: state.isFocused
              ? "var(--bs-primary)"
              : "#e5e7eb",
            boxShadow: state.isFocused
              ? "0 0 0 1px rgba(var(--bs-primary-rgb), 0.3)"
              : "none",
            "&:hover": {
              borderColor: "var(--bs-primary)",
            },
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
            cursor: "pointer",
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

          multiValueRemove: (base) => ({
            ...base,
            color: "var(--bs-primary)",
            ":hover": {
              backgroundColor: "rgba(var(--bs-primary-rgb), 0.2)",
              color: "var(--bs-primary)",
            },
          }),

          menu: (base) => ({
            ...base,
            zIndex: 9999,
          }),
        };


        return (
          <div className="d-flex gap-2">

            {/* HISTORY always active */}
            <button
              className="btn btn-sm btn-soft-primary border-0 d-inline-flex align-items-center me-1 fs-12 fw-regular"
              onClick={() => navigate(`/CollateralsInventory/history/${row.collateral_id}`)}
            >
              History
            </button>

            {/* Stock In */}
            <button
              className="btn btn-sm btn-soft-success border-0 d-inline-flex align-items-center me-1 fs-12 fw-regular"
              disabled={isInactive || !canUpdate}
              title={isInactive ? "Collateral is inactive" : !canUpdate ? "No permission to update" : ""}
              data-bs-toggle={(!isInactive && canUpdate) ? "modal" : ""}
              data-bs-target={(!isInactive && canUpdate) ? "#stock_in_modal" : ""}
              onClick={() => (!isInactive && canUpdate) && setSelectedItem(row)}
              style={{ opacity: (isInactive || !canUpdate) ? 0.6 : 1, cursor: (isInactive || !canUpdate) ? "not-allowed" : "pointer" }}
            >
              Stock In
            </button>

            {/* Stock Out */}
            <button
              className="btn btn-sm btn-soft-danger border-0 d-inline-flex align-items-center fs-12 fw-regular"
              disabled={isInactive || !canUpdate}
              title={isInactive ? "Collateral is inactive" : !canUpdate ? "No permission to update" : ""}
              data-bs-toggle={(!isInactive && canUpdate) ? "modal" : ""}
              data-bs-target={(!isInactive && canUpdate) ? "#stock_out_modal" : ""}
              onClick={() => (!isInactive && canUpdate) && setSelectedItem(row)}
              style={{ opacity: (isInactive || !canUpdate) ? 0.6 : 1, cursor: (isInactive || !canUpdate) ? "not-allowed" : "pointer" }}
            >
              Stock Out
            </button>
          </div>
        );
      },
      minWidth: "260px",
    },
    {
      name: "Action",
      cell: (row) => (
        <div className="d-flex action-item">
          <button
            className="dropdown-item d-flex align-items-center me-2"
            data-bs-toggle={canDelete ? "modal" : ""}
            data-bs-target="#delete_modal"
            onClick={() => canDelete && setSelectedItem(row)}
            disabled={!canDelete}
            style={{ opacity: !canDelete ? 0.5 : 1, cursor: !canDelete ? "not-allowed" : "pointer" }}
          >
            <i className="isax isax-trash"></i>
          </button>
        </div>
      ),
    }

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
            <h5 className="mb-0"><i className="isax isax-archive-2 me-2"></i>Collaterals Inventory</h5>
          </div>
          <div className="card-body">
            {/* Page Header */}
            <div className="d-flex align-items-center justify-content-between flex-wrap gap-3 mb-2">
              <div className="d-flex align-items-center gap-2">
                <div className="position-relative">
                  <input
                    type="text"
                    className="form-control ps-5"
                    placeholder="Search by collateral name or code..."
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
              pagination
              highlightOnHover
              responsive
              customStyles={customStyles}
            />
          </div>
        </div>
      </div>

      {/* Stock In Modal */}
      <div
        className="modal fade"
        id="stock_in_modal"
        tabIndex="-1"
        data-bs-backdrop="static"
        onHide={resetStockInForm}
      >
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content">
            <div className="modal-header">
              <h5>Add Stock In</h5>
              <button
                type="button"
                className="btn-close"
                data-bs-dismiss="modal"
                onClick={resetStockInForm}
              />
            </div>
            <div className="modal-body">
              {selectedItem && (
                <form onSubmit={handleStockInSubmit}>
                  <div className="mb-3">
                    <label>Quantity <span style={{ color: 'red' }}>*</span></label>
                    <input
                      type="number"
                      name="quantity"
                      className="form-control"
                      value={stockInQty}
                      onChange={(e) => {
                        setStockInQty(e.target.value);
                        if (stockInErrors.quantity) {
                          setStockInErrors(prev => ({ ...prev, quantity: '' }));
                        }
                      }}
                    />
                    {stockInErrors.quantity && (
                      <div style={{ color: 'red', fontSize: '0.875rem', marginTop: '0.25rem' }}>
                        {stockInErrors.quantity}
                      </div>
                    )}
                  </div>
                  <div className="mb-3">
                    <label>Reference <span style={{ color: 'red' }}>*</span></label>
                    <input
                      type="text"
                      className="form-control"
                      value={stockInRef}
                      onChange={(e) => {
                        setStockInRef(e.target.value);
                        if (stockInErrors.reference) {
                          setStockInErrors(prev => ({ ...prev, reference: '' }));
                        }
                      }}
                    />
                    {stockInErrors.reference && (
                      <div style={{ color: 'red', fontSize: '0.875rem', marginTop: '0.25rem' }}>
                        {stockInErrors.reference}
                      </div>
                    )}
                  </div>
                  <div className="mb-3">
                    <label>Notes <span style={{ color: 'red' }}>*</span></label>
                    <textarea
                      className="form-control"
                      value={stockInNotes}
                      onChange={(e) => {
                        setStockInNotes(e.target.value);
                        if (stockInErrors.notes) {
                          setStockInErrors(prev => ({ ...prev, notes: '' }));
                        }
                      }}
                    />
                    {stockInErrors.notes && (
                      <div style={{ color: 'red', fontSize: '0.875rem', marginTop: '0.25rem' }}>
                        {stockInErrors.notes}
                      </div>
                    )}
                  </div>
                  <button type="submit" className="btn btn-primary">Create</button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Stock Out Modal */}
      <div
        className="modal fade"
        id="stock_out_modal"
        tabIndex="-1"
        data-bs-backdrop="static"
        onHide={resetStockOutForm}
      >
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content">
            <div className="modal-header">
              <h5>Remove Stock</h5>
              <button
                type="button"
                className="btn-close"
                data-bs-dismiss="modal"
                onClick={resetStockOutForm}
              />
            </div>
            <div className="modal-body">
              {selectedItem && (
                <form onSubmit={handleStockOutSubmit}>
                  <div className="mb-3">
                    <label>Quantity <span style={{ color: 'red' }}>*</span></label>
                    <input
                      type="number"
                      name="quantity"
                      className="form-control"
                      value={stockOutQty}
                      onChange={(e) => {
                        setStockOutQty(e.target.value);
                        if (stockOutErrors.quantity) {
                          setStockOutErrors(prev => ({ ...prev, quantity: '' }));
                        }
                      }}
                    />
                    {stockOutErrors.quantity && (
                      <div style={{ color: 'red', fontSize: '0.875rem', marginTop: '0.25rem' }}>
                        {stockOutErrors.quantity}
                      </div>
                    )}
                  </div>
                  <div className="mb-3">
                    <label>Reference <span style={{ color: 'red' }}>*</span></label>
                    <input
                      type="text"
                      className="form-control"
                      value={stockOutRef}
                      onChange={(e) => {
                        setStockOutRef(e.target.value);
                        if (stockOutErrors.reference) {
                          setStockOutErrors(prev => ({ ...prev, reference: '' }));
                        }
                      }}
                    />
                    {stockOutErrors.reference && (
                      <div style={{ color: 'red', fontSize: '0.875rem', marginTop: '0.25rem' }}>
                        {stockOutErrors.reference}
                      </div>
                    )}
                  </div>
                  <div className="mb-3">
                    <label>Notes <span style={{ color: 'red' }}>*</span></label>
                    <textarea
                      className="form-control"
                      value={stockOutNotes}
                      onChange={(e) => {
                        setStockOutNotes(e.target.value);
                        if (stockOutErrors.notes) {
                          setStockOutErrors(prev => ({ ...prev, notes: '' }));
                        }
                      }}
                    />
                    {stockOutErrors.notes && (
                      <div style={{ color: 'red', fontSize: '0.875rem', marginTop: '0.25rem' }}>
                        {stockOutErrors.notes}
                      </div>
                    )}
                  </div>
                  <button type="submit" className="btn btn-danger">Create</button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Create Request Modal (centralized) */}
      <div className="modal fade" id="create_request_modal" tabIndex="-1">
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content">
            <div className="modal-header">
              <h5>Create Stock Request</h5>
              <button type="button" className="btn-close" data-bs-dismiss="modal" />
            </div>
            <div className="modal-body">
              <form onSubmit={createRequestFromForm}>
                <div className="mb-3">
                  <label>Collateral</label>
                  <select name="collateral_id" className="form-control" required>
                    <option value="">Select collateral</option>
                    {data.map((d) => (
                      <option key={d.collateral_id} value={d.collateral_id}>{`${d.collateral_name} (${d.collateral_id})`}</option>
                    ))}
                  </select>
                </div>
                <div className="mb-3">
                  <label>Type</label>
                  <select name="transaction_type" className="form-control" defaultValue="IN">
                    <option value="IN">IN</option>
                    <option value="OUT">OUT</option>
                  </select>
                </div>
                <div className="mb-3">
                  <label>Quantity</label>
                  <input type="number" name="quantity" className="form-control" required />
                </div>
                <div className="mb-3">
                  <label>Reference</label>
                  <input type="text" name="reference" className="form-control" />
                </div>
                <div className="mb-3">
                  <label>Notes</label>
                  <textarea name="notes" className="form-control" />
                </div>
                <div className="d-flex justify-content-end">
                  <button type="submit" className="btn btn-primary">Create</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>

      {/* Filter Offcanvas */}
      <div
        className="offcanvas offcanvas-offset offcanvas-end"
        tabIndex="-1"
        id="filterOffcanvas"
      >
        {/* Header */}
        <div className="offcanvas-header d-block pb-0">
          <div className="border-bottom d-flex align-items-center justify-content-between pb-3">
            <h6 className="offcanvas-title">Filter Collaterals</h6>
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
          {/* Collateral Name */}
          <div className="mb-3">
            <label className="form-label">Collateral Name</label>
            <Select
              isMulti
              options={
                [...new Set(data.map(d => d.collateral_name))].map(name => ({
                  value: name,
                  label: name,
                }))
              }
              value={
                tempFilterCollateralName.length > 0
                  ? tempFilterCollateralName.map((name) => ({
                    value: name,
                    label: name,
                  }))
                  : []
              }
              onChange={(selected) => {
                setTempFilterCollateralName(selected ? selected.map((s) => s.value) : []);
              }}
              placeholder="Select Collateral..."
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


          {/* Type */}
          <div className="mb-3">
            <label className="form-label">Type</label>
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


          {/* Stock Status */}
          <div className="mb-4">
            <label className="form-label">Stock Status</label>
            <Select
              isMulti
              options={[
                { value: "In Stock", label: "In Stock" },
                { value: "Low Stock", label: "Low Stock" },
                { value: "Out of Stock", label: "Out of Stock" },
              ]}
              value={
                tempFilterStockStatus.length > 0
                  ? tempFilterStockStatus.map((status) => ({
                    value: status,
                    label: status,
                  }))
                  : []
              }
              onChange={(selected) => {
                setTempFilterStockStatus(selected ? selected.map((s) => s.value) : []);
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


          {/* Footer */}
          <div className="offcanvas-footer mt-3">
            <div className="row g-2">
              <div className="col-6">
                <button
                  className="btn btn-outline-white w-100"
                  onClick={resetFilters}
                >
                  Reset
                </button>
              </div>
              <div className="col-6">
                <button
                  className="btn btn-primary w-100"
                  onClick={() => {
                    applyFilters();
                    const offcanvas = document.getElementById("filterOffcanvas");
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
        </div>
      </div>
      {/* Delete Modal */}
      <div className="modal fade" id="delete_modal" tabIndex="-1" aria-hidden="true">
        <div className="modal-dialog modal-dialog-centered modal-sm">
          <div className="modal-content">
            <div className="modal-body text-center">
              <div className="mb-3">
                <img src="assets/img/icons/delete.svg" alt="delete" />
              </div>
              <h6 className="mb-1">Delete Inventory</h6>
              <p>Are you sure you want to delete ?</p>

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


    </div>
  );
};

export default CollateralsInventory;
