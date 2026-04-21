import React, { useEffect, useState } from "react";
import axios from "axios";
import DataTable from "react-data-table-component";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import { showSuccessToast, showErrorToast } from "../../utils/customToast";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import Select from "react-select";



const PaymentCollection = () => {
    const [payments, setPayments] = useState([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [dataLoaded, setDataLoaded] = useState(false);

    const [selectedPayment, setSelectedPayment] = useState(null);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);
    const [showFilter, setShowFilter] = useState(false);

    const [filterCustomerId, setFilterCustomerId] = useState([]);
    const [filterPaymentMethod, setFilterPaymentMethod] = useState([]);

    const [filterFromDate, setFilterFromDate] = useState("");
    const [filterToDate, setFilterToDate] = useState("");
    const [filterAgent, setFilterAgent] = useState([]);
    const [filterStatus, setFilterStatus] = useState([]);
    const [filterDateRange, setFilterDateRange] = useState([null, null]);
    const [filterStartDate, filterEndDate] = filterDateRange;

    const [tempAgent, setTempAgent] = useState([]);
    const [tempStatus, setTempStatus] = useState([]);
    const [tempDateRange, setTempDateRange] = useState([null, null]);
    const [availableOrders, setAvailableOrders] = useState([]);

    // Add Payment Modal State
    const [showAddModal, setShowAddModal] = useState(false);
    const [orderIdSearch, setOrderIdSearch] = useState("");
    const [foundOrder, setFoundOrder] = useState(null);
    const [paymentForm, setPaymentForm] = useState({
        amount: "",
        payment_method: "Cash",
        notes: "",
        payment_proof: null
    });

    // Fetch orders for payment collection
    const fetchAvailableOrders = async () => {
        try {
            const res = await axios.get("http://localhost:7000/api/orders?limit=100", { withCredentials: true }); // Fetch recent orders
            if (res.data?.success) {
                // Filter orders that are not fully paid if possible, or just show all
                setAvailableOrders(res.data.data);
            }
        } catch (err) {
            console.error("Error fetching orders", err);
        }
    };

    useEffect(() => {
        if (showAddModal) {
            fetchAvailableOrders();
        }
    }, [showAddModal]);

    const handleOrderSelect = (selectedOption) => {
        if (!selectedOption) {
            setFoundOrder(null);
            setPaymentForm(prev => ({ ...prev, amount: "" }));
            return;
        }

        const order = availableOrders.find(o => o.id === selectedOption.value);
        if (order) {
            setFoundOrder(order);
            // Default amount to total if pending
            setPaymentForm(prev => ({ ...prev, amount: order.total }));
        }
    };
    const [employees, setEmployees] = useState([
        { id: 1, name: "Agent A" },
        { id: 2, name: "Agent B" },
        { id: 3, name: "Agent C" },
    ]);



    const handleCollectPayment = async () => {
        if (!foundOrder) return showErrorToast("Please search and select an order first");
        if (!paymentForm.amount || paymentForm.amount <= 0) return showErrorToast("Enter valid amount");

        try {
            const formData = new FormData();
            formData.append("order_id", foundOrder.id);
            formData.append("amount", paymentForm.amount);
            formData.append("payment_method", paymentForm.payment_method);
            formData.append("notes", paymentForm.notes);

            if (paymentForm.payment_proof) {
                formData.append("payment_proof", paymentForm.payment_proof);
            }

            await axios.post("http://localhost:7000/api/payment-requests/create", formData, {
                headers: { "Content-Type": "multipart/form-data" },
                withCredentials: true
            });

            showSuccessToast("Payment request submitted successfully");
            setShowAddModal(false);
            setFoundOrder(null);
            setOrderIdSearch("");
            setPaymentForm({ amount: "", payment_method: "Cash", notes: "", payment_proof: null });
            fetchPayments();
        } catch (err) {
            showErrorToast(err.response?.data?.message || "Failed to collect payment");
        }
    };


    const applyFilters = () => {
        setFilterAgent(tempAgent);
        setFilterStatus(tempStatus);
        setFilterDateRange(tempDateRange);
    };

    const resetFilters = () => {
        setTempAgent([]);
        setTempStatus([]);
        setTempDateRange([null, null]);
        setFilterAgent([]);
        setFilterStatus([]);
        setFilterDateRange([null, null]);
    };


    // ---------------- Fetch Payments ----------------
    const fetchPayments = async () => {
        setDataLoaded(false);
        try {
            const res = await axios.get("http://localhost:7000/api/payments", { withCredentials: true });
            setPayments(res.data?.data || []);

            // Dummy data (removed)
            // setPayments(dummyPayments);
        } catch (err) {
            showErrorToast("Error fetching payments");
        } finally {
            setDataLoaded(true);
        }
    };

    useEffect(() => {
        fetchPayments();
    }, []);

    // ---------------- Search Filter ----------------
    const filteredData = payments.filter((item) => {
        const matchesSearch =
            item.customer_id
                ?.toLowerCase()
                .includes(searchTerm.toLowerCase()) ||
            item.payment_id
                ?.toLowerCase()
                .includes(searchTerm.toLowerCase());

        const matchesCustomer =
            filterCustomerId.length === 0 ||
            filterCustomerId.includes(item.customer_id);

        const matchesMethod =
            filterPaymentMethod.length === 0 ||
            filterPaymentMethod.includes(item.payment_method);


        const paymentDate = item.payment_date
            ? new Date(item.payment_date)
            : null;

        const matchesFromDate =
            !filterFromDate ||
            (paymentDate && paymentDate >= new Date(filterFromDate));

        const matchesToDate =
            !filterToDate ||
            (paymentDate && paymentDate <= new Date(filterToDate));

        return (
            matchesSearch &&
            matchesCustomer &&
            matchesMethod &&
            matchesFromDate &&
            matchesToDate
        );
    });


    // ---------------- Delete ----------------
    const handleDelete = async () => {
        if (!selectedPayment) return;

        try {
            await axios.delete(`http://localhost:7000/api/payments/${selectedPayment.id}`, { withCredentials: true });
            showSuccessToast("Payment deleted successfully");
            fetchPayments();
        } catch (err) {
            showErrorToast("Delete failed");
        }
    };


    // ---------------- Columns ----------------
    const columns = [
        {
            name: "S.No",
            selector: (row, index) => index + 1,
            width: "80px",
        },
        {
            name: "Customer ID",
            selector: (row) => row.customer_id,
            sortable: true,
            cell: (row) => (
                <span className="chip-dark-primary">{row.customer_id}</span>
            ),
        },
        {
            name: "Payment ID",
            selector: (row) => row.payment_id,
            sortable: true,
        },
        {
            name: "Payment Date",
            selector: (row) =>
                row.payment_date
                    ? new Date(row.payment_date).toLocaleDateString()
                    : "-",
            sortable: true,
        },
        {
            name: "Amount",
            selector: (row) => row.amount,
            sortable: true,
            cell: (row) => (
                <strong className="text-success">₹ {row.amount}</strong>
            ),
        },
        {
            name: "Payment Method",
            selector: (row) => row.payment_method,
            sortable: true,
            cell: (row) => (
                <span className="chip-dark-info">
                    {row.payment_method || "N/A"}
                </span>
            ),
        },
        {
            name: "Action",
            width: "80px",
            cell: (row) => (
                <div className="d-flex action-item justify-content-center">
                    <button
                        className="dropdown-item"
                        onClick={() => {
                            setSelectedPayment(row);
                            setShowViewModal(true);
                        }}
                    >
                        <i className="isax isax-eye" />
                    </button>
                </div>
            ),
        }
        ,
    ];

    // ---------------- Custom Styles ----------------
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
                fontWeight: "600",
                fontSize: "14px",
                borderBottom: "1px solid #e5e7eb",
            },
        },
        rows: {
            style: {
                fontSize: "14px",
                "&:hover": { backgroundColor: "#f9fafb" },
            },
        },
    };

    // ---------------- Export PDF ----------------
    const exportToPDF = () => {
        const doc = new jsPDF();
        doc.text("Payment Collection", 14, 20);

        autoTable(doc, {
            startY: 30,
            head: [
                ["S.No", "Customer ID", "Payment ID", "Date", "Amount", "Method"],
            ],
            body: filteredData.map((row, i) => [
                i + 1,
                row.customer_id,
                row.payment_id,
                row.payment_date
                    ? new Date(row.payment_date).toLocaleDateString()
                    : "",
                row.amount,
                row.payment_method,
            ]),
            styles: { fontSize: 8 },
        });

        doc.save("payment_collection.pdf");
        showSuccessToast("PDF exported successfully");
    };

    // ---------------- Export Excel ----------------
    const exportToExcel = () => {
        const excelData = filteredData.map((row, i) => ({
            "S.No": i + 1,
            "Customer ID": row.customer_id,
            "Payment ID": row.payment_id,
            Date: row.payment_date
                ? new Date(row.payment_date).toLocaleDateString()
                : "",
            Amount: row.amount,
            Method: row.payment_method,
        }));

        const ws = XLSX.utils.json_to_sheet(excelData);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Payments");
        XLSX.writeFile(wb, "payment_collection.xlsx");
        showSuccessToast("Excel exported successfully");
    };

    // Add Modal JSX
    const renderAddModal = () => (
        showAddModal && (
            <>
                <div className="modal-backdrop fade show"></div>
                <div className="modal fade show d-block" tabIndex="-1">
                    <div className="modal-dialog modal-dialog-centered modal-lg">
                        <div className="modal-content">
                            <div className="modal-header">
                                <h5 className="modal-title">Submit Payment Request</h5>
                                <button type="button" className="btn-close" onClick={() => setShowAddModal(false)}></button>
                            </div>
                            <div className="modal-body">
                                {/* Select Order */}
                                <div className="mb-3">
                                    <label className="form-label">Select Order</label>
                                    <Select
                                        options={availableOrders.map(order => ({
                                            value: order.id,
                                            label: `#${order.id} - ${order.customer_name} (Total: ₹${order.total})`
                                        }))}
                                        onChange={handleOrderSelect}
                                        placeholder="Search Order..."
                                        isClearable
                                        isSearchable
                                    />
                                </div>

                                {foundOrder && (
                                    <div className="card mb-3">
                                        <div className="card-header bg-light py-2">
                                            <h6 className="mb-0 small">Order Details</h6>
                                        </div>
                                        <div className="card-body p-2">
                                            <div className="row g-2">
                                                <div className="col-6">
                                                    <small className="text-muted d-block">Order ID</small>
                                                    <small className="fw-semibold">#{foundOrder.id}</small>
                                                </div>
                                                <div className="col-6">
                                                    <small className="text-muted d-block">Customer</small>
                                                    <small className="fw-semibold">{foundOrder.customer_name}</small>
                                                </div>
                                                <div className="col-6">
                                                    <small className="text-muted d-block">Total Amount</small>
                                                    <small className="fw-bold text-success">₹{foundOrder.total}</small>
                                                </div>
                                                <div className="col-6">
                                                    <small className="text-muted d-block">Status</small>
                                                    <span className="badge badge-soft-info badge-sm">{foundOrder.processing_status || "N/A"}</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {foundOrder && (
                                    <>
                                        <div className="row">
                                            <div className="col-md-4 mb-3">
                                                <label className="form-label">Amount</label>
                                                <input
                                                    type="number"
                                                    className="form-control"
                                                    value={paymentForm.amount}
                                                    onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })}
                                                />
                                            </div>
                                            <div className="col-md-4 mb-3">
                                                <label className="form-label">Payment Method</label>
                                                <select
                                                    className="form-select"
                                                    value={paymentForm.payment_method}
                                                    onChange={(e) => setPaymentForm({ ...paymentForm, payment_method: e.target.value })}
                                                >
                                                    <option value="Cash">Cash</option>
                                                    <option value="UPI">UPI</option>
                                                    <option value="Card">Card</option>
                                                    <option value="Cheque">Cheque</option>
                                                    <option value="Bank Transfer">Bank Transfer</option>
                                                </select>
                                            </div>
                                            <div className="col-md-4 mb-3">
                                                <label className="form-label">Payment Proof</label>
                                                <input
                                                    type="file"
                                                    className="form-control"
                                                    accept="image/*"
                                                    onChange={(e) => setPaymentForm({ ...paymentForm, payment_proof: e.target.files[0] })}
                                                />
                                            </div>
                                        </div>
                                        <div className="mb-3">
                                            <label className="form-label">Notes</label>
                                            <textarea
                                                className="form-control"
                                                value={paymentForm.notes}
                                                onChange={(e) => setPaymentForm({ ...paymentForm, notes: e.target.value })}
                                            ></textarea>
                                        </div>
                                    </>
                                )}
                            </div>
                            <div className="modal-footer">
                                <button type="button" className="btn btn-outline-secondary" onClick={() => setShowAddModal(false)}>Cancel</button>
                                <button type="button" className="btn btn-primary" onClick={handleCollectPayment} disabled={!foundOrder}>Submit Request</button>
                            </div>
                        </div>
                    </div>
                </div>
            </>
        )
    );

    const renderViewModal = () => (
        showViewModal && selectedPayment && (
            <>
                <div className="modal-backdrop fade show"></div>
                <div className="modal fade show d-block" tabIndex="-1">
                    <div className="modal-dialog modal-dialog-centered modal-lg">
                        <div className="modal-content">
                            <div className="modal-header">
                                <h5 className="modal-title">Payment Details</h5>
                                <button type="button" className="btn-close" onClick={() => setShowViewModal(false)}></button>
                            </div>
                            <div className="modal-body">
                                {/* Header Section */}
                                <div className="d-flex justify-content-between align-items-center mb-2 pb-2 border-bottom">
                                    <div>
                                        <small className="text-muted d-block mb-1">Payment ID</small>
                                        <h4 className="mb-0 text-primary fw-bold">{selectedPayment.payment_id || 'N/A'}</h4>
                                    </div>
                                    <span className="badge bg-success" style={{ padding: "10px 20px", fontSize: "15px" }}>
                                        Completed
                                    </span>
                                </div>

                                {/* Side by Side Tables */}
                                <div className="row">
                                    {/* Payment Info */}
                                    <div className="col-md-6">
                                        <h6 className="mb-3 fw-bold text-primary">Payment Info</h6>
                                        <div className="table-responsive">
                                            <table className="table table-bordered table-sm">
                                                <tbody>
                                                    <tr>
                                                        <td className="bg-light fw-semibold" style={{ width: '45%' }}>Order ID</td>
                                                        <td>{selectedPayment.order_id || "N/A"}</td>
                                                    </tr>
                                                    <tr>
                                                        <td className="bg-light fw-semibold">Customer ID</td>
                                                        <td>{selectedPayment.customer_id || "N/A"}</td>
                                                    </tr>
                                                    <tr>
                                                        <td className="bg-light fw-semibold">Amount</td>
                                                        <td><strong className="text-success fw-bold">₹{selectedPayment.amount}</strong></td>
                                                    </tr>
                                                    <tr>
                                                        <td className="bg-light fw-semibold">Payment Date</td>
                                                        <td>{new Date(selectedPayment.payment_date).toLocaleDateString()}</td>
                                                    </tr>
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>

                                    {/* Additional Details */}
                                    <div className="col-md-6">
                                        <h6 className="mb-3 fw-bold text-info">Additional Details</h6>
                                        <div className="table-responsive">
                                            <table className="table table-bordered table-sm">
                                                <tbody>
                                                    <tr>
                                                        <td className="bg-light fw-semibold" style={{ width: '45%' }}>Payment Method</td>
                                                        <td>{selectedPayment.payment_method || '—'}</td>
                                                    </tr>
                                                    <tr>
                                                        <td className="bg-light fw-semibold">Collected By</td>
                                                        <td>{selectedPayment.collected_by_name || '—'} {selectedPayment.collected_by_id ? `(${selectedPayment.collected_by_id})` : ''}</td>
                                                    </tr>
                                                    <tr>
                                                        <td className="bg-light fw-semibold">Notes</td>
                                                        <td>{selectedPayment.notes || "—"}</td>
                                                    </tr>
                                                    {selectedPayment.payment_proof && (
                                                        <tr>
                                                            <td className="bg-light fw-semibold">Proof</td>
                                                            <td>
                                                                <a href={`http://localhost:7000//${selectedPayment.payment_proof}`} target="_blank" rel="noreferrer" className="text-primary text-decoration-underline">
                                                                    View Proof
                                                                </a>
                                                            </td>
                                                        </tr>
                                                    )}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                </div>

                                {/* Payment Proof Image (if exists) */}
                                {selectedPayment.payment_proof && (
                                    <div className="mt-3">
                                        <h6 className="mb-2 fw-bold">Payment Proof Preview</h6>
                                        <a href={`http://localhost:7000//${selectedPayment.payment_proof}`} target="_blank" rel="noreferrer">
                                            <img src={`http://localhost:7000//${selectedPayment.payment_proof}`} alt="Proof" className="img-fluid rounded border" style={{ maxHeight: "200px" }} />
                                        </a>
                                    </div>
                                )}
                            </div>
                            <div className="modal-footer">
                                <button type="button" className="btn btn-outline-secondary" onClick={() => setShowViewModal(false)}>Close</button>
                            </div>
                        </div>
                    </div>
                </div>
            </>
        )
    );

    return (
        <div className="page-wrapper">
            {renderAddModal()}
            {renderViewModal()}
            <div className="content content-two">
                <div className="card">
                    {/* Header */}
                    <div className="card-header d-flex align-items-center justify-content-between">
                        <h5 className="mb-0">
                            <i className="isax isax-wallet me-2"></i>Payment Collection
                        </h5>
                    </div>

                    <div className="card-body ">
                        {/* Search & Actions */}
                        <div className="mb-2">
                            <div className="d-flex align-items-center justify-content-between mb-3 flex-wrap gap-3">
                                <div className="d-flex gap-2">
                                    <div className="position-relative">
                                        <input
                                            type="text"
                                            className="form-control ps-5"
                                            placeholder="Search by Customer ID or Payment ID..."
                                            value={searchTerm}
                                            onChange={(e) => setSearchTerm(e.target.value)}
                                        />
                                        <i className="isax isax-search-normal position-absolute top-50 start-0 translate-middle-y ms-3 text-muted"></i>
                                    </div>

                                    <button
                                        className="btn btn-outline-white fw-normal d-inline-flex align-items-center"
                                        data-bs-toggle="offcanvas"
                                        data-bs-target="#payment_offcanvas"
                                    >
                                        <i className="isax isax-filter me-1"></i> Filter
                                    </button>


                                </div>

                                <div className="d-flex gap-2">
                                    <button
                                        className="btn btn-primary d-flex align-items-center"
                                        onClick={() => setShowAddModal(true)}
                                    >
                                        <i className="isax isax-add me-2"></i>Collect Payment
                                    </button>
                                    <button
                                        onClick={exportToPDF}
                                        className="btn btn-outline-danger d-flex align-items-center"
                                    >
                                        <i className="isax isax-document me-2"></i>Export PDF
                                    </button>
                                    <button
                                        onClick={exportToExcel}
                                        className="btn btn-outline-success d-flex align-items-center"
                                    >
                                        <i className="isax isax-document-text me-2"></i>
                                        Export Excel
                                    </button>
                                </div>
                            </div>
                        </div>
                        {/* Table */}
                        <DataTable
                            columns={columns}
                            data={dataLoaded ? filteredData : []}
                            keyField="id"
                            noDataComponent={dataLoaded ? "No payments found" : "Loading..."}
                            pagination
                            responsive
                            striped
                            persistTableHead
                            customStyles={customStyles}
                        />
                    </div>
                </div>
            </div>

            {/* Delete Modal */}
            <div
                className="modal fade"
                id="delete_payment_modal"
                tabIndex="-1"
                aria-hidden="true"
            >
                <div className="modal-dialog modal-dialog-centered modal-sm">
                    <div className="modal-content text-center">
                        <div className="modal-body">
                            <div className="mb-3">
                                <img src="/assets/img/icons/delete.svg" alt="delete" />
                            </div>

                            <h6 className="mb-1">Delete Payment</h6>
                            <p>Are you sure you want to delete?</p>

                            <div className="d-flex justify-content-center">
                                <button
                                    type="button"
                                    className="btn btn-outline-white me-2"
                                    data-bs-dismiss="modal"
                                >
                                    Cancel
                                </button>

                                <button
                                    type="button"
                                    className="btn btn-primary"
                                    onClick={handleDelete}
                                    data-bs-dismiss="modal"
                                >
                                    Yes, Delete
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>


            {/* Filter Offcanvas */}
            <div className="offcanvas offcanvas-offset offcanvas-end" tabIndex="-1" id="payment_offcanvas">
                <div className="offcanvas-header d-block pb-0">
                    <div className="border-bottom d-flex align-items-center justify-content-between pb-3">
                        <h6 className="offcanvas-title">Filter Collection</h6>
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
                    <form>
                        {/* CUSTOMER ID FILTER */}
                        <div className="mb-3">
                            <label className="form-label">Customer ID</label>
                            <Select
                                isMulti
                                options={payments.map((p) => ({ value: p.customer_id, label: p.customer_id }))}
                                value={
                                    filterCustomerId.length > 0
                                        ? filterCustomerId.map((id) => ({ value: id, label: id }))
                                        : []
                                }
                                onChange={(selected) =>
                                    setFilterCustomerId(selected ? selected.map((s) => s.value) : [])
                                }
                                placeholder="Select Customer..."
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
                                    menu: (base) => ({ ...base, zIndex: 9999 }),
                                }}
                            />
                        </div>

                        {/* PAYMENT METHOD FILTER */}
                        <div className="mb-3">
                            <label className="form-label">Payment Method</label>
                            <Select
                                isMulti
                                options={[...new Set(payments.map((p) => p.payment_method))].map((m) => ({
                                    value: m,
                                    label: m,
                                }))}
                                value={
                                    filterPaymentMethod.length > 0
                                        ? filterPaymentMethod.map((method) => ({ value: method, label: method }))
                                        : []
                                }
                                onChange={(selected) =>
                                    setFilterPaymentMethod(selected ? selected.map((s) => s.value) : [])
                                }
                                placeholder="Select Payment Method..."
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
                                    menu: (base) => ({ ...base, zIndex: 9999 }),
                                }}
                            />
                        </div>

                        {/* Buttons */}
                        <div className="offcanvas-footer mt-3">
                            <div className="row g-2">
                                <div className="col-6">
                                    <button
                                        type="button"
                                        className="btn btn-outline-white w-100"
                                        onClick={() => {
                                            setFilterCustomerId([]);
                                            setFilterPaymentMethod([]);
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
                                        Submit
                                    </button>
                                </div>
                            </div>
                        </div>
                    </form>
                </div>
            </div>


        </div>
    );
};

export default PaymentCollection;
