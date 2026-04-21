import React, { useEffect, useState } from "react";
import axios from "axios";
import DataTable from "react-data-table-component";
import { useLocation } from "react-router-dom";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { toast } from "react-toastify";
import Select from "react-select";


const EmployeeRequestsDetails = () => {
    const location = useLocation();
    const { employeeId } = location.state;

    const [requests, setRequests] = useState([]);
    const [empName, setEmpName] = useState("");
    const [selectedData, setSelectedData] = useState(null);
    const [showModal, setShowModal] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [tempFilterType, setTempFilterType] = useState("");
    const [appliedFilterType, setAppliedFilterType] = useState("");
    const [tempFilterStatus, setTempFilterStatus] = useState("");
    const [appliedFilterStatus, setAppliedFilterStatus] = useState("");

    const applyFilters = () => {
        setAppliedFilterType(tempFilterType);
        setAppliedFilterStatus(tempFilterStatus);
    };

    const resetFilters = () => {
        setTempFilterType("");
        setTempFilterStatus("");
        setAppliedFilterType("");
        setAppliedFilterStatus("");
    };



    // Search filter
    const filteredData = requests.filter((item) => {
        const matchSearch = Object.values(item).some((val) =>
            (val || "").toString().toLowerCase().includes(searchTerm.toLowerCase())
        );

        const matchType = appliedFilterType
            ? item.transaction_type === appliedFilterType
            : true;

        const matchStatus = appliedFilterStatus
            ? item.status === appliedFilterStatus
            : true;

        return matchSearch && matchType && matchStatus;
    });


    const filterSelectStyles = {
        control: (base) => ({
            ...base,
            borderColor: "#e5e7eb",
            boxShadow: "none",
            "&:hover": { borderColor: "var(--bs-primary)" },
            minHeight: "38px",
        }),
        option: (base, state) => ({
            ...base,
            fontSize: "13px",
            backgroundColor: state.isSelected
                ? "rgba(var(--bs-primary-rgb), 0.12)"
                : state.isFocused
                    ? "rgba(var(--bs-primary-rgb), 0.08)"
                    : "#fff",
            color: "#111827",
        }),
        menu: (base) => ({
            ...base,
            borderRadius: "8px",
            boxShadow: "0 10px 30px rgba(0,0,0,.12)",
            zIndex: 9999,
        }),
    };


    // Export to PDF
    const exportToPDF = () => {
        const doc = new jsPDF();
        doc.text(`Requests by: ${empName} (${employeeId})`, 14, 22);
        const tableData = filteredData.map((row, index) => [
            index + 1,
            row.id,
            row.collateral_id,
            row.transaction_type,
            row.qty,
            row.status,
            row.reference,
            row.notes,
        ]);
        autoTable(doc, {
            head: [["S.No", "ID", "Collateral ID", "Type", "Qty", "Status", "Reference", "Notes"]],
            body: tableData,
        });
        doc.save(`requests_${employeeId}.pdf`);
        toast.success("PDF Exported!");
    };

    // Export to Excel
    const exportToExcel = () => {
        const data = filteredData.map((row, index) => ({
            "S.No": index + 1,
            "ID": row.id,
            "Collateral ID": row.collateral_id,
            "Type": row.transaction_type,
            "Qty": row.qty,
            "Status": row.status,
            "Reference": row.reference,
            "Notes": row.notes,
        }));
        const ws = XLSX.utils.json_to_sheet(data);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Requests");
        XLSX.writeFile(wb, `requests_${employeeId}.xlsx`);
        toast.success("Excel Exported!");
    };

    useEffect(() => {
        loadRequests();
    }, []);

    const loadRequests = async () => {
        const token = localStorage.getItem("token");

        // 1. Load all requests
        const reqRes = await axios.get(`http://localhost:7000/api/collateral_inventory_requests/get`, {
            headers: { Authorization: "Bearer " + token },
            withCredentials: true,
        });
        let allReqs = reqRes.data;

        // Filter requests for this employee
        const list = allReqs.filter(
            (x) => x.requested_by == employeeId || x.processed_by == employeeId
        );

        // 2. Load ALL marketing collateral list
        const marketingRes = await axios.get(`http://localhost:7000/api/marketingcollaterals/get`, {
            headers: { Authorization: "Bearer " + token },
            withCredentials: true,
        });

        const marketingList = marketingRes.data || [];

        // 3. Enrich every request with:
        // - marketing collateral details (name, img, type, description)
        // - inventory details (stock balance)
        const enriched = await Promise.all(
            list.map(async (req) => {
                // Match using collateral_id
                const mc = marketingList.find(
                    (x) => x.collateral_id === req.collateral_id
                );

                // Also load inventory detail
                let inv = null;
                try {
                    const invRes = await axios.get(
                        `http://localhost:7000/api/collaterals_inventory/get/${req.collateral_id}`,
                        {
                            headers: { Authorization: "Bearer " + token },
                            withCredentials: true,
                        }
                    );
                    inv = invRes.data;
                } catch (e) {
                    inv = null;
                }

                return {
                    ...req,
                    marketing_detail: mc || null,
                    inventory_detail: inv || null,
                };
            })
        );

        setRequests(enriched);

        // Load employee name
        const emp = await axios.get(`http://localhost:7000/api/employees/details/get/${employeeId}`, {
            headers: { Authorization: "Bearer " + token },
            withCredentials: true,
        });
        setEmpName(emp.data?.name || "");
    };

    // ---------- TABLE COLUMNS ----------
    const columns = [
        { name: "ID", selector: (r) => r.id, sortable: true },
        { name: "Collateral ID", selector: (r) => r.collateral_id },
        { name: "Type", selector: (r) => r.transaction_type },
        { name: "Quantity", selector: (r) => r.qty },
        { name: "Status", selector: (r) => r.status },
        { name: "Reference", selector: (r) => r.reference },
        { name: "Notes", selector: (r) => r.notes },

        {
            name: "Action",
            cell: (row) => (
                <div className="d-flex action-item">
                    <button
                        className="dropdown-item d-flex align-items-center"
                        onClick={() => {
                            setSelectedData(row);
                            setShowModal(true);
                        }}
                    >
                        <i className="isax isax-eye" />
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

    return (
        <div className="page-wrapper">
            <div className="content content-two">

                <div className="card">
                    <div className="card-header d-flex align-items-center justify-content-between">
                        <h5 className="mb-0"><i className="isax isax-people5 me-2"></i>
                            Employee ID :- {employeeId}
                        </h5>
                    </div>
                    <div className="card-body">
                        {/* Page Header */}
                        <div className="d-flex align-items-center justify-content-between flex-wrap gap-3 mb-3">
                            <div className="d-flex align-items-center gap-2 flex-wrap">
                                <div className="position-relative">
                                    <input
                                        type="text"
                                        className="form-control ps-5"
                                        placeholder="Search ID Status   ..."
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                    />
                                    <i className="isax isax-search-normal position-absolute top-50 start-0 translate-middle-y ms-3 text-muted"></i>
                                </div>
                                <button
                                    className="btn btn-outline-white fw-normal d-flex align-items-center"
                                    data-bs-toggle="offcanvas"
                                    data-bs-target="#filterOffcanvas"
                                >
                                    <i className="isax isax-filter me-1"></i> Filter
                                </button>

                            </div>
                            <div className="d-flex align-items-center gap-2">

                                <button onClick={exportToPDF} className="btn btn-outline-danger d-flex align-items-center">
                                    <i className="isax isax-document me-2"></i> Export PDF
                                </button>
                                <button onClick={exportToExcel} className="btn btn-outline-success d-flex align-items-center">
                                    <i className="isax isax-document-text me-2"></i> Export Excel
                                </button>
                            </div>
                        </div>

                        <DataTable
                            columns={columns}
                            data={filteredData}
                            pagination
                            striped
                            customStyles={customStyles}
                        />
                    </div>
                </div>

                {/* ---------- VIEW MODAL ----------- */}
                {showModal && selectedData && (
                    <div className="modal d-block" style={{ background: "#00000080" }}>
                        <div className="modal-dialog modal-dialog-centered modal-lg">
                            <div className="modal-content">
                                <div className="modal-header">
                                    <h5>Collateral Request Details</h5>
                                    <button
                                        className="btn-close"
                                        onClick={() => setShowModal(false)}
                                    ></button>
                                </div>

                                <div className="modal-body">
                                    {/* Request ID and Status */}
                                    <div className="d-flex justify-content-between align-items-center mb-2 pb-2 border-bottom">
                                        <div>
                                            <small className="text-muted d-block mb-1">Request ID</small>
                                            <h4 className="mb-0 text-primary fw-bold">#{selectedData.id}</h4>
                                        </div>
                                        <span
                                            className={`badge ${selectedData.status === "Approved"
                                                ? "bg-success"
                                                : selectedData.status === "Rejected"
                                                    ? "bg-danger"
                                                    : "bg-warning text-dark"
                                                }`}
                                            style={{ padding: "10px 20px", fontSize: "15px" }}
                                        >
                                            {selectedData.status}
                                        </span>
                                    </div>

                                    {/* Side by Side Tables */}
                                    <div className="row">
                                        {/* Request Details */}
                                        <div className="col-md-6">
                                            <h6 className="mb-3 fw-bold text-primary">Request Details</h6>
                                            <div className="table-responsive">
                                                <table className="table table-bordered table-sm">
                                                    <tbody>
                                                        <tr>
                                                            <td className="bg-light fw-semibold" style={{ width: '45%' }}>Collateral ID</td>
                                                            <td><code className="text-dark">{selectedData.collateral_id}</code></td>
                                                        </tr>
                                                        <tr>
                                                            <td className="bg-light fw-semibold">Type</td>
                                                            <td>
                                                                <span className={`badge ${selectedData.transaction_type === "IN" ? "bg-success" : "bg-info"}`}>
                                                                    {selectedData.transaction_type}
                                                                </span>
                                                            </td>
                                                        </tr>
                                                        <tr>
                                                            <td className="bg-light fw-semibold">Quantity</td>
                                                            <td><strong className="text-primary">{selectedData.qty}</strong></td>
                                                        </tr>
                                                        {selectedData.reference && (
                                                            <tr>
                                                                <td className="bg-light fw-semibold">Reference</td>
                                                                <td>{selectedData.reference}</td>
                                                            </tr>
                                                        )}
                                                        {selectedData.notes && (
                                                            <tr>
                                                                <td className="bg-light fw-semibold">Notes</td>
                                                                <td><small>{selectedData.notes}</small></td>
                                                            </tr>
                                                        )}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>

                                        {/* Marketing Collateral Details */}
                                        <div className="col-md-6">
                                            <h6 className="mb-3 fw-bold text-info">Marketing Collateral</h6>
                                            {selectedData.marketing_detail ? (
                                                <div className="table-responsive">
                                                    <table className="table table-bordered table-sm">
                                                        <tbody>
                                                            <tr>
                                                                <td className="bg-light fw-semibold" style={{ width: '45%' }}>Name</td>
                                                                <td>{selectedData.marketing_detail.collateral_name}</td>
                                                            </tr>
                                                            <tr>
                                                                <td className="bg-light fw-semibold">Type</td>
                                                                <td>{selectedData.marketing_detail.type}</td>
                                                            </tr>
                                                            <tr>
                                                                <td className="bg-light fw-semibold">Available Qty</td>
                                                                <td><strong className="text-success">{selectedData.marketing_detail.quantity}</strong></td>
                                                            </tr>
                                                            {selectedData.marketing_detail.description && (
                                                                <tr>
                                                                    <td className="bg-light fw-semibold">Description</td>
                                                                    <td><small>{selectedData.marketing_detail.description}</small></td>
                                                                </tr>
                                                            )}
                                                        </tbody>
                                                    </table>
                                                </div>
                                            ) : (
                                                <div className="alert alert-warning">
                                                    <i className="isax isax-info-circle me-2"></i>
                                                    No marketing collateral info found
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
            {/* Filter-offcanvas */}
            <div
                className="offcanvas offcanvas-offset offcanvas-end"
                tabIndex="-1"
                id="filterOffcanvas"
            >
                {/* Header */}
                <div className="offcanvas-header d-block pb-0">
                    <div className="border-bottom d-flex align-items-center justify-content-between pb-3">
                        <h6 className="offcanvas-title">Filter History</h6>
                        <button
                            type="button"
                            className="btn-close btn-close-modal custom-btn-close"
                            data-bs-dismiss="offcanvas"
                        >
                            <i className="fa-solid fa-x"></i>
                        </button>
                    </div>
                </div>

                {/* Body */}
                <div className="offcanvas-body pt-3">
                    <div className="mb-3">
                        <label className="form-label fw-semibold">
                            Transaction Type
                        </label>

                        <Select
                            options={[
                                { value: "IN", label: "IN" },
                                { value: "OUT", label: "OUT" },
                            ]}
                            value={
                                tempFilterType
                                    ? { value: tempFilterType, label: tempFilterType }
                                    : null
                            }
                            onChange={(e) =>
                                setTempFilterType(e ? e.value : "")
                            }
                            placeholder="Select Type..."
                            styles={filterSelectStyles}
                            isClearable
                        />
                    </div>
                    {/* Status */}
                    <div className="mb-3">
                        <label className="form-label fw-semibold">
                            Status
                        </label>

                        <Select
                            options={[
                                { value: "Pending", label: "Pending" },
                                { value: "Approved", label: "Approved" },
                                { value: "Rejected", label: "Rejected" },
                            ]}
                            value={
                                tempFilterStatus
                                    ? { value: tempFilterStatus, label: tempFilterStatus }
                                    : null
                            }
                            onChange={(e) =>
                                setTempFilterStatus(e ? e.value : "")
                            }
                            placeholder="Select Status..."
                            styles={filterSelectStyles}
                            isClearable
                        />
                    </div>


                    {/* Footer */}
                    <div className="offcanvas-footer d-flex gap-2 mt-4">
                        <button
                            type="button"
                            className="btn btn-outline-white flex-fill"
                            onClick={resetFilters}
                        >
                            Reset
                        </button>

                        <button
                            type="button"
                            className="btn btn-primary flex-fill"
                            data-bs-dismiss="offcanvas"
                            onClick={applyFilters}
                        >
                            Submit
                        </button>
                    </div>
                </div>
            </div>


        </div>
    );
};

export default EmployeeRequestsDetails;
