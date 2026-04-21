import useDataTable from "../../components/UseData";
import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import axios from "axios";
import React from "react";
import { showSuccessToast, showErrorToast } from "../../utils/customToast";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import DataTable from "react-data-table-component";
import Select from "react-select";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import usePermission from "../../hooks/usePermission";

const Catagory = () => {
  useDataTable();
  const navigate = useNavigate();

  // Permission control for category module
  const { canCreate, canUpdate, canDelete } = usePermission('category');

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [editCategory, setEditCategory] = useState(null);
  const [editForm, setEditForm] = useState({ name: "" });
  const [categoryName, setCategoryName] = useState("");
  const [statusLoading, setStatusLoading] = useState({});
  const [categoryError, setCategoryError] = useState("");
  // 🔹 Filter States
  const [categoryFilter, setCategoryFilter] = useState([]);
  const [statusFilter, setStatusFilter] = useState([]);
  const [filterDateRange, setFilterDateRange] = useState([null, null]);
  const [startDate, endDate] = filterDateRange;
  const [isFilterActive, setIsFilterActive] = useState(false);

  // 🔹 Temporary Filter States
  const [tempCategoryFilter, setTempCategoryFilter] = useState([]);
  const [tempStatusFilter, setTempStatusFilter] = useState([]);
  const [tempDateRange, setTempDateRange] = useState([null, null]);
  const [tempStartDate, tempEndDate] = tempDateRange;

  const handleSearch = (e) => setSearchTerm(e.target.value);

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    setCategoryFilter(tempCategoryFilter);
    setStatusFilter(tempStatusFilter);
    setFilterDateRange(tempDateRange);
    setIsFilterActive(true);

    const offcanvasEl = document.getElementById("filter_offcanvas");
    if (offcanvasEl) {
      const bsOffcanvas = window.bootstrap?.Offcanvas?.getInstance(offcanvasEl) || new window.bootstrap.Offcanvas(offcanvasEl);
      bsOffcanvas?.hide();
    }
  };

  const handleFilterReset = () => {
    setTempCategoryFilter([]);
    setTempStatusFilter([]);
    setTempDateRange([null, null]);

    setCategoryFilter([]);
    setStatusFilter([]);
    setFilterDateRange([null, null]);
    setIsFilterActive(false);
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  // 🔹 Reset form when modal is closed
  useEffect(() => {
    const modalEl = document.getElementById("add_modal");

    const handleModalClose = () => {
      setCategoryName("");
      setCategoryError("");
    };

    if (modalEl) {
      modalEl.addEventListener("hidden.bs.modal", handleModalClose);
    }

    return () => {
      if (modalEl) {
        modalEl.removeEventListener("hidden.bs.modal", handleModalClose);
      }
    };
  }, []);





  const fetchCategories = async () => {
    try {
      setLoading(true);
      const response = await axios.get("http://localhost:7000/api/categories/get", {
        withCredentials: true,
      });
      setCategories(response.data);
    } catch (error) {
      console.error("Error fetching categories:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validate mandatory field
    if (!categoryName.trim()) {
      setCategoryError("Category Name is required");
      return;
    }

    // Clear error if validation passes
    setCategoryError("");

    try {
      const response = await axios.post(
        "http://localhost:7000/api/categories/create",
        { name: categoryName },
        { withCredentials: true }
      );

      const newCategory = response.data?.data || response.data;
      setCategories((prev) => [...prev, newCategory]);
      setCategoryName("");
      setCategoryError("");

      if (response.data?.success) {
        showSuccessToast("Category Created successfully!");
        fetchCategories();
      } else {
        showErrorToast(response.data?.message || "Something went wrong");
      }

      const modal = document.getElementById("add_modal");
      const bsModal = window.bootstrap.Modal.getInstance(modal);
      bsModal?.hide();
    } catch (error) {
      console.error("Error adding category:", error.message);
      showErrorToast(error.response?.data?.message || "Failed to create category");
    }
  };

  const handleDelete = async () => {
    if (!selectedCategory) return;

    try {
      await axios.delete(`http://localhost:7000/api/categories/delete/${selectedCategory.id}`, {
        withCredentials: true,
      });
      setCategories((prev) =>
        prev.filter((c) => c.id !== selectedCategory.id)
      );
      setSelectedCategory(null);
      fetchCategories();

      showSuccessToast("Category Deleted successfully!");
    } catch (error) {
      console.error("Error deleting category:", error);
    }
  };

  const openEdit = (category) => {
    setEditCategory(category);
    setEditForm({ name: category.name || "" });
  };

  const handleEditChange = (e) => {
    const { name, value } = e.target;
    setEditForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editCategory) return;

    try {
      const response = await axios.put(
        `http://localhost:7000/api/categories/update/${editCategory.id}`,
        editForm,
        { withCredentials: true }
      );

      setCategories((prev) =>
        prev.map((c) => (c.id === editCategory.id ? response.data.data : c))
      );
      setEditCategory(null);
      fetchCategories();
      showSuccessToast("Category Updated successfully!");

      const modal = document.getElementById("edit_modal");
      if (modal) {
        const bsModal = window.bootstrap.Modal.getInstance(modal);
        bsModal?.hide();
      }
    } catch (error) {
      console.error("Error updating category:", error);
    }
  };

  const handleToggleStatus = async (category, newStatus) => {
    // show loading state per-row
    setStatusLoading((prev) => ({ ...prev, [category.id]: true }));
    try {
      // Update status directly
      await axios.put(
        `http://localhost:7000/api/categories/update/${category.id}`,
        { is_active: newStatus },
        { withCredentials: true }
      );

      setCategories((prev) =>
        prev.map((c) => (c.id === category.id ? { ...c, is_active: newStatus } : c))
      );

      // show green toast on activate, red toast on deactivate
      if (newStatus) {
        showSuccessToast(`${category.name} activated`);
      } else {
        showErrorToast(`${category.name} deactivated`);
      }
    } catch (error) {
      console.error("Error updating category status:", error);
      showErrorToast("Failed to update category status");
    } finally {
      setStatusLoading((prev) => ({ ...prev, [category.id]: false }));
    }
  };

  const filteredCategories = categories
    .filter((category) => category.is_deleted === 0)
    .filter((category) => {
      // Category Filter
      if (categoryFilter.length === 0) return true;
      return categoryFilter.includes(category.name);
    })
    .filter((category) => {
      // Status Filter
      if (statusFilter.length === 0) return true;
      const statusText = category.is_active ? "Active" : "Inactive";
      return statusFilter.includes(statusText);
    })
    .filter((category) => {
      // Date Range Filter
      if (startDate || endDate) {
        const dateStr = category.created_on || category.created_at || category.createdAt;
        if (!dateStr) return false;

        const catDate = new Date(dateStr);
        if (isNaN(catDate.getTime())) return false;

        if (startDate) {
          const sDate = new Date(startDate);
          sDate.setHours(0, 0, 0, 0);
          if (catDate < sDate) return false;
        }
        if (endDate) {
          const eDate = new Date(endDate);
          eDate.setHours(23, 59, 59, 999);
          if (catDate > eDate) return false;
        }
      }
      return true;
    })
    .filter((category) =>
      category?.name?.toLowerCase().includes(searchTerm.toLowerCase())
    );

  const columns = [
    {
      name: "S No.",
      selector: (row, index) => index + 1,
      sortable: true,
      width: "100px",
    },
    {
      name: "Category id",
      selector: (row) => row.category_id,
      sortable: true,
      width: "150px",
    },
    {
      name: "Category",
      selector: (row) => row.name,
      sortable: true,
    },
    {
      name: "Status",
      cell: (row) => (
        <span
          className={`badge ${row.is_active ? "badge badge-soft-success d-inline-flex align-items-center" : "badge badge-soft-danger d-inline-flex align-items-center"}`}
          style={{ fontSize: "13px", padding: "6px 10px" }}
        >
          {row.is_active ? "Active" : "Inactive"}
        </span>
      ),
      sortable: true,
    },
    {
      name: "Change Status",
      cell: (row) => (
        <select
          className="form-select form-select-sm w-auto"
          value={row.is_active}
          onChange={(e) => {
            if (!canUpdate) {
              showErrorToast('You do not have permission to change category status');
              return;
            }
            handleToggleStatus(row, parseInt(e.target.value));
          }}
          disabled={!!statusLoading[row.id] || !canUpdate}
          style={{
            opacity: statusLoading[row.id] || !canUpdate ? 0.6 : 1,
            cursor: statusLoading[row.id] || !canUpdate ? "not-allowed" : "pointer",
          }}
        >
          <option value={1}>Active</option>
          <option value={0}>Inactive</option>
        </select>
      ),
    },
    {
      name: "Actions",
      center: true,
      cell: (row) => (
        <div className="d-flex action-item">
          <button
            className={`dropdown-item d-flex align-items-center me-2 ${!canUpdate ? 'disabled' : ''}`}
            data-bs-toggle={canUpdate ? "modal" : undefined}
            data-bs-target={canUpdate ? "#edit_modal" : undefined}
            onClick={(e) => {
              if (!canUpdate) {
                e.preventDefault();
                e.stopPropagation();
                showErrorToast('You do not have permission to edit categories');
                return;
              }
              openEdit(row);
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
          <button
            className={`dropdown-item d-flex align-items-center me-2 ${!canDelete ? 'disabled' : ''}`}
            data-bs-toggle={canDelete ? "modal" : undefined}
            data-bs-target={canDelete ? "#delete_modal" : undefined}
            onClick={(e) => {
              if (!canDelete) {
                e.preventDefault();
                e.stopPropagation();
                showErrorToast('You do not have permission to delete categories');
                return;
              }
              setSelectedCategory(row);
            }}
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
    headCells: { style: { backgroundColor: "#f9fafb", color: "#111827", fontWeight: "600", fontSize: "14px", borderBottom: "1px solid #e5e7eb", paddingTop: "4px", paddingBottom: "4px", lineHeight: "1.2" } },
    rows: { style: { borderBottom: "1px solid #f1f1f1", fontSize: "14px" } },
    cells: { style: { paddingTop: "12px", paddingBottom: "12px" } },
    pagination: { style: { borderTop: "1px solid #e5e7eb", backgroundColor: "#fff", padding: "10px" } },
  };


  const exportToPDF = () => {
    try {
      const doc = new jsPDF();
      doc.setFontSize(20);
      doc.text('Category List', 14, 22);
      doc.setFontSize(10);
      doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 30);

      const tableColumns = ['S.No', 'Category', 'Products'];
      const tableData = filteredCategories.map((cat, index) => [
        index + 1,
        cat.name || '',
        cat.products_count || 0,
      ]);

      autoTable(doc, {
        head: [tableColumns],
        body: tableData,
        startY: 40,
        styles: { fontSize: 8, cellPadding: 3 },
        headStyles: { fillColor: [79, 172, 254], textColor: 255, fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [245, 245, 245] },
      });

      doc.save(`categories_${new Date().toISOString().split('T')[0]}.pdf`);
      showSuccessToast("PDF exported successfully!");
    } catch (error) {
      console.error('Error exporting PDF:', error);
      showErrorToast("Failed to export PDF!");
    }
  };

  const exportToExcel = () => {
    try {
      const excelData = filteredCategories.map((cat, index) => ({
        'S.No': index + 1,
        'Category': cat.name || '',
        'Products': cat.products_count || 0,
      }));

      const ws = XLSX.utils.json_to_sheet(excelData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Categories');
      ws['!cols'] = Object.keys(excelData[0] || {}).map(key => ({ wch: key.length + 5 }));

      XLSX.writeFile(wb, `categories_${new Date().toISOString().split('T')[0]}.xlsx`);
      showSuccessToast("Excel file exported successfully!");
    } catch (error) {
      console.error('Error exporting Excel:', error);
      showErrorToast("Failed to export Excel file!");
    }
  };

  const copyToClipboard = async () => {
    try {
      const headers = ['S.No', 'Category', 'Products'];
      const csvData = filteredCategories.map((cat, index) => [
        index + 1,
        cat.name || '',
        cat.products_count || 0,
      ]);
      const csvContent = [headers.join('\t'), ...csvData.map(row => row.join('\t'))].join('\n');
      await navigator.clipboard.writeText(csvContent);
      showSuccessToast("Data copied to clipboard!");
    } catch (error) {
      console.error('Error copying to clipboard:', error);
      showErrorToast("Failed to copy data to clipboard!");
    }
  };

  return (
    <>
      <div className="page-wrapper">
        <div className="content content-two">
          <div className="card">
            <div className="card-header d-flex align-items-center justify-content-between">
              <h5 className="mb-0"><i className="isax isax-category-2 me-2"></i>Category</h5>
            </div>
            <div className="card-body">


              {/* Header */}
              <div className="d-flex justify-content-between align-items-center mb-3">
                <div className="d-flex gap-2">
                  {/* Search */}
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
                  <a
                    className="btn btn-outline-white fw-normal d-inline-flex align-items-center"
                    href="#"
                    data-bs-toggle="offcanvas"
                    data-bs-target="#filter_offcanvas"
                  >
                    <i className="isax isax-filter me-1"></i> Filter
                  </a>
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
                  <button
                    className="btn btn-primary"
                    onClick={(e) => {
                      if (!canCreate) {
                        showErrorToast('You do not have permission to add categories');
                        return;
                      }
                      const modal = new bootstrap.Modal(document.getElementById('add_modal'));
                      modal.show();
                    }}
                    disabled={!canCreate}
                    style={{
                      opacity: !canCreate ? 0.7 : 1,
                      cursor: !canCreate ? 'not-allowed' : 'pointer'
                    }}
                  >
                    <i className="isax isax-add-circle5 me-1"></i>
                    New Category
                  </button>

                </div>
              </div>




              {/* DataTable */}
              <DataTable
                columns={columns}
                data={filteredCategories}
                progressPending={loading}
                progressComponent={
                  <div className="text-center py-4">
                    <div className="spinner-border text-primary" role="status">
                      <span className="visually-hidden">Loading...</span>
                    </div>
                    <p className="mt-2 text-muted">Fetching Categories Data...</p>
                  </div>
                }
                pagination
                highlightOnHover
                responsive
                noHeader
                noDataComponent={<div className="text-center py-4"><p className="text-muted">No categories found</p></div>}
                customStyles={customStyles}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Add / Edit / Delete Modals */}
      {/* Add Modal */}
      <div id="add_modal" className="modal fade">
        <div className="modal-dialog modal-dialog-centered modal-md">
          <div className="modal-content">
            <div className="modal-header">
              <h4 className="modal-title">Add New Category</h4>
              <button className="btn-close" data-bs-dismiss="modal"></button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="mb-0">
                  <label className="form-label">Category Name <span style={{ color: 'red' }}>*</span></label>
                  <input
                    type="text"
                    className="form-control"
                    value={categoryName}
                    onChange={(e) => {
                      setCategoryName(e.target.value);
                      if (categoryError) {
                        setCategoryError("");
                      }
                    }}
                  />
                  {categoryError && (
                    <small style={{ color: 'red', marginTop: '4px', display: 'block' }}>
                      {categoryError}
                    </small>
                  )}
                </div>
              </div>
              <div className="modal-footer d-flex justify-content-between gap-1">
                <button type="button" className="btn btn-outline-white" data-bs-dismiss="modal">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* Edit Modal */}
      <div id="edit_modal" className="modal fade">
        <div className="modal-dialog modal-dialog-centered modal-md">
          <div className="modal-content">
            <div className="modal-header">
              <h4 className="modal-title">Edit Category</h4>
              <button className="btn-close" data-bs-dismiss="modal"></button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body pb-0">
                <div className="mb-3">
                  <label className="form-label">Category Name</label>
                  <input
                    type="text"
                    className="form-control"
                    name="name"
                    value={editForm.name}
                    onChange={handleEditChange}
                  />
                </div>
              </div>
              <div className="modal-footer d-flex justify-content-between gap-1">
                <button type="button" className="btn btn-outline-white" data-bs-dismiss="modal">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" data-bs-dismiss="modal">
                  Save Changes
                </button>
              </div>
            </form>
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
              <h6 className="mb-1">Delete Category</h6>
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
                <button type="button" className="btn btn-primary" data-bs-dismiss="modal" onClick={handleDelete}>
                  Yes, Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Filter Offcanvas */}
      <div
        className="offcanvas offcanvas-offset offcanvas-end"
        tabIndex="-1"
        id="filter_offcanvas"
        aria-labelledby="filterOffcanvasLabel"
      >
        <div className="offcanvas-header d-block pb-0">
          <div className="border-bottom d-flex align-items-center justify-content-between pb-3">
            <h6 className="offcanvas-title">Filter Categories</h6>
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
            {/* Filter by Category Name */}
            <div className="mb-3">
              <label className="form-label">Select Categories</label>
              <Select
                isMulti
                options={categories.map((c) => ({
                  value: c.name,
                  label: c.name,
                }))}
                value={
                  tempCategoryFilter.length > 0
                    ? categories
                      .filter((c) => tempCategoryFilter.includes(c.name))
                      .map((c) => ({
                        value: c.name,
                        label: c.name,
                      }))
                    : []
                }
                onChange={(selected) => {
                  setTempCategoryFilter(selected ? selected.map((s) => s.value) : []);
                }}
                placeholder="Select Categories..."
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
              <label className="form-label">Select Status</label>
              <Select
                isMulti
                options={[
                  { value: "Active", label: "Active" },
                  { value: "Inactive", label: "Inactive" },
                ]}
                value={
                  tempStatusFilter.length > 0
                    ? [
                      { value: "Active", label: "Active" },
                      { value: "Inactive", label: "Inactive" },
                    ].filter((s) => tempStatusFilter.includes(s.value))
                    : []
                }
                onChange={(selected) => {
                  setTempStatusFilter(selected ? selected.map((s) => s.value) : []);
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
                    id="filter-submit" // Added ID as in Roles.jsx (if present there, good for consistency)
                  >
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

export default Catagory;
