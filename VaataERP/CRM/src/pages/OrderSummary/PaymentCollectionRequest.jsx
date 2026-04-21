import React, { useEffect, useState } from "react";
import axios from "axios";
import DataTable from "react-data-table-component";
import { showSuccessToast, showErrorToast } from "../../utils/customToast";

const PaymentCollectionRequest = () => {
    const [requests, setRequests] = useState([]);
    const [loading, setLoading] = useState(false);
    const [rejectModal, setRejectModal] = useState({ show: false, id: null, reason: "" });
    const [approveModal, setApproveModal] = useState({ show: false, id: null });
    const [viewModal, setViewModal] = useState({ show: false, data: null });

    // Fetch Requests
    const fetchRequests = async () => {
        setLoading(true);
        try {
            const res = await axios.get("http://localhost:7000/api/payment-requests", { withCredentials: true });
            if (res.data?.success) {
                setRequests(res.data.data);
            }
        } catch (err) {
            console.error(err);
            showErrorToast(err.response?.data?.message || "Error fetching requests");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchRequests();
    }, []);

    const [approving, setApproving] = useState(false);

    // Approve Handler - Open Modal
    const handleApprove = (id) => {
        setApproveModal({ show: true, id });
    };

    // Confirm Approve
    const handleConfirmApprove = async () => {
        if (!approveModal.id) return showErrorToast("Invalid Request ID");

        setApproving(true);
        try {
            await axios.put(`http://localhost:7000/api/payment-requests/${approveModal.id}/approve`, {}, { withCredentials: true });
            showSuccessToast("Request approved successfully");
            setApproveModal({ show: false, id: null });
            fetchRequests();
        } catch (err) {
            console.error(err);
            showErrorToast(err.response?.data?.message || "Failed to approve");
        } finally {
            setApproving(false);
        }
    };

    // Reject Handler
    const handleRejectSubmit = async () => {
        if (!rejectModal.reason) return showErrorToast("Please provide a rejection reason");

        try {
            await axios.put(`http://localhost:7000/api/payment-requests/${rejectModal.id}/reject`, { reason: rejectModal.reason }, { withCredentials: true });
            showSuccessToast("Request rejected");
            setRejectModal({ show: false, id: null, reason: "" });
            fetchRequests();
        } catch (err) {
            showErrorToast(err.response?.data?.message || "Failed to reject");
        }
    };

    const formatStatusText = (text) => {
        if (!text) return "-";
        return String(text)
            .trim()
            .replace(/_/g, " ")
            .toLowerCase()
            .split(" ")
            .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
            .join(" ");
    };

    const customStyles = {
        table: {
            style: {
                border: "1px solid #e5e7eb",
                borderRadius: "8px",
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
                "&:hover": { backgroundColor: "#f9fafb", minHeight: "35px" },
            },
        },
        cells: { style: { paddingTop: "12px", paddingBottom: "12px" } },
        pagination: {
            style: {
                borderTop: "1px solid #e5e7eb",
                backgroundColor: "#fff",
                padding: "10px",
            },
        },
    };

    const columns = [
        {
            name: "Order ID",
            selector: (row) => row.order_id,
            sortable: true,
            width: "150px",
            cell: (row) => (
                <span className="chip-dark-primary">
                    {row.order_id}
                </span>
            ),
        },
        {
            name: "Customer ID",
            selector: (row) => row.customer_id,
            sortable: true,
            width: "150px",
        },
        {
            name: "Amount",
            selector: (row) => `₹${row.amount}`,
            sortable: true,
            width: "120px",
            cell: (row) => <span className="fw-bold text-success">₹{row.amount}</span>
        },
        {
            name: "Method",
            selector: (row) => row.payment_method,
            sortable: true,
            width: "120px",
        },
        {
            name: "Date",
            selector: (row) => new Date(row.payment_date).toLocaleDateString(),
            sortable: true,
            width: "120px",
        },
        {
            name: "Proof",
            width: "120px",
            cell: (row) => (
                row.payment_proof ? (
                    <a href={`http://localhost:5000/${row.payment_proof}`} target="_blank" rel="noreferrer" className="text-primary text-decoration-underline">
                        View Proof
                    </a>
                ) : <span className="text-muted">No Proof</span>
            ),
        },
        {
            name: "Collected By",
            selector: (row) => row.collected_by_name,
            sortable: true,
            width: "150px",
        },
        {
            name: "Status",
            width: "140px",
            cell: (row) => {
                let className = "";
                const status = row.status?.toUpperCase();
                if (status === 'APPROVED') className = "chip-dark-success";
                else if (status === 'REJECTED') className = "chip-dark-danger";
                else className = "chip-dark-warning";

                return <span className={className}>{formatStatusText(row.status)}</span>;
            },
            sortable: true,
        },
        {
            name: "Rejection Reason",
            selector: (row) => row.rejection_reason || "-",
            wrap: true,
            grow: 2,
            minWidth: "150px",
        },
        {
            name: "Decision",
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
                                        onClick={() => handleApprove(row.id)}
                                    >
                                        Approve
                                    </button>
                                </li>
                                <li>
                                    <button
                                        className="dropdown-item text-danger"
                                        onClick={() => setRejectModal({ show: true, id: row.id, reason: "" })}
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
                </div>
            ),
            width: "130px",
            center: true,
        },
        {
            name: "Actions",
            width: "90px",
            cell: (row) => (
                <div className="d-flex action-item justify-content-center">
                    <button className="dropdown-item d-flex align-items-center justify-content-center" style={{ cursor: "pointer" }} onClick={() => setViewModal({ show: true, data: row })} title="View">
                        <i className="isax isax-eye"></i>
                    </button>
                </div>
            ),
        },
    ];

    return (
        <div className="page-wrapper">
            <div className="content content-two">
                <div className="card">
                    <div className="card-header d-flex align-items-center justify-content-between">
                        <h5 className="mb-0"><i className="isax isax-money-recive me-2"></i>Payment Requests</h5>
                    </div>
                    <div className="card-body">
                        <DataTable
                            columns={columns}
                            data={requests}
                            pagination
                            progressPending={loading}
                            progressComponent={
                                <div className="text-center py-4">
                                    <div className="spinner-border text-primary" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    <p className="mt-2 text-muted">Fetching Payment Requests Data...</p>
                                </div>
                            }
                            noDataComponent={
                                loading ? (
                                    <div className="text-center py-4">
                                        <div className="spinner-border text-primary" role="status">
                                            <span className="visually-hidden">Loading...</span>
                                        </div>
                                        <p className="mt-2 text-muted">Loading data...</p>
                                    </div>
                                ) : (
                                    <div className="text-center py-4">
                                        <p className="text-muted">No payment requests found</p>
                                    </div>
                                )
                            }
                            customStyles={customStyles}
                            striped
                            responsive
                        />
                    </div>
                </div>
            </div>

            {/* Reject Modal */}
            {rejectModal.show && (
                <>
                    <div className="modal-backdrop fade show"></div>
                    <div className="modal fade show d-block" tabIndex="-1">
                        <div className="modal-dialog modal-dialog-centered">
                            <div className="modal-content">
                                <div className="modal-header">
                                    <h5 className="modal-title">Reject Request</h5>
                                    <button type="button" className="btn-close" onClick={() => setRejectModal({ show: false, id: null, reason: "" })}></button>
                                </div>
                                <div className="modal-body">
                                    <label className="form-label">Rejection Reason</label>
                                    <textarea
                                        className="form-control"
                                        rows="3"
                                        value={rejectModal.reason}
                                        onChange={(e) => setRejectModal({ ...rejectModal, reason: e.target.value })}
                                    ></textarea>
                                </div>
                                <div className="modal-footer">
                                    <button type="button" className="btn btn-secondary" onClick={() => setRejectModal({ show: false, id: null, reason: "" })}>Cancel</button>
                                    <button type="button" className="btn btn-danger" onClick={handleRejectSubmit}>Confirm Reject</button>
                                </div>
                            </div>
                        </div>
                    </div>
                </>
            )}

            {/* Approve Modal */}
            {approveModal.show && (
                <>
                    <div className="modal-backdrop fade show"></div>
                    <div className="modal fade show d-block" tabIndex="-1">
                        <div className="modal-dialog modal-dialog-centered">
                            <div className="modal-content">
                                <div className="modal-header">
                                    <h5 className="modal-title">Approve Request</h5>
                                    <button type="button" className="btn-close" onClick={() => setApproveModal({ show: false, id: null })}></button>
                                </div>
                                <div className="modal-body">
                                    <p>Are you sure you want to approve this payment? This will update the order status.</p>
                                </div>
                                <div className="modal-footer">
                                    <button type="button" className="btn btn-secondary" onClick={() => setApproveModal({ show: false, id: null })}>Cancel</button>
                                    <button type="button" className="btn btn-success" onClick={handleConfirmApprove} disabled={approving}>
                                        {approving ? "Approving..." : "Confirm Approve"}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </>
            )}

            {/* View Modal */}
            {viewModal.show && viewModal.data && (
                <>
                    <div className="modal-backdrop fade show"></div>
                    <div className="modal fade show d-block" tabIndex="-1">
                        <div className="modal-dialog modal-dialog-centered modal-lg">
                            <div className="modal-content">
                                <div className="modal-header">
                                    <h5 className="modal-title">Request Details</h5>
                                    <button type="button" className="btn-close" onClick={() => setViewModal({ show: false, data: null })}></button>
                                </div>
                                <div className="modal-body">
                                    {/* Header Section */}
                                    <div className="d-flex justify-content-between align-items-center mb-2 pb-2 border-bottom">
                                        <div>
                                            <small className="text-muted d-block mb-1">Order ID</small>
                                            <h4 className="mb-0 text-primary fw-bold">{viewModal.data.order_id || 'N/A'}</h4>
                                        </div>
                                        <span
                                            className={`badge ${viewModal.data.status === 'APPROVED'
                                                ? 'bg-success'
                                                : viewModal.data.status === 'REJECTED'
                                                    ? 'bg-danger'
                                                    : 'bg-warning'
                                                }`}
                                            style={{ padding: "10px 20px", fontSize: "15px" }}
                                        >
                                            {formatStatusText(viewModal.data.status)}
                                        </span>
                                    </div>

                                    {/* Side by Side Tables */}
                                    <div className="row">
                                        {/* Request Info */}
                                        <div className="col-md-6">
                                            <h6 className="mb-3 fw-bold text-primary">Request Info</h6>
                                            <div className="table-responsive">
                                                <table className="table table-bordered table-sm">
                                                    <tbody>
                                                        <tr>
                                                            <td className="bg-light fw-semibold" style={{ width: '45%' }}>Customer ID</td>
                                                            <td>{viewModal.data.customer_id || "N/A"}</td>
                                                        </tr>
                                                        <tr>
                                                            <td className="bg-light fw-semibold">Collected By</td>
                                                            <td>{viewModal.data.collected_by_name || '—'}</td>
                                                        </tr>
                                                        <tr>
                                                            <td className="bg-light fw-semibold">Request Date</td>
                                                            <td>{viewModal.data.created_at ? new Date(viewModal.data.created_at).toLocaleDateString() : new Date().toLocaleDateString()}</td>
                                                        </tr>
                                                        {viewModal.data.rejection_reason && (
                                                            <tr>
                                                                <td className="bg-light fw-semibold">Rejection Reason</td>
                                                                <td className="text-danger">{viewModal.data.rejection_reason}</td>
                                                            </tr>
                                                        )}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>

                                        {/* Payment Details */}
                                        <div className="col-md-6">
                                            <h6 className="mb-3 fw-bold text-info">Payment Details</h6>
                                            <div className="table-responsive">
                                                <table className="table table-bordered table-sm">
                                                    <tbody>
                                                        <tr>
                                                            <td className="bg-light fw-semibold" style={{ width: '45%' }}>Amount</td>
                                                            <td><strong className="text-success fw-bold">₹{viewModal.data.amount}</strong></td>
                                                        </tr>
                                                        <tr>
                                                            <td className="bg-light fw-semibold">Method</td>
                                                            <td>{viewModal.data.payment_method || '—'}</td>
                                                        </tr>
                                                        <tr>
                                                            <td className="bg-light fw-semibold">Payment Date</td>
                                                            <td>{new Date(viewModal.data.payment_date).toLocaleDateString()}</td>
                                                        </tr>
                                                        <tr>
                                                            <td className="bg-light fw-semibold">Proof</td>
                                                            <td>
                                                                {viewModal.data.payment_proof ? (
                                                                    <a href={`http://localhost:5000/${viewModal.data.payment_proof}`} target="_blank" rel="noreferrer" className="text-primary text-decoration-underline">
                                                                        View Proof
                                                                    </a>
                                                                ) : (
                                                                    <span className="text-muted">No Proof</span>
                                                                )}
                                                            </td>
                                                        </tr>
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <div className="modal-footer">
                                    <button type="button" className="btn btn-outline-secondary" onClick={() => setViewModal({ show: false, data: null })}>Close</button>
                                </div>
                            </div>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
};

export default PaymentCollectionRequest;
