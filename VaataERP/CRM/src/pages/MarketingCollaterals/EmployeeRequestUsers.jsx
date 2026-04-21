import React, { useState, useEffect } from "react";
import axios from "axios";
import DataTable from "react-data-table-component";
import { toast } from "react-toastify";
import { useNavigate } from "react-router-dom";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import Select from "react-select";
import { showSuccessToast, showErrorToast } from "../../utils/customToast";

const EmployeesWithRequests = () => {
    const navigate = useNavigate();
    const [employees, setEmployees] = useState([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [dataLoaded, setDataLoaded] = useState(false);

    // Load employees on mount
    useEffect(() => {
        fetchEmployees();
    }, []);

    // Fetch unique employee list from request table
    const fetchEmployees = async () => {
        try {
            const token = localStorage.getItem("token");

            // 1. Load all collateral requests
            const reqRes = await axios.get("http://localhost:7000/api/collateral_inventory_requests/get", {
                headers: { Authorization: "Bearer " + token },
                withCredentials: true,
            });

            const requests = reqRes.data || [];

            // 2. Extract unique employee IDs (requested_by + processed_by)
            const uniqueIDs = new Set();

            requests.forEach((r) => {
                if (r.requested_by && r.requested_by !== 0 && r.requested_by !== "0")
                    uniqueIDs.add(r.requested_by);

                if (r.processed_by && r.processed_by !== 0 && r.processed_by !== "0")
                    uniqueIDs.add(r.processed_by);

            });

            const ids = [...uniqueIDs];

            // 3. Fetch employee details
            let finalList = [];

            for (let id of ids) {
                try {
                    const empRes = await axios.get(
                        `http://localhost:7000/api/employees/get/${id}`,
                        {
                            headers: {
                                Authorization: "Bearer " + token,
                                withCredentials: true,
                            }
                        }
                    );
                    const emp = empRes.data?.data;  // <<-- FIX
                    if (emp && emp.name) {
                        finalList.push({
                            employee_id: emp.id,
                            employee_name: emp.name,
                            profile_pic: emp.profile_pic,
                        });
                    }

                } catch (err) {
                    console.log("Employee fetch error:", err);
                }
            }

            setEmployees(finalList);
            setDataLoaded(true);
        } catch (error) {
            console.error(error);
            toast.error("Error fetching employees");
            setDataLoaded(true);
        }
    };

    // Filter states
    const [filterEmployeeIds, setFilterEmployeeIds] = useState([]);
    const [tempEmployeeIds, setTempEmployeeIds] = useState([]);

    const applyFilters = () => {
        setFilterEmployeeIds(tempEmployeeIds);
        // Close offcanvas
        const offcanvas = document.getElementById("filterOffcanvasUsers");
        if (offcanvas) {
            const bsOffcanvas = window.bootstrap.Offcanvas.getInstance(offcanvas);
            if (bsOffcanvas) bsOffcanvas.hide();
        }
    };

    const resetFilters = () => {
        setTempEmployeeIds([]);
        setFilterEmployeeIds([]);
    };

    // Filtered data
    const filteredData = employees.filter((item) => {
        const matchesSearch = ["employee_id", "employee_name"].some((key) =>
            (item[key] || "").toString().toLowerCase().includes(searchTerm.toLowerCase())
        );
        const matchesName = filterEmployeeIds.length > 0 ? filterEmployeeIds.includes(item.employee_id) : true;
        return matchesSearch && matchesName;
    });

    // Export to PDF
    const exportToPDF = () => {
        const doc = new jsPDF();
        doc.text("Employees With Requests", 14, 22);
        const tableData = filteredData.map((row, index) => [
            index + 1,
            row.employee_id,
            row.employee_name,
        ]);
        autoTable(doc, {
            head: [["S.No", "Employee ID", "Employee Name"]],
            body: tableData,
        });
        doc.save("employees_requests.pdf");
        toast.success("PDF Exported!");
    };

    // Export to Excel
    const exportToExcel = () => {
        const data = filteredData.map((row, index) => ({
            "S.No": index + 1,
            "Employee ID": row.employee_id,
            "Employee Name": row.employee_name,
        }));
        const ws = XLSX.utils.json_to_sheet(data);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Employees");
        XLSX.writeFile(wb, "employees_requests.xlsx");
        toast.success("Excel Exported!");
    };

    // Table columns
    const columns = [
        {
            name: "S.No",
            selector: (row, index) => index + 1,
            width: "70px",
        },
        {
            name: "Employee ID",
            selector: (row) => row.employee_id,
            sortable: true,
        },
        {
            name: "Employee Name",
            selector: (row) => row.employee_name,
            sortable: true,
        },
        {
            name: "Action",
            cell: (row) => (
                <div className="d-flex action-item">
                    <button
                        className="dropdown-item d-flex align-items-center"
                        onClick={() =>
                            navigate("/EmployeeRequestDetails", {
                                state: { employeeId: row.employee_id },
                            })
                        }
                    >
                        <i className="isax isax-eye" />
                    </button>
                </div>
            ),
        },
    ];

    // Same table styling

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
                        <h5 className="mb-0"><i className="isax isax-people isax-fill me-2"></i>Employees With Requests</h5>
                    </div>
                    <div className="card-body">
                        {/* Page Header */}
                        <div className="d-flex align-items-center justify-content-between flex-wrap gap-3 mb-2">
                            <div className="d-flex align-items-center gap-2 flex-wrap">
                                <div className="position-relative">
                                    <input
                                        type="text"
                                        className="form-control ps-5"
                                        placeholder="Search by ID or Name..."
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                    />
                                    <i className="isax isax-search-normal position-absolute top-50 start-0 translate-middle-y ms-3 text-muted"></i>
                                </div>
                                <button
                                    className="btn btn-outline-white fw-normal d-inline-flex align-items-center"
                                    data-bs-toggle="offcanvas"
                                    data-bs-target="#filterOffcanvasUsers"
                                >
                                    <i className="isax isax-filter me-1"></i>
                                    Filter
                                </button>
                            </div>
                            <div className="d-flex align-items-center gap-2">

                                <button onClick={exportToPDF} className="btn btn-outline-danger d-flex align-items-center">
                                    <i className="isax isax-document me-2"></i> Export PDF
                                </button>
                                <button onClick={exportToExcel} className="btn btn-outline-success d-flex align-items-center">
                                    <i className="isax isax-document-text me-2"></i> Export Excel
                                </button>
                                {/* <button className="btn btn-primary" onClick={fetchEmployees}>
                                    Refresh
                                </button> */}
                            </div>
                        </div>

                        {/* Data Table */}
                        <DataTable
                            columns={columns}
                            data={dataLoaded ? filteredData : []}
                            noDataComponent={dataLoaded ? "No records found" : "Loading..."}
                            striped
                            pagination
                            persistTableHead
                            customStyles={customStyles}
                        />
                    </div>
                </div>
            </div>

            {/* Filter Offcanvas */}
            <div
                className="offcanvas offcanvas-offset offcanvas-end"
                tabIndex="-1"
                id="filterOffcanvasUsers"
                aria-labelledby="filterOffcanvasUsersLabel"
            >
                <div className="offcanvas-header d-block pb-0">
                    <div className="border-bottom d-flex align-items-center justify-content-between pb-3">
                        <h6 className="offcanvas-title" id="filterOffcanvasUsersLabel">
                            Filter
                        </h6>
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
                    <div className="mb-3">
                        <label className="form-label">Select Employees</label>
                        <Select
                            isMulti
                            options={employees.map((e) => ({
                                value: e.employee_id,
                                label: e.employee_name,
                                profile_pic: e.profile_pic
                            }))}
                            value={
                                tempEmployeeIds && tempEmployeeIds.length > 0
                                    ? employees
                                        .filter((e) => tempEmployeeIds.includes(e.employee_id))
                                        .map((e) => ({
                                            value: e.employee_id,
                                            label: e.employee_name,
                                            profile_pic: e.profile_pic
                                        }))
                                    : []
                            }
                            onChange={(selected) => {
                                setTempEmployeeIds(selected ? selected.map((s) => s.value) : []);
                            }}
                            formatOptionLabel={(option) => (
                                <div className="d-flex align-items-center">
                                    <img
                                        src={`${SERVER_URL}/uploads/profile/${option.profile_pic}`}
                                        alt=""
                                        className="rounded-circle me-2"
                                        style={{ width: "24px", height: "24px", objectFit: "cover" }}
                                        onError={(e) => (e.currentTarget.src = "assets/img/profile.png")}
                                    />
                                    <span>{option.label}</span>
                                </div>
                            )}
                            placeholder="Search & Select Employees..."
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
                        <div className="form-text text-muted">
                            Leave empty to show all.
                        </div>
                    </div>

                    <div className="offcanvas-footer">
                        <div className="row g-2">
                            <div className="col-6">
                                <button
                                    className="btn btn-outline-white w-100"
                                    onClick={resetFilters}
                                >
                                    Reset
                                </button>
                            </div>
                            <div className="col-6">
                                <button
                                    className="btn btn-primary w-100"
                                    onClick={applyFilters}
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

export default EmployeesWithRequests;
