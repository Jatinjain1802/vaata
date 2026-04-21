import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import DataTable from "react-data-table-component";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import { showSuccessToast, showErrorToast } from "../../../utils/customToast";
import Select from "react-select";

const ShopAttendance = () => {
    const navigate = useNavigate();
    const [searchTerm, setSearchTerm] = useState("");
    const [activeTab, setActiveTab] = useState("Sales Agent");

    // Filter States
    const [filterEmployees, setFilterEmployees] = useState([]);
    const [filterRoles, setFilterRoles] = useState([]);

    // Offcanvas Temp States
    const [tempEmployeeIds, setTempEmployeeIds] = useState([]);
    const [tempRoles, setTempRoles] = useState([]);

    const [agents, setAgents] = useState([]);
    const [loading, setLoading] = useState(false);

    // --- Fetch all employees and keep only unique Sales Agents ---
    const getSalesAgents = async () => {
        setLoading(true);
        try {
            const response = await axios.get("http://localhost:7000/api/employees/details/allemployees", { withCredentials: true });
            const allEmployees = Array.isArray(response.data) ? response.data : [];
            const relevantAgents = allEmployees.filter((emp) => ["Sales Agent", "Delivery Agent"].includes(emp.role));

            const uniqueAgents = [];
            const seen = new Set();
            relevantAgents.forEach((agent) => {
                const empId = agent.employee_id || agent.emp_id;
                if (!empId || seen.has(empId)) return;
                seen.add(empId);
                uniqueAgents.push({
                    employee_id: empId,
                    name: agent.name || agent.emp_name || "-",
                    mobile: agent.mobile || agent.phone || "-",
                    role: agent.role || "-",
                    profile_pic: agent.profile_pic,
                });
            });
            setAgents(uniqueAgents);
        } catch (error) {
            console.error("Error fetching employees:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        getSalesAgents();
    }, []);

    // Redirect to calendar/details page for selected Sales Agent
    const openEmployeeCalendar = (row) => {
        navigate("/employee/visit-calendar", {
            state: { employeeId: row.employee_id, employeeName: row.name },
        });
    };

    const roleBadgeClass = (role) => {
        if (role === "Admin") return "cust-bage-admin";
        if (role === "Delivery Agent") return "cust-bage-delivery-agent";
        if (role === "Sales Agent") return "cust-bage-sales-agent";
        return "cust-bage-new-role";
    };

    const shopPresentColumns = [
        { name: "S.No", selector: (row, index) => index + 1, sortable: false },
        {
            name: "Employee ID",
            selector: (row) => row.employee_id,

            sortable: true,
            cell: (row) => (
                <span className="badge bg-soft-primary text-primary" style={{ fontWeight: 600 }}>
                    {row.employee_id}
                </span>
            ),
        },
        { name: "Employee Name", selector: (row) => row.name, grow: 2, sortable: true },
        {
            name: "Role",
            selector: (row) => row.role,

            sortable: true,
            cell: (row) => <span className={roleBadgeClass(row.role)}>{row.role || "-"}</span>,
        },
        { name: "Mobile No", selector: (row) => row.mobile || "-", sortable: true },
        {
            name: "View",
            cell: (row) => (
                <div className="d-flex action-item">
                    <button className="dropdown-item d-flex align-items-center" onClick={() => openEmployeeCalendar(row)} title="Open Calendar">
                        <i className="isax isax-eye"></i>
                    </button>
                </div>
            ),
            width: "120px",
            ignoreRowClick: true,
            allowOverflow: true,
            button: true,
        },
    ];

    const handleSearch = (e) => {
        setSearchTerm(e.target.value);
    };

    const filteredData = useMemo(() => {
        let data = agents;

        // Tab Filter
        if (activeTab) {
            data = data.filter((agent) => agent.role === activeTab);
        }

        // Search Filter
        const term = searchTerm.toLowerCase();
        if (term) {
            data = data.filter((agent) =>
                [agent.employee_id, agent.name].some((value) =>
                    value && String(value).toLowerCase().includes(term)
                )
            );
        }

        // Employee Filter
        if (filterEmployees.length > 0) {
            data = data.filter((agent) => filterEmployees.includes(agent.employee_id));
        }

        // Role Filter
        if (filterRoles.length > 0) {
            data = data.filter((agent) => filterRoles.includes(agent.role));
        }

        return data;
    }, [agents, activeTab, searchTerm, filterEmployees, filterRoles]);

    const handleExportPDF = () => {
        try {
            const doc = new jsPDF();
            doc.text("Shop Attendance List", 14, 15);

            const tableColumn = ["S.No", "Employee ID", "Name", "Role", "Mobile"];
            const tableRows = filteredData.map((row, index) => [
                index + 1,
                row.employee_id,
                row.name,
                row.role,
                row.mobile
            ]);

            autoTable(doc, {
                head: [tableColumn],
                body: tableRows,
                startY: 20,
            });

            doc.save(`Shop_Attendance_${new Date().toISOString().split('T')[0]}.pdf`);
            showSuccessToast("PDF exported successfully!");
        } catch (error) {
            console.error("Export Error:", error);
            showErrorToast("Failed to export PDF.");
        }
    };

    const handleExportExcel = () => {
        try {
            const worksheet = XLSX.utils.json_to_sheet(filteredData.map((row, index) => ({
                "S.No": index + 1,
                "Employee ID": row.employee_id,
                "Name": row.name,
                "Role": row.role,
                "Mobile": row.mobile
            })));
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, "Shop Attendance");
            XLSX.writeFile(workbook, `Shop_Attendance_${new Date().toISOString().split('T')[0]}.xlsx`);
            showSuccessToast("Excel exported successfully!");
        } catch (error) {
            console.error("Export Error:", error);
            showErrorToast("Failed to export Excel.");
        }
    };

    const customStyles = {
        table: {
            style: {
                border: "1px solid #e5e7eb",
                borderRadius: "10px",
                backgroundColor: "#fff",
                boxShadow: "0 6px 16px rgba(15, 23, 42, 0.08)",
            },
        },
        headCells: {
            style: {
                backgroundColor: "#f1f5f9",
                color: "#0f172a",
                fontWeight: "700",
                fontSize: "14px",
                borderBottom: "1px solid #e2e8f0",
                paddingTop: "10px",
                paddingBottom: "10px",
                lineHeight: "1.2",
            },
        },
        rows: {
            style: {
                borderBottom: "1px solid #f1f5f1",
                fontSize: "14px",
                minHeight: "56px",
            },
        },
        cells: { style: { paddingTop: "14px", paddingBottom: "14px" } },
        pagination: {
            style: {
                borderTop: "1px solid #e2e8f0",
                backgroundColor: "#fff",
                padding: "12px",
            },
        },
    };

    return (
        <>
            <div className="page-wrapper">
                <div className="content content-two">
                    <div className="card">
                        <div className="card-header d-flex align-items-center justify-content-between">
                            <h5 className="mb-0"><i className="isax isax-calendar-tick5 me-2"></i>Shop Attendance</h5>
                        </div>
                        <div className="card-body">


                            {/* Table Search */}
                            <div className="mb-2">
                                <div className="d-flex align-items-center justify-content-between flex-wrap gap-3">
                                    <div className="d-flex align-items-center flex-wrap gap-2">
                                        <div className="position-relative">
                                            <input
                                                type="text"
                                                id="customSearchInput"
                                                className="form-control ps-5"
                                                placeholder={`Search ${activeTab}s...`}
                                                value={searchTerm}
                                                onChange={handleSearch}
                                            />
                                            <i className="isax isax-search-normal position-absolute top-50 start-0 translate-middle-y ms-3 text-muted"></i>
                                        </div>
                                        <a
                                            className="btn btn-outline-white fw-normal d-inline-flex align-items-center"
                                            href="#"
                                            data-bs-toggle="offcanvas"
                                            data-bs-target="#customcanvas"
                                        >
                                            <i className="isax isax-filter me-1"></i>
                                            Filter
                                        </a>
                                    </div>

                                    {/* Role Tabs */}
                                    <div className="d-flex align-items-center gap-2">
                                        <div className="d-flex align-items-center gap-2">
                                            <button onClick={handleExportPDF} className="btn btn-outline-danger d-inline-flex align-items-center">
                                                <i className="isax isax-document me-2"></i> Export PDF
                                            </button>
                                            <button onClick={handleExportExcel} className="btn btn-outline-success d-inline-flex align-items-center">
                                                <i className="isax isax-document-text me-2"></i> Export Excel
                                            </button>
                                        </div>
                                        <button
                                            className={`btn ${activeTab === 'Sales Agent' ? 'btn-primary' : 'btn-outline-primary'}`}
                                            onClick={() => setActiveTab('Sales Agent')}
                                        >
                                            Sales Agents
                                        </button>
                                        <button
                                            className={`btn ${activeTab === 'Delivery Agent' ? 'btn-primary' : 'btn-outline-primary'}`}
                                            onClick={() => setActiveTab('Delivery Agent')}
                                        >
                                            Delivery Agents
                                        </button>
                                    </div>
                                </div>
                            </div>

                            <div className="table-responsive table-scroll-body rounded">
                                <DataTable
                                    columns={shopPresentColumns}
                                    data={filteredData}
                                    progressPending={loading}
                                    progressComponent={
                                        <div className="text-center py-4">
                                            <div className="spinner-border text-primary" role="status">
                                                <span className="visually-hidden">Loading...</span>
                                            </div>
                                            <p className="mt-2 text-muted">Fetching Shop Attendance Data...</p>
                                        </div>
                                    }
                                    pagination
                                    highlightOnHover
                                    responsive
                                    noDataComponent={<div className="text-center py-4"><p className="text-muted">No results found</p></div>}
                                    customStyles={customStyles}
                                />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Filter Offcanvas */}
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
                        <form onSubmit={(e) => {
                            e.preventDefault();
                            setFilterEmployees(tempEmployeeIds);
                            setFilterRoles(tempRoles);

                            // Close offcanvas
                            const offcanvasEl = document.getElementById("customcanvas");
                            if (offcanvasEl) {
                                const bsOffcanvas = window.bootstrap?.Offcanvas?.getInstance(offcanvasEl) || new window.bootstrap.Offcanvas(offcanvasEl);
                                bsOffcanvas?.hide();
                            }
                        }}>
                            {/* Employee Select */}
                            <div className="mb-3">
                                <label className="form-label">Select Employees</label>
                                <Select
                                    isMulti
                                    options={agents.map((u) => ({
                                        value: u.employee_id,
                                        label: u.name,
                                        profile_pic: u.profile_pic,
                                    }))}
                                    value={
                                        tempEmployeeIds && tempEmployeeIds.length > 0
                                            ? agents
                                                .filter((u) => tempEmployeeIds.includes(u.employee_id))
                                                .map((u) => ({
                                                    value: u.employee_id,
                                                    label: u.name,
                                                    profile_pic: u.profile_pic,
                                                }))
                                            : []
                                    }
                                    onChange={(selected) => {
                                        setTempEmployeeIds(selected ? selected.map((s) => s.value) : []);
                                    }}
                                    formatOptionLabel={(option) => (
                                        <div className="d-flex align-items-center">
                                            <img
                                                src={`http://localhost:7000//uploads/profile/${option.profile_pic}`}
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
                            </div>

                            {/* Role Select */}
                            <div className="mb-3">
                                <label className="form-label">Select Role</label>
                                <Select
                                    isMulti
                                    options={[...new Set(agents.map(e => e.role))].map(r => ({ label: r, value: r }))}
                                    value={
                                        tempRoles && tempRoles.length > 0
                                            ? tempRoles.map(r => ({ label: r, value: r }))
                                            : []
                                    }
                                    onChange={(selected) => {
                                        setTempRoles(selected ? selected.map((s) => s.value) : []);
                                    }}
                                    placeholder="Select Role..."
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

                            <div className="offcanvas-footer">
                                <div className="row g-2">
                                    <div className="col-6">
                                        <button type="button" onClick={() => {
                                            setTempEmployeeIds([]);
                                            setTempRoles([]);

                                            setFilterEmployees([]);
                                            setFilterRoles([]);
                                        }} className="btn btn-outline-white w-100">
                                            Reset
                                        </button>
                                    </div>
                                    <div className="col-6">
                                        <button
                                            type="submit"
                                            className="btn btn-primary w-100"
                                            id="filter-submit"
                                        >
                                            Submit
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </form>
                    </div>
                </div>
            </div >
        </>
    );
};

export default ShopAttendance;

