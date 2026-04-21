import React, { useState, useEffect } from "react";
import axios from "axios";
import DataTable from "react-data-table-component";
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import Select from "react-select";
import { io } from 'socket.io-client';
import { showSuccessToast, showErrorToast } from "../../utils/customToast";
import usePermission from "../../hooks/usePermission";

const CollateralRequests = () => {
    const { canCreate, canUpdate, canDelete } = usePermission("collateral_inventory_requests");
    const [collaterals, setCollaterals] = useState([]);
    const [requests, setRequests] = useState([]);
    const [loading, setLoading] = useState(false);

    // // Create form state
    // const [createPayload, setCreatePayload] = useState({
    //     collateral_id: "",
    //     transaction_type: "IN",
    //     qty: "",
    //     reference: "",
    //     notes: "",
    // });
    const [createPayload, setCreatePayload] = useState({
        notes: "",
        transaction_date: new Date().toISOString().split('T')[0],
        requests: [
            {
                collateral_id: "",
                transaction_type: "IN",
                qty: "",
            }
        ]
    });

    // For modal flows
    const [selectedRequest, setSelectedRequest] = useState(null);
    const [deleteRequest, setDeleteRequest] = useState(null);
    const [rejectReason, setRejectReason] = useState("");
    const [rejectReasonError, setRejectReasonError] = useState("");
    const [viewRequest, setViewRequest] = useState(null);
    const [search, setSearch] = useState("");


    // Filter State
    const [filterStatus, setFilterStatus] = useState("All"); // Default to All

    // Offcanvas Filter State
    const [filterRequestedIds, setFilterRequestedIds] = useState([]);
    const [filterRequestedBy, setFilterRequestedBy] = useState([]);
    const [filterStatuses, setFilterStatuses] = useState([]); // For offcanvas status filter
    const [tempRequestedIds, setTempRequestedIds] = useState([]);
    const [tempRequestedBy, setTempRequestedBy] = useState([]);
    const [tempStatuses, setTempStatuses] = useState([]);

    // Derived unique values for filters
    const uniqueRequestedIds = Array.isArray(requests) ? [...new Set(requests.map(r => r.transaction_id).filter(Boolean))] : [];
    const uniqueRequestedBy = Array.isArray(requests) ? [...new Set(requests.map(r => r.requested_by_name || r.sales_agent_id).filter(Boolean))] : [];
    const uniqueStatuses = ["PENDING", "APPROVED", "REJECTED"]; // Match actual data values
    const handleStatusCheckboxChange = (status) => {
        setTempStatuses(prev =>
            prev.includes(status) ? prev.filter(s => s !== status) : [...prev, status]
        );
    };

    const applyOffcanvasFilter = () => {
        setFilterRequestedIds(tempRequestedIds);
        setFilterRequestedBy(tempRequestedBy);
        setFilterStatuses(tempStatuses);
    };

    const resetOffcanvasFilter = () => {
        setTempRequestedIds([]);
        setTempRequestedBy([]);
        setTempStatuses([]);
        setFilterRequestedIds([]);
        setFilterRequestedBy([]);
        setFilterStatuses([]);
    };
    const filterSelectStyles = {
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
    };


    useEffect(() => {
        fetchAll();


        const socket = io(`http://localhost:7000`);

        socket.on("collateral_update", (data) => {
            fetchRequests(null);
        });

        socket.on("new_notification", (data) => {
            if (data.entity_type === "collateral") {
                fetchRequests(null);
            }
        });

        return () => {
            socket.disconnect();
        };
    }, []);

    const fetchAll = async () => {
        setLoading(true);
        try {
            await Promise.all([fetchCollaterals(), fetchRequests(null)]);
        } catch (err) {
            console.error(err);
            toast.error("Failed to load data");
        } finally {
            setLoading(false);
        }
    };

    const fetchCollaterals = async () => {
        try {
            const res = await axios.get("http://localhost:7000/api/marketingcollaterals/get", { withCredentials: true });
            setCollaterals(Array.isArray(res.data) ? res.data : []);
        } catch (err) {
            console.error("fetchCollaterals:", err);
            toast.error("Failed to fetch collaterals");
        }
    };

    const fetchRequests = async (status = null) => {
        try {
            const url = status ? `http://localhost:7000/api/collateral_inventory_requests/get?status=${status}` : "http://localhost:7000/api/collateral_inventory_requests/get";
            const res = await axios.get(url, { withCredentials: true });
            setRequests(Array.isArray(res.data) ? res.data : []);
            setFilterStatus(status || "All");
        } catch (err) {
            console.error("fetchRequests:", err);
            toast.error("Failed to fetch requests");
        }
    };

    const handleCreateGlobalChange = (e) => {
        setCreatePayload(p => ({ ...p, [e.target.name]: e.target.value }));
    };

    const handleCreateChange = (e, index) => {
        const { name, value } = e.target;
        setCreatePayload(p => ({
            ...p,
            requests: p.requests.map((r, i) => i === index ? { ...r, [name]: value } : r)
        }));
    };

    const submitCreateRequest = async (e) => {
        e.preventDefault();
        if (!canCreate) return;

        const payload = createPayload.requests.map(r => ({
            collateral_id: r.collateral_id,
            transaction_type: r.transaction_type,
            qty: parseInt(r.qty, 10),
        }));

        try {
            await axios.post("http://localhost:7000/api/collateral_inventory_requests/create", {
                requests: payload,
                notes: createPayload.notes,
                date: createPayload.transaction_date
            }, { withCredentials: true });
            toast.success("Requests Created!");
            setCreatePayload({
                notes: "",
                transaction_date: new Date().toISOString().split('T')[0],
                requests: [{ collateral_id: "", transaction_type: "IN", qty: "" }]
            });
        } catch (err) {
            toast.error(err.response?.data?.message || "Failed to create multiple requests");
        }
    };

    const [approveRequest, setApproveRequest] = useState(null);

    /* ---------- Approve / Reject ---------- */
    const openRejectModal = (req) => {
        setSelectedRequest(req);
        setRejectReason("");
        setRejectReasonError("");
        // open bootstrap modal:
        const el = document.getElementById("reject_modal");
        window.bootstrap.Modal.getOrCreateInstance(el).show();
    };

    // Reset reject form
    const resetRejectForm = () => {
        setRejectReason("");
        setRejectReasonError("");
    };

    const confirmReject = async () => {
        if (!selectedRequest) return;
        if (!canUpdate) return;

        // Validate reject reason
        if (!rejectReason.trim()) {
            setRejectReasonError("Reason is required");
            return;
        }

        try {
            await axios.put(`http://localhost:7000/api/collateral_inventory_requests/status/${selectedRequest.transaction_id}`, {
                status: "REJECTED",
                reject_reason: rejectReason,
            }, { withCredentials: true });
            toast.success("Request rejected");
            window.bootstrap.Modal.getInstance(document.getElementById("reject_modal"))?.hide();
            setSelectedRequest(null);
            resetRejectForm();
            fetchRequests(null);
        } catch (err) {
            console.error(err);
            toast.error(err.response?.data?.message || "Failed to reject");
        }
    };

    const openApproveModal = (req) => {
        setApproveRequest(req);
        const el = document.getElementById("approve_modal");
        window.bootstrap.Modal.getOrCreateInstance(el).show();
    };

    const confirmApprove = async () => {
        if (!approveRequest) return;
        if (!canUpdate) return;
        try {
            await axios.put(`http://localhost:7000/api/collateral_inventory_requests/status/${approveRequest.transaction_id}`, {
                status: "APPROVED",
            }, { withCredentials: true });
            toast.success("Request approved");
            window.bootstrap.Modal.getInstance(document.getElementById("approve_modal"))?.hide();
            setApproveRequest(null);
            fetchRequests(null);
        } catch (err) {
            console.error(err);
            toast.error(err.response?.data?.message || "Failed to approve");
        }
    };

    const handleApprove = (req) => {
        if (!req) return;
        openApproveModal(req);
    };

    /* ---------- Delete Request ---------- */
    /* ---------- Delete Request ---------- */
    const handleDeleteRequest = (req) => {
        if (!req) return;
        setDeleteRequest(req);
        const el = document.getElementById("delete_request_modal");
        if (el) window.bootstrap.Modal.getOrCreateInstance(el).show();
    };

    const confirmDelete = async () => {
        if (!deleteRequest) return;
        if (!canDelete) return;
        try {
            await axios.delete(`http://localhost:7000/api/collateral_inventory_requests/delete/${deleteRequest.transaction_id}`, { withCredentials: true });
            toast.success("Request deleted");
            const el = document.getElementById("delete_request_modal");
            window.bootstrap.Modal.getInstance(el)?.hide();
            setDeleteRequest(null);
            fetchRequests(null);
        } catch (err) {
            console.error(err);
            toast.error(err.response?.data?.message || "Failed to delete");
        }
    };

    /* ---------- Handle Status Change from Dropdown ---------- */
    const handleStatusChange = async (req, newStatus) => {
        if (!req) return;

        // If already same status, do nothing
        if (req.status === newStatus) {
            toast.info("Status is already " + newStatus);
            return;
        }

        // If changing to Rejected, open reject modal to get reason
        if (newStatus === "REJECTED") {
            openRejectModal(req);
            return;
        }

        // If changing to Approved, call approve function
        if (newStatus === "APPROVED") {
            openApproveModal(req);
            return;
        }

        // If changing back to Pending
        if (newStatus === "PENDING") {
            toast.info("Cannot change status back to Pending");
            return;
        }
    };

    /* ---------- View details ---------- */

    const openViewModal = (req) => {
        setViewRequest(req);
        const el = document.getElementById("view_request_modal");
        window.bootstrap.Modal.getOrCreateInstance(el).show();
    };

    /* ---------- Export & Search ---------- */
    /* ---------- Export & Search ---------- */
    const filteredData = (Array.isArray(requests) ? requests : []).filter((item) => {
        const q = search.toLowerCase();

        // 🔍 search inside items
        let itemsText = "";
        try {
            const items = typeof item.items === "string"
                ? JSON.parse(item.items)
                : item.items || [];

            itemsText = items
                .map(i => (i.name || i.collateral_id || "").toLowerCase())
                .join(" ");
        } catch {
            itemsText = "";
        }

        const matchesSearch =
            (item.transaction_id || "").toLowerCase().includes(q) ||
            (item.collateral_name || "").toLowerCase().includes(q) ||
            (item.requested_by_name || "").toLowerCase().includes(q) ||
            (item.status || "").toLowerCase().includes(q) ||
            itemsText.includes(q);

        const matchesRequestedId =
            filterRequestedIds.length === 0 ||
            filterRequestedIds.includes(item.transaction_id);

        const matchesRequestedBy =
            filterRequestedBy.length === 0 ||
            filterRequestedBy.includes(item.requested_by_name || item.sales_agent_id);

        const matchesStatus =
            filterStatuses.length === 0 ||
            filterStatuses.includes(item.status);

        return matchesSearch && matchesRequestedId && matchesRequestedBy && matchesStatus;
    });


    const exportToPDF = () => {
        try {
            const doc = new jsPDF();
            doc.text("Collateral Requests", 14, 22);

            const tableData = filteredData.map((r, i) => [
                i + 1,
                r.collateral_name || r.collateral_id,
                r.transaction_type,
                r.qty,
                r.requested_by_name || r.requested_by,
                r.status,
                new Date(r.created_at).toLocaleDateString(),
            ]);

            autoTable(doc, {
                head: [["S.No", "Collateral", "Type", "Qty", "Requested By", "Status", "Date"]],
                body: tableData,
            });

            doc.save("collateral_requests.pdf");

            // ✅ Success Toast
            showSuccessToast("PDF exported successfully!");
        } catch (error) {
            console.error("Error exporting PDF:", error);
            // ❌ Error Toast
            showErrorToast("Failed to export PDF!");
        }
    };
    ;

    const exportToExcel = () => {
        try {
            const data = filteredData.map((r, i) => ({
                "S.No": i + 1,
                "Collateral": r.collateral_name || r.collateral_id,
                "Type": r.transaction_type,
                "Qty": r.qty,
                "Requested By": r.requested_by_name || r.requested_by,
                "Status": r.status,
                "Date": new Date(r.created_at).toLocaleDateString(),
            }));

            const ws = XLSX.utils.json_to_sheet(data);
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, "Requests");
            XLSX.writeFile(wb, "collateral_requests.xlsx");

            // ✅ Success Toast
            showSuccessToast("Excel exported successfully!");
        } catch (error) {
            console.error("Error exporting Excel:", error);
            // ❌ Error Toast
            showErrorToast("Failed to export Excel!");
        }
    };
    const addRequestRow = () => {
        setCreatePayload(p => ({
            ...p,
            requests: [...p.requests, { collateral_id: "", transaction_type: "IN", qty: "", reference: "", notes: "" }]
        }));
    };

    const removeRequestRow = (index) => {
        setCreatePayload(p => ({
            ...p,
            requests: p.requests.filter((_, i) => i !== index)
        }));
    };

    const customStyles = {
        table: {
            style: {
                border: "1px solid #e5e7eb",
                borderRadius: "4px",
                backgroundColor: "#fff",
                width: "100%",
                minWidth: "100%",
            },
        },
        tableWrapper: {
            style: {
                overflowX: 'auto',
                margin: 0,
                padding: 0,
            }
        },
        headCells: {
            style: {
                backgroundColor: "#f9fafb",
                color: "#111827",
                fontWeight: "600",
                fontSize: "13px",
                borderBottom: "1px solid #e5e7eb",
                paddingTop: "6px",
                paddingBottom: "6px",
                paddingLeft: "6px",
                paddingRight: "6px",
                lineHeight: "1.2",
            },
        },

        rows: { style: { borderBottom: "1px solid #f1f1f1", fontSize: "14px" } },
        cells: {
            style: {
                paddingTop: "8px",
                paddingBottom: "8px",
                paddingLeft: "8px",
                paddingRight: "8px",
                whiteSpace: "normal",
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

    /* ---------- Table columns ---------- */
    const columns = [
        {
            name: "S.No",
            selector: (_, i) => i + 1,
            minWidth: "80px",
            maxWidth: "80px"
        },
        {
            name: "Transaction ID",
            selector: (r) => r.transaction_id,
            minWidth: "150px",
            maxWidth: "260px",
            wrap: true
        },
        {
            name: "Items",
            cell: (r) => {
                let items = [];
                try {
                    items = typeof r.items === 'string' ? JSON.parse(r.items) : (r.items || []);
                } catch (e) { console.warn(e); }

                return (
                    <div style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '6px',
                        padding: '4px 0'
                    }}>
                        {items.slice(0, 2).map((item, idx) => (
                            <div
                                key={idx}
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    fontSize: '12px',
                                    padding: '4px 8px',
                                    backgroundColor: '#f8f9fa',
                                    borderRadius: '6px',
                                    borderLeft: '3px solid #4facfe'
                                }}
                            >
                                <span style={{
                                    fontWeight: '600',
                                    color: '#1f2937',
                                    flex: 1
                                }}>
                                    {item.name || item.collateral_id}
                                </span>
                                <span
                                    className="badge bg-primary"
                                    style={{
                                        fontSize: '10px',
                                        padding: '3px 8px',
                                        fontWeight: '500'
                                    }}
                                >
                                    Qty: {item.qty}
                                </span>
                            </div>
                        ))}
                        {items.length > 2 && (
                            <div style={{
                                fontSize: '11px',
                                color: '#6b7280',
                                fontWeight: '500',
                                padding: '2px 8px',
                                fontStyle: 'italic'
                            }}>
                                +{items.length - 2} more item{items.length - 2 > 1 ? 's' : ''}...
                            </div>
                        )}
                    </div>
                );
            },
            minWidth: "250px",
            maxWidth: "350px",
            wrap: true
        },
        {
            name: "Requested By",
            selector: (r) => r.requested_by_name || r.sales_agent_id,
            minWidth: "140px",
            maxWidth: "220px",
            wrap: true
        },
        {
            name: "Date",
            selector: (r) => new Date(r.transaction_date).toLocaleDateString(),
            minWidth: "120px",
            maxWidth: "120px"
        },
        {
            name: "Status",
            cell: (row) => (
                <div className="d-flex justify-content-center align-items-center w-100">
                    {row.status === "PENDING" ? (
                        <div className="dropdown">
                            <button
                                className="btn btn-sm btn-outline-primary dropdown-toggle px-2"
                                type="button"
                                data-bs-toggle="dropdown"
                            >
                                Actions
                            </button>

                            <ul className="dropdown-menu">
                                <li>
                                    <button
                                        className="dropdown-item text-success"
                                        onClick={() => openApproveModal(row)}
                                        disabled={!canUpdate}
                                        style={{ opacity: !canUpdate ? 0.5 : 1, cursor: !canUpdate ? "not-allowed" : "pointer" }}
                                    >
                                        Approve
                                    </button>
                                </li>
                                <li>
                                    <button
                                        className="dropdown-item text-danger"
                                        onClick={() => openRejectModal(row)}
                                        disabled={!canUpdate}
                                        style={{ opacity: !canUpdate ? 0.5 : 1, cursor: !canUpdate ? "not-allowed" : "pointer" }}
                                    >
                                        Reject
                                    </button>
                                </li>
                            </ul>
                        </div>
                    ) : (
                        <span
                            className={`badge ${row.status === "APPROVED"
                                ? "badge-soft-success"
                                : "badge-soft-danger"
                                }`}
                        >
                            {row.status}
                        </span>
                    )}
                </div >
            ),
            width: "130px",
            center: true,
        }

        ,
        {
            name: "Action",
            cell: (r) => (
                <div className="d-flex action-item">
                    <button
                        className="dropdown-item d-flex align-items-center "
                        data-bs-toggle="modal"
                        data-bs-target="#view_modal"
                        onClick={() => openViewModal(r)}
                        title="View"
                    >
                        <i className="isax isax-eye"></i>
                    </button>
                </div>
            ),
            width: "90px",
            center: true,
            ignoreRowClick: true,
        }

        ,
    ];

    return (
        <div className="page-wrapper">
            <div className="content content-two">
                <div className="card">
                    <div className="card-header d-flex align-items-center justify-content-between">
                        <h5 className="mb-0"><i className="isax isax-document-text5 me-2"></i>Collateral Requests</h5>
                    </div>
                    <div className="card-body">
                        <div className="d-flex align-items-center justify-content-between flex-wrap gap-3 mb-2">
                            <div className="d-flex align-items-center flex-wrap gap-2">
                                <div className="position-relative">
                                    <input
                                        type="text"
                                        className="form-control ps-5"
                                        placeholder="Search requests..."
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                    />
                                    <i className="isax isax-search-normal position-absolute top-50 start-0 translate-middle-y ms-3 text-muted"></i>
                                </div>
                                <button
                                    className="btn btn-outline-white fw-normal d-inline-flex align-items-center"
                                    type="button"
                                    data-bs-toggle="offcanvas"
                                    data-bs-target="#customcanvas"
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
                                    <div className="dropdown">
                                        <button
                                            className="btn btn-primary dropdown-toggle"
                                            type="button"
                                            id="tabDropdown"
                                            data-bs-toggle="dropdown"
                                            aria-expanded="false"
                                        >
                                            {filterStatus === "Pending" ? "Pending" : filterStatus === "All" ? "All" : filterStatus === "Approved" ? "Approved" : filterStatus === "Rejected" ? "Rejected" : "Select Status"}
                                        </button>
                                        <ul className="dropdown-menu" aria-labelledby="tabDropdown">
                                            <li>
                                                <button className="dropdown-item" onClick={() => fetchRequests(null)}>
                                                    All
                                                </button>
                                            </li>
                                            <li>
                                                <button className="dropdown-item" onClick={() => fetchRequests("Pending")}>
                                                    Pending
                                                </button>
                                            </li>

                                            <li>
                                                <button className="dropdown-item" onClick={() => fetchRequests("Approved")}>
                                                    Approved
                                                </button>
                                            </li>
                                            <li>
                                                <button className="dropdown-item" onClick={() => fetchRequests("Rejected")}>
                                                    Rejected
                                                </button>
                                            </li>
                                        </ul>
                                    </div>

                                </div>
                            </div>
                        </div>

                        <div className="table-responsive" style={{ overflowX: 'auto', padding: 0 }}>
                            <DataTable
                                className="vaata-datatable"
                                columns={columns}
                                data={filteredData}
                                dense
                                pagination
                                highlightOnHover
                                striped
                                persistTableHead
                                customStyles={customStyles}
                            />
                        </div>
                    </div>
                </div>
            </div>


            {/* Reject Modal */}
            <div className="modal fade" id="reject_modal" tabIndex="-1" aria-hidden="true" data-bs-backdrop="static">
                <div className="modal-dialog modal-dialog-centered">
                    <div className="modal-content">
                        <div className="modal-header">
                            <h4 className="modal-title">Reject Request</h4>
                            <button
                                type="button"
                                className="btn-close btn-close-modal custom-btn-close"
                                data-bs-dismiss="modal"
                                aria-label="Close"
                                onClick={resetRejectForm}
                            >
                                <i className="fa-solid fa-x" />
                            </button>
                        </div>
                        <div className="modal-body">
                            <p>
                                Rejecting request {selectedRequest ? `#${selectedRequest.id} — ${selectedRequest.collateral_name}` : ""}
                            </p>
                            <div className="mb-0">
                                <label className="form-label">Reason <span style={{ color: 'red' }}>*</span></label>
                                <textarea
                                    className="form-control"
                                    value={rejectReason}
                                    onChange={(e) => {
                                        setRejectReason(e.target.value);
                                        if (rejectReasonError) {
                                            setRejectReasonError("");
                                        }
                                    }}
                                />
                                {rejectReasonError && (
                                    <div style={{ color: 'red', fontSize: '0.875rem', marginTop: '0.25rem' }}>
                                        {rejectReasonError}
                                    </div>
                                )}
                            </div>
                        </div>
                        <div className="modal-footer d-flex align-items-center justify-content-end">
                            <button className="btn btn-outline-white" data-bs-dismiss="modal" onClick={resetRejectForm}>Cancel</button>
                            <button className="btn btn-primary" onClick={confirmReject}>Confirm Reject</button>
                        </div>
                    </div>
                </div>
            </div>

            {/* View Request Modal */}
            <div className="modal fade" id="view_request_modal" tabIndex="-1" aria-hidden="true">
                <div className="modal-dialog modal-dialog-centered modal-lg">
                    {viewRequest && (
                        <div className="modal-content">
                            <div className="modal-header">
                                <h5 className="modal-title">Request Details: {viewRequest.transaction_id}</h5>
                                <button className="btn-close" data-bs-dismiss="modal"></button>
                            </div>
                            <div className="modal-body">
                                {/* Request Details Card */}
                                <div className="card mb-3 border-0 shadow-sm">
                                    <div className="card-body">
                                        <div className="row">
                                            <div className="col-md-6">
                                                <p><strong>Status:</strong> <span className="badge bg-secondary">{viewRequest.status}</span></p>
                                                <p><strong>Requested By:</strong> {viewRequest.requested_by_name} ({viewRequest.sales_agent_id})</p>
                                                <p className="mb-0"><strong>Date:</strong> {new Date(viewRequest.transaction_date).toLocaleDateString()}</p>
                                            </div>
                                            <div className="col-md-6">
                                                <p><strong>Notes:</strong> {viewRequest.notes || '-'}</p>
                                                {viewRequest.status === 'REJECTED' && (
                                                    <p className="text-danger"><strong>Reject Reason:</strong> {viewRequest.reject_reason}</p>
                                                )}
                                                {viewRequest.status === 'APPROVED' && (
                                                    <p className="mb-0 text-success"><strong>Approved By:</strong> {viewRequest.approved_by_name}</p>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <h6>Items</h6>
                                <div className="table-responsive">
                                    <table className="table table-bordered table-sm">
                                        <thead>
                                            <tr>
                                                <th>#</th>
                                                <th>Collateral</th>
                                                <th>Type</th>
                                                <th>Quantity</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {(typeof viewRequest.items === 'string' ? JSON.parse(viewRequest.items) : viewRequest.items || []).map((item, idx) => (
                                                <tr key={idx}>
                                                    <td>{idx + 1}</td>
                                                    <td>{item.name || item.collateral_id}</td>
                                                    <td>{item.type}</td>
                                                    <td>{item.qty}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                            <div className="modal-footer">
                                <button
                                    type="button"
                                    className="btn btn-outline-white me-3"
                                    data-bs-dismiss="modal">Close</button>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Approve Modal */}
            <div className="modal fade" id="approve_modal" tabIndex="-1" aria-hidden="true">
                <div className="modal-dialog modal-dialog-centered modal-sm">
                    <div className="modal-content">
                        <div className="modal-body text-center">
                            <div className="mb-3">
                                <img src="assets/img/icons/confirme.svg" alt="confirm" width="50" />
                            </div>
                            <h6 className="mb-1">Approve Request</h6>
                            <p>
                                Are you sure you want to approve request <br />
                                <strong>{approveRequest ? `#${approveRequest.transaction_id}` : ""}</strong>?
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
                                    className="btn btn-success"
                                    onClick={confirmApprove}
                                >
                                    Yes, Approve
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Delete Modal */}
                <div className="modal fade" id="delete_request_modal" tabIndex="-1" aria-hidden="true">
                    <div className="modal-dialog modal-dialog-centered modal-sm">
                        <div className="modal-content">
                            <div className="modal-body text-center">
                                <div className="mb-3">
                                    <img src="assets/img/icons/delete.svg" alt="delete" />
                                </div>
                                <h6 className="mb-1">Delete Request</h6>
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
                                        onClick={confirmDelete}
                                    >
                                        Yes, Delete
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* View Request Modal */}
                <div className="modal fade" id="view_request_modal" tabIndex="-1" aria-hidden="true">
                    <div className="modal-dialog modal-dialog-centered modal-lg">
                        {viewRequest && (
                            <div className="modal-content">
                                <div className="modal-header">
                                    <h5 className="modal-title">Request Details: {viewRequest.transaction_id}</h5>
                                    <button className="btn-close" data-bs-dismiss="modal"></button>
                                </div>
                                <div className="modal-body">
                                    <div className="row mb-3">
                                        <div className="col-md-6">
                                            <p><strong>Status:</strong> <span className="badge bg-secondary">{viewRequest.status}</span></p>
                                            <p><strong>Requested By:</strong> {viewRequest.requested_by_name} ({viewRequest.sales_agent_id})</p>
                                            <p><strong>Date:</strong> {new Date(viewRequest.transaction_date).toLocaleDateString()}</p>
                                        </div>
                                        <div className="col-md-6">
                                            <p><strong>Notes:</strong> {viewRequest.notes || '-'}</p>
                                            {viewRequest.status === 'REJECTED' && (
                                                <p className="text-danger"><strong>Reject Reason:</strong> {viewRequest.reject_reason}</p>
                                            )}
                                            {viewRequest.status === 'APPROVED' && (
                                                <p className="text-success"><strong>Approved By:</strong> {viewRequest.approved_by_name}</p>
                                            )}
                                        </div>
                                    </div>

                                    <h6>Items</h6>
                                    <div className="table-responsive">
                                        <table className="table table-bordered table-sm">
                                            <thead>
                                                <tr>
                                                    <th>#</th>
                                                    <th>Collateral</th>
                                                    <th>Type</th>
                                                    <th>Quantity</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {(typeof viewRequest.items === 'string' ? JSON.parse(viewRequest.items) : viewRequest.items || []).map((item, idx) => (
                                                    <tr key={idx}>
                                                        <td>{idx + 1}</td>
                                                        <td>{item.name || item.collateral_id}</td>
                                                        <td>{item.type}</td>
                                                        <td>{item.qty}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                                <div className="modal-footer">
                                    <button className="btn btn-secondary" data-bs-dismiss="modal">Close</button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Approve Modal */}
                <div className="modal fade" id="approve_modal" tabIndex="-1" aria-hidden="true">
                    <div className="modal-dialog modal-dialog-centered modal-sm">
                        <div className="modal-content">
                            <div className="modal-body text-center">
                                <div className="mb-3">
                                    <img src="assets/img/icons/confirme.svg" alt="confirm" width="50" />
                                </div>
                                <h6 className="mb-1">Approve Request</h6>
                                <p>
                                    Are you sure you want to approve request <br />
                                    <strong>{approveRequest ? `#${approveRequest.transaction_id}` : ""}</strong>?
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
                                        className="btn btn-success"
                                        onClick={confirmApprove}
                                    >
                                        Yes, Approve
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Delete Modal */}
                <div className="modal fade" id="delete_request_modal" tabIndex="-1" aria-hidden="true">
                    <div className="modal-dialog modal-dialog-centered modal-sm">
                        <div className="modal-content">
                            <div className="modal-body text-center">
                                <div className="mb-3">
                                    <img src="assets/img/icons/delete.svg" alt="delete" />
                                </div>
                                <h6 className="mb-1">Delete Request</h6>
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
                                        onClick={confirmDelete}
                                    >
                                        Yes, Delete
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Start Filter Offcanvas */}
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
                    <form onSubmit={(e) => { e.preventDefault(); applyOffcanvasFilter(); }}>
                        <div className="mb-3">
                            <label className="form-label">Requested ID</label>
                            <Select
                                options={uniqueRequestedIds.map((id) => ({
                                    value: id,
                                    label: id,
                                }))}
                                value={
                                    tempRequestedIds.map((id) => ({
                                        value: id,
                                        label: id,
                                    }))
                                }
                                onChange={(selected) =>
                                    setTempRequestedIds(selected ? selected.map((s) => s.value) : [])
                                }
                                isMulti
                                closeMenuOnSelect={false}
                                placeholder="Select Requested ID..."
                                styles={filterSelectStyles}
                            />
                        </div>

                        <div className="mb-3">
                            <label className="form-label">Requested By</label>
                            <Select
                                options={uniqueRequestedBy.map((name) => ({
                                    value: name,
                                    label: name,
                                }))}
                                value={
                                    tempRequestedBy.map((name) => ({
                                        value: name,
                                        label: name,
                                    }))
                                }
                                onChange={(selected) =>
                                    setTempRequestedBy(selected ? selected.map((s) => s.value) : [])
                                }
                                isMulti
                                closeMenuOnSelect={false}
                                placeholder="Select Requested By..."
                                styles={filterSelectStyles}
                            />
                        </div>

                        <div className="mb-3">
                            <label className="form-label">Status</label>
                            <Select
                                options={uniqueStatuses.map((s) => ({
                                    value: s,
                                    label: s,
                                }))}
                                value={tempStatuses.map((s) => ({
                                    value: s,
                                    label: s,
                                }))}
                                onChange={(selected) =>
                                    setTempStatuses(selected ? selected.map((s) => s.value) : [])
                                }
                                isMulti
                                closeMenuOnSelect={false}
                                placeholder="Select Status..."
                                styles={filterSelectStyles}
                            />
                        </div>


                        <div className="offcanvas-footer">
                            <div className="row g-2">
                                <div className="col-6">
                                    <button type="button" className="btn btn-outline-white w-100" onClick={resetOffcanvasFilter}>
                                        Reset
                                    </button>
                                </div>
                                <div className="col-6">
                                    <button
                                        type="submit"
                                        className="btn btn-primary w-100"
                                        data-bs-dismiss="offcanvas"
                                    >
                                        Submit
                                    </button>
                                </div>
                            </div>
                        </div>
                    </form>
                </div>
            </div>
            {/* End Filter Offcanvas */}
        </div >
    );
};

export default CollateralRequests;
