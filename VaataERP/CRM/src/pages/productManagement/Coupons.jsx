import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import DataTable from "react-data-table-component";
import Select from "react-select";
import axios from "axios";
import { showSuccessToast, showErrorToast } from "../../utils/customToast";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import usePermission from "../../hooks/usePermission";


const Coupons = () => {
  const navigate = useNavigate();

  // Permission control for coupons module
  const { canCreate, canUpdate, canDelete } = usePermission('coupons');
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCoupon, setSelectedCoupon] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState([]);
  const [discountTypeFilter, setDiscountTypeFilter] = useState([]);
  const [dateFrom, setDateFrom] = useState(null);
  const [dateTo, setDateTo] = useState(null);


  // Temp states for filter design
  const [tempStatusFilter, setTempStatusFilter] = useState([]);
  const [tempDiscountTypeFilter, setTempDiscountTypeFilter] = useState([]);
  const [tempDateFrom, setTempDateFrom] = useState(null);
  const [tempDateTo, setTempDateTo] = useState(null);

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);

  const [selectedProducts, setSelectedProducts] = useState([]);
  const [selectedCategories, setSelectedCategories] = useState([]);
  const handleFilterSubmit = () => {
    setStatusFilter(tempStatusFilter);
    setDiscountTypeFilter(tempDiscountTypeFilter);
    setDateFrom(tempDateFrom);
    setDateTo(tempDateTo);

    const offcanvasEl = document.getElementById("filter_offcanvas");
    if (offcanvasEl) {
      const bsOffcanvas = window.bootstrap?.Offcanvas.getInstance(offcanvasEl);
      bsOffcanvas?.hide();
    }
  };
  const statusOptions = [
    { value: "ACTIVE", label: "Active" },
    { value: "INACTIVE", label: "Inactive" },
  ];


  const handleClearFilters = () => {
    setSearch("");

    setTempStatusFilter([]);
    setTempDiscountTypeFilter([]);
    setTempDateFrom(null);
    setTempDateTo(null);

    setStatusFilter([]);
    setDiscountTypeFilter([]);
    setDateFrom(null);
    setDateTo(null);
  };



  // Fetch coupons, products, categories
  useEffect(() => {
    fetchCoupons();
    fetchProducts();
    fetchCategories();
  }, []);


  const fetchCoupons = async () => {
    try {
      setLoading(true);
      const res = await axios.get("http://localhost:7000/api/coupons/get", { withCredentials: true });
      setCoupons(res.data);
    } catch (err) {
      console.error("Error fetching coupons:", err);
    } finally {
      setLoading(false);
    }
  };




  const fetchProducts = async () => {
    try {
      const res = await axios.get("http://localhost:7000/api/products/get", { withCredentials: true });
      setProducts(res.data);
    } catch (err) {
      console.error("Error fetching products:", err);
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await axios.get("http://localhost:7000/api/categories/get", { withCredentials: true });
      setCategories(res.data);
    } catch (err) {
      console.error("Error fetching categories:", err);
    }
  };

  // Create coupon
  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await axios.post("http://localhost:7000/api/coupons/create", {
        code: e.target.code.value,
        description: e.target.description.value,
        discount_type: e.target.discount_type.value,
        discount_value: e.target.discount_value.value,
        usage_limit: e.target.usage_limit.value,
        per_user_limit: e.target.per_user_limit.value,
        min_order_value: e.target.min_order_value.value,
        status: e.target.status.value,
        start_date: e.target.start_date.value,
        end_date: e.target.end_date.value,
        product_ids: selectedProducts,
        category_ids: selectedCategories,
      }, { withCredentials: true });
      fetchCoupons();
      document.getElementById("closeAddModal").click();
      showSuccessToast("Coupon created successfully!");
    } catch (err) {
      console.error("Error creating coupon:", err);
      showErrorToast("Failed to create coupon");
    }
  };

  // Update coupon
  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await axios.put(`http://localhost:7000/api/coupons/update/${selectedCoupon.id}`, {
        ...selectedCoupon,
        product_ids: selectedProducts,
        category_ids: selectedCategories,
      }, { withCredentials: true });
      fetchCoupons();
      document.getElementById("closeEditModal").click();
      showSuccessToast("Coupon updated successfully!");
    } catch (err) {
      console.error("Error updating coupon:", err);
      showErrorToast("Failed to update coupon");
    }
  };

  // Delete coupon
  const handleDelete = async () => {
    if (!selectedCoupon) return;
    try {
      await axios.delete(`http://localhost:7000/api/coupons/delete/${selectedCoupon.id}`, { withCredentials: true });
      setCoupons(coupons.filter((c) => c.id !== selectedCoupon.id));
      setSelectedCoupon(null);
      showSuccessToast("Coupon deleted successfully!");
    } catch (err) {
      console.error("Error deleting coupon:", err);
      showErrorToast("Failed to delete coupon");
    }
  };

  // Handle form input changes
  const handleEditChange = (e) => {
    const { name, value } = e.target;
    setSelectedCoupon((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Filter coupons
  const filteredCoupons = coupons.filter((c) => {
    const matchesSearch =
      c.code?.toLowerCase().includes(search.toLowerCase()) ||
      c.description?.toLowerCase().includes(search.toLowerCase());

    const matchesStatus =
      statusFilter.length === 0 ||
      statusFilter.includes(c.status);

    const matchesDiscountType =
      discountTypeFilter.length === 0 ||
      discountTypeFilter.includes(c.discount_type);

    const matchesDate =
      (!dateFrom && !dateTo) ||
      (c.start_date &&
        new Date(c.start_date) >= new Date(dateFrom || "1900-01-01") &&
        new Date(c.start_date) <= new Date(dateTo || "9999-12-31"));

    return matchesSearch && matchesStatus && matchesDiscountType && matchesDate;
  });


  // Table columns
  const columns = [
    { name: "S.No", selector: (row, index) => index + 1, width: "70px" },
    { name: "Code", selector: (row) => row.code, sortable: true },
    { name: "Description", selector: (row) => row.description },
    { name: "Discount Type", selector: (row) => row.discount_type },
    { name: "Discount Value", selector: (row) => row.discount_value },
    {
      name: "Start Date",
      selector: (row) => {
        if (!row.start_date) return "-";
        const d = new Date(row.start_date);
        return `${String(d.toLocaleDateString())}`;
      },
      sortable: true,
    },
    {
      name: "End Date",
      selector: (row) => {
        if (!row.end_date) return "-";
        const d = new Date(row.end_date);
        return `${String(d.toLocaleDateString())}`;
      },
      sortable: true,
    },
    // { name: "Status", selector: (row) => row.status || "ACTIVE" },
    {
      name: "Status",
      selector: (row) => (
        <span
          className={`badge d-inline-flex align-items-center ${row.status === "ACTIVE" ? "badge-soft-success" : "badge-soft-danger"
            }`}
        >
          {row.status || "-"}
        </span>
      ),
      sortable: true,
    },
    {
      name: "Change Status",
      cell: (row) => (
        <select
          className="form-select form-select-sm"
          value={row.status || "ACTIVE"}
          style={{
            minWidth: 100,
            opacity: !canUpdate ? 0.6 : 1,
            cursor: !canUpdate ? 'not-allowed' : 'pointer'
          }}
          onChange={async (e) => {
            if (!canUpdate) {
              showErrorToast('You do not have permission to change coupon status');
              return;
            }
            try {
              await axios.put(`http://localhost:7000/api/coupons/update/status/${row.id}`, {
                status: e.target.value,
              });
              showSuccessToast("Status updated!");
              fetchCoupons();
            } catch (err) {
              console.error(err);
              showErrorToast("Failed to update status");
            }
          }}
          disabled={!canUpdate}
        >
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
        </select>
      ),
    },
    {
      name: "Action",
      width: "150px",
      cell: (row) => (
        <div className="d-flex action-item " >
          {/* EDIT BUTTON */}
          <button
            className={`dropdown-item d-flex align-items-center me-2 ${!canUpdate ? 'disabled' : ''}`}
            onClick={(e) => {
              if (!canUpdate) {
                e.preventDefault();
                e.stopPropagation();
                showErrorToast('You do not have permission to edit coupons');
                return;
              }
              navigate("/edit-coupon", { state: { coupon: row } });
            }}
            disabled={!canUpdate}
            title={canUpdate ? "Edit" : "No permission to edit"}
            style={{
              opacity: !canUpdate ? 0.5 : 1,
              cursor: !canUpdate ? 'not-allowed' : 'pointer',
              pointerEvents: !canUpdate ? 'none' : 'auto'
            }}
          >
            <i className="isax isax-edit" />
          </button>
          {/* VIEW BUTTON */}
          <button
            className="dropdown-item d-flex align-items-center me-2"
            onClick={() => {
              setSelectedCoupon(row);
            }}
            data-bs-toggle="modal"
            data-bs-target="#view_coupon_modal"
            title="View"
          >
            <i className="isax isax-eye" />
          </button>

          {/* DELETE BUTTON */}
          <button
            className={`dropdown-item d-flex align-items-center me-2 ${!canDelete ? 'disabled' : ''}`}
            onClick={(e) => {
              if (!canDelete) {
                e.preventDefault();
                e.stopPropagation();
                showErrorToast('You do not have permission to delete coupons');
                return;
              }
              setSelectedCoupon(row);
            }}
            data-bs-toggle={canDelete ? "modal" : undefined}
            data-bs-target={canDelete ? "#delete_modal" : undefined}
            disabled={!canDelete}
            title={canDelete ? "Delete" : "No permission to delete"}
            style={{
              opacity: !canDelete ? 0.5 : 1,
              cursor: !canDelete ? 'not-allowed' : 'pointer',
              pointerEvents: !canDelete ? 'none' : 'auto'
            }}
          >
            <i className="isax isax-trash" />
          </button>

        </div>
      ),
    },

  ];

  const customStyles = {
    table: { style: { border: "1px solid #e5e7eb", borderRadius: "4px", backgroundColor: "#fff" } },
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
    pagination: { style: { borderTop: "1px solid #e5e7eb", backgroundColor: "#fff", padding: "10px" } },
  };
  // Export PDF
  const exportToPDF = () => {
    try {
      const doc = new jsPDF();
      doc.setFontSize(20);
      doc.text('Coupons List', 14, 22);
      doc.setFontSize(10);
      doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 30);

      const tableColumns = [
        'S.No',
        'Code',
        'Description',
        'Discount Type',
        'Discount Value',
        'Usage Limit',
        'Per User Limit',
        'Min Order Value',
        'Status',
        'Start Date',
        'End Date'
      ];

      const tableData = filteredCoupons.map((coupon, index) => [
        index + 1,
        coupon.code || '',
        coupon.description || '',
        coupon.discount_type || '',
        coupon.discount_value || '',
        coupon.usage_limit || '',
        coupon.per_user_limit || '',
        coupon.min_order_value || '',
        coupon.status || '',
        coupon.start_date ? new Date(coupon.start_date).toLocaleString() : '',
        coupon.end_date ? new Date(coupon.end_date).toLocaleString() : ''
      ]);

      autoTable(doc, {
        head: [tableColumns],
        body: tableData,
        startY: 40,
        styles: { fontSize: 8, cellPadding: 3 },
        headStyles: { fillColor: [79, 172, 254], textColor: 255, fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [245, 245, 245] }
      });

      doc.save(`coupons_${new Date().toISOString().split('T')[0]}.pdf`);
      showSuccessToast("PDF exported successfully!");
    } catch (error) {
      console.error('Error exporting PDF:', error);
      showErrorToast("Failed to export PDF!");
    }
  };

  // Export Excel
  const exportToExcel = () => {
    try {
      const excelData = filteredCoupons.map((coupon, index) => ({
        'S.No': index + 1,
        'Code': coupon.code || '',
        'Description': coupon.description || '',
        'Discount Type': coupon.discount_type || '',
        'Discount Value': coupon.discount_value || '',
        'Usage Limit': coupon.usage_limit || '',
        'Per User Limit': coupon.per_user_limit || '',
        'Min Order Value': coupon.min_order_value || '',
        'Status': coupon.status || '',
        'Start Date': coupon.start_date ? new Date(coupon.start_date).toLocaleString() : '',
        'End Date': coupon.end_date ? new Date(coupon.end_date).toLocaleString() : ''
      }));

      const ws = XLSX.utils.json_to_sheet(excelData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Coupons');

      const colWidths = Object.keys(excelData[0] || {}).map(key => ({ wch: key.length + 5 }));
      ws['!cols'] = colWidths;

      XLSX.writeFile(wb, `coupons_${new Date().toISOString().split('T')[0]}.xlsx`);
      showSuccessToast("Excel file exported successfully!");
    } catch (error) {
      console.error('Error exporting Excel:', error);
      showErrorToast("Failed to export Excel file!");
    }
  };

  // Copy to Clipboard
  const copyToClipboard = async () => {
    try {
      const headers = [
        'S.No', 'Code', 'Description', 'Discount Type', 'Discount Value',
        'Usage Limit', 'Per User Limit', 'Min Order Value',
        'Status', 'Start Date', 'End Date'
      ];

      const csvData = filteredCoupons.map((coupon, index) => [
        index + 1,
        coupon.code || '',
        coupon.description || '',
        coupon.discount_type || '',
        coupon.discount_value || '',
        coupon.usage_limit || '',
        coupon.per_user_limit || '',
        coupon.min_order_value || '',
        coupon.status || '',
        coupon.start_date ? new Date(coupon.start_date).toLocaleString() : '',
        coupon.end_date ? new Date(coupon.end_date).toLocaleString() : ''
      ]);

      const csvContent = [
        headers.join('\t'),
        ...csvData.map(row => row.join('\t'))
      ].join('\n');

      await navigator.clipboard.writeText(csvContent);
      showSuccessToast("Data copied to clipboard!");
    } catch (error) {
      console.error('Error copying to clipboard:', error);
      showErrorToast("Failed to copy data to clipboard!");
    }
  };


  return (
    <div className="page-wrapper">
      <div className="content content-two">
        <div className="card">
          <div className="card-header d-flex align-items-center justify-content-between">
            <h5 className="mb-0"><i className="isax isax-discount-shape me-2"></i>Coupons</h5>
          </div>
          <div className="card-body">
            <div className="d-flex align-items-center justify-content-between flex-wrap gap-3 mb-2">
              <div className="d-flex align-items-center flex-wrap gap-2">
                <div className="position-relative">
                  <input
                    type="text"
                    className="form-control ps-5"
                    placeholder="Search coupons..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    style={{ width: "250px" }}
                  />
                  <i className="isax isax-search-normal position-absolute top-50 start-0 translate-middle-y ms-3 text-muted"></i>
                </div>
                <button
                  class="btn btn-outline-white fw-normal d-inline-flex align-items-center"
                  data-bs-toggle="offcanvas"
                  data-bs-target="#filter_offcanvas"
                  aria-controls="filter_offcanvas"
                >
                  <i className="isax isax-filter me-1"></i> Filter
                </button>
              </div>
              <div className="d-flex align-items-center flex-wrap gap-2">
                <div className="d-flex gap-2">
                  <button onClick={exportToPDF} className="btn btn-outline-danger d-flex align-items-center">
                    <i className="isax isax-document me-2"></i> Export PDF
                  </button>
                  <button onClick={exportToExcel} className="btn btn-outline-success d-flex align-items-center">
                    <i className="isax isax-document-text me-2"></i> Export Excel
                  </button>
                </div>
                <button
                  className="btn btn-primary"
                  onClick={(e) => {
                    if (!canCreate) {
                      showErrorToast('You do not have permission to add coupons');
                      return;
                    }
                    navigate("/add-coupon");
                  }}
                  disabled={!canCreate}
                  style={{
                    opacity: !canCreate ? 0.7 : 1,
                    cursor: !canCreate ? 'not-allowed' : 'pointer'
                  }}
                >
                  <i className="isax isax-add-circle5 me-1"></i>
                  Add Coupon
                </button>

              </div>
            </div>

            <DataTable
              columns={columns}
              data={filteredCoupons}
              progressPending={loading}
              progressComponent={
                <div className="text-center py-4">
                  <div className="spinner-border text-primary" role="status">
                    <span className="visually-hidden">Loading...</span>
                  </div>
                  <p className="mt-2 text-muted">Fetching Coupons Data...</p>
                </div>
              }
              pagination
              highlightOnHover
              responsive
              noDataComponent={<div className="text-center py-4"><p className="text-muted">No coupons found</p></div>}
              customStyles={customStyles}
            />
          </div>
        </div>
      </div>

      {/* Add Coupon Modal */}
      <div className="modal fade" id="add_modal">
        <div className="modal-dialog modal-dialog-centered modal-lg">
          <div className="modal-content">
            <form onSubmit={handleCreate}>
              <div className="modal-header">
                <h5 className="modal-title">Add Coupon</h5>
                <button
                  type="button"
                  className="btn-close"
                  id="closeAddModal"
                  data-bs-dismiss="modal"
                ></button>
              </div>
              <div className="modal-body">
                <div className="row">
                  {/* Code */}
                  <div className="col-md-4 mb-3">
                    <label className="form-label">Code</label>
                    <input type="text" name="code" className="form-control" required />
                  </div>
                  {/* Description */}
                  <div className="col-md-4 mb-3">
                    <label className="form-label">Description</label>
                    <input type="text" name="description" className="form-control" />
                  </div>
                  {/* Discount Type */}
                  <div className="col-md-4 mb-3">
                    <label className="form-label">Discount Type</label>
                    <select name="discount_type" className="form-control" required>
                      <option value="FLAT">Flat</option>
                      <option value="PERCENTAGE">Percentage</option>
                    </select>
                  </div>
                  {/* Discount Value */}
                  <div className="col-md-4 mb-3">
                    <label className="form-label">Discount Value</label>
                    <input type="number" step="0.01" name="discount_value" className="form-control" required />
                  </div>

                  {/* Usage Limit */}
                  <div className="col-md-4 mb-3">
                    <label className="form-label">Usage Limit</label>
                    <input type="number" name="usage_limit" className="form-control" />
                  </div>
                  {/* Per User Limit */}
                  <div className="col-md-4 mb-3">
                    <label className="form-label">Per User Limit</label>
                    <input type="number" name="per_user_limit" className="form-control" defaultValue={1} />
                  </div>
                  {/* Min Order Value */}
                  <div className="col-md-4 mb-3">
                    <label className="form-label">Min Order Value</label>
                    <input type="number" step="0.01" name="min_order_value" className="form-control" defaultValue={0} />
                  </div>
                  {/* Status */}
                  <div className="col-md-4 mb-3">
                    <label className="form-label">Status</label>
                    <select name="status" className="form-control" defaultValue="ACTIVE">
                      <option value="ACTIVE">Active</option>
                      <option value="INACTIVE">Inactive</option>
                    </select>
                  </div>
                  {/* Start Date */}
                  <div className="col-md-4 mb-3">
                    <label className="form-label">Start Date</label>
                    <input type="datetime-local" name="start_date" className="form-control" />
                  </div>
                  {/* End Date */}
                  <div className="col-md-4 mb-3">
                    <label className="form-label">End Date</label>
                    <input type="datetime-local" name="end_date" className="form-control" />
                  </div>
                  {/* Products */}
                  <div className="col-md-6 mb-3">
                    <label className="form-label">Applicable Products</label>
                    <Select
                      isMulti
                      options={products.map((p) => ({ value: p.id, label: p.product_name }))}
                      value={products.filter((p) => selectedProducts.includes(p.id.toString())).map((p) => ({ value: p.id, label: p.product_name }))}
                      onChange={(selected) => setSelectedProducts(selected.map((s) => s.value.toString()))}
                    />
                  </div>
                  {/* Categories */}
                  <div className="col-md-6 mb-3">
                    <label className="form-label">Applicable Categories</label>
                    <Select
                      isMulti
                      options={categories.map((c) => ({ value: c.id, label: c.name }))}
                      value={categories.filter((c) => selectedCategories.includes(c.id.toString())).map((c) => ({ value: c.id, label: c.name }))}
                      onChange={(selected) => setSelectedCategories(selected.map((s) => s.value.toString()))}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="submit" className="btn btn-primary">Save</button>
              </div>
            </form>
          </div>
        </div>
      </div>


      {/* Edit Coupon Modal */}
      <div className="modal fade" id="edit_modal">
        <div className="modal-dialog modal-dialog-centered modal-lg">
          <div className="modal-content">
            {selectedCoupon && (
              <form onSubmit={handleSave}>
                <div className="modal-header">
                  <h5 className="modal-title">Edit Coupon</h5>
                  <button type="button" className="btn-close" id="closeEditModal" data-bs-dismiss="modal"></button>
                </div>
                <div className="modal-body">
                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <label className="form-label">Code</label>
                      <input
                        type="text"
                        name="code"
                        className="form-control"
                        value={selectedCoupon.code}
                        onChange={handleEditChange}
                        required
                      />
                    </div>
                    <div className="col-md-6 mb-3">
                      <label className="form-label">Description</label>
                      <input
                        type="text"
                        name="description"
                        className="form-control"
                        value={selectedCoupon.description}
                        onChange={handleEditChange}
                      />
                    </div>
                    <div className="col-md-6 mb-3">
                      <label className="form-label">Discount Type</label>
                      <select
                        name="discount_type"
                        className="form-control"
                        value={selectedCoupon.discount_type}
                        onChange={handleEditChange}
                        required
                      >
                        <option value="FLAT">Flat</option>
                        <option value="PERCENTAGE">Percentage</option>
                      </select>
                    </div>
                    <div className="col-md-6 mb-3">
                      <label className="form-label">Discount Value</label>
                      <input
                        type="number"
                        step="0.01"
                        name="discount_value"
                        className="form-control"
                        value={selectedCoupon.discount_value}
                        onChange={handleEditChange}
                        required
                      />
                    </div>

                    <div className="col-md-6 mb-3">
                      <label className="form-label">Usage Limit</label>
                      <input
                        type="number"
                        name="usage_limit"
                        className="form-control"
                        value={selectedCoupon.usage_limit || ""}
                        onChange={handleEditChange}
                      />
                    </div>
                    <div className="col-md-6 mb-3">
                      <label className="form-label">Per User Limit</label>
                      <input
                        type="number"
                        name="per_user_limit"
                        className="form-control"
                        value={selectedCoupon.per_user_limit || 1}
                        onChange={handleEditChange}
                      />
                    </div>
                    <div className="col-md-6 mb-3">
                      <label className="form-label">Min Order Value</label>
                      <input
                        type="number"
                        step="0.01"
                        name="min_order_value"
                        className="form-control"
                        value={selectedCoupon.min_order_value || 0}
                        onChange={handleEditChange}
                      />
                    </div>
                    <div className="col-md-6 mb-3">
                      <label className="form-label">Status</label>
                      <select
                        name="status"
                        className="form-control"
                        value={selectedCoupon.status || "ACTIVE"}
                        onChange={handleEditChange}
                      >
                        <option value="ACTIVE">Active</option>
                        <option value="INACTIVE">Inactive</option>
                      </select>
                    </div>
                    <div className="col-md-6 mb-3">
                      <label className="form-label">Start Date</label>
                      <input
                        type="datetime-local"
                        name="start_date"
                        className="form-control"
                        value={selectedCoupon.start_date?.slice(0, 16) || ""}
                        onChange={handleEditChange}
                      />
                    </div>
                    <div className="col-md-6 mb-3">
                      <label className="form-label">End Date</label>
                      <input
                        type="datetime-local"
                        name="end_date"
                        className="form-control"
                        value={selectedCoupon.end_date?.slice(0, 16) || ""}
                        onChange={handleEditChange}
                      />
                    </div>

                    {/* Multi-select for products */}
                    <div className="col-md-6 mb-3">
                      <label className="form-label">Applicable Products</label>
                      <Select
                        isMulti
                        options={products.map((product) => ({
                          value: product.id,
                          label: product.product_name,
                        }))}
                        value={products
                          .filter((p) => selectedProducts.includes(p.id.toString()))
                          .map((p) => ({ value: p.id, label: p.product_name }))}
                        onChange={(selected) =>
                          setSelectedProducts(selected.map((s) => s.value.toString()))
                        }
                        className="basic-multi-select"
                        classNamePrefix="select"
                      />
                    </div>


                    {/* Multi-select for categories */}
                    <div className="col-md-6 mb-3">
                      <label className="form-label">Applicable Categories</label>
                      <Select
                        isMulti
                        options={categories.map((category) => ({
                          value: category.id,
                          label: category.name,
                        }))}
                        value={categories
                          .filter((c) => selectedCategories.includes(c.id.toString()))
                          .map((c) => ({ value: c.id, label: c.name }))}
                        onChange={(selected) =>
                          setSelectedCategories(selected.map((s) => s.value.toString()))
                        }
                        className="basic-multi-select"
                        classNamePrefix="select"
                      />
                    </div>
                  </div>
                </div>

                <div className="modal-footer">
                  <button type="submit" className="btn btn-primary">
                    Save Changes
                  </button>
                  <button type="button" className="btn btn-secondary" data-bs-dismiss="modal">
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>

      {/* Edit Modal & Delete Modal code similar, updating status via select handled above */}
      {/* Delete Coupon Modal */}
      <div className="modal fade" id="delete_modal" tabIndex="-1" aria-hidden="true">
        <div className="modal-dialog modal-dialog-centered modal-sm">
          <div className="modal-content">
            <div className="modal-body text-center">
              <div className="mb-3">
                <img src="assets/img/icons/delete.svg" alt="delete" />
              </div>
              <h6 className="mb-1">Delete Product</h6>
              <p className="mb-3">
                Are you sure, you want to delete ?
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

      {/* View Coupon Modal */}
      <div className="modal fade" id="view_coupon_modal" tabIndex="-1" aria-hidden="true">
        <div className="modal-dialog modal-dialog-centered modal-lg">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">Coupon Details</h5>
              <button type="button" className="btn-close" data-bs-dismiss="modal"></button>
            </div>
            <div className="modal-body">
              {selectedCoupon && (
                <>
                  {/* Header Section */}
                  <div className="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom">
                    <div>
                      <small className="text-muted d-block mb-1">Coupon Code</small>
                      <h4 className="mb-0 text-primary fw-bold">{selectedCoupon.code || 'N/A'}</h4>
                    </div>
                    <span
                      className={`badge ${selectedCoupon.status === 'ACTIVE' ? 'bg-success' : 'bg-danger'}`}
                      style={{ padding: "10px 20px", fontSize: "15px" }}
                    >
                      {selectedCoupon.status || 'ACTIVE'}
                    </span>
                  </div>

                  {/* Two Column Layout */}
                  <div className="row">
                    {/* Left Column - Basic Info */}
                    <div className="col-md-6">
                      <h6 className="mb-3 fw-bold text-primary">Basic Information</h6>
                      <div className="table-responsive">
                        <table className="table table-bordered table-sm">
                          <tbody>
                            <tr>
                              <td className="bg-light fw-semibold" style={{ width: '45%' }}>Description</td>
                              <td>{selectedCoupon.description || '—'}</td>
                            </tr>
                            <tr>
                              <td className="bg-light fw-semibold">Discount Type</td>
                              <td>{selectedCoupon.discount_type || '—'}</td>
                            </tr>
                            <tr>
                              <td className="bg-light fw-semibold">Discount Value</td>
                              <td className="fw-bold text-success">{selectedCoupon.discount_value || '0'}</td>
                            </tr>
                            <tr>
                              <td className="bg-light fw-semibold">Min Order Value</td>
                              <td>₹{selectedCoupon.min_order_value || '0'}</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Right Column - Usage & Dates */}
                    <div className="col-md-6">
                      <h6 className="mb-3 fw-bold text-info">Usage & Validity</h6>
                      <div className="table-responsive">
                        <table className="table table-bordered table-sm">
                          <tbody>
                            <tr>
                              <td className="bg-light fw-semibold" style={{ width: '45%' }}>Usage Limit</td>
                              <td>{selectedCoupon.usage_limit || 'Unlimited'}</td>
                            </tr>
                            <tr>
                              <td className="bg-light fw-semibold">Per User Limit</td>
                              <td>{selectedCoupon.per_user_limit || '1'}</td>
                            </tr>
                            <tr>
                              <td className="bg-light fw-semibold">Start Date</td>
                              <td>{selectedCoupon.start_date ? new Date(selectedCoupon.start_date).toLocaleString() : '—'}</td>
                            </tr>
                            <tr>
                              <td className="bg-light fw-semibold">End Date</td>
                              <td>{selectedCoupon.end_date ? new Date(selectedCoupon.end_date).toLocaleString() : '—'}</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>

                  {/* Applicable Products & Categories */}
                  {(selectedCoupon.product_ids || selectedCoupon.category_ids) && (
                    <div className="mt-3">
                      <h6 className="mb-2 fw-bold">Applicable To</h6>
                      <div className="row">
                        {selectedCoupon.product_ids && (
                          <div className="col-md-6">
                            <small className="text-muted d-block mb-1">Products</small>
                            <div className="border rounded p-2">
                              {selectedCoupon.product_ids.length > 0 ? (
                                <small>{selectedCoupon.product_ids.join(', ')}</small>
                              ) : (
                                <small className="text-muted">All Products</small>
                              )}
                            </div>
                          </div>
                        )}
                        {selectedCoupon.category_ids && (
                          <div className="col-md-6">
                            <small className="text-muted d-block mb-1">Categories</small>
                            <div className="border rounded p-2">
                              {selectedCoupon.category_ids.length > 0 ? (
                                <small>{selectedCoupon.category_ids.join(', ')}</small>
                              ) : (
                                <small className="text-muted">All Categories</small>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-outline-secondary" data-bs-dismiss="modal">Close</button>
            </div>
          </div>
        </div>
      </div>

      {/* Filter Offcanvas */}
      <div
        className="offcanvas offcanvas-offset offcanvas-end"
        tabIndex="-1"
        id="filter_offcanvas"
        aria-labelledby="filter_offcanvasLabel"
      >
        <div className="offcanvas-header d-block pb-0">
          <div className="border-bottom d-flex align-items-center justify-content-between pb-3">
            <h6 className="offcanvas-title">Filter Coupons</h6>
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
                { value: "ACTIVE", label: "Active" },
                { value: "INACTIVE", label: "Inactive" }
              ]}
              value={["ACTIVE", "INACTIVE"].filter(s => tempStatusFilter.includes(s))
                .map(s => ({ value: s, label: s === "ACTIVE" ? "Active" : "Inactive" }))}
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

          {/* Discount Type Filter */}
          <div className="mb-3">
            <label className="form-label">Discount Type</label>
            <Select
              isMulti
              options={[
                { value: "FLAT", label: "Flat" },
                { value: "PERCENTAGE", label: "Percentage" }
              ]}
              value={["FLAT", "PERCENTAGE"].filter(s => tempDiscountTypeFilter.includes(s))
                .map(s => ({ value: s, label: s === "FLAT" ? "Flat" : "Percentage" }))}
              onChange={(selected) =>
                setTempDiscountTypeFilter(selected ? selected.map(s => s.value) : [])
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
            <label className="form-label" style={{ fontWeight: 500 }}>Filter by Date</label>
            <div className="row g-2">
              <div className="col-6">
                <label className="form-label small text-muted mb-1">From Date</label>
                <div className="position-relative">
                  <DatePicker
                    selected={tempDateFrom}
                    onChange={(date) => setTempDateFrom(date)}
                    selectsStart
                    startDate={tempDateFrom}
                    endDate={tempDateTo}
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
                    selected={tempDateTo}
                    onChange={(date) => setTempDateTo(date)}
                    selectsEnd
                    startDate={tempDateFrom}
                    endDate={tempDateTo}
                    minDate={tempDateFrom}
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

    </div>



  );
};

export default Coupons;
