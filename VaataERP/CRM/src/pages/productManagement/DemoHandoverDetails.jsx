import React, { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import DataTable from "react-data-table-component";
import { showSuccessToast, showErrorToast } from "../../utils/customToast";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

const DemoHandoverDetails = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const { agentId, agentName, agentRole } = location.state || {};

    const [employeeDetails, setEmployeeDetails] = useState(null);
    const [handovers, setHandovers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [selectedHandover, setSelectedHandover] = useState(null);

    // Server URL
    const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:7000';

    useEffect(() => {
        if (!agentId) {
            showErrorToast("No agent selected");
            navigate("/demo-handovers");
            return;
        }
        fetchEmployeeDetails();
        fetchHandovers();
    }, [agentId]);

    const fetchEmployeeDetails = async () => {
        try {
            const res = await axios.get(`${SERVER_URL}/api/employees/get/${agentId}`, {
                withCredentials: true
            });
            if (res.data.success) {
                setEmployeeDetails(res.data.data);
            }
        } catch (err) {
            console.error("Error fetching employee details:", err);
            showErrorToast("Failed to fetch employee details");
        }
    };

    const fetchHandovers = async () => {
        try {
            setLoading(true);
            const res = await axios.get(`${SERVER_URL}/api/demo-product-handovers/all`, {
                withCredentials: true
            });
            if (res.data.success) {
                // Filter handovers for this specific agent
                const agentHandovers = res.data.data.filter(
                    (h) => h.employee_id === agentId || h.agent_id === agentId
                );
                setHandovers(agentHandovers);
            }
        } catch (err) {
            console.error("Error fetching handovers:", err);
            showErrorToast("Failed to fetch handover records");
        } finally {
            setLoading(false);
        }
    };

    const filteredHandovers = handovers.filter((item) => {
        const searchLower = search.toLowerCase();
        return (
            item.shop_name?.toLowerCase().includes(searchLower) ||
            item.owner_name?.toLowerCase().includes(searchLower) ||
            item.mobile_no?.includes(searchLower)
        );
    });

    const columns = [
        {
            name: "S.No",
            selector: (row, index) => index + 1,
            grow: 0.5,
            center: true,
        },
        {
            name: "Date",
            selector: (row) => new Date(row.handover_date).toLocaleDateString(),
            sortable: true,
            grow: 1,
            center: true,
        },
        {
            name: "Shop Name",
            selector: (row) => row.shop_name,
            sortable: true,
            grow: 1.5,
        },
        {
            name: "Owner",
            cell: (row) => (
                <div>
                    {row.owner_name}
                </div>
            ),
            grow: 1.5,
        },
        {
            name: "Products Qty",
            selector: (row) => row.total_quantity,
            sortable: true,
            center: true,
            grow: 1,
        },
        {
            name: "Status",
            cell: (row) => {
                let badgeClass = "bg-soft-warning text-warning"; // default

                if (row.status === 'Active')
                    badgeClass = "bg-soft-success text-success";

                else if (row.status === 'Returned')
                    badgeClass = "bg-soft-danger text-danger";

                else if (row.status === 'Sold')
                    badgeClass = "bg-soft-primary text-primary";

                return (
                    <span className={`badge ${badgeClass}`} style={{ fontSize: '12px' }}>
                        {row.status}
                    </span>
                );
            },
            grow: 1,
            center: true,
        },
        {
            name: "Action",
            cell: (row) => (
                <div className="d-flex action-item">
                    <button
                        className="dropdown-item d-flex align-items-center"
                        onClick={() => setSelectedHandover(row)}
                        data-bs-toggle="modal"
                        data-bs-target="#viewHandoverModal"
                    >
                        <i className="isax isax-eye"></i>
                    </button>
                </div>
            ),
            grow: 0.7,
            center: true,
        },
    ];


    const exportToExcel = () => {
        const worksheet = XLSX.utils.json_to_sheet(filteredHandovers.map(h => ({
            Date: new Date(h.handover_date).toLocaleDateString(),
            Shop: h.shop_name,
            Owner: h.owner_name,
            Mobile: h.mobile_no,
            ProductsQty: h.total_quantity,
            Status: h.status,
            Address: h.address
        })));
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Handovers");
        XLSX.writeFile(workbook, `DemoHandovers_${agentId}.xlsx`);
    };

    const exportToPDF = () => {
        const doc = new jsPDF();
        doc.text(`Demo Handovers - ${agentName || agentId}`, 20, 10);
        const tableColumn = ["S.No", "Date", "Shop", "Owner", "Mobile", "Products Qty", "Status"];
        const tableRows = [];

        filteredHandovers.forEach((row, index) => {
            const rowData = [
                index + 1,
                new Date(row.handover_date).toLocaleDateString(),
                row.shop_name,
                row.owner_name,
                row.mobile_no,
                row.total_quantity,
                row.status
            ];
            tableRows.push(rowData);
        });

        autoTable(doc, {
            head: [tableColumn],
            body: tableRows,
            startY: 20,
        });
        doc.save(`DemoHandovers_${agentId}.pdf`);
    };

    // Get role badge class based on role type
    const getRoleBadgeClass = (role) => {
        if (role === "Admin") return "bg-soft-danger text-danger";
        if (role === "Delivery Agent") return "bg-soft-info text-info";
        if (role === "Sales Agent") return "bg-soft-success text-success";
        return "bg-soft-secondary text-secondary";
    };

    // Custom styles (same as DemoHandover)
    const customStyles = {
        table: {
            style: {
                border: "1px solid #e5e7eb",
                borderRadius: "4px",
                backgroundColor: "#fff",
            },
        },
        headRow: {
            style: {
                backgroundColor: "#f9fafb",
                borderBottom: "1px solid #e5e7eb",
            },
        },
        headCells: {
            style: {
                backgroundColor: "#f9fafb",
                color: "#111827",
                fontWeight: "600",
                fontSize: "14px",
                paddingTop: "4px",
                paddingBottom: "4px",
                lineHeight: "1.2",
            },
        },
        rows: {
            style: {
                borderBottom: "1px solid #f1f1f1",
                fontSize: "14px",
            },
        },
        cells: {
            style: {
                paddingTop: "10px",
                paddingBottom: "10px",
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

    return (
        <div className="page-wrapper">
            <div className="content content-two">
                {/* Handovers Table Card */}
                <div className="card">
                    <div className="card-header d-flex align-items-center justify-content-between">
                        <h5 className="mb-0"><i className="isax isax-user-tick me-2"></i>Employee Handover Details</h5>
                        <button
                            className="btn btn-outline-white me-3"
                            onClick={() => navigate("/demo-handovers")}
                        >
                            <i className="isax isax-arrow-left me-1"></i> Back
                        </button>
                    </div>
                    <div className="card-body">
                        {/* Search and Actions Header */}
                        <div className="d-flex align-items-center justify-content-between flex-wrap gap-3 mb-3">
                            <div className="d-flex align-items-center flex-wrap gap-2">
                                <div className="position-relative">
                                    <input
                                        type="text"
                                        className="form-control ps-5"
                                        placeholder="Search..."
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                    />
                                    <i className="isax isax-search-normal position-absolute top-50 start-0 translate-middle-y ms-3 text-muted"></i>
                                </div>
                            </div>
                            <div className="d-flex my-xl-auto right-content align-items-center flex-wrap gap-2">
                                <button
                                    onClick={exportToPDF}
                                    className="btn btn-outline-danger d-flex align-items-center"
                                >
                                    <i className="isax isax-document me-2"></i> Export PDF
                                </button>
                                <button
                                    onClick={exportToExcel}
                                    className="btn btn-outline-success d-flex align-items-center"
                                >
                                    <i className="isax isax-document-text me-2"></i> Export Excel
                                </button>
                            </div>
                        </div>

                        <DataTable
                            columns={columns}
                            data={filteredHandovers}
                            progressPending={loading}
                            progressComponent={
                                <div className="text-center py-4">
                                    <div className="spinner-border text-primary" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    <p className="mt-2 text-muted">Fetching Handovers...</p>
                                </div>
                            }
                            noDataComponent={<div className="text-center py-4"><p className="text-muted">No handover records found for this employee</p></div>}
                            responsive
                            highlightOnHover
                            pagination
                            persistTableHead
                            customStyles={customStyles}
                        />
                    </div>
                </div>

                {/* View Modal */}
                <div className="modal fade" id="viewHandoverModal" tabIndex="-1" aria-hidden="true">
                    <div className="modal-dialog modal-dialog-centered modal-lg">
                        <div className="modal-content">
                            <div className="modal-header">
                                <h5>Handover Details</h5>
                                <button type="button" className="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                            </div>

                            <div className="modal-body">
                                {selectedHandover && (
                                    <>
                                        {/* Shop Name and Status Badge */}
                                        <div className="d-flex justify-content-between align-items-center mb-2 pb-2 border-bottom">
                                            <div className="d-flex align-items-center gap-3">
                                                <div
                                                    className="rounded-circle bg-light d-flex align-items-center justify-content-center"
                                                    style={{ width: "50px", height: "50px" }}
                                                >
                                                    <i className="isax isax-shop" style={{ fontSize: "22px", color: "#6c757d" }}></i>
                                                </div>
                                                <div>
                                                    <small className="text-muted d-block mb-1">Shop Name</small>
                                                    <h4 className="mb-0 text-primary fw-bold">{selectedHandover.shop_name}</h4>
                                                </div>
                                            </div>
                                            <span
                                                className={`badge ${selectedHandover.status === 'Active'
                                                        ? 'bg-success'
                                                        : selectedHandover.status === 'Returned'
                                                            ? 'bg-danger'
                                                            : selectedHandover.status === 'Sold'
                                                                ? 'bg-primary'
                                                                : 'bg-warning'
                                                    }`}
                                                style={{ padding: "10px 20px", fontSize: "15px" }}
                                            >
                                                {selectedHandover.status}
                                            </span>
                                        </div>

                                        {/* Side by Side Tables */}
                                        <div className="row mt-3">
                                            {/* Shop Information */}
                                            <div className="col-md-6">
                                                <h6 className="mb-3 fw-bold text-primary">Shop Information</h6>
                                                <div className="table-responsive">
                                                    <table className="table table-bordered table-sm">
                                                        <tbody>
                                                            <tr>
                                                                <td className="bg-light fw-semibold" style={{ width: '45%' }}>Owner</td>
                                                                <td>{selectedHandover.owner_name}</td>
                                                            </tr>
                                                            <tr>
                                                                <td className="bg-light fw-semibold">Mobile</td>
                                                                <td>{selectedHandover.mobile_no}</td>
                                                            </tr>
                                                            <tr>
                                                                <td className="bg-light fw-semibold">Address</td>
                                                                <td>{selectedHandover.address || '—'}</td>
                                                            </tr>
                                                        </tbody>
                                                    </table>
                                                </div>
                                            </div>

                                            {/* Handover Details */}
                                            <div className="col-md-6">
                                                <h6 className="mb-3 fw-bold text-info">Handover Details</h6>
                                                <div className="table-responsive">
                                                    <table className="table table-bordered table-sm">
                                                        <tbody>
                                                            <tr>
                                                                <td className="bg-light fw-semibold" style={{ width: '45%' }}>Employee</td>
                                                                <td>{selectedHandover.employee_name}</td>
                                                            </tr>
                                                            <tr>
                                                                <td className="bg-light fw-semibold">Date</td>
                                                                <td>{new Date(selectedHandover.handover_date).toDateString()}</td>
                                                            </tr>
                                                            <tr>
                                                                <td className="bg-light fw-semibold">Created At</td>
                                                                <td>{new Date(selectedHandover.created_at).toLocaleString()}</td>
                                                            </tr>
                                                        </tbody>
                                                    </table>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Products List */}
                                        <h6 className="mt-3 mb-3 fw-bold text-primary">Products List</h6>
                                        <div className="table-responsive">
                                            <table className="table table-bordered table-sm">
                                                <thead>
                                                    <tr>
                                                        <th className="bg-light fw-semibold">Product Name</th>
                                                        <th className="bg-light fw-semibold text-center">Quantity</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {Array.isArray(selectedHandover.products) && selectedHandover.products.length > 0 ? (
                                                        selectedHandover.products.map((p, idx) => (
                                                            <tr key={idx}>
                                                                <td>{p.name}</td>
                                                                <td className="text-center">{p.quantity}</td>
                                                            </tr>
                                                        ))
                                                    ) : (
                                                        <tr><td colSpan="2" className="text-center text-muted">No products data</td></tr>
                                                    )}
                                                </tbody>
                                            </table>
                                        </div>

                                        {/* Notes */}
                                        {selectedHandover.notes && (
                                            <div className="mt-3">
                                                <h6 className="fw-bold text-info">Notes</h6>
                                                <div className="p-3 bg-light rounded text-muted">
                                                    {selectedHandover.notes}
                                                </div>
                                            </div>
                                        )}
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

            </div>
        </div>
    );
};

export default DemoHandoverDetails;
