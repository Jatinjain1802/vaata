import React, { useState, useEffect } from "react";
import DataTable from "react-data-table-component";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { showSuccessToast, showErrorToast } from "../../utils/customToast";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

const DemoHandover = () => {
    const navigate = useNavigate();
    const [employees, setEmployees] = useState([]);
    const [loading, setLoading] = useState(true);
    const [dataLoaded, setDataLoaded] = useState(false);
    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState("all");

    // Server URL
    const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:7000';

    useEffect(() => {
        fetchEmployees(filter);
    }, [filter]);

    const fetchEmployees = async (filterType = "all") => {
        try {
            setLoading(true);
            // Fetch unique employers from expenses API
            const response = await axios.get(`${SERVER_URL}/api/expenses/unique-employers?filter=${filterType}`, {
                withCredentials: true
            });
            let employers = response.data;

            // Get roles for each employer
            const updatedEmployers = await Promise.all(
                employers.map(async (emp) => {
                    try {
                        const res = await axios.get(`${SERVER_URL}/api/employees/get/${emp.agent_id}`, {
                            withCredentials: true
                        });
                        return {
                            ...emp,
                            agent_roles: res.data?.data?.role || "N/A",
                            email: res.data?.data?.email || "N/A",
                            phone: res.data?.data?.mobile || res.data?.data?.phone || "N/A",
                        };
                    } catch (err) {
                        console.error("Role fetch failed for", emp.agent_id);
                        return { ...emp, agent_roles: "N/A" };
                    }
                })
            );

            setEmployees(updatedEmployers);
            setDataLoaded(true);
        } catch (err) {
            console.error("Error fetching employees:", err);
            showErrorToast("Failed to fetch employee records");
            setDataLoaded(true);
        } finally {
            setLoading(false);
        }
    };

    // Handle search input
    const handleSearch = (e) => {
        setSearch(e.target.value);
    };

    const filteredEmployees = employees.filter((item) => {
        const searchLower = search.toLowerCase();
        return (
            item.agent_id?.toLowerCase().includes(searchLower) ||
            item.agent_name?.toLowerCase().includes(searchLower) ||
            item.agent_roles?.toLowerCase().includes(searchLower)
        );
    });

    // Get role badge class based on role type
    const getRoleBadgeClass = (role) => {
        if (role === "Admin") return "bg-soft-danger text-danger";
        if (role === "Delivery Agent") return "bg-soft-info text-info";
        if (role === "Sales Agent") return "bg-soft-success text-success";
        return "bg-soft-secondary text-secondary";
    };

    const columns = [
        {
            name: "S.No",
            selector: (row, index) => index + 1,
            width: "70px",
            sortable: false,
        },
        {
            name: "Agent ID",
            cell: (row) => (
                <span className="badge bg-soft-primary text-primary" style={{ fontWeight: 600, pointerEvents: "none" }}>
                    {row.agent_id}
                </span>
            ),
            width: "130px",
            sortable: true,
        },
        {
            name: "Agent Name",
            cell: (row) => (
                <div className="d-flex align-items-center gap-2">
                    <img
                        src={`${SERVER_URL}/uploads/profile/${row.profile_pic}`}
                        className="avatar-sm-cust rounded-circle flex-shrink-0"
                        alt="user"
                        style={{ width: "40px", height: "40px", objectFit: "cover" }}
                        onError={(e) => (e.currentTarget.src = "assets/img/profile.png")}
                    />
                    <span>{row.agent_name}</span>
                </div>
            ),
            sortable: true,
        },
        {
            name: "Agent Role",
            sortable: true,
            cell: (row) => {
                const role = row.agent_roles || "";
                let badgeClass = "bg-soft-secondary text-secondary";
                if (role === "Admin") badgeClass = "bg-soft-danger text-danger";
                else if (role === "Delivery Agent") badgeClass = "bg-soft-info text-info";
                else if (role === "Sales Agent") badgeClass = "bg-soft-success text-success";

                return (
                    <span className={`badge ${badgeClass}`} style={{ fontWeight: 600 }}>
                        {row.agent_roles || "N/A"}
                    </span>
                );
            },
        },
        {
            name: "Action",
            width: "100px",
            cell: (row) => (
                <div className="d-flex action-item">
                    <button
                        className="dropdown-item d-flex align-items-center me-2"
                        onClick={() => navigate("/demo-handover-details", {
                            state: {
                                agentId: row.agent_id,
                                agentName: row.agent_name,
                                agentRole: row.agent_roles
                            }
                        })}
                    >
                        <i className="isax isax-eye" />
                    </button>
                </div>
            ),
        },
    ];

    const exportToExcel = () => {
        const worksheet = XLSX.utils.json_to_sheet(filteredEmployees.map((emp, index) => ({
            "S.No": index + 1,
            "Agent ID": emp.agent_id,
            "Agent Name": emp.agent_name,
            "Agent Role": emp.agent_roles,
        })));
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Employees");
        XLSX.writeFile(workbook, "DemoHandover_Employees.xlsx");
    };

    const exportToPDF = () => {
        const doc = new jsPDF();
        doc.text("Demo Handover - Employees List", 20, 10);
        const tableColumn = ["S.No", "Agent ID", "Agent Name", "Agent Role"];
        const tableRows = [];

        filteredEmployees.forEach((row, index) => {
            const rowData = [
                index + 1,
                row.agent_id,
                row.agent_name,
                row.agent_roles,
            ];
            tableRows.push(rowData);
        });

        autoTable(doc, {
            head: [tableColumn],
            body: tableRows,
            startY: 20,
        });
        doc.save("DemoHandover_Employees.pdf");
    };

    // Custom styles (same as ExpenseClaims)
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
        rows: {
            style: {
                borderBottom: "1px solid #f1f1f1",
                fontSize: "14px",
            },
        },
        cells: {
            style: {
                paddingTop: "12px",
                paddingBottom: "12px",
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
                <div className="card">
                    <div className="card-header d-flex align-items-center justify-content-between">
                        <h5 className="mb-0"><i className="isax isax-box-tick me-2"></i>Demo Product Handovers</h5>
                    </div>
                    <div className="card-body">

                        {/* Search */}
                        <div className="mb-3">
                            <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
                                <div className="d-flex align-items-center gap-2">
                                    <div className="position-relative">
                                        <input
                                            type="text"
                                            className="form-control ps-5"
                                            placeholder="Search by Agent ID or Name..."
                                            value={search}
                                            onChange={handleSearch}
                                        />
                                        <i className="isax isax-search-normal position-absolute top-50 start-0 translate-middle-y ms-3 text-muted"></i>
                                    </div>
                                </div>

                                <div className="d-flex align-items-center gap-2">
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
                        </div>

                        {/* DataTable */}
                        <DataTable
                            columns={columns}
                            data={dataLoaded ? filteredEmployees : []}
                            progressPending={loading}
                            progressComponent={
                                <div className="text-center py-4">
                                    <div className="spinner-border text-primary" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    <p className="mt-2 text-muted">Fetching Employees...</p>
                                </div>
                            }
                            noDataComponent={<div className="text-center py-4"><p className="text-muted">No employees found</p></div>}
                            responsive
                            highlightOnHover
                            pagination
                            persistTableHead
                            customStyles={customStyles}
                        />
                    </div>
                </div>
            </div>
        </div>
    );
};

export default DemoHandover;
