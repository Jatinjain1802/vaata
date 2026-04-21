import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import Select from "react-select";
import axios from "axios";
import { showSuccessToast, showErrorToast } from "../../utils/customToast";
import DataTable from "react-data-table-component";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import usePermission from "../../hooks/usePermission";

const Rolles = () => {
  const navigate = useNavigate();

  // Permission control for offers module
  const { canCreate, canUpdate, canDelete } = usePermission('offers');
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedProducts, setSelectedProducts] = useState([]);
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [offers, setOffers] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedOffer, setSelectedOffer] = useState(null);
  const [statusFilter, setStatusFilter] = useState([]);
  const [discountTypeFilter, setDiscountTypeFilter] = useState([]);
  const [dateFrom, setDateFrom] = useState(null);
  const [dateTo, setDateTo] = useState(null);


  // Temp states for filter design
  const [tempStatusFilter, setTempStatusFilter] = useState([]);
  const [tempDiscountTypeFilter, setTempDiscountTypeFilter] = useState([]);
  const [tempDateFrom, setTempDateFrom] = useState(null);
  const [tempDateTo, setTempDateTo] = useState(null);


  const [editOffer, setEditOffer] = useState({
    title: "",
    status: "Active",
  });
  const statusOptions = [
    { value: "Active", label: "Active" },
    { value: "Inactive", label: "Inactive" },
  ];

  const discountTypeOptions = [
    { value: "percentage", label: "Percentage" },
    { value: "fixed", label: "Fixed" },
  ];

  const [offerName, setOfferName] = useState("");
  const [editForm, setEditForm] = useState({
    title: "",
    status: "Active",
  });
  const [dataLoaded, setDataLoaded] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchOffers();
    fetchProducts();
    fetchCategories();
  }, []);



  const fetchOffers = async () => {
    try {
      setLoading(true);
      const response = await axios.get("http://localhost:7000/api/offers/get", {
        withCredentials: true,
      });
      setOffers(response.data);
      setDataLoaded(true);
    } catch (error) {
      console.error("Error fetching offers:", error);
      showErrorToast("Failed to fetch offers");
      setDataLoaded(true);
    } finally {
      setLoading(false);
    }
  };

  const fetchProducts = async () => {
    try {
      const res = await axios.get("http://localhost:7000/api/products/get", {
        withCredentials: true,
      });
      setProducts(res.data);
    } catch (err) {
      console.error("Error fetching products:", err);
    }
  };
  const fetchCategories = async () => {
    try {
      const response = await axios.get("http://localhost:7000/api/categories/get", {
        withCredentials: true,
      });
      setCategories(response.data);
    } catch (error) {
      console.error("Error fetching categories:", error);
    }
  };

  const handleSearch = (e) => setSearchTerm(e.target.value);

  const handleApplyFilters = () => {
    setStatusFilter(tempStatusFilter);
    setDiscountTypeFilter(tempDiscountTypeFilter);
    setDateFrom(tempDateFrom);
    setDateTo(tempDateTo);

    // Close the offcanvas
    const offcanvas = document.getElementById("filter_offcanvas");
    if (offcanvas) {
      const bsOffcanvas = window.bootstrap.Offcanvas.getInstance(offcanvas);
      bsOffcanvas?.hide();
    }
  };

  const handleClearFilters = () => {
    setTempStatusFilter([]);
    setTempDiscountTypeFilter([]);
    setTempDateFrom(null);
    setTempDateTo(null);

    setStatusFilter([]);
    setDiscountTypeFilter([]);
    setDateFrom(null);
    setDateTo(null);
  };


  const filteredOffers = offers.filter((offer) => {
    const matchesSearch = Object.values(offer).some(
      (val) =>
        typeof val === "string" &&
        val.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const matchesStatus =
      statusFilter.length === 0 ||
      statusFilter.includes(offer.status);

    const matchesDiscountType =
      discountTypeFilter.length === 0 ||
      discountTypeFilter.includes(offer.discount_type);

    const matchesDate =
      (!dateFrom && !dateTo) ||
      (offer.start_date &&
        new Date(offer.start_date) >= new Date(dateFrom || "1900-01-01") &&
        new Date(offer.start_date) <= new Date(dateTo || "9999-12-31"));

    return matchesSearch && matchesStatus && matchesDiscountType && matchesDate;
  });


  const handleDelete = async () => {
    if (!selectedOffer) return;

    try {
      await axios.delete(`http://localhost:7000/api/offers/delete/${selectedOffer.id}`, {
        withCredentials: true,
      });

      setOffers((prev) => prev.filter((r) => r.id !== selectedOffer.id));
      showSuccessToast("Offer deleted successfully!");
    } catch (error) {
      console.error("Error deleting offer:", error);
      showErrorToast(error.response?.data?.message || "Failed to delete offer");
    }
  };

  const openEdit = (offer) => {
    setEditOffer(offer);
    setEditForm({
      title: offer.title || "",
      status: offer.status || "Active",
      offer_type: offer.offer_type || "",
      description: offer.description || "",
      discount_type: offer.discount_type || "",
      discount_value: offer.discount_value || "",
      start_date: offer.start_date || "",
      end_date: offer.end_date || "",
      territory: offer.territory || "",
      referral_condition: offer.referral_condition || "",
    });
    setSelectedProducts(
      offer.product_ids
        ? products
          .filter((p) => offer.product_ids.includes(p.id))
          .map((p) => ({ value: p.id, label: p.product_name }))
        : []
    );
    setSelectedCategories(
      offer.category_ids
        ? categories
          .filter((c) => offer.category_ids.includes(c.id))
          .map((c) => ({ value: c.id, label: c.name }))
        : []
    );
  };

  const handleEditChange = (e) => {
    const { name, value } = e.target;
    setEditForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editOffer || !editForm.title.trim()) {
      showErrorToast("Offer title is required");
      return;
    }

    const normalizedOffer = editForm.title
      .trim()
      .toLowerCase()
      .replace(/\s+/g, "");
    if (normalizedOffer === "superadmin") {
      showErrorToast("You do not have permission to do this");
      return;
    }

    try {
      const response = await axios.put(
        `http://localhost:7000/api/offers/update/${editOffer.id}`,
        editForm,
        {
          withCredentials: true,
        }
      );

      setEditOffer(null);
      if (response.status == 200) {
        const modal = document.getElementById("edit_modal");
        if (modal) {
          const bsModal = window.bootstrap.Modal.getInstance(modal);
          bsModal?.hide();
        }
        fetchOffers();
      }
      showSuccessToast("Offer updated successfully!");
    } catch (error) {
      console.error("Error updating offer:", error);
      showErrorToast(error.response?.data?.message || "Failed to update offer");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const payload = {
      ...editOffer,
      product_ids: selectedProducts.map((p) => p.value),
      category_ids: selectedCategories.map((c) => c.value),
    };

    try {
      const response = await fetch("http://localhost:7000/api/offers/create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(payload),
      });

      if (!response.ok) throw new Error("Failed to create offer");

      const newOffer = await response.json();

      setEditOffer({}); // Clear form
      fetchOffers(); // Refresh list
      bootstrap.Modal.getInstance(document.getElementById("add_modal")).hide();
    } catch (err) {
      console.error(err);
      alert("Error creating offer");
    }
  };

  const columns = [
    { name: "S.No", selector: (row, index) => index + 1, width: "70px" },
    { name: "Title", selector: (row) => row.title, sortable: true },
    { name: "Type", selector: (row) => row.offer_type || "-", sortable: true },
    // ...(offers.some((row) => row.product_id)
    //   ? [{ name: "Product", selector: (row) => row.product_id, sortable: true }]
    //   : []),
    // ...(offers.some((row) => row.territory)
    //   ? [{ name: "Territory", selector: (row) => row.territory, sortable: true }]
    //   : []),
    // ...(offers.some((row) => row.referral_condition)
    //   ? [
    //     {
    //       name: "Referral Condition",
    //       selector: (row) => row.referral_condition,
    //       sortable: true,
    //     },
    //   ]
    //   : []),
    {
      name: "Discount Type",
      selector: (row) => row.discount_type || "-",
      sortable: true,
    },
    {
      name: "Discount Value",
      selector: (row) => row.discount_value || "-",
      sortable: true,
    },
    {
      name: "Start Date",
      selector: (row) => row.start_date || "-",
      sortable: true,
    },
    {
      name: "End Date",
      selector: (row) => row.end_date || "-",
      sortable: true,
    },
    {
      name: "Status",
      selector: (row) => (
        <span
          className={`badge d-inline-flex align-items-center ${row.status === "Active" ? "badge-soft-success" : "badge-soft-danger"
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
          value={row.status}
          disabled={!canUpdate}
          style={{
            minWidth: 100,
            opacity: !canUpdate ? 0.6 : 1,
            cursor: !canUpdate ? "not-allowed" : "pointer",
          }}
          onChange={async (e) => {
            if (!canUpdate) {
              showErrorToast("You do not have permission");
              return;
            }

            const newStatus = e.target.value;

            // ✅ 1. UPDATE UI INSTANTLY
            setOffers((prev) =>
              prev.map((offer) =>
                offer.id === row.id
                  ? { ...offer, status: newStatus }
                  : offer
              )
            );

            try {
              // ✅ 2. UPDATE BACKEND
              await axios.put(
                `http://localhost:7000/api/offers/update/status/${row.id}`,
                { status: newStatus },
                { withCredentials: true }
              );

              showSuccessToast("Status updated!");
            } catch (err) {
              // ❌ rollback if API fails
              setOffers((prev) =>
                prev.map((offer) =>
                  offer.id === row.id
                    ? { ...offer, status: row.status }
                    : offer
                )
              );
              showErrorToast("Failed to update status");
            }
          }}
        >
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
        </select>
      ),
    },

    {
      name: "Action",
      cell: (row) => (
        <div className="d-flex action-item">

          {/* EDIT BUTTON */}
          <button
            className={`dropdown-item d-flex align-items-center me-2 ${!canUpdate ? 'disabled' : ''}`}
            onClick={(e) => {
              if (!canUpdate) {
                e.preventDefault();
                e.stopPropagation();
                showErrorToast('You do not have permission to edit offers');
                return;
              }
              navigate("/edit-offer", { state: { offer: row } });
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

          {/* DELETE BUTTON */}
          <button
            className={`dropdown-item d-flex align-items-center me-2 ${!canDelete ? 'disabled' : ''}`}
            onClick={(e) => {
              if (!canDelete) {
                e.preventDefault();
                e.stopPropagation();
                showErrorToast('You do not have permission to delete offers');
                return;
              }
              setSelectedOffer(row);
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
    rows: { style: { borderBottom: "1px solid #f1f1f1", fontSize: "14px" } },
    cells: { style: { paddingTop: "12px", paddingBottom: "12px" } },
    pagination: {
      style: {
        borderTop: "1px solid #e5e7eb",
        backgroundColor: "#fff",
        padding: "10px",
      },
    },
  };

  const resetAddForm = () => {
    setEditOffer({
      title: "",
      status: "Active",
      offer_type: "",
      description: "",
      discount_type: "",
      discount_value: "",
      start_date: "",
      end_date: "",
      territory: "",
      referral_condition: "",
    });
    setSelectedProducts([]);
    setSelectedCategories([]);
  };

  // Export Offers to PDF
  const exportToPDF = () => {
    try {
      const doc = new jsPDF();
      doc.setFontSize(20);
      doc.text('Offers List', 14, 22);
      doc.setFontSize(10);
      doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 30);

      const tableColumns = [
        'S.No',
        'Title',
        'Offer Type',
        'Discount Type',
        'Discount Value',
        'Start Date',
        'End Date',
        'Status',
      ];

      const tableData = filteredOffers.map((offer, index) => [
        index + 1,
        offer.title || '',
        offer.offer_type || '',
        offer.product_ids
          ? products
            .filter((p) => offer.product_ids.includes(p.id))
            .map((p) => p.product_name)
            .join(', ')
          : '-',
        offer.category_ids
          ? categories
            .filter((c) => offer.category_ids.includes(c.id))
            .map((c) => c.name)
            .join(', ')
          : '-',
        offer.discount_type || '-',
        offer.discount_value || '-',
        offer.start_date || '-',
        offer.end_date || '-',
        offer.status || '-',
      ]);

      autoTable(doc, {
        head: [tableColumns],
        body: tableData,
        startY: 40,
        styles: { fontSize: 8, cellPadding: 3 },
        headStyles: { fillColor: [79, 172, 254], textColor: 255, fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [245, 245, 245] },
      });

      doc.save(`offers_${new Date().toISOString().split('T')[0]}.pdf`);
      showSuccessToast("PDF exported successfully!");
    } catch (error) {
      console.error('Error exporting PDF:', error);
      showErrorToast("Failed to export PDF!");
    }
  };

  // Export Offers to Excel
  const exportToExcel = () => {
    try {
      const excelData = filteredOffers.map((offer, index) => ({
        'S.No': index + 1,
        'Title': offer.title || '',
        'Offer Type': offer.offer_type || '',
        'Discount Type': offer.discount_type || '-',
        'Discount Value': offer.discount_value || '-',
        'Start Date': offer.start_date || '-',
        'End Date': offer.end_date || '-',
        'Status': offer.status || '-',
      }));

      const ws = XLSX.utils.json_to_sheet(excelData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Offers');

      const colWidths = Object.keys(excelData[0] || {}).map((key) => ({ wch: key.length + 5 }));
      ws['!cols'] = colWidths;

      XLSX.writeFile(wb, `offers_${new Date().toISOString().split('T')[0]}.xlsx`);
      showSuccessToast("Excel file exported successfully!");
    } catch (error) {
      console.error('Error exporting Excel:', error);
      showErrorToast("Failed to export Excel file!");
    }
  };

  // Copy Offers to Clipboard
  const copyToClipboard = async () => {
    try {
      const headers = [
        'S.No',
        'Title',
        'Offer Type',
        'Discount Type',
        'Discount Value',
        'Start Date',
        'End Date',
        'Status',
      ];

      const csvData = filteredOffers.map((offer, index) => [
        index + 1,
        offer.title || '',
        offer.offer_type || '',
        offer.discount_type || '-',
        offer.discount_value || '-',
        offer.start_date || '-',
        offer.end_date || '-',
        offer.status || '-',
      ]);

      const csvContent = [headers.join('\t'), ...csvData.map((row) => row.join('\t'))].join('\n');

      await navigator.clipboard.writeText(csvContent);
      showSuccessToast("Data copied to clipboard!");
    } catch (error) {
      console.error('Error copying to clipboard:', error);
      showErrorToast("Failed to copy data to clipboard!");
    }
  };


  return (
    <div className="page-wrapper">
      <div className="content">
        <div className="card">
          <div className="card-header d-flex align-items-center justify-content-between">
            <h5 className="mb-0"><i className="isax isax-tag-2 me-2"></i>Offers</h5>
          </div>
          <div className="card-body">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <div className="d-flex align-items-center flex-wrap gap-2">
                <div className="position-relative">
                  <input
                    type="text"
                    placeholder="Search offers..."
                    value={searchTerm}
                    onChange={handleSearch}
                    className="form-control ps-5"
                    style={{ width: "250px" }}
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
                      showErrorToast('You do not have permission to add offers');
                      return;
                    }
                    navigate("/add-offer");
                  }}
                  disabled={!canCreate}
                  style={{
                    opacity: !canCreate ? 0.7 : 1,
                    cursor: !canCreate ? 'not-allowed' : 'pointer'
                  }}
                >
                  <i className="isax isax-add-circle5 me-1"></i>
                  Add New Offer
                </button>

              </div>
            </div>

            <DataTable
              columns={columns}
              data={dataLoaded ? filteredOffers : []}
              progressPending={loading}
              progressComponent={
                <div className="text-center py-4">
                  <div className="spinner-border text-primary" role="status">
                    <span className="visually-hidden">Loading...</span>
                  </div>
                  <p className="mt-2 text-muted">Fetching Offers Data...</p>
                </div>
              }
              noDataComponent={<div className="text-center py-4"><p className="text-muted">No offers found</p></div>}
              responsive
              highlightOnHover
              pagination
              persistTableHead
              customStyles={customStyles}
            />
          </div>
        </div>
      </div>
      {/* Add Modal */}
      <div className="modal fade" id="add_modal">
        <div className="modal-dialog modal-dialog-centered modal-xl">
          <div className="modal-content">
            <form onSubmit={handleSubmit}>
              <div className="modal-header">
                <h5 className="modal-title">Add New Offer</h5>
                <button
                  type="button"
                  className="btn-close"
                  data-bs-dismiss="modal"
                ></button>
              </div>

              <div className="modal-body">
                <div className="row g-3">
                  {/* Offer Title */}
                  <div className="col-md-4">
                    <label className="form-label">Offer Title</label>
                    <input
                      type="text"
                      value={editOffer?.title || ""}
                      onChange={(e) =>
                        setEditOffer({ ...editOffer, title: e.target.value })
                      }
                      className="form-control"
                      required
                    />
                  </div>

                  {/* Description */}
                  <div className="col-md-4">
                    <label className="form-label">Description</label>
                    <textarea
                      value={editOffer?.description || ""}
                      onChange={(e) =>
                        setEditOffer({
                          ...editOffer,
                          description: e.target.value,
                        })
                      }
                      className="form-control"
                    />
                  </div>

                  {/* Offer Type */}
                  <div className="col-md-4">
                    <label className="form-label">Offer Type</label>
                    <select
                      value={editOffer?.offer_type || ""}
                      onChange={(e) =>
                        setEditOffer({
                          ...editOffer,
                          offer_type: e.target.value,
                        })
                      }
                      className="form-control"
                      required
                    >
                      <option value="">Select Type</option>
                      <option value="product">Product</option>
                      <option value="category">Category</option>
                      <option value="territory">Territory</option>
                      <option value="referral">Referral</option>
                    </select>
                  </div>

                  {/* Product Selection */}
                  {editOffer?.offer_type === "product" && (
                    <div className="col-md-4">
                      <label className="form-label">Select Products</label>
                      <Select
                        isMulti
                        options={products.map((p) => ({
                          value: p.id,
                          label: p.product_name,
                        }))}
                        value={selectedProducts}
                        onChange={setSelectedProducts}
                        className="basic-multi-select"
                        classNamePrefix="select"
                      />
                    </div>
                  )}

                  {/* Category Selection */}
                  {editOffer?.offer_type === "category" && (
                    <div className="col-md-4">
                      <label className="form-label">Select Categories</label>
                      <Select
                        isMulti
                        options={categories.map((c) => ({
                          value: c.id,
                          label: c.name,
                        }))}
                        value={selectedCategories}
                        onChange={setSelectedCategories}
                        className="basic-multi-select"
                        classNamePrefix="select"
                      />
                    </div>
                  )}

                  {/* Territory */}
                  {editOffer?.offer_type === "territory" && (
                    <div className="col-md-4">
                      <label className="form-label">Territory</label>
                      <input
                        type="text"
                        value={editOffer?.territory || ""}
                        onChange={(e) =>
                          setEditOffer({
                            ...editOffer,
                            territory: e.target.value,
                          })
                        }
                        className="form-control"
                      />
                    </div>
                  )}

                  {/* Referral */}
                  {editOffer?.offer_type === "referral" && (
                    <div className="col-md-4">
                      <label className="form-label">Referral Condition</label>
                      <input
                        type="text"
                        value={editOffer?.referral_condition || ""}
                        onChange={(e) =>
                          setEditOffer({
                            ...editOffer,
                            referral_condition: e.target.value,
                          })
                        }
                        className="form-control"
                      />
                    </div>
                  )}


                  {/* Discount Type */}
                  <div className="col-md-4">
                    <label className="form-label">Discount Type</label>
                    <select
                      value={editOffer?.discount_type || ""}
                      onChange={(e) =>
                        setEditOffer({
                          ...editOffer,
                          discount_type: e.target.value,
                        })
                      }
                      className="form-control"
                    >
                      <option value="">Select Discount Type</option>
                      <option value="percentage">Percentage</option>
                      <option value="fixed">Fixed</option>
                    </select>
                  </div>

                  {/* Discount Value */}
                  <div className="col-md-4">
                    <label className="form-label">Discount Value</label>
                    <input
                      type="number"
                      step="0.01"
                      value={editOffer?.discount_value || ""}
                      onChange={(e) =>
                        setEditOffer({
                          ...editOffer,
                          discount_value: e.target.value,
                        })
                      }
                      className="form-control"
                    />
                  </div>

                  {/* Start Date */}
                  <div className="col-md-4">
                    <label className="form-label">Start Date</label>
                    <input
                      type="date"
                      value={editOffer?.start_date || ""}
                      onChange={(e) =>
                        setEditOffer({
                          ...editOffer,
                          start_date: e.target.value,
                        })
                      }
                      className="form-control"
                    />
                  </div>

                  {/* End Date */}
                  <div className="col-md-4">
                    <label className="form-label">End Date</label>
                    <input
                      type="date"
                      value={editOffer?.end_date || ""}
                      onChange={(e) =>
                        setEditOffer({ ...editOffer, end_date: e.target.value })
                      }
                      className="form-control"
                    />
                  </div>

                  {/* Status */}
                  <div className="col-md-4">
                    <label className="form-label">Status</label>
                    <select
                      value={editOffer?.status || "Active"}

                      onChange={(e) =>
                        setEditOffer({ ...editOffer, status: e.target.value })
                      }
                      className="form-control"
                    >
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  data-bs-dismiss="modal"
                >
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


      {/* Delete Modal */}
      <div className="modal fade" id="delete_modal" tabIndex="-1">
        <div className="modal-dialog modal-dialog-centered modal-sm">
          <div className="modal-content">
            <div className="modal-body text-center">
              <div className="mb-3">
                <img src="assets/img/icons/delete.svg" alt="delete" />
              </div>
              <h6 className="mb-1">Delete Offer</h6>
              <p>
                Are you sure you want to delete ?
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

      {/* Filter Offcanvas */}
      <div
        className="offcanvas offcanvas-offset offcanvas-end"
        tabIndex="-1"
        id="filter_offcanvas"
        aria-labelledby="filteroffcanvasLabel"
      >
        <div className="offcanvas-header d-block pb-0">
          <div className="border-bottom d-flex align-items-center justify-content-between pb-3">
            <h6 className="offcanvas-title">Filter Offers</h6>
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
              options={statusOptions}
              value={statusOptions.filter(o =>
                tempStatusFilter.includes(o.value)
              )}
              onChange={(selected) =>
                setTempStatusFilter(selected ? selected.map(o => o.value) : [])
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
              options={discountTypeOptions}
              value={discountTypeOptions.filter(o =>
                tempDiscountTypeFilter.includes(o.value)
              )}
              onChange={(selected) =>
                setTempDiscountTypeFilter(selected ? selected.map(o => o.value) : [])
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
                    startDate={tempDateFrom || null}
                    endDate={tempDateTo || null}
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
                  onClick={handleApplyFilters}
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

export default Rolles;
