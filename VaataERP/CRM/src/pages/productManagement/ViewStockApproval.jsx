import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import { showErrorToast } from "../../utils/customToast";

const ViewStockApproval = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const selectedStock = location.state?.stockData;
    const [transactionDetails, setTransactionDetails] = useState([]);
    const [loadingDetails, setLoadingDetails] = useState(false);

    useEffect(() => {
        if (selectedStock?.transaction_id) {
            fetchTransactionDetails(selectedStock.transaction_id);
        }
    }, [selectedStock]);

    const fetchTransactionDetails = async (transaction_id) => {
        setLoadingDetails(true);
        try {
            const res = await axios.get(`http://localhost:7000/api/stocks/details/${transaction_id}`, { withCredentials: true });
            setTransactionDetails(res.data.data || []);
        } catch (err) {
            console.error("Error fetching transaction details:", err);
            showErrorToast("Failed to fetch transaction details");
        } finally {
            setLoadingDetails(false);
        }
    };

    if (!selectedStock) {
        return (
            <div className="page-wrapper">
                <div className="content">
                    <div className="alert alert-warning">
                        No stock data found. <button className="btn btn-link" onClick={() => navigate(-1)}>Go Back</button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="page-wrapper">
            <div className="content content-two">
                <div className="row">
                    <div className="col-xl-12">
                        {/* Main Card */}
                        <div className="card bg-light customer-details-info position-relative overflow-hidden">
                            <div className="card-body position-relative z-1">
                                <div className="row">
                                    {/* Header Section */}
                                    <div className="col-12 col-md-4">
                                        <div className="d-flex align-items-center justify-content-between mb-3 flex-wrap gap-3">
                                            <div className="d-flex align-items-center gap-3">
                                                <div className="avatar avatar-xxl rounded-circle flex-shrink-0 bg-white d-flex align-items-center justify-content-center text-primary fs-24 fw-bold border border-2 border-white" style={{ width: "80px", height: "80px" }}>
                                                    {selectedStock.agent_name ? selectedStock.agent_name.charAt(0).toUpperCase() : "A"}
                                                </div>
                                                <div>

                                                    <h6 className="mb-1 text-capitalize">
                                                        {selectedStock.agent_name || "Unknown Agent"}
                                                    </h6>
                                                    <p className="text-muted mb-2 fs-13">
                                                        Agent ID: {selectedStock.sales_agent_id}
                                                    </p>
                                                    <p><span
                                                        className={`badge badge-sm badge-soft-success d-inline-flex align-items-center mb-1 ${selectedStock?.status === "APPROVED"
                                                            ? "bg-success-subtle text-success"
                                                            : selectedStock?.status === "REJECTED"
                                                                ? "bg-danger-subtle text-danger"
                                                                : "bg-warning-subtle text-warning"
                                                            }`}
                                                    >
                                                        {selectedStock?.status || "---"}
                                                    </span></p>
                                                </div>
                                            </div>

                                        </div>
                                    </div>
                                    {/* Details Section */}
                                    <div className="col-12 col-md-8">
                                        <div className="card shadow-sm mb-0 bg-white">
                                            <div className="card-header bg-cust-vaata text-white fw-semibold">
                                                <p className="mb-0 fs-14 fw-medium">
                                                    <span className="fw-semibold">Transaction ID:</span> &nbsp;
                                                    {selectedStock.transaction_id}
                                                </p>
                                            </div>
                                            <div className="card-body border-0 shadow-none">
                                                <div className="row">
                                                    <div className="col-md-6">
                                                        <div className="mb-1 fs-14 d-flex align-items-center">
                                                            <i className="isax isax-calendar text-primary fs-14 me-2" />
                                                            <small className="text-muted d-block">Transaction Date</small>
                                                        </div>
                                                        <p className="fw-semibold text-black">
                                                            {selectedStock.transaction_date || "-"}
                                                        </p>
                                                    </div>

                                                    <div className="col-md-6">
                                                        <div className="mb-1 fs-14 d-flex align-items-center">
                                                            <i className="isax isax-arrow-swap-horizontal text-primary fs-14 me-2" />
                                                            <small className="text-muted d-block">Transaction Type</small>
                                                        </div>
                                                        <p className={`fw-bold ${selectedStock.type === 'IN' ? 'text-success' : 'text-danger'}`}>
                                                            {selectedStock.type === 'IN' ? 'STOCK IN (Add)' : 'STOCK OUT (Deduct)'}
                                                        </p>
                                                    </div>

                                                    <div className="col-md-6">
                                                        <div className="mb-1 fs-14 d-flex align-items-center">
                                                            <i className="isax isax-user-edit text-info fs-14 me-2" />
                                                            <small className="text-muted d-block">
                                                                {selectedStock?.status === "REJECTED" ? "Rejected By" : "Approved By"}
                                                            </small>
                                                        </div>
                                                        <p className="fw-semibold text-black">
                                                            {selectedStock?.approved_by || selectedStock?.rejected_by || "-"}
                                                        </p>
                                                    </div>

                                                    {selectedStock?.status === "REJECTED" && (
                                                        <div className="col-md-6 mb-4">
                                                            <div className="mb-1 fs-14 d-flex align-items-center">
                                                                <i className="isax isax-info-circle text-danger fs-14 me-2" />
                                                                <small className="text-muted d-block">Rejection Reason</small>
                                                            </div>
                                                            <p className="fw-semibold text-danger">
                                                                {selectedStock?.reject_reason || "No reason provided"}
                                                            </p>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Products Table Card */}
                        <div className="card table-info">
                            <div className="card-body">
                                <h6 className="pb-3 mb-3 border-1 border-bottom border-gray">
                                    Product Details
                                </h6>

                                {loadingDetails ? (
                                    <div className="text-center py-4">
                                        <div className="spinner-border text-primary" role="status">
                                            <span className="visually-hidden">Loading...</span>
                                        </div>
                                        <p className="mt-2 text-muted">Loading products...</p>
                                    </div>
                                ) : (
                                    <div className="table-responsive table-nowrap">
                                        <table className="table border m-0">
                                            <thead className="table-light">
                                                <tr>
                                                    <th>#</th>
                                                    <th>Product Code</th>
                                                    <th>Product Name</th>
                                                    <th>Quantity</th>
                                                    <th>Remarks</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {transactionDetails.length > 0 ? (
                                                    transactionDetails.map((item, index) => (
                                                        <tr key={index}>
                                                            <td>{index + 1}</td>
                                                            <td>{item.product_code}</td>
                                                            <td>{item.product_name}</td>
                                                            <td className="fw-semibold">{item.quantity}</td>
                                                            <td>{item.remarks || "-"}</td>
                                                        </tr>
                                                    ))
                                                ) : (
                                                    <tr>
                                                        <td colSpan="5" className="text-center py-3">
                                                            No products found.
                                                        </td>
                                                    </tr>
                                                )}
                                            </tbody>
                                            {transactionDetails.length > 0 && (
                                                <tfoot className="table-light">
                                                    <tr>
                                                        <td colSpan="3" className="text-end fw-bold">Total Quantity:</td>
                                                        <td className="fw-bold">
                                                            {transactionDetails.reduce((sum, item) => sum + (item.quantity || 0), 0)}
                                                        </td>
                                                        <td></td>
                                                    </tr>
                                                </tfoot>
                                            )}
                                        </table>
                                    </div>
                                )}
                            </div>
                        </div>

                    </div>
                </div>
            </div>
        </div>
    );
};

export default ViewStockApproval;
