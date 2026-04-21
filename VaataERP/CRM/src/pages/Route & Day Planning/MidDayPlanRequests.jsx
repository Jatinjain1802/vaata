import React, { useState, useEffect } from "react";
import DataTable from "react-data-table-component";
import axios from "axios";
import { showSuccessToast, showErrorToast } from "../../utils/customToast";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import { io } from "socket.io-client";
import Select from "react-select";

const MidDayPlanRequests = () => {
    const [requests, setRequests] = useState([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedRequest, setSelectedRequest] = useState(null);
    const [rejectionReason, setRejectionReason] = useState("");
    const [loading, setLoading] = useState(false);
    const [approvingRequest, setApprovingRequest] = useState(null);
    const [isApproving, setIsApproving] = useState(false);
    const [employees, setEmployees] = useState([]);

    // Filter states (FINAL applied)
    const [filterEmployee, setFilterEmployee] = useState([]);
    const [filterStatus, setFilterStatus] = useState([]);
    const [filterRequestType, setFilterRequestType] = useState([]);

    // TEMP states (Offcanvas)
    const [tempEmployee, setTempEmployee] = useState([]);
    const [tempStatus, setTempStatus] = useState([]);
    const [tempRequestType, setTempRequestType] = useState([]);

    // Dropdown status filter (inline)
    const [dropdownStatus, setDropdownStatus] = useState("");

    // Fetch all requests
    const fetchRequests = async () => {
        try {
            setLoading(true);
            const res = await axios.get(`http://localhost:7000/api/mid-day-plan-requests/all`, {
                withCredentials: true,
            });
            if (res.data.success) {
                setRequests(res.data.data);
            }
        } catch (err) {
            console.error(err);
            showErrorToast("Failed to load requests");
        } finally {
            setLoading(false);
        }
    };

    // Fetch employees for filter
    const fetchEmployees = async () => {
        try {
            const res = await axios.get("http://localhost:7000/api/employees/get", { withCredentials: true });
            setEmployees(res.data || []);
        } catch (err) {
            console.error(err);
        }
    };

    // Get unique request types from data
    const uniqueRequestTypes = [...new Set(requests.map(r => r.request_type).filter(Boolean))];

    // Apply filters from offcanvas
    const handleApplyFilters = () => {
        setFilterEmployee(tempEmployee);
        setFilterStatus(tempStatus);
        setFilterRequestType(tempRequestType);

        const offcanvasEl = document.getElementById("filterCanvas");
        const offcanvas = window.bootstrap.Offcanvas.getInstance(offcanvasEl);
        offcanvas?.hide();
    };

    // Reset all filters
    const handleResetFilters = () => {
        setTempEmployee([]);
        setTempStatus([]);
        setTempRequestType([]);

        setFilterEmployee([]);
        setFilterStatus([]);
        setFilterRequestType([]);
    };

    useEffect(() => {
        fetchRequests();
        fetchEmployees();
    }, []);

    // Socket listener for real-time updates
    useEffect(() => {
        const socket = io('http://localhost:7000');

        socket.on('connect', () => {
            console.log('✅ Socket connected for mid-day plan requests');
        });

        // Listen for new mid-day plan requests
        socket.on('new_mid_day_plan_request', (data) => {
            console.log('📱 New mid-day plan request received:', data);
            // Auto-refresh the list
            fetchRequests();
        });

        socket.on('disconnect', () => {
            console.log('❌ Socket disconnected');
        });

        return () => {
            socket.disconnect();
        };
    }, []);

    // Show approve confirmation modal
    const showApproveModal = (request) => {
        setApprovingRequest(request);
        const modalEl = document.getElementById("approve_modal");
        const modal = window.bootstrap.Modal.getOrCreateInstance(modalEl);
        modal.show();
    };

    // Approve request
    const handleApprove = async () => {
        if (!approvingRequest) return;
        try {
            setIsApproving(true);
            const res = await axios.put(
                `http://localhost:7000/api/mid-day-plan-requests/${approvingRequest.id}/status`,
                { status: "Approved" },
                { withCredentials: true }
            );
            if (res.data.success) {
                showSuccessToast("Request approved successfully");
                fetchRequests();
                // Close modal
                const modalEl = document.getElementById("approve_modal");
                const modal = window.bootstrap.Modal.getInstance(modalEl);
                modal?.hide();
            }
        } catch (err) {
            console.error(err);
            showErrorToast("Failed to approve request");
        } finally {
            setIsApproving(false);
            setApprovingRequest(null);
        }
    };

    // Reject request
    const handleReject = async () => {
        if (!selectedRequest) return;
        if (!rejectionReason.trim()) {
            showErrorToast("Please provide a rejection reason");
            return;
        }

        try {
            const res = await axios.put(
                `http://localhost:7000/api/mid-day-plan-requests/${selectedRequest.id}/status`,
                {
                    status: "Rejected",
                    rejection_reason: rejectionReason,
                },
                { withCredentials: true }
            );
            if (res.data.success) {
                showSuccessToast("Request rejected successfully");
                fetchRequests();
                setRejectionReason("");
                setSelectedRequest(null);

                // Close modal
                const modalEl = document.getElementById("reject_modal");
                const modal = window.bootstrap.Modal.getInstance(modalEl);
                modal?.hide();
            }
        } catch (err) {
            console.error(err);
            showErrorToast("Failed to reject request");
        }
    };

    // Show rejection modal
    const showRejectModal = (request) => {
        setSelectedRequest(request);
        setRejectionReason("");
        const modalEl = document.getElementById("reject_modal");
        const modal = window.bootstrap.Modal.getOrCreateInstance(modalEl);
        modal.show();
    };

    // View request details
    const handleView = (request) => {
        setSelectedRequest(request);
        new window.bootstrap.Modal(document.getElementById("view_modal")).show();
    };

    // Export to PDF
    const exportToPDF = () => {
        try {
            const doc = new jsPDF();
            doc.setFontSize(20);
            doc.text("Mid-Day Plan Requests", 14, 22);
            doc.setFontSize(10);
            doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 30);

            const tableColumns = [
                "S.No",
                "Employee",
                "Request Type",
                "Plan Date",
                "Status",
                "Submitted On",
            ];

            const tableData = filteredData.map((req, index) => [
                index + 1,
                req.employee_name || req.employee_id || "",
                req.request_type || "",
                req.plan_date || "",
                req.status || "",
                new Date(req.created_at).toLocaleDateString(),
            ]);

            autoTable(doc, {
                head: [tableColumns],
                body: tableData,
                startY: 40,
                styles: {
                    fontSize: 8,
                    cellPadding: 3,
                },
                headStyles: {
                    fillColor: [79, 172, 254],
                    textColor: 255,
                    fontStyle: "bold",
                },
                alternateRowStyles: {
                    fillColor: [245, 245, 245],
                },
            });

            doc.save(`mid_day_plan_requests_${new Date().toISOString().split("T")[0]}.pdf`);
            showSuccessToast("PDF exported successfully!");
        } catch (error) {
            console.error("Error exporting PDF:", error);
            showErrorToast("Failed to export PDF!");
        }
    };

    // Export to Excel
    const exportToExcel = () => {
        try {
            const excelData = filteredData.map((req, index) => ({
                "S.No": index + 1,
                Employee: req.employee_name || req.employee_id || "",
                "Request Type": req.request_type || "",
                Description: req.description || "",
                "Plan Date": req.plan_date || "",
                Status: req.status || "",
                "Submitted On": new Date(req.created_at).toLocaleDateString(),
            }));

            const ws = XLSX.utils.json_to_sheet(excelData);
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, "Requests");

            const colWidths = Object.keys(excelData[0] || {}).map((key) => ({
                wch: key.length + 5,
            }));
            ws["!cols"] = colWidths;

            XLSX.writeFile(wb, `mid_day_plan_requests_${new Date().toISOString().split("T")[0]}.xlsx`);
            showSuccessToast("Excel file exported successfully!");
        } catch (error) {
            console.error("Error exporting Excel:", error);
            showErrorToast("Failed to export Excel file!");
        }
    };

    // Format date
    const formatDate = (dateString) => {
        const date = new Date(dateString);
        return date.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
    };

    // Filter data
    const filteredData = requests
        // Employee filter
        .filter((item) =>
            filterEmployee.length > 0
                ? filterEmployee.includes(item.employee_id) || filterEmployee.includes(item.employee_name)
                : true
        )
        // Status filter
        .filter((item) =>
            filterStatus.length > 0 ? filterStatus.includes(item.status) : true
        )
        // Request Type filter
        .filter((item) =>
            filterRequestType.length > 0 ? filterRequestType.includes(item.request_type) : true
        )
        // Dropdown status filter
        .filter((item) => (dropdownStatus ? item.status === dropdownStatus : true))
        // Search
        .filter((item) =>
            Object.values(item).some((val) =>
                (val || "").toString().toLowerCase().includes(searchTerm.toLowerCase())
            )
        );

    // Table columns
    const columns = [
        {
            name: "S.No",
            cell: (row, index) => index + 1,
            width: "65px",
        },
        {
            name: "Employee",
            selector: (row) => row.employee_name || row.employee_id,
            sortable: true,
        },
        {
            name: "Request Type",
            selector: (row) => row.request_type,
            sortable: true,
            cell: (row) => (
                <span className="badge badge-soft-info">{row.request_type}</span>
            ),
        },
        {
            name: "Description",
            selector: (row) => row.description,
            sortable: true,
            cell: (row) => (
                <div
                    style={{
                        maxWidth: "250px",
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                    }}
                    title={row.description}
                >
                    {row.description}
                </div>
            ),
        },
        {
            name: "Plan Date",
            selector: (row) => row.plan_date,
            sortable: true,
            cell: (row) => new Date(row.plan_date).toLocaleDateString(),
        },
        {
            name: "Status",
            cell: (row) =>
                row.status === "Pending" ? (
                    <div className="dropup">
                        <button
                            className="btn btn-sm btn-outline-primary dropdown-toggle"
                            type="button"
                            id={`dropdownMenuButton-${row.id}`}
                            data-bs-toggle="dropdown"
                            aria-expanded="false"
                        >
                            Actions
                        </button>

                        <ul
                            className="dropdown-menu"
                            aria-labelledby={`dropdownMenuButton-${row.id}`}
                        >
                            <li>
                                <button
                                    className="dropdown-item text-success"
                                    onClick={() => showApproveModal(row)}
                                >
                                    <i className="isax isax-tick-circle me-2"></i> Approve
                                </button>
                            </li>
                            <li>
                                <button
                                    className="dropdown-item text-danger"
                                    onClick={() => showRejectModal(row)}
                                >
                                    <i className="isax isax-close-circle me-2"></i> Reject
                                </button>
                            </li>
                        </ul>
                    </div>
                ) : (
                    <span
                        className={`badge fw-semibold ${row.status === "Approved"
                            ? "badge-soft-success"
                            : "badge-soft-danger"
                            }`}
                    >
                        {row.status}
                    </span>
                ),
            width: "160px",
            sortable: true,
        },
        {
            name: "Submitted On",
            selector: (row) => row.created_at,
            sortable: true,
            cell: (row) => formatDate(row.created_at),
        },
        {
            name: "Action",
            cell: (row) => (
                <div className="d-flex action-item">
                    <button
                        className="dropdown-item d-flex align-items-center me-2"
                        onClick={() => handleView(row)}
                        title="View"
                    >
                        <i className="isax isax-eye"></i>
                    </button>
                </div>
            ),
        },
    ];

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

    return (
        <div className="page-wrapper">
            <div className="content content-two">
                <div className="card">
                    <div className="card-header d-flex align-items-center justify-content-between">
                        <h5 className="mb-0">
                            <i className="isax isax-document-text isax-fill me-2"></i>
                            Mid-Day Plan Requests
                        </h5>
                    </div>
                    <div className="card-body">
                        {/* Search and Filters */}
                        <div className="d-flex justify-content-between align-items-center mb-2 flex-wrap gap-3">
                            <div className="d-flex gap-2">
                                <div className="position-relative">
                                    <input
                                        type="text"
                                        className="form-control ps-5"
                                        placeholder="Search..."
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                    />
                                    <i className="isax isax-search-normal position-absolute top-50 start-0 translate-middle-y ms-3 text-muted"></i>
                                </div>


                                <a
                                    className="btn btn-outline-white fw-normal d-inline-flex align-items-center"
                                    href="#"
                                    data-bs-toggle="offcanvas"
                                    data-bs-target="#filterCanvas"
                                >
                                    <i className="isax isax-filter me-1"></i> Filter
                                </a>
                            </div>

                            <div className="d-flex gap-2">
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
                                <button
                                    onClick={fetchRequests}
                                    className="btn btn-primary d-flex align-items-center"
                                >
                                    <i className="isax isax-refresh me-2"></i> Refresh
                                </button>
                                {/* Status Filter */}
                                <div className="dropdown">
                                    <button
                                        className="btn btn-primary dropdown-toggle d-flex align-items-center"
                                        type="button"
                                        id="statusFilterDropdown"
                                        data-bs-toggle="dropdown"
                                        aria-expanded="false"
                                    >
                                        {dropdownStatus === "Pending" ? "Pending" :
                                            dropdownStatus === "Approved" ? "Approved" :
                                                dropdownStatus === "Rejected" ? "Rejected" : "All Status"}
                                    </button>
                                    <ul className="dropdown-menu" aria-labelledby="statusFilterDropdown">
                                        <li>
                                            <a
                                                className={`dropdown-item ${dropdownStatus === "" ? "active" : ""}`}
                                                href="javascript:void(0);"
                                                onClick={(e) => {
                                                    e.preventDefault();
                                                    setDropdownStatus("");
                                                    const dropdown = window.bootstrap.Dropdown.getInstance(document.querySelector("#statusFilterDropdown"));
                                                    dropdown?.hide();
                                                }}
                                            >
                                                All Status
                                            </a>
                                        </li>
                                        <li>
                                            <a
                                                className={`dropdown-item ${dropdownStatus === "Pending" ? "active" : ""}`}
                                                href="javascript:void(0);"
                                                onClick={(e) => {
                                                    e.preventDefault();
                                                    setDropdownStatus("Pending");
                                                    const dropdown = window.bootstrap.Dropdown.getInstance(document.querySelector("#statusFilterDropdown"));
                                                    dropdown?.hide();
                                                }}
                                            >
                                                Pending
                                            </a>
                                        </li>
                                        <li>
                                            <a
                                                className={`dropdown-item ${dropdownStatus === "Approved" ? "active" : ""}`}
                                                href="javascript:void(0);"
                                                onClick={(e) => {
                                                    e.preventDefault();
                                                    setDropdownStatus("Approved");
                                                    const dropdown = window.bootstrap.Dropdown.getInstance(document.querySelector("#statusFilterDropdown"));
                                                    dropdown?.hide();
                                                }}
                                            >
                                                Approved
                                            </a>
                                        </li>
                                        <li>
                                            <a
                                                className={`dropdown-item ${dropdownStatus === "Rejected" ? "active" : ""}`}
                                                href="javascript:void(0);"
                                                onClick={(e) => {
                                                    e.preventDefault();
                                                    setDropdownStatus("Rejected");
                                                    const dropdown = window.bootstrap.Dropdown.getInstance(document.querySelector("#statusFilterDropdown"));
                                                    dropdown?.hide();
                                                }}
                                            >
                                                Rejected
                                            </a>
                                        </li>
                                    </ul>
                                </div>
                            </div>
                        </div>

                        {/* Data Table */}
                        <DataTable
                            columns={columns}
                            data={filteredData}
                            noDataComponent="No requests found"
                            responsive
                            striped
                            pagination
                            persistTableHead
                            customStyles={customStyles}
                            progressPending={loading}
                        />
                    </div>
                </div>
            </div>

            {/* View Modal */}
            <div className="modal fade" id="view_modal" tabIndex="-1" aria-hidden="true">
                <div className="modal-dialog modal-dialog-centered modal-lg">
                    <div className="modal-content">
                        <div className="modal-header">
                            <h5>Request Details</h5>
                            <button type="button" className="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div className="modal-body">
                            {selectedRequest && (
                                <>
                                    <div className="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom">
                                        <div>
                                            <small className="text-muted d-block mb-1">Request ID</small>
                                            <h4 className="mb-0 text-primary fw-bold">
                                                #{selectedRequest.id || "—"}
                                            </h4>
                                        </div>
                                        <span
                                            className={`badge ${selectedRequest.status === "Approved"
                                                ? "bg-success"
                                                : selectedRequest.status === "Pending"
                                                    ? "bg-warning"
                                                    : "bg-danger"
                                                }`}
                                            style={{ padding: "10px 20px", fontSize: "15px" }}
                                        >
                                            {selectedRequest.status}
                                        </span>
                                    </div>

                                    <div className="row">
                                        <div className="col-md-6">
                                            <h6 className="mb-2 fw-bold text-primary">Request Information</h6>
                                            <div className="table-responsive">
                                                <table className="table table-bordered table-sm">
                                                    <tbody>
                                                        <tr>
                                                            <td className="bg-light fw-semibold" style={{ width: "40%" }}>
                                                                Employee
                                                            </td>
                                                            <td>
                                                                {selectedRequest.employee_name || selectedRequest.employee_id || "—"}
                                                            </td>
                                                        </tr>
                                                        <tr>
                                                            <td className="bg-light fw-semibold">Request Type</td>
                                                            <td>{selectedRequest.request_type || "—"}</td>
                                                        </tr>
                                                        <tr>
                                                            <td className="bg-light fw-semibold">Plan Date</td>
                                                            <td>
                                                                {selectedRequest.plan_date
                                                                    ? new Date(selectedRequest.plan_date).toLocaleDateString()
                                                                    : "—"}
                                                            </td>
                                                        </tr>
                                                        <tr>
                                                            <td className="bg-light fw-semibold">Submitted On</td>
                                                            <td>{formatDate(selectedRequest.created_at)}</td>
                                                        </tr>
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>

                                        <div className="col-md-6">
                                            <h6 className="mb-2 fw-bold text-info">Additional Details</h6>
                                            <div className="table-responsive">
                                                <table className="table table-bordered table-sm">
                                                    <tbody>
                                                        <tr>
                                                            <td className="bg-light fw-semibold" style={{ width: "40%" }}>
                                                                Phone
                                                            </td>
                                                            <td>{selectedRequest.employee_phone || "—"}</td>
                                                        </tr>
                                                        {selectedRequest.reviewed_by && (
                                                            <>
                                                                <tr>
                                                                    <td className="bg-light fw-semibold">Reviewed By</td>
                                                                    <td>{selectedRequest.reviewer_name || "—"}</td>
                                                                </tr>
                                                                <tr>
                                                                    <td className="bg-light fw-semibold">Reviewed At</td>
                                                                    <td>
                                                                        {selectedRequest.reviewed_at
                                                                            ? formatDate(selectedRequest.reviewed_at)
                                                                            : "—"}
                                                                    </td>
                                                                </tr>
                                                            </>
                                                        )}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="mt-3">
                                        <h6 className="fw-bold">Description</h6>
                                        <div className="p-3 bg-light rounded">
                                            <p className="mb-0">{selectedRequest.description || "—"}</p>
                                        </div>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Reject Modal */}
            <div className="modal fade" id="reject_modal" tabIndex="-1" aria-hidden="true">
                <div className="modal-dialog modal-dialog-centered">
                    <div className="modal-content">
                        <div className="modal-header">
                            <h5 className="modal-title">Reject Request</h5>
                            <button type="button" className="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div className="modal-body">
                            <p>Please provide a reason for rejecting this request:</p>
                            <textarea
                                className="form-control"
                                rows="4"
                                placeholder="Enter rejection reason..."
                                value={rejectionReason}
                                onChange={(e) => setRejectionReason(e.target.value)}
                            ></textarea>
                        </div>
                        <div className="modal-footer">
                            <button type="button" className="btn btn-secondary" data-bs-dismiss="modal">
                                Cancel
                            </button>
                            <button type="button" className="btn btn-danger" onClick={handleReject}>
                                Reject Request
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Approve Modal */}
            <div className="modal fade" id="approve_modal" tabIndex="-1" aria-hidden="true">
                <div className="modal-dialog modal-dialog-centered modal-sm">
                    <div className="modal-content">
                        <div className="modal-body text-center">
                            <div className="mb-3">
                                <div
                                    className="d-inline-flex align-items-center justify-content-center rounded-circle"
                                    style={{
                                        width: "64px",
                                        height: "64px",
                                        background: "linear-gradient(135deg, #22C55E 0%, #16A34A 100%)",
                                        boxShadow: "0 8px 20px rgba(34, 197, 94, 0.3)"
                                    }}
                                >
                                    <i className="isax isax-tick-circle" style={{ fontSize: "28px", color: "#fff" }}></i>
                                </div>
                            </div>
                            <h6 className="mb-1">Approve Request</h6>
                            <p>
                                Are you sure you want to approve this request?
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
                                    onClick={handleApprove}
                                    disabled={isApproving}
                                >
                                    {isApproving ? "Approving..." : "Yes, Approve"}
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
                id="filterCanvas"
            >
                <div className="offcanvas-header d-block pb-0">
                    <div className="border-bottom d-flex align-items-center justify-content-between pb-3">
                        <h6 className="offcanvas-title">Filters</h6>
                        <button
                            type="button"
                            className="btn-close btn-close-modal custom-btn-close"
                            data-bs-dismiss="offcanvas"
                        >
                            <i className="fa-solid fa-x"></i>
                        </button>
                    </div>
                </div>

                <div className="offcanvas-body pt-3">
                    {/* Employee Name Filter */}
                    <div className="mb-3">
                        <label className="form-label">Employee Name</label>
                        <Select
                            isMulti
                            options={employees.map(emp => ({ value: emp.id, label: emp.name || emp.id }))}
                            value={tempEmployee.length > 0 ? tempEmployee.map(id => {
                                const emp = employees.find(e => e.id === id);
                                return { value: id, label: emp ? (emp.name || emp.id) : id };
                            }) : []}
                            onChange={(selected) => setTempEmployee(selected ? selected.map(s => s.value) : [])}
                            placeholder="Select Employees..."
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

                    {/* Status Filter */}
                    <div className="mb-3">
                        <label className="form-label">Status</label>
                        <Select
                            isMulti
                            options={[
                                { value: "Pending", label: "Pending" },
                                { value: "Approved", label: "Approved" },
                                { value: "Rejected", label: "Rejected" },
                            ]}
                            value={
                                tempStatus.length > 0
                                    ? tempStatus.map(s => ({ value: s, label: s }))
                                    : []
                            }
                            onChange={(selected) => setTempStatus(selected ? selected.map(s => s.value) : [])}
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
                                menu: (base) => ({ ...base, zIndex: 9999 }),
                            }}
                        />
                    </div>

                    {/* Request Type Filter */}
                    <div className="mb-4">
                        <label className="form-label">Request Type</label>
                        <Select
                            isMulti
                            options={uniqueRequestTypes.map(type => ({ value: type, label: type }))}
                            value={
                                tempRequestType.length > 0
                                    ? tempRequestType.map(t => ({ value: t, label: t }))
                                    : []
                            }
                            onChange={(selected) => setTempRequestType(selected ? selected.map(s => s.value) : [])}
                            placeholder="Select Request Type..."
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

                    {/* Footer Buttons */}
                    <div className="offcanvas-footer">
                        <div className="row g-2">
                            <div className="col-6">
                                <button className="btn btn-outline-white w-100" onClick={handleResetFilters}>
                                    Reset
                                </button>
                            </div>
                            <div className="col-6">
                                <button className="btn btn-primary w-100" onClick={handleApplyFilters}>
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

export default MidDayPlanRequests;
