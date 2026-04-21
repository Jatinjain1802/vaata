import React, { useState, useEffect } from "react";
import DataTable from "react-data-table-component";
import axios from "axios";
import { showSuccessToast, showErrorToast } from "../../utils/customToast";
import usePermission from "../../hooks/usePermission";

import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import Select from "react-select";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";

const MarketingCollaterals = () => {
    const { canCreate, canUpdate, canDelete } = usePermission("marketingcollaterals");
    const [collaterals, setCollaterals] = useState([]);
    const [selectedCollateral, setSelectedCollateral] = useState(null);
    const [originalCollateral, setOriginalCollateral] = useState(null);
    const [newCollateral, setNewCollateral] = useState({
        collateral_name: "",
        type: "",
        description: "",
        status: "Active",
    });
    const [addValidationErrors, setAddValidationErrors] = useState({});
    const [editValidationErrors, setEditValidationErrors] = useState({});
    const [search, setSearch] = useState("");
    const [statusLoading, setStatusLoading] = useState({});

    // Filter State
    const [filterNames, setFilterNames] = useState([]);
    const [filterStatus, setFilterStatus] = useState([]);
    const [filterTypes, setFilterTypes] = useState([]);
    const [filterDateRange, setFilterDateRange] = useState([null, null]);
    const [startDate, endDate] = filterDateRange;

    // Temp State (Offcanvas)
    const [tempNames, setTempNames] = useState([]);
    const [tempStatus, setTempStatus] = useState([]);
    const [tempTypes, setTempTypes] = useState([]);
    const [tempDateRange, setTempDateRange] = useState([null, null]);
    const [tempStartDate, tempEndDate] = tempDateRange;
    // Fetch all
    useEffect(() => {
        fetchCollaterals();
    }, []);

    const fetchCollaterals = async () => {
        try {
            const res = await axios.get("http://localhost:7000/api/marketingcollaterals/get", { withCredentials: true });
            setCollaterals(res.data);
        } catch (err) {
            console.error("Error fetching collaterals:", err);
            showErrorToast("Failed to fetch collaterals");
        }
    };

    // CREATE
    const handleAddChange = (e) => {
        const { name, value } = e.target;
        setNewCollateral((prev) => ({ ...prev, [name]: value }));
        // Clear validation error when user starts typing
        if (addValidationErrors[name]) {
            setAddValidationErrors((prev) => ({ ...prev, [name]: "" }));
        }
    };

    // Reset Add Modal
    const resetAddModal = () => {
        setNewCollateral({
            collateral_name: "",
            type: "",
            description: "",
            quantity: "",
            status: "Active",
            img: null,
        });
        setAddValidationErrors({});
    };

    const handleAdd = async (e) => {
        e.preventDefault();
        if (!canCreate) return;

        // Validation
        const errors = {};
        if (!newCollateral.collateral_name.trim()) {
            errors.collateral_name = "Collateral Name is required";
        }
        if (!newCollateral.type.trim()) {
            errors.type = "Type is required";
        }
        if (!newCollateral.quantity) {
            errors.quantity = "Quantity is required";
        }
        if (!newCollateral.description.trim()) {
            errors.description = "Description is required";
        }

        if (Object.keys(errors).length > 0) {
            setAddValidationErrors(errors);
            return;
        }

        try {
            const formData = new FormData();
            // Add all text fields
            Object.entries(newCollateral).forEach(([key, value]) => {
                if (key !== "img") formData.append(key, value);
            });
            //  Add image under correct field name expected by multer
            if (newCollateral.img && newCollateral.img instanceof File) {
                formData.append("MarketingCollateral", newCollateral.img);
            }

            await axios.post("http://localhost:7000/api/marketingcollaterals/create", formData, {
                headers: { "Content-Type": "multipart/form-data", },
                withCredentials: true,
            });

            showSuccessToast("Collateral added successfully!");
            fetchCollaterals();
            setNewCollateral({
                collateral_name: "",
                type: "",
                description: "",
                quantity: "",
                status: "Active",
                img: null,
            });
            const modal = window.bootstrap.Modal.getInstance(document.getElementById("add_modal"));
            modal.hide();
        } catch (err) {
            console.error("Error adding collateral:", err);
            showErrorToast("Failed to add collateral!");
        }
    };

    // UPDATE
    const handleEditChange = (e) => {
        const { name, value } = e.target;
        setSelectedCollateral((prev) => ({ ...prev, [name]: value }));
        // Clear validation error when user starts typing
        if (editValidationErrors[name]) {
            setEditValidationErrors((prev) => ({ ...prev, [name]: "" }));
        }
    };

    // Reset Edit Modal
    const resetEditModal = () => {
        setSelectedCollateral(null);
        setOriginalCollateral(null);
        setEditValidationErrors({});
    };

    const handleSave = async (e) => {
        e.preventDefault();
        if (!canUpdate) return;

        // Validation
        const errors = {};
        if (!selectedCollateral.collateral_name?.trim()) {
            errors.collateral_name = "Collateral Name is required";
        }
        if (!selectedCollateral.type?.trim()) {
            errors.type = "Type is required";
        }
        if (!selectedCollateral.quantity) {
            errors.quantity = "Quantity is required";
        }
        if (!selectedCollateral.description?.trim()) {
            errors.description = "Description is required";
        }

        if (Object.keys(errors).length > 0) {
            setEditValidationErrors(errors);
            return;
        }

        // Check if any changes were made
        if (originalCollateral) {
            const hasChanges =
                selectedCollateral.collateral_name !== originalCollateral.collateral_name ||
                selectedCollateral.type !== originalCollateral.type ||
                selectedCollateral.description !== originalCollateral.description ||
                selectedCollateral.quantity !== originalCollateral.quantity ||
                selectedCollateral.img instanceof File;

            if (!hasChanges) {
                const modalEl = document.getElementById("edit_modal");
                const modal = window.bootstrap.Modal.getInstance(modalEl);
                modal.hide();
                return;
            }
        }

        try {
            const formData = new FormData();
            Object.entries(selectedCollateral).forEach(([key, value]) => {
                if (key !== "img") formData.append(key, value);
            });
            if (selectedCollateral.img instanceof File) {
                formData.append("MarketingCollateral", selectedCollateral.img);
            }
            await axios.put(
                `http://localhost:7000/api/marketingcollaterals/update/${selectedCollateral.id}`,
                formData,
                { headers: { "Content-Type": "multipart/form-data" }, withCredentials: true }
            );
            showSuccessToast("Collateral updated successfully!");
            fetchCollaterals();
            const modalEl = document.getElementById("edit_modal");
            const modal = window.bootstrap.Modal.getInstance(modalEl);
            modal.hide();
        } catch (err) {
            console.error("Error updating collateral:", err);
            showErrorToast("Failed to update collateral!");
        }
    };

    // DELETE
    const handleDelete = async () => {
        if (!canDelete) return;
        if (selectedCollateral) {
            try {
                await axios.delete(
                    `http://localhost:7000/api/marketingcollaterals/delete/${selectedCollateral.id}`, { withCredentials: true }
                );
                showSuccessToast("Collateral deleted successfully!");
                setCollaterals(collaterals.filter((c) => c.id !== selectedCollateral.id));
                setSelectedCollateral(null);
                const modalEl = document.getElementById("delete_modal");
                const modal = window.bootstrap.Modal.getInstance(modalEl);
                modal.hide();
            } catch (err) {
                console.error("Error deleting collateral:", err);
                showErrorToast("Failed to delete collateral!");
            }
        }
    };

    // STATUS UPDATE
    const handleToggleStatus = async (collateral, newStatus) => {
        if (!canUpdate) return;
        setStatusLoading((prev) => ({ ...prev, [collateral.id]: true }));
        try {
            await axios.put(`http://localhost:7000/api/marketingcollaterals/status/${collateral.id}`, {
                status: newStatus,
            }, { withCredentials: true });
            setCollaterals((prev) =>
                prev.map((c) =>
                    c.id === collateral.id ? { ...c, status: newStatus } : c
                )
            );
            if (newStatus === "Active") {
                showSuccessToast(`${collateral.collateral_name} activated`);
            } else {
                showErrorToast(`${collateral.collateral_name} deactivated`);
            }
        } catch (err) {
            console.error("Error updating status:", err);
            showErrorToast("Failed to update status!");
        } finally {
            setStatusLoading((prev) => ({ ...prev, [collateral.id]: false }));
        }
    };

    // FILTER LOGIC
    const filteredData = collaterals.filter((item) => {
        const searchTerm = search.toLowerCase().trim();
        const matchesSearch = !searchTerm ||
            (item.collateral_name || "").toLowerCase().includes(searchTerm) ||
            (item.type || "").toLowerCase().includes(searchTerm) ||
            (item.collateral_id != null ? String(item.collateral_id).toLowerCase().includes(searchTerm) : false) ||
            (item.description || "").toLowerCase().includes(searchTerm);

        const matchesName = filterNames.length === 0 || filterNames.includes(item.collateral_name);
        const matchesStatus = filterStatus.length === 0 || filterStatus.includes(item.status);
        const matchesType = filterTypes.length === 0 || filterTypes.includes(item.type);

        // Date Range
        let matchesDate = true;
        if (startDate || endDate) {
            const dateStr = item.created_at;
            if (!dateStr) matchesDate = false;
            else {
                const itemDate = new Date(dateStr);
                if (startDate) {
                    const sDate = new Date(startDate);
                    sDate.setHours(0, 0, 0, 0);
                    if (itemDate < sDate) matchesDate = false;
                }
                if (endDate) {
                    const eDate = new Date(endDate);
                    eDate.setHours(23, 59, 59, 999);
                    if (itemDate > eDate) matchesDate = false;
                }
            }
        }

        return matchesSearch && matchesName && matchesStatus && matchesType && matchesDate;
    });

    // Unique Options
    const uniqueNames = [...new Set(collaterals.map(c => c.collateral_name))];
    const uniqueTypes = [...new Set(collaterals.map(c => c.type))];

    const handleFilterReset = () => {
        setTempNames([]);
        setTempStatus([]);
        setTempTypes([]);
        setTempDateRange([null, null]);

        setFilterNames([]);
        setFilterStatus([]);
        setFilterTypes([]);
        setFilterDateRange([null, null]);
    };

    const handleFilterSubmit = () => {
        setFilterNames(tempNames);
        setFilterStatus(tempStatus);
        setFilterTypes(tempTypes);
        setFilterDateRange(tempDateRange);

        const offcanvas = document.getElementById("customcanvas");
        const bsOffcanvas = window.bootstrap?.Offcanvas?.getInstance(offcanvas);
        bsOffcanvas?.hide();
    };

    // Helper function
    const SERVER_URL = import.meta.env.VITE_SERVER_URL || "http://localhost:7000/";
    const getProductImage = (item) => {
        if (!item?.img) return "/fallback-image.jpg";
        // Backend stores the full path like: uploads/MarketingCollateral/1234567890.jpg
        return `${SERVER_URL}/${item.img}`;
    };

    // TABLE COLUMNS
    const columns = [
        { name: "S.No", selector: (row, i) => i + 1, width: "70px" },
        { name: "Collateral ID", selector: (row) => row.collateral_id },
        { name: "Name", selector: (row) => row.collateral_name },
        { name: "Type", selector: (row) => row.type },
        { name: "Quantity", selector: (row) => row.quantity || "-" },
        {
            name: "Status",
            cell: (row) => (
                <span
                    className={`badge ${row.status === "Active"
                        ? "badge badge-soft-success d-inline-flex align-items-center"
                        : "badge badge-soft-danger d-inline-flex align-items-center"
                        }`}
                    style={{ fontSize: "13px", padding: "6px 10px" }}
                >
                    {row.status}
                </span>
            ),
            sortable: true,
        },
        {
            name: "Change Status",
            cell: (row) => (
                <select
                    className="form-select form-select-sm w-auto"
                    value={row.status}
                    onChange={(e) => handleToggleStatus(row, e.target.value)}
                    disabled={!!statusLoading[row.id] || !canUpdate}
                    style={{
                        opacity: (statusLoading[row.id] || !canUpdate) ? 0.6 : 1,
                        cursor: (statusLoading[row.id] || !canUpdate) ? "not-allowed" : "pointer",
                    }}
                >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                </select>
            ),
        },
        {
            name: "Action",
            width: "140px",
            cell: (row) => (
                <div className="d-flex action-item">
                    <button
                        className="dropdown-item d-flex align-items-center me-2"
                        data-bs-toggle={canUpdate ? "modal" : ""}
                        data-bs-target="#edit_modal"
                        onClick={() => {
                            if (canUpdate) {
                                setSelectedCollateral(row);
                                setOriginalCollateral(row);
                            }
                        }}
                        title="Edit"
                        disabled={!canUpdate}
                        style={{ opacity: !canUpdate ? 0.5 : 1, cursor: !canUpdate ? "not-allowed" : "pointer" }}
                    >
                        <i className="isax isax-edit"></i>
                    </button>
                    <button
                        className="dropdown-item d-flex align-items-center me-2"
                        data-bs-toggle="modal"
                        data-bs-target="#view_modal"
                        onClick={() => setSelectedCollateral(row)}
                        title="View"
                    >
                        <i className="isax isax-eye"></i>
                    </button>
                    <button
                        className="dropdown-item d-flex align-items-center me-2"
                        data-bs-toggle={canDelete ? "modal" : ""}
                        data-bs-target="#delete_modal"
                        onClick={() => canDelete && setSelectedCollateral(row)}
                        title="Delete"
                        disabled={!canDelete}
                        style={{ opacity: !canDelete ? 0.5 : 1, cursor: !canDelete ? "not-allowed" : "pointer" }}
                    >
                        <i className="isax isax-trash"></i>
                    </button>

                </div>
            ),
            ignoreRowClick: true,
            allowOverflow: true,
            button: true,
        },
    ];

    // EXPORT FUNCTIONS
    const exportToPDF = () => {
        const doc = new jsPDF();
        doc.text("Marketing Collaterals", 14, 22);
        const tableData = filteredData.map((c, i) => [
            i + 1,
            c.collateral_id,
            c.collateral_name,
            c.type,
            c.status,
        ]);
        autoTable(doc, {
            head: [["S.No", "ID", "Name", "Type", "Status"]],
            body: tableData,
        });
        doc.save("marketing_collaterals.pdf");
        showSuccessToast("PDF Exported!");
    };

    const exportToExcel = () => {
        const data = filteredData.map((c, i) => ({
            "S.No": i + 1,
            "Collateral ID": c.collateral_id,
            Name: c.collateral_name,
            Type: c.type,
            Status: c.status,
        }));
        const ws = XLSX.utils.json_to_sheet(data);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Collaterals");
        XLSX.writeFile(wb, "marketing_collaterals.xlsx");
        showSuccessToast("Excel Exported!");
    };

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

    return (
        <div className="page-wrapper">
            <div className="content content-two">
                <div className="card">
                    <div className="card-header d-flex align-items-center justify-content-between">
                        <h5 className="mb-0"><i className="isax isax-image isax-fill me-2"></i>Marketing Collaterals</h5>
                    </div>
                    <div className="card-body">
                        <div className="d-flex align-items-center justify-content-between flex-wrap gap-3 mb-2">
                            <div className="d-flex align-items-center flex-wrap gap-2">
                                <div className="position-relative">
                                    <input
                                        type="text"
                                        className="form-control ps-5"
                                        placeholder="Search collaterals..."
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                    />
                                    <i className="isax isax-search-normal position-absolute top-50 start-0 translate-middle-y ms-3 text-muted"></i>
                                </div>
                                <a
                                    className="btn btn-outline-white fw-normal d-inline-flex align-items-center"
                                    href="#"
                                    data-bs-toggle="offcanvas"
                                    data-bs-target="#customcanvas"
                                    onClick={() => {
                                        setTempNames(filterNames);
                                        setTempStatus(filterStatus);
                                        setTempTypes(filterTypes);
                                        setTempDateRange(filterDateRange);
                                    }}
                                >
                                    <i className="isax isax-filter me-1"></i>
                                    Filter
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
                                    <button
                                        className="btn btn-primary d-flex align-items-center"
                                        data-bs-toggle={canCreate ? "modal" : ""}
                                        data-bs-target="#add_modal"
                                        disabled={!canCreate}
                                        style={{ opacity: !canCreate ? 0.6 : 1, cursor: !canCreate ? "not-allowed" : "pointer" }}
                                    >
                                        <i className="isax isax-add-circle5 me-1"></i>
                                        Add Collateral
                                    </button>
                                </div>
                            </div>
                        </div>

                        <div className="table-responsive">
                            <DataTable
                                columns={columns}
                                data={filteredData}
                                pagination
                                highlightOnHover
                                striped
                                persistTableHead
                                noDataComponent="No results found"
                                customStyles={customStyles}
                            />
                        </div >
                    </div >
                </div >
            </div >

            {/* Add Modal */}
            <div className="modal fade" id="add_modal" tabIndex="-1" aria-hidden="true" data-bs-backdrop="static">
                <div className="modal-dialog modal-dialog-centered modal-lg">
                    <div className="modal-content">
                        <form onSubmit={handleAdd}>
                            <div className="modal-header">
                                <h5>Add New Collateral</h5>
                                <button type="button" className="btn-close" data-bs-dismiss="modal" onClick={resetAddModal}></button>
                            </div>
                            <div className="modal-body">
                                <div className="row g-3">
                                    <div className="col-md-6">
                                        <label className="form-label">Collateral Name <span style={{ color: "red" }}>*</span></label>
                                        <input
                                            name="collateral_name"
                                            className="form-control"
                                            value={newCollateral.collateral_name}
                                            onChange={handleAddChange}
                                        />
                                        {addValidationErrors.collateral_name && (
                                            <div style={{ color: "red", fontSize: "12px", marginTop: "4px" }}>
                                                {addValidationErrors.collateral_name}
                                            </div>
                                        )}
                                    </div>
                                    <div className="col-md-6">
                                        <label className="form-label">Image</label>
                                        <input
                                            type="file"
                                            name="MarketingCollateral"
                                            accept="image/*"
                                            className="form-control"
                                            onChange={(e) => setNewCollateral((prev) => ({ ...prev, img: e.target.files[0] }))}
                                        />
                                    </div>
                                    <div className="col-md-6">
                                        <label className="form-label">Type <span style={{ color: "red" }}>*</span></label>
                                        <input
                                            list="typeOptions"
                                            name="type"
                                            className="form-control"
                                            value={newCollateral.type}
                                            onChange={handleAddChange}
                                        />
                                        <datalist id="typeOptions">
                                            <option value="Brochure" />
                                            <option value="Flyer" />
                                            <option value="Poster" />
                                            <option value="Banner" />
                                            <option value="Video" />
                                            <option value="Presentation" />
                                        </datalist>
                                        {addValidationErrors.type && (
                                            <div style={{ color: "red", fontSize: "12px", marginTop: "4px" }}>
                                                {addValidationErrors.type}
                                            </div>
                                        )}
                                    </div>
                                    <div className="col-md-6">
                                        <label className="form-label">Quantity <span style={{ color: "red" }}>*</span></label>
                                        <input
                                            type="number"
                                            name="quantity"
                                            className="form-control"
                                            value={newCollateral.quantity || ""}
                                            onChange={handleAddChange}
                                        />
                                        {addValidationErrors.quantity && (
                                            <div style={{ color: "red", fontSize: "12px", marginTop: "4px" }}>
                                                {addValidationErrors.quantity}
                                            </div>
                                        )}
                                    </div>
                                    <div className="col-md-12">
                                        <label className="form-label">Description <span style={{ color: "red" }}>*</span></label>
                                        <textarea
                                            name="description"
                                            className="form-control"
                                            value={newCollateral.description}
                                            onChange={handleAddChange}
                                        />
                                        {addValidationErrors.description && (
                                            <div style={{ color: "red", fontSize: "12px", marginTop: "4px" }}>
                                                {addValidationErrors.description}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                            <div className="modal-footer">
                                <button type="button" className="btn btn-outline-white" data-bs-dismiss="modal" onClick={resetAddModal}>
                                    Cancel
                                </button>
                                <button type="submit" className="btn btn-primary">
                                    Add Collateral
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div >

            {/*  Edit Modal */}
            <div className="modal fade" id="edit_modal" tabIndex="-1" aria-hidden="true" data-bs-backdrop="static">
                <div className="modal-dialog modal-dialog-centered modal-lg">
                    <div className="modal-content">
                        <form onSubmit={handleSave}>
                            <div className="modal-header">
                                <h5>Edit Collateral</h5>
                                <button type="button" className="btn-close" data-bs-dismiss="modal" onClick={resetEditModal}></button>
                            </div>
                            <div className="modal-body">
                                {selectedCollateral && (
                                    <div className="row g-3">
                                        <div className="col-md-6">
                                            <label className="form-label">Collateral Name <span style={{ color: "red" }}>*</span></label>
                                            <input
                                                name="collateral_name"
                                                className="form-control"
                                                value={selectedCollateral.collateral_name}
                                                onChange={handleEditChange}
                                            />
                                            {editValidationErrors.collateral_name && (
                                                <div style={{ color: "red", fontSize: "12px", marginTop: "4px" }}>
                                                    {editValidationErrors.collateral_name}
                                                </div>
                                            )}
                                        </div>
                                        <div className="col-md-6">
                                            <label className="form-label">Type <span style={{ color: "red" }}>*</span></label>
                                            <input
                                                list="editTypeOptions"
                                                name="type"
                                                className="form-control"
                                                value={selectedCollateral.type}
                                                onChange={handleEditChange}
                                            />
                                            <datalist id="editTypeOptions">
                                                <option value="Brochure" />
                                                <option value="Flyer" />
                                                <option value="Poster" />
                                                <option value="Banner" />
                                                <option value="Video" />
                                                <option value="Presentation" />
                                            </datalist>
                                            {editValidationErrors.type && (
                                                <div style={{ color: "red", fontSize: "12px", marginTop: "4px" }}>
                                                    {editValidationErrors.type}
                                                </div>
                                            )}
                                        </div>
                                        <div className="col-md-6">
                                            <label className="form-label">Quantity <span style={{ color: "red" }}>*</span></label>
                                            <input
                                                type="number"
                                                name="quantity"
                                                className="form-control"
                                                value={selectedCollateral.quantity || ""}
                                                onChange={handleEditChange}
                                                min="0"
                                            />
                                            {editValidationErrors.quantity && (
                                                <div style={{ color: "red", fontSize: "12px", marginTop: "4px" }}>
                                                    {editValidationErrors.quantity}
                                                </div>
                                            )}
                                        </div>

                                        <div className="col-md-6">
                                            <label className="form-label">Change Image</label>
                                            <input
                                                type="file"
                                                name="MarketingCollateral"
                                                accept="image/*"
                                                className="form-control"
                                                onChange={(e) =>
                                                    setSelectedCollateral((prev) => ({
                                                        ...prev,
                                                        img: e.target.files[0],
                                                    }))
                                                }
                                            />
                                            {selectedCollateral.img && typeof selectedCollateral.img === "string" && (
                                                <div className="mt-2">
                                                    <img
                                                        src={getProductImage(selectedCollateral)}
                                                        alt="preview"
                                                        style={{ width: "100px", borderRadius: "6px" }}
                                                    />
                                                </div>
                                            )}
                                        </div>
                                        <div className="col-md-12">
                                            <label className="form-label">Description <span style={{ color: "red" }}>*</span></label>
                                            <textarea
                                                name="description"
                                                className="form-control"
                                                value={selectedCollateral.description || ""}
                                                onChange={handleEditChange}
                                            />
                                            {editValidationErrors.description && (
                                                <div style={{ color: "red", fontSize: "12px", marginTop: "4px" }}>
                                                    {editValidationErrors.description}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>
                            <div className="modal-footer">
                                <button type="button" className="btn btn-outline-white" data-bs-dismiss="modal" onClick={resetEditModal}>
                                    Cancel
                                </button>
                                <button type="submit" className="btn btn-primary">
                                    Edit Collateral
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div >

            {/*  Delete Modal */}
            <div className="modal fade" id="delete_modal" tabIndex="-1" aria-hidden="true">
                <div className="modal-dialog modal-dialog-centered modal-sm">
                    <div className="modal-content">
                        <div className="modal-body text-center">
                            <div className="mb-3">
                                <img src="assets/img/icons/delete.svg" alt="delete" />
                            </div>
                            <h6 className="mb-1">Delete Collateral</h6>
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

            {/*  View Modal */}
            <div className="modal fade" id="view_modal" tabIndex="-1" aria-hidden="true">
                <div className="modal-dialog modal-dialog-centered modal-lg">
                    <div className="modal-content border-0 shadow-lg" style={{ borderRadius: "16px", overflow: "hidden", position: "relative" }}>
                        <button type="button" className="btn-close position-absolute top-0 end-0 m-3" data-bs-dismiss="modal" aria-label="Close" style={{ zIndex: 10 }}></button>
                        <div className="modal-body p-0">
                            {selectedCollateral && (
                                <div className="row g-0">
                                    {/* Left Side - Image with Creative Background */}
                                    <div className="col-md-5 p-4 position-relative" style={{
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        minHeight: "450px",
                                        overflow: "hidden"
                                    }}>
                                        {/* Decorative circles background */}
                                        <div style={{
                                            position: "absolute",
                                            width: "120px",
                                            height: "120px",
                                            background: "rgba(102, 126, 234, 0.1)",
                                            borderRadius: "50%",
                                            top: "-40px",
                                            right: "-40px"
                                        }}></div>
                                        <div style={{
                                            position: "absolute",
                                            width: "80px",
                                            height: "80px",
                                            background: "rgba(118, 75, 162, 0.08)",
                                            borderRadius: "50%",
                                            bottom: "-30px",
                                            left: "-30px"
                                        }}></div>

                                        {selectedCollateral.img ? (
                                            <div className="text-center position-relative z-1">
                                                <div style={{
                                                    borderRadius: "16px",
                                                    boxShadow: "0 10px 40px rgba(0, 0, 0, 0.1)",
                                                    display: "inline-block"
                                                }}>
                                                    <img
                                                        src={getProductImage(selectedCollateral)}
                                                        alt="Collateral"
                                                        style={{
                                                            maxWidth: "100%",
                                                            height: "316px",
                                                            borderRadius: "12px",
                                                            objectFit: "cover",
                                                        }}
                                                    />
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="text-center position-relative z-1">
                                                <div style={{
                                                    background: "#fff",
                                                    borderRadius: "16px",
                                                    padding: "40px",
                                                    boxShadow: "0 10px 40px rgba(0, 0, 0, 0.1)"
                                                }}>
                                                    <i className="isax isax-image" style={{
                                                        fontSize: "80px",
                                                        color: "#d1d5db",
                                                        display: "block",
                                                        marginBottom: "12px"
                                                    }}></i>
                                                    <p className="text-muted mb-0" style={{ fontSize: "14px" }}>No image available</p>
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    {/* Right Side - Content with Enhanced Design */}
                                    <div className="col-md-7 p-4" style={{ backgroundColor: "#fff" }}>
                                        {/* Title Section */}
                                        <div className="mb-2 pb-2" style={{ borderBottom: "2px solid #f0f0f0" }}>

                                            <h4 className="mb-0 fw-bold text-dark" style={{ wordWrap: "break-word", overflowWrap: "break-word", whiteSpace: "normal" }}>{selectedCollateral.collateral_name}</h4>
                                            <p className="text-muted mb-0" style={{ fontSize: "13px" }}>ID: {selectedCollateral.collateral_id}</p>
                                        </div>

                                        {/* Details Grid */}
                                        <div className="row g-3 mb-4">
                                            {/* Type */}
                                            <div className="col-6">
                                                <div style={{
                                                    background: "#f8f9ff",
                                                    borderLeft: "4px solid #667eea",
                                                    padding: "12px",
                                                    borderRadius: "8px"
                                                }}>
                                                    <small className="text-muted d-block mb-1 fw-semibold" style={{ fontSize: "11px", letterSpacing: "0.5px" }}>TYPE</small>
                                                    <div className="d-flex align-items-center">
                                                        <i className="isax isax-category" style={{ color: "#667eea", marginRight: "8px" }}></i>
                                                        <span className="fw-semibold text-dark">{selectedCollateral.type}</span>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Quantity */}
                                            <div className="col-6">
                                                <div style={{
                                                    background: "#f8f9ff",
                                                    borderLeft: "4px solid #667eea",
                                                    padding: "12px",
                                                    borderRadius: "8px"
                                                }}>
                                                    <small className="text-muted d-block mb-1 fw-semibold" style={{ fontSize: "11px", letterSpacing: "0.5px" }}>QUANTITY</small>
                                                    <div className="d-flex align-items-center">
                                                        <i className="isax isax-box" style={{ color: "#667eea", marginRight: "8px" }}></i>
                                                        <span className="fw-semibold text-dark">{selectedCollateral.quantity || "—"}</span>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Status */}
                                            <div className="col-6">
                                                <div style={{
                                                    background: "#f8f9ff",
                                                    borderLeft: "4px solid #764ba2",
                                                    padding: "12px",
                                                    borderRadius: "8px"
                                                }}>
                                                    <small className="text-muted d-block mb-1 fw-semibold" style={{ fontSize: "11px", letterSpacing: "0.5px" }}>STATUS</small>
                                                    <span
                                                        className={`badge ${selectedCollateral.status === "Active"
                                                            ? "badge badge-soft-success"
                                                            : "badge badge-soft-danger"
                                                            }`}
                                                        style={{ fontSize: "12px", padding: "6px 12px" }}
                                                    >
                                                        {selectedCollateral.status}
                                                    </span>
                                                </div>
                                            </div>

                                            {/* Created Date */}
                                            <div className="col-6">
                                                <div style={{
                                                    background: "#f8f9ff",
                                                    borderLeft: "4px solid #764ba2",
                                                    padding: "12px",
                                                    borderRadius: "8px"
                                                }}>
                                                    <small className="text-muted d-block mb-1 fw-semibold" style={{ fontSize: "11px", letterSpacing: "0.5px" }}>CREATED DATE</small>
                                                    <div className="d-flex align-items-center">
                                                        <i className="isax isax-calendar" style={{ color: "#764ba2", marginRight: "8px" }}></i>
                                                        <span className="fw-semibold text-dark" style={{ fontSize: "13px" }}>
                                                            {selectedCollateral.created_at
                                                                ? new Date(selectedCollateral.created_at).toLocaleDateString("en-GB")
                                                                : "—"}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Description Section */}
                                        <div>
                                            <small className="text-muted d-block mb-2 fw-semibold" style={{ fontSize: "11px", letterSpacing: "0.5px" }}>DESCRIPTION</small>
                                            <div style={{
                                                background: "linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)",
                                                padding: "14px",
                                                borderRadius: "10px",
                                                border: "1px solid rgba(102, 126, 234, 0.1)"
                                            }}>
                                                <p className="mb-0 text-dark" style={{ fontSize: "14px", lineHeight: "1.6" }}>
                                                    {selectedCollateral.description || <span className="text-muted" style={{ fontSize: "13px" }}>No description provided</span>}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>


                    </div>
                </div>
            </div >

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
                    <form onSubmit={(e) => { e.preventDefault(); handleFilterSubmit(); }}>
                        {/* Name Select */}
                        <div className="mb-3">
                            <label className="form-label">Collateral Name</label>
                            <Select
                                isMulti
                                options={uniqueNames.map((name) => ({
                                    value: name,
                                    label: name,
                                }))}
                                value={
                                    tempNames.length > 0
                                        ? tempNames.map((name) => ({
                                            value: name,
                                            label: name,
                                        }))
                                        : []
                                }
                                onChange={(selected) => {
                                    setTempNames(selected ? selected.map((s) => s.value) : []);
                                }}
                                placeholder="Select Name..."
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

                        {/* Type Select */}
                        <div className="mb-3">
                            <label className="form-label">Type</label>
                            <Select
                                isMulti
                                options={uniqueTypes.map((type) => ({
                                    value: type,
                                    label: type,
                                }))}
                                value={
                                    tempTypes.length > 0
                                        ? tempTypes.map((type) => ({
                                            value: type,
                                            label: type,
                                        }))
                                        : []
                                }
                                onChange={(selected) => {
                                    setTempTypes(selected ? selected.map((s) => s.value) : []);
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

                        {/* Status Select */}
                        <div className="mb-3">
                            <label className="form-label">Status</label>
                            <Select
                                isMulti
                                options={[
                                    { value: "Active", label: "Active" },
                                    { value: "Inactive", label: "Inactive" }
                                ]}
                                value={
                                    tempStatus.length > 0
                                        ? [
                                            { value: "Active", label: "Active" },
                                            { value: "Inactive", label: "Inactive" }
                                        ].filter(s => tempStatus.includes(s.value))
                                        : []
                                }
                                onChange={(selected) => {
                                    setTempStatus(selected ? selected.map((s) => s.value) : []);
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

                        {/* Date Range */}
                        <div className="mb-4">
                            <label className="form-label" style={{ fontWeight: 500 }}>Filter by Date (Created)</label>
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

                        {/* Footer Buttons */}
                        <div className="offcanvas-footer mt-3">
                            <div className="row g-2">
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
            {/* End Filter */}

        </div >
    );
};

export default MarketingCollaterals;
