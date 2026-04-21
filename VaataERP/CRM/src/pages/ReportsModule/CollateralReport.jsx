import React, { useEffect, useState } from "react";
import DataTable from "react-data-table-component";
import axios from "axios";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import Select from "react-select";
import { showSuccessToast, showErrorToast } from "../../utils/customToast";
import {
    PieChart,
    Pie,
    Cell,
    Tooltip,
    Legend,
    ResponsiveContainer,
    ComposedChart,
    Bar,
    Line,
    XAxis,
    YAxis,
    LabelList
} from "recharts";





const CollateralReport = () => {

    const [hoveredCard, setHoveredCard] = useState(null);


    const [inventoryLogs, setInventoryLogs] = useState([]);
    const [loadingLogs, setLoadingLogs] = useState(false);


    const [showModal, setShowModal] = useState(false);
    const [selectedCollateral, setSelectedCollateral] = useState(null);




    const [inventoryChartFilter, setInventoryChartFilter] = useState("Yearly");

    const [inventoryDropdownOpen, setInventoryDropdownOpen] = useState(false);

    const [requestChartFilter, setRequestChartFilter] = useState("YEARLY");

    // Active filter states (applied filters)
    const [filterType, setFilterType] = useState([]);
    const [filterStatus, setFilterStatus] = useState([]);

    // Temporary filter states (before submit)
    const [tempType, setTempType] = useState([]);
    const [tempStatus, setTempStatus] = useState([]);

    const [collaterals, setCollaterals] = useState([]);
    const [search, setSearch] = useState("");
    const [filtered, setFiltered] = useState([]);


    const [requests, setRequests] = useState([]);

    // ---------------- DATATABLE STYLES - MATCHING EMPLOYEE REPORTS ----------------
    const dataTableTextStyles = {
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


    // --------- Collateral ID Chip Style (INLINE ONLY) ----------
    const collateralIdChipStyle = {
        display: "inline-block",
        padding: "6px 14px",
        borderRadius: "5px",
        backgroundColor: "#ede9fe",     // light purple
        color: "#4338ca",               // indigo text
        fontSize: "13px",
        fontWeight: 600,
        letterSpacing: "0.3px",
        whiteSpace: "nowrap",
        transition: "all 0.25s ease",
    };


    // --------- Modern Summary Card Styles (INLINE ONLY) ----------
    const summaryCardBase = {
        position: "relative",
        background: "#ffffff",
        borderRadius: "18px",
        padding: "22px",
        boxShadow: "0 10px 30px rgba(0,0,0,0.08)",
        transition: "all 0.35s ease",
        overflow: "hidden",
    };

    const summaryCardHoverStyle = {
        transform: "translateY(-6px)",
        boxShadow: "0 18px 45px rgba(0,0,0,0.14)",
    };

    const iconBubble = (gradient) => ({
        width: "56px",
        height: "56px",
        borderRadius: "16px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: gradient,
        color: "#fff",
        fontSize: "22px",
        flexShrink: 0,
    });

    const cornerGradient = (gradient) => ({
        position: "absolute",
        top: "-45px",
        right: "-45px",
        width: "150px",
        height: "150px",
        borderRadius: "50%",
        background: gradient,
        opacity: 0.15,
    });



    // INVENTORY FILTER LOGIC (Today / Weekly / Monthly / Yearly)
    const getFilteredInventory = () => {
        const now = new Date();

        return collaterals.filter(item => {
            const created = new Date(item.created_at);

            if (inventoryChartFilter === "Weekly") {
                const last7 = new Date();
                last7.setDate(now.getDate() - 7);
                return created >= last7;
            }

            if (inventoryChartFilter === "Monthly") {
                return (
                    created.getMonth() === now.getMonth() &&
                    created.getFullYear() === now.getFullYear()
                );
            }

            if (inventoryChartFilter === "Yearly") {
                return created.getFullYear() === now.getFullYear();
            }

            return true;
        });
    };

    const chartCardStyle = (isHover) => ({
        transition: "box-shadow 0.25s ease",
        boxShadow: isHover
            ? "0 18px 36px rgba(0,0,0,0.14)"
            : "0 8px 20px rgba(0,0,0,0.06)",
    });

    const collateralAllStatusChart = [
        {
            name: "Total",
            value: collaterals.length,
            color: "#6366f1",
        },
        {
            name: "Active",
            value: collaterals.filter(i => i.status === "Active").length,
            color: "#22c55e",
        },
        {
            name: "Low Stock",
            value: collaterals.filter(i => i.quantity < 10 && i.quantity > 0).length,
            color: "#facc15",
        },
        {
            name: "Out of Stock",
            value: collaterals.filter(i => i.quantity === 0).length,
            color: "#ef4444",
        },
    ].filter(d => d.value > 0);



    const filteredInventory = getFilteredInventory();


    // IMAGE-STYLE INVENTORY DONUT DATA
    const inventoryDonutData = [
        {
            name: "Active",
            value: filteredInventory.filter(i => i.status === "Active").length,
            color: "#22C55E",
        },
        {
            name: "Inactive",
            value: filteredInventory.filter(i => i.status === "Inactive").length,
            color: "#EF4444",
        },
    ].filter(d => d.value > 0);






    const getFilteredRequestsForChart = () => {
        const now = new Date();

        if (requestChartFilter === "WEEKLY") {
            const last7Days = new Date();
            last7Days.setDate(now.getDate() - 7);
            return requests.filter(r => new Date(r.created_at) >= last7Days);
        }

        if (requestChartFilter === "MONTHLY") {
            return requests.filter(r => {
                const d = new Date(r.created_at);
                return (
                    d.getMonth() === now.getMonth() &&
                    d.getFullYear() === now.getFullYear()
                );
            });
        }

        // YEARLY
        return requests.filter(r => {
            const d = new Date(r.created_at);
            return d.getFullYear() === now.getFullYear();
        });
    };

    const chartFilteredRequests = getFilteredRequestsForChart();


    // ---------------- REQUEST SUMMARY ----------------
    const requestSummary = {
        pending: chartFilteredRequests.filter(r => r.status === "Pending").length,
        approved: chartFilteredRequests.filter(r => r.status === "Approved").length,
        rejected: chartFilteredRequests.filter(r => r.status === "Rejected").length,
    };



    const fetchRequests = async () => {
        try {
            const res = await axios.get("http://localhost:7000/api/collateral_inventory_requests/get", { withCredentials: true });
            setRequests(res.data || []);
        } catch (err) {
            console.log("Error fetching requests:", err);
        }
    };

    // ---------------- REQUEST INFOGRAPHIC DATA ----------------
    const requestInfographicData = [
        {
            name: "Approved",
            value: requestSummary.approved,
            color: "#22C55E",
        },
        {
            name: "Pending",
            value: requestSummary.pending,
            color: "#F59E0B",
        },
        {
            name: "Rejected",
            value: requestSummary.rejected,
            color: "#EF4444",
        },
    ].filter(d => d.value > 0);


    const collateral3DChartData = [
        {
            name: "Total",
            value: collaterals.length,
            color: "#6366f1",
        },
        {
            name: "Active",
            value: collaterals.filter(i => i.status === "Active").length,
            color: "#22c55e",
        },
        {
            name: "Low Stock",
            value: collaterals.filter(i => i.quantity < 10 && i.quantity > 0).length,
            color: "#facc15",
        },
        {
            name: "Out of Stock",
            value: collaterals.filter(i => i.quantity === 0).length,
            color: "#ef4444",
        },
    ].filter(d => d.value > 0);




    // -------------------- Fetch All Collaterals --------------------
    const fetchCollaterals = async () => {
        try {
            const res = await axios.get("http://localhost:7000/api/marketingcollaterals/get", { withCredentials: true });
            setCollaterals(res.data);
            setFiltered(res.data);
        } catch (err) {
            console.log("Error fetching collaterals:", err);
        }
    };



    useEffect(() => {
        fetchCollaterals();
        fetchRequests();
    }, []);


    // ---------------- SUMMARY PIE CHART VALUES ----------------#
    const chartValues = [
        {
            name: "Inactive Items",
            value: collaterals.filter(x => x.status === "Inactive").length,
            color: "#7B61FF",
        },
        { name: "Active Items", value: collaterals.filter(x => x.status === "Active").length, color: "#22C55E" },
        { name: "Low Stock", value: collaterals.filter(x => x.quantity < 10 && x.quantity > 0).length, color: "#FACC15" },
        { name: "Out of Stock", value: collaterals.filter(x => x.quantity === 0).length, color: "#EF4444" }
    ];

    // ---------------- RIGHT-SIDE DONUT CHART DATA ----------------
    const donutData = [
        { name: "Active", value: collaterals.filter(x => x.status === "Active").length, color: "#1E88FF" },
        { name: "Inactive", value: collaterals.filter(x => x.status !== "Active").length, color: "#22C55E" }
    ];

    // ---------------- Filtering ----------------
    useEffect(() => {
        let data = [...collaterals];

        // Search filter
        if (search.trim()) {
            data = data.filter(item =>
                item.collateral_id?.toLowerCase().includes(search.toLowerCase()) ||
                item.collateral_name?.toLowerCase().includes(search.toLowerCase()) ||
                item.type?.toLowerCase().includes(search.toLowerCase())
            );
        }

        // Type filter (multi-select)
        if (filterType.length > 0) {
            data = data.filter(item => filterType.includes(item.type));
        }

        // Status filter (multi-select)
        if (filterStatus.length > 0) {
            data = data.filter(item => filterStatus.includes(item.status));
        }

        setFiltered(data);
    }, [search, filterType, filterStatus, collaterals]);


    // ---------------- Fetch Logs (SAFE VERSION) ----------------
    const fetchInventoryLogs = async (code) => {
        try {
            setLoadingLogs(true);
            const res = await axios.get(
                `http://localhost:7000/api/collaterals_inventory/get/${code}`
                , { withCredentials: true });
            setInventoryLogs(res.data || []);
        } catch (error) {
            console.error("Error fetching inventory logs:", error);
        } finally {
            setLoadingLogs(false);
        }
    };



    // ---------------- Table Columns ----------------
    const columns = [
        {
            name: "S.No",
            width: "80px",
            center: true,
            cell: (row, index) => (
                <span className="fw-semibold">{index + 1}</span>
            ),
        },
        {
            name: "Collateral ID",
            selector: row => row.collateral_id,
            sortable: true,
            width: "150px",
            cell: row => (
                <span className="badge bg-soft-primary text-primary" style={{ fontWeight: 600 }}>
                    {row.collateral_id}
                </span>
            )
        },
        {
            name: "Collateral Name",
            selector: row => row.collateral_name,
            sortable: true,
            cell: row => (
                <span className="fw-semibold">{row.collateral_name}</span>
            )
        },
        {
            name: "Collateral Type",
            selector: row => row.type,
            sortable: true,
            width: "140px",
            cell: row => (
                <span className="badge bg-soft-info text-info">
                    {row.type}
                </span>
            )
        },
        {
            name: "Available Quantity",
            selector: row => row.quantity,
            sortable: true,
            width: "150px",
            cell: row => (
                <span
                    className={`badge ${row.quantity === 0
                        ? "bg-danger-subtle text-danger"
                        : row.quantity < 10
                            ? "bg-warning-subtle text-warning"
                            : "bg-success-subtle text-success"
                        }`}
                    style={{ fontWeight: 600 }}
                >
                    {row.quantity}
                </span>
            )
        },
        {
            name: "Operational Status",
            selector: row => row.status,
            sortable: true,
            width: "150px",
            cell: row => (
                <span
                    className={`badge ${row.status === "Active"
                        ? "bg-success-subtle text-success"
                        : "bg-danger-subtle text-danger"
                        }`}
                >
                    {row.status}
                </span>
            )
        },
        {
            name: "Date Added",
            selector: row => row.created_at,
            sortable: true,
            cell: row => (
                <span className="text-muted">
                    {new Date(row.created_at).toLocaleDateString()}
                </span>
            )
        },
        {
            name: "Action",
            button: true,
            width: "90px",
            cell: (row) => (
                <div className="d-flex action-item">
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            setSelectedCollateral(row);
                            setShowModal(true);
                            fetchInventoryLogs(row.collateral_id);
                        }}
                        title="View Details"
                        className="dropdown-item d-flex align-items-center"

                    >
                        <i className="isax isax-eye"></i>
                    </button></div>
            ),
        },
    ];

    const CHART_HEIGHT = 290;

    // ---------------- REQUEST DONUT DATA ----------------
    const requestDonutData = [
        {
            name: "Approved",
            value: requestSummary.approved,
            color: "#7070f1ff",
        },
        {
            name: "Pending",
            value: requestSummary.pending,
            color: "#10a7acff",
        },
        {
            name: "Rejected",
            value: requestSummary.rejected,
            color: "#f24f96ff",
        },
    ].filter(d => d.value > 0);



    const metricCardStyle = (isHovered) => ({
        borderRadius: "16px",
        transition: "all 0.35s ease",
        transform: isHovered
            ? "translateY(-10px) scale(1.03)"
            : "translateY(0) scale(1)",
        boxShadow: isHovered
            ? "0 20px 45px rgba(0,0,0,0.15)"
            : "0 6px 18px rgba(0,0,0,0.08)",
    });

    // Filter submit handler - matching Roles.jsx
    const handleFilterSubmit = (e) => {
        e.preventDefault();
        setFilterType(tempType);
        setFilterStatus(tempStatus);

        const offcanvasEl = document.getElementById("collateral_filter_offcanvas");
        if (offcanvasEl) {
            const bsOffcanvas = window.bootstrap?.Offcanvas?.getInstance(offcanvasEl) || new window.bootstrap.Offcanvas(offcanvasEl);
            bsOffcanvas?.hide();
        }
    };

    // Filter reset handler - matching Roles.jsx
    const handleFilterReset = () => {
        setTempType([]);
        setTempStatus([]);
        setFilterType([]);
        setFilterStatus([]);
    };

    // Export to PDF function - matching Roles.jsx
    const exportToPDF = () => {
        try {
            const doc = new jsPDF();
            doc.setFontSize(20);
            doc.text('Collateral Report', 14, 22);
            doc.setFontSize(10);
            doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 30);

            const tableColumns = ['S.No', 'Collateral ID', 'Collateral Name', 'Type', 'Quantity', 'Status', 'Date Added'];

            const tableData = filtered.map((item, index) => [
                index + 1,
                item.collateral_id || '',
                item.collateral_name || '',
                item.type || '',
                item.quantity || 0,
                item.status || 'Inactive',
                item.created_at ? new Date(item.created_at).toLocaleDateString() : ''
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
                    fontStyle: 'bold'
                },
                alternateRowStyles: {
                    fillColor: [245, 245, 245]
                }
            });

            doc.save(`collateral_report_${new Date().toISOString().split('T')[0]}.pdf`);
            showSuccessToast("PDF exported successfully!");

        } catch (error) {
            console.error('Error exporting PDF:', error);
            showErrorToast("Failed to export PDF!");
        }
    };

    // Export to Excel function - matching Roles.jsx
    const exportToExcel = () => {
        try {
            const worksheet = XLSX.utils.json_to_sheet(filtered.map((item, index) => ({
                "S.No": index + 1,
                "Collateral ID": item.collateral_id,
                "Collateral Name": item.collateral_name,
                "Type": item.type,
                "Available Quantity": item.quantity,
                "Status": item.status || "Inactive",
                "Date Added": item.created_at ? new Date(item.created_at).toLocaleDateString() : ''
            })));
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, "Collateral Report");
            XLSX.writeFile(workbook, "collateral_report.xlsx");

            setTimeout(() => {
                showSuccessToast("Excel exported successfully!");
            }, 300);

        } catch (error) {
            console.error('Error exporting Excel:', error);
            showErrorToast("Failed to export Excel!");
        }
    };


    return (
        <div className="page-wrapper">
            <div className="content content-two">
                <div className="card card-body" style={{ border: "1px solid #e5e7eb" }}>
                    <div>
                        <h5 className="fw-bold mb-1"><i className="isax isax-chart-21 me-2"></i>Collateral Report</h5>
                        <p className="text-muted mb-0 small">Comprehensive view of Inventory Status, Stock Levels, and Collateral Requests</p>

                    </div>

                    <br />

                    {/* ------------------- SUMMARY CARDS - MATCHING EMPLOYEE REPORTS ------------------- */}
                    <div className="row g-3 mb-4">
                        {[
                            {
                                label: "Total Collateral Items",
                                value: collaterals.length,
                                icon: "isax isax-box",
                                gradient: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                                lightBg: "rgba(102, 126, 234, 0.08)",
                                color: "#667eea",
                            },
                            {
                                label: "Active Items",
                                value: collaterals.filter(x => x.status === "Active").length,
                                icon: "isax isax-tick-circle",
                                gradient: "linear-gradient(135deg, #11998e 0%, #38ef7d 100%)",
                                lightBg: "rgba(17, 153, 142, 0.08)",
                                color: "#11998e",
                            },
                            {
                                label: "Low Stock Items",
                                value: collaterals.filter(x => x.quantity < 10 && x.quantity > 0).length,
                                icon: "isax isax-warning-2",
                                gradient: "linear-gradient(135deg, #f093fb 0%, #f5576c 100%)",
                                lightBg: "rgba(240, 147, 251, 0.08)",
                                color: "#f093fb",
                            },
                            {
                                label: "Out of Stock",
                                value: collaterals.filter(x => x.quantity === 0).length,
                                icon: "isax isax-close-circle",
                                gradient: "linear-gradient(135deg, #eb3349 0%, #f45c43 100%)",
                                lightBg: "rgba(235, 51, 73, 0.08)",
                                color: "#eb3349",
                            },
                        ].map((item, index) => (
                            <div key={index} className="col-6 col-lg-3">
                                <div
                                    className="card h-100 position-relative overflow-hidden"
                                    style={{
                                        background: "#fff",
                                        border: "1px solid #e5e7eb",
                                        borderRadius: "16px",
                                        transition: "all 0.3s ease",
                                        cursor: "pointer",
                                    }}
                                    onMouseEnter={(e) => {
                                        e.currentTarget.style.transform = "translateY(-4px)";
                                        e.currentTarget.style.borderColor = "#d1d5db";
                                    }}
                                    onMouseLeave={(e) => {
                                        e.currentTarget.style.transform = "translateY(0)";
                                        e.currentTarget.style.borderColor = "#e5e7eb";
                                    }}
                                >
                                    {/* Decorative gradient accent */}
                                    <div
                                        style={{
                                            position: "absolute",
                                            top: 0,
                                            right: 0,
                                            width: "100px",
                                            height: "100px",
                                            background: item.lightBg,
                                            borderRadius: "0 16px 0 100%",
                                            opacity: 0.6,
                                        }}
                                    />
                                    <div className="card-body p-3 position-relative">
                                        <div className="d-flex align-items-start justify-content-between">
                                            {/* Left side - Text content */}
                                            <div className="flex-grow-1">
                                                <p
                                                    className="mb-1 text-uppercase fw-semibold"
                                                    style={{
                                                        fontSize: "11px",
                                                        letterSpacing: "0.5px",
                                                        color: "#6b7280"
                                                    }}
                                                >
                                                    {item.label}
                                                </p>
                                                <h3
                                                    className="mb-1 fw-bold"
                                                    style={{
                                                        fontSize: "26px",
                                                        color: "#1a1a2e",
                                                        lineHeight: 1.2,
                                                    }}
                                                >
                                                    {item.value}
                                                </h3>
                                                <span
                                                    className="d-inline-flex align-items-center gap-1"
                                                    style={{
                                                        fontSize: "12px",
                                                        color: "#9ca3af",
                                                    }}
                                                >
                                                    Updated just now
                                                </span>
                                            </div>

                                            {/* Icon bubble */}
                                            <div
                                                style={{
                                                    width: "48px",
                                                    height: "48px",
                                                    borderRadius: "12px",
                                                    display: "flex",
                                                    alignItems: "center",
                                                    justifyContent: "center",
                                                    background: item.gradient,
                                                    color: "#fff",
                                                    fontSize: "20px",
                                                    flexShrink: 0,
                                                }}
                                            >
                                                <i className={item.icon}></i>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>


                    {/* ------------------- CHARTS ROW - MATCHING EMPLOYEE REPORTS ------------------- */}
                    <div className="row g-3 mb-4">

                        {/* LEFT: REQUEST STATUS BAR CHART */}
                        <div className="col-lg-6 col-md-12">
                            <div
                                className="card h-100"
                                style={{
                                    borderRadius: "16px",
                                    border: "1px solid #e5e7eb",
                                    overflow: "hidden"
                                }}
                            >
                                <div className="card-body p-4">
                                    {/* HEADER WITH STYLED DROPDOWN */}
                                    <div className="d-flex justify-content-between align-items-center mb-3">
                                        <h6 className="card-title fw-bold mb-0">Request Status Overview</h6>
                                        <div className="dropdown position-relative">
                                            <button
                                                className="btn btn-sm d-flex align-items-center gap-2"
                                                type="button"
                                                data-bs-toggle="dropdown"
                                                style={{
                                                    border: "1px solid #e5e7eb",
                                                    borderRadius: 8,
                                                    padding: "6px 14px",
                                                    background: "linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)",
                                                    cursor: "pointer",
                                                    fontSize: 13,
                                                    color: "#374151",
                                                    fontWeight: 500,
                                                    boxShadow: "0 1px 2px rgba(0,0,0,0.05)",
                                                }}
                                            >
                                                <i className="isax isax-calendar-2" style={{ fontSize: 14, color: "#667eea" }}></i>
                                                <span>{requestChartFilter.charAt(0) + requestChartFilter.slice(1).toLowerCase()}</span>
                                                <i className="isax isax-arrow-down-1" style={{ fontSize: 12, color: "#9ca3af" }}></i>
                                            </button>
                                            <ul className="dropdown-menu dropdown-menu-end shadow-lg border-0" style={{ borderRadius: 10, padding: "8px 0" }}>
                                                {["WEEKLY", "MONTHLY", "YEARLY"].map((f) => (
                                                    <li key={f}>
                                                        <button
                                                            className="dropdown-item d-flex align-items-center gap-2"
                                                            style={{
                                                                fontSize: 13,
                                                                padding: "8px 16px",
                                                                color: requestChartFilter === f ? "#667eea" : "#374151",
                                                                fontWeight: requestChartFilter === f ? 600 : 400,
                                                                background: requestChartFilter === f ? "#f0f1ff" : "transparent",
                                                            }}
                                                            onClick={() => setRequestChartFilter(f)}
                                                        >
                                                            {requestChartFilter === f && <i className="isax isax-tick-circle" style={{ fontSize: 14, color: "#667eea" }}></i>}
                                                            {f.charAt(0) + f.slice(1).toLowerCase()}
                                                        </button>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    </div>

                                    {/* CHART */}
                                    <div style={{ height: CHART_HEIGHT }}>
                                        {requestInfographicData.length === 0 ? (
                                            <div className="d-flex flex-column align-items-center justify-content-center h-100">
                                                <div
                                                    style={{
                                                        width: "80px",
                                                        height: "80px",
                                                        borderRadius: "50%",
                                                        background: "linear-gradient(135deg, #f0f1ff 0%, #e0e7ff 100%)",
                                                        display: "flex",
                                                        alignItems: "center",
                                                        justifyContent: "center",
                                                        marginBottom: "16px"
                                                    }}
                                                >
                                                    <i className="isax isax-chart-21" style={{ fontSize: "36px", color: "#667eea" }}></i>
                                                </div>
                                                <h6 className="fw-semibold mb-2" style={{ color: "#374151" }}>No Request Data Available</h6>
                                                <p className="text-muted text-center mb-0" style={{ fontSize: "13px", maxWidth: "250px" }}>
                                                    There are no collateral requests for the selected time period.
                                                </p>
                                            </div>
                                        ) : (
                                            <ResponsiveContainer width="100%" height="100%">
                                                <ComposedChart
                                                    data={requestInfographicData}
                                                    margin={{ top: 40, right: 20, left: 20, bottom: 10 }}
                                                >
                                                    <XAxis dataKey="name" axisLine={false} tickLine={false} />
                                                    <YAxis hide />

                                                    <Line
                                                        type="monotone"
                                                        dataKey="value"
                                                        stroke="#9CA3AF"
                                                        strokeWidth={2}
                                                        dot={{ r: 6, strokeWidth: 2, fill: "#fff" }}
                                                        activeDot={{ r: 8 }}
                                                        isAnimationActive
                                                    />

                                                    <Bar
                                                        dataKey="value"
                                                        barSize={60}
                                                        radius={[10, 10, 6, 6]}
                                                        isAnimationActive
                                                        animationDuration={1000}
                                                    >
                                                        {requestInfographicData.map((entry, index) => (
                                                            <Cell key={index} fill={`url(#reqGrad-${index})`} />
                                                        ))}

                                                        <LabelList
                                                            dataKey="value"
                                                            position="top"
                                                            style={{ fontSize: 13, fontWeight: 600 }}
                                                        />
                                                    </Bar>

                                                    <defs>
                                                        {requestInfographicData.map((entry, index) => (
                                                            <linearGradient
                                                                key={index}
                                                                id={`reqGrad-${index}`}
                                                                x1="0"
                                                                y1="0"
                                                                x2="0"
                                                                y2="1"
                                                            >
                                                                <stop offset="0%" stopColor={entry.color} />
                                                                <stop offset="100%" stopColor="#000" stopOpacity={0.18} />
                                                            </linearGradient>
                                                        ))}
                                                    </defs>

                                                    <Tooltip
                                                        contentStyle={{
                                                            borderRadius: "12px",
                                                            padding: "8px 12px",
                                                            border: "none",
                                                            boxShadow: "0 2px 10px rgba(0,0,0,0.12)",
                                                        }}
                                                        formatter={(value) => {
                                                            const total = requestInfographicData.reduce(
                                                                (sum, i) => sum + i.value,
                                                                0
                                                            );
                                                            const percent = total
                                                                ? ((value / total) * 100).toFixed(1)
                                                                : 0;
                                                            return [`${value} (${percent}%)`, "Requests"];
                                                        }}
                                                    />
                                                </ComposedChart>
                                            </ResponsiveContainer>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* RIGHT: INVENTORY OVERVIEW SUMMARY (DONUT) */}
                        <div className="col-lg-6 col-md-12">
                            <div
                                className="card h-100"
                                style={{
                                    borderRadius: "16px",
                                    border: "1px solid #e5e7eb",
                                    overflow: "hidden"
                                }}
                            >
                                <div className="card-body p-4">
                                    {/* HEADER WITH STYLED DROPDOWN */}
                                    <div className="d-flex justify-content-between align-items-center mb-3">
                                        <h6 className="card-title fw-bold mb-0">Inventory Overview Summary</h6>
                                        <div className="dropdown position-relative">
                                            <button
                                                className="btn btn-sm d-flex align-items-center gap-2"
                                                type="button"
                                                data-bs-toggle="dropdown"
                                                style={{
                                                    border: "1px solid #e5e7eb",
                                                    borderRadius: 8,
                                                    padding: "6px 14px",
                                                    background: "linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)",
                                                    cursor: "pointer",
                                                    fontSize: 13,
                                                    color: "#374151",
                                                    fontWeight: 500,
                                                    boxShadow: "0 1px 2px rgba(0,0,0,0.05)",
                                                }}
                                            >
                                                <i className="isax isax-calendar-2" style={{ fontSize: 14, color: "#667eea" }}></i>
                                                <span>{inventoryChartFilter}</span>
                                                <i className="isax isax-arrow-down-1" style={{ fontSize: 12, color: "#9ca3af" }}></i>
                                            </button>
                                            <ul className="dropdown-menu dropdown-menu-end shadow-lg border-0" style={{ borderRadius: 10, padding: "8px 0" }}>
                                                {["Weekly", "Monthly", "Yearly"].map((option) => (
                                                    <li key={option}>
                                                        <button
                                                            className="dropdown-item d-flex align-items-center gap-2"
                                                            style={{
                                                                fontSize: 13,
                                                                padding: "8px 16px",
                                                                color: inventoryChartFilter === option ? "#667eea" : "#374151",
                                                                fontWeight: inventoryChartFilter === option ? 600 : 400,
                                                                background: inventoryChartFilter === option ? "#f0f1ff" : "transparent",
                                                            }}
                                                            onClick={() => setInventoryChartFilter(option)}
                                                        >
                                                            {inventoryChartFilter === option && <i className="isax isax-tick-circle" style={{ fontSize: 14, color: "#667eea" }}></i>}
                                                            {option}
                                                        </button>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    </div>

                                    {/* CHART */}
                                    <div style={{ height: CHART_HEIGHT }}>
                                        {inventoryDonutData.length === 0 ? (
                                            <div className="d-flex flex-column align-items-center justify-content-center h-100">
                                                <div
                                                    style={{
                                                        width: "80px",
                                                        height: "80px",
                                                        borderRadius: "50%",
                                                        background: "linear-gradient(135deg, #e0f2fe 0%, #bae6fd 100%)",
                                                        display: "flex",
                                                        alignItems: "center",
                                                        justifyContent: "center",
                                                        marginBottom: "16px"
                                                    }}
                                                >
                                                    <i className="isax isax-box" style={{ fontSize: "36px", color: "#0284c7" }}></i>
                                                </div>
                                                <h6 className="fw-semibold mb-2" style={{ color: "#374151" }}>No Inventory Data Available</h6>
                                                <p className="text-muted text-center mb-0" style={{ fontSize: "13px", maxWidth: "250px" }}>
                                                    There are no collateral items for the selected time period.
                                                </p>
                                            </div>
                                        ) : (
                                            <ResponsiveContainer width="100%" height="100%">
                                                <PieChart>
                                                    <Pie
                                                        data={inventoryDonutData}
                                                        dataKey="value"
                                                        innerRadius={60}
                                                        outerRadius={90}
                                                        paddingAngle={3}
                                                        stroke="none"
                                                        style={{ outline: "none" }}
                                                        label={({ cx, cy, midAngle, outerRadius, percent, index }) => {
                                                            const RADIAN = Math.PI / 180;
                                                            const offset = 28;
                                                            const x = cx + (outerRadius + offset) * Math.cos(-midAngle * RADIAN);
                                                            const y = cy + (outerRadius + offset) * Math.sin(-midAngle * RADIAN);

                                                            return (
                                                                <text
                                                                    x={x}
                                                                    y={y}
                                                                    fontSize="12"
                                                                    fill={inventoryDonutData[index]?.color || "#666"}
                                                                    textAnchor={x > cx ? "start" : "end"}
                                                                    dominantBaseline="central"
                                                                    style={{
                                                                        filter: "drop-shadow(0 0 1px rgba(0,0,0,0.2))",
                                                                        fontWeight: 600,
                                                                    }}
                                                                >
                                                                    {(percent * 100).toFixed(0)}%
                                                                </text>
                                                            );
                                                        }}
                                                        labelLine={false}
                                                    >
                                                        {inventoryDonutData.map((entry, index) => (
                                                            <Cell
                                                                key={index}
                                                                fill={entry.color}
                                                                style={{ outline: "none" }}
                                                            />
                                                        ))}
                                                    </Pie>

                                                    <Tooltip
                                                        contentStyle={{
                                                            borderRadius: "12px",
                                                            padding: "8px 12px",
                                                            border: "none",
                                                            boxShadow: "0 2px 10px rgba(0,0,0,0.12)",
                                                        }}
                                                        formatter={(value) => {
                                                            const total = inventoryDonutData.reduce(
                                                                (sum, item) => sum + item.value,
                                                                0
                                                            );
                                                            const percent = total
                                                                ? ((value / total) * 100).toFixed(1)
                                                                : 0;
                                                            return [`${value} (${percent}%)`, "Items"];
                                                        }}
                                                    />

                                                    <Legend
                                                        verticalAlign="bottom"
                                                        layout="horizontal"
                                                        iconType="circle"
                                                        iconSize={12}
                                                        formatter={(value) => (
                                                            <span
                                                                style={{
                                                                    fontSize: 12,
                                                                    color: "#374151",
                                                                    marginLeft: 4,
                                                                    fontWeight: 500,
                                                                }}
                                                            >
                                                                {value}
                                                            </span>
                                                        )}
                                                    />
                                                </PieChart>
                                            </ResponsiveContainer>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>

                    </div>




                    {/* ------------------- TABLE SECTION ------------------- */}
                    <div className="card overflow-hidden" style={{ border: "1px solid #e5e7eb" }}>
                        <div className="card-header bg-white border-0 py-3 px-4">
                            <h5 className="mb-0 fw-bold ">
                                <i className="isax isax-profile-2user me-2"></i>
                                Collateral Report
                            </h5>
                        </div>

                        <div className="px-4 pb-3 d-flex justify-content-between align-items-center flex-wrap gap-2">
                            <div className="d-flex align-items-center gap-2">
                                <div className="position-relative">
                                    <input
                                        type="text"
                                        className="form-control ps-5"
                                        placeholder="Search by ID, Name, Type..."
                                        style={{ minWidth: "260px" }}
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                    />
                                    <i className="isax isax-search-normal position-absolute top-50 start-0 translate-middle-y ms-3 text-muted"></i>
                                </div>

                                <button
                                    className="btn btn-outline-white fw-normal d-inline-flex align-items-center"
                                    data-bs-toggle="offcanvas"
                                    data-bs-target="#collateral_filter_offcanvas"
                                >
                                    <i className="isax isax-filter me-1"></i> Filter
                                </button>
                            </div>

                            <div className="d-flex gap-2">
                                <button onClick={exportToPDF} className="btn btn-outline-danger d-flex align-items-center">
                                    <i className="isax isax-document me-2"></i> Export PDF
                                </button>

                                <button onClick={exportToExcel} className="btn btn-outline-success d-flex align-items-center">
                                    <i className="isax isax-document-text me-2"></i> Export Excel
                                </button>
                            </div>
                        </div>

                        <div className="px-4 pb-4">
                            <div className="card">
                                <div className="card-body p-0">
                                    <DataTable
                                        columns={columns}
                                        data={filtered}
                                        pagination
                                        highlightOnHover
                                        pointerOnHover
                                        customStyles={dataTableTextStyles}
                                    />

                                </div>
                            </div>
                        </div>
                    </div>

                    {/* ------------------- FILTER PANEL ------------------- */}
                    <div
                        className="offcanvas offcanvas-offset offcanvas-end"
                        tabIndex="-1"
                        id="collateral_filter_offcanvas"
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
                            <form onSubmit={handleFilterSubmit}>
                                {/* Filter by Type */}
                                <div className="mb-3">
                                    <label className="form-label">Select Type</label>
                                    <Select
                                        isMulti
                                        options={[
                                            { value: "Brochure", label: "Brochure" },
                                            { value: "Standee", label: "Standee" },
                                            { value: "Flyer", label: "Flyer" },
                                            { value: "Poster", label: "Poster" }
                                        ]}
                                        value={
                                            tempType.length > 0
                                                ? [
                                                    { value: "Brochure", label: "Brochure" },
                                                    { value: "Standee", label: "Standee" },
                                                    { value: "Flyer", label: "Flyer" },
                                                    { value: "Poster", label: "Poster" }
                                                ].filter(t => tempType.includes(t.value))
                                                : []
                                        }
                                        onChange={(selected) => {
                                            setTempType(selected ? selected.map((s) => s.value) : []);
                                        }}
                                        placeholder="Select Type..."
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

                                {/* Filter by Status */}
                                <div className="mb-3">
                                    <label className="form-label">Select Status</label>
                                    <Select
                                        isMulti
                                        options={[
                                            { value: "Active", label: "Active" },
                                            { value: "Inactive", label: "Inactive" }
                                        ]}
                                        value={
                                            tempStatus.length > 0
                                                ? [
                                                    { value: "Active", label: "Active" },
                                                    { value: "Inactive", label: "Inactive" }
                                                ].filter(s => tempStatus.includes(s.value))
                                                : []
                                        }
                                        onChange={(selected) => {
                                            setTempStatus(selected ? selected.map((s) => s.value) : []);
                                        }}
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
                                            menu: (base) => ({
                                                ...base,
                                                zIndex: 9999,
                                            }),
                                        }}
                                    />
                                </div>

                                {/* FOOTER BUTTONS */}
                                <div className="offcanvas-footer">
                                    <div className="row g-2">
                                        <div className="col-6">
                                            <button type="button" onClick={handleFilterReset} className="btn btn-outline-white w-100">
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

                    {showModal && (
                        <>
                            <div className="modal fade show d-block" tabIndex="-1" style={{ backgroundColor: "rgba(0,0,0,0.5)" }}>
                                <div className="modal-dialog modal-xl modal-dialog-centered modal-dialog-scrollable">
                                    <div className="modal-content border-0" style={{ borderRadius: "12px", overflow: "hidden" }}>

                                        {/* SIMPLE HEADER */}
                                        <div className="modal-header border-bottom" style={{ padding: "16px 24px" }}>
                                            <div className="d-flex align-items-center gap-3">
                                                <div
                                                    style={{
                                                        width: "44px",
                                                        height: "44px",
                                                        borderRadius: "10px",
                                                        backgroundColor: "#f1f5f9",
                                                        display: "flex",
                                                        alignItems: "center",
                                                        justifyContent: "center",
                                                    }}
                                                >
                                                    <i className="isax isax-box" style={{ fontSize: "20px", color: "#667eea" }}></i>
                                                </div>
                                                <div>
                                                    <h5 className="fw-bold mb-0">{selectedCollateral?.collateral_name}</h5>
                                                    <span className="text-muted" style={{ fontSize: "13px" }}>
                                                        <span className="badge bg-soft-primary text-primary me-2">
                                                            {selectedCollateral?.collateral_id}
                                                        </span>
                                                        {selectedCollateral?.type}
                                                    </span>
                                                </div>
                                            </div>
                                            <button className="btn-close" onClick={() => setShowModal(false)} />
                                        </div>

                                        {/* BODY */}
                                        <div className="modal-body" style={{ padding: "20px 24px" }}>

                                            {/* SIMPLE SUMMARY CARDS */}
                                            <div className="row g-3 mb-4">
                                                <div className="col-6 col-md-3">
                                                    <div className="border rounded-3 p-3 h-100">
                                                        <small className="text-muted text-uppercase" style={{ fontSize: "11px", fontWeight: 600 }}>Quantity</small>
                                                        <h4 className={`fw-bold mb-0 ${selectedCollateral?.quantity === 0 ? 'text-danger' : selectedCollateral?.quantity < 10 ? 'text-warning' : 'text-success'}`}>
                                                            {selectedCollateral?.quantity || 0}
                                                        </h4>
                                                    </div>
                                                </div>
                                                <div className="col-6 col-md-3">
                                                    <div className="border rounded-3 p-3 h-100">
                                                        <small className="text-muted text-uppercase" style={{ fontSize: "11px", fontWeight: 600 }}>Status</small>
                                                        <h4 className="fw-bold mb-0">
                                                            <span className={`badge ${selectedCollateral?.status === "Active" ? "bg-success-subtle text-success" : "bg-danger-subtle text-danger"}`}>
                                                                {selectedCollateral?.status || "N/A"}
                                                            </span>
                                                        </h4>
                                                    </div>
                                                </div>
                                                <div className="col-6 col-md-3">
                                                    <div className="border rounded-3 p-3 h-100">
                                                        <small className="text-muted text-uppercase" style={{ fontSize: "11px", fontWeight: 600 }}>Type</small>
                                                        <h4 className="fw-bold mb-0">{selectedCollateral?.type || "N/A"}</h4>
                                                    </div>
                                                </div>
                                                <div className="col-6 col-md-3">
                                                    <div className="border rounded-3 p-3 h-100">
                                                        <small className="text-muted text-uppercase" style={{ fontSize: "11px", fontWeight: 600 }}>Added On</small>
                                                        <h4 className="fw-bold mb-0" style={{ fontSize: "16px" }}>
                                                            {selectedCollateral?.created_at ? new Date(selectedCollateral.created_at).toLocaleDateString() : "N/A"}
                                                        </h4>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* REQUESTS - DataTable */}
                                            <div className="mb-4">
                                                <h6 className="fw-bold mb-3">
                                                    <i className="isax isax-document-text me-2 text-primary"></i>
                                                    Requests
                                                    <span className="badge bg-soft-primary text-primary ms-2">
                                                        {requests.filter(r => r.collateral_id === selectedCollateral?.collateral_id).length}
                                                    </span>
                                                </h6>

                                                <DataTable
                                                    columns={[
                                                        {
                                                            name: "Date",
                                                            selector: row => new Date(row.created_at).toLocaleString(),
                                                            sortable: true,
                                                        },
                                                        {
                                                            name: "Status",
                                                            cell: row => (
                                                                <span className={`badge ${row.status === "Approved"
                                                                    ? "bg-success-subtle text-success"
                                                                    : row.status === "Rejected"
                                                                        ? "bg-danger-subtle text-danger"
                                                                        : "bg-warning-subtle text-warning"
                                                                    }`}>
                                                                    {row.status}
                                                                </span>
                                                            ),
                                                            width: "120px",
                                                        },
                                                        {
                                                            name: "Requested By",
                                                            selector: row => row.requested_by_name || "-",
                                                            sortable: true,
                                                        },
                                                    ]}
                                                    data={requests.filter(r => r.collateral_id === selectedCollateral?.collateral_id)}
                                                    customStyles={dataTableTextStyles}
                                                    pagination
                                                    paginationPerPage={5}
                                                    paginationRowsPerPageOptions={[5, 10]}
                                                    noDataComponent={
                                                        <div className="text-center py-4">
                                                            <i className="isax isax-document-text" style={{ fontSize: "28px", color: "#d1d5db" }}></i>
                                                            <p className="text-muted mt-2 mb-0">No requests found</p>
                                                        </div>
                                                    }
                                                />
                                            </div>

                                            {/* INVENTORY HISTORY - DataTable */}
                                            <div>
                                                <h6 className="fw-bold mb-3">
                                                    <i className="isax isax-clock me-2 text-primary"></i>
                                                    Inventory History
                                                    <span className="badge bg-soft-primary text-primary ms-2">
                                                        {inventoryLogs.length}
                                                    </span>
                                                </h6>

                                                <DataTable
                                                    columns={[
                                                        {
                                                            name: "Date",
                                                            selector: row => new Date(row.created_at).toLocaleString(),
                                                            sortable: true,
                                                            width: "180px",
                                                        },
                                                        {
                                                            name: "Action",
                                                            cell: row => (
                                                                <span className={`badge ${row.transaction_type === "IN"
                                                                    ? "bg-success-subtle text-success"
                                                                    : "bg-danger-subtle text-danger"
                                                                    }`}>
                                                                    {row.transaction_type}
                                                                </span>
                                                            ),
                                                            width: "100px",
                                                        },
                                                        {
                                                            name: "Before",
                                                            selector: row => row.qty_before,
                                                            width: "100px",
                                                        },
                                                        {
                                                            name: "Change",
                                                            cell: row => (
                                                                <span className={row.transaction_type === "IN" ? "text-success fw-bold" : "text-danger fw-bold"}>
                                                                    {row.transaction_type === "IN" ? "+" : "-"}{row.qty_adj}
                                                                </span>
                                                            ),
                                                            width: "100px",
                                                        },
                                                        {
                                                            name: "After",
                                                            selector: row => row.qty_after,
                                                            cell: row => <span className="fw-bold">{row.qty_after}</span>,
                                                            width: "100px",
                                                        },
                                                        {
                                                            name: "Remarks",
                                                            selector: row => row.notes || "-",
                                                        },
                                                    ]}
                                                    data={inventoryLogs}
                                                    customStyles={dataTableTextStyles}
                                                    pagination
                                                    paginationPerPage={5}
                                                    paginationRowsPerPageOptions={[5, 10]}
                                                    progressPending={loadingLogs}
                                                    progressComponent={
                                                        <div className="text-center py-4">
                                                            <div className="spinner-border spinner-border-sm text-primary" role="status"></div>
                                                            <p className="text-muted mt-2 mb-0">Loading...</p>
                                                        </div>
                                                    }
                                                    noDataComponent={
                                                        <div className="text-center py-4">
                                                            <i className="isax isax-clock" style={{ fontSize: "28px", color: "#d1d5db" }}></i>
                                                            <p className="text-muted mt-2 mb-0">No history found</p>
                                                        </div>
                                                    }
                                                />
                                            </div>

                                        </div>

                                        {/* SIMPLE FOOTER */}
                                        <div className="modal-footer border-top" style={{ padding: "12px 24px" }}>
                                            <button
                                                className="btn btn-outline-secondary"
                                                onClick={() => setShowModal(false)}
                                            >
                                                Close
                                            </button>
                                        </div>

                                    </div>
                                </div>
                            </div>
                        </>
                    )}

                </div>
            </div>

        </div>
    );


};

export default CollateralReport;
