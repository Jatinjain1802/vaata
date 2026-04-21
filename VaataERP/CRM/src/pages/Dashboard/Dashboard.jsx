import React, { useState, useEffect, useMemo } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import {
    BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, Tooltip,
    ResponsiveContainer, CartesianGrid
} from "recharts";
import DataTable from "react-data-table-component";

// Colors
const COLORS = ["#22C55E", "#F59E0B", "#EF4444", "#2E3B48", "#0EA5E9", "#8B5CF6"];

export default function Dashboard() {
    const navigate = useNavigate();
    const [dashboardData, setDashboardData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const fetchDashboardData = async () => {
        try {
            setRefreshing(true);
            const response = await axios.get("http://localhost:7000/api/dashboard/employee-report-stats", { withCredentials: true });
            if (response.data?.success && response.data?.data) {
                setDashboardData(response.data.data);
            }
        } catch (error) {
            console.error("Error fetching dashboard data:", error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => { fetchDashboardData(); }, []);

    const formatCurrency = (amount) => {
        const num = Number(amount) || 0;
        if (num >= 10000000) return `₹${(num / 10000000).toFixed(2)}Cr`;
        if (num >= 100000) return `₹${(num / 100000).toFixed(2)}L`;
        if (num >= 1000) return `₹${(num / 1000).toFixed(1)}K`;
        return `₹${num.toLocaleString('en-IN')}`;
    };

    const getGreeting = () => {
        const hour = new Date().getHours();
        if (hour < 12) return "Good Morning";
        if (hour < 17) return "Good Afternoon";
        return "Good Evening";
    };

    // Chart Data
    const attendancePieData = useMemo(() => {
        if (!dashboardData) return [];
        return [
            { name: "Present", value: dashboardData.presentToday || 0, color: "#22C55E" },
            { name: "On Leave", value: dashboardData.onLeaveToday || 0, color: "#F59E0B" },
            { name: "Absent", value: dashboardData.absentToday || 0, color: "#EF4444" },
        ].filter(item => item.value > 0);
    }, [dashboardData]);

    const orderStatusData = useMemo(() => {
        if (!dashboardData?.ordersByStatus) return [];
        return dashboardData.ordersByStatus.map((item, idx) => ({
            name: item.status || "Other", value: item.count, color: COLORS[idx % COLORS.length]
        }));
    }, [dashboardData]);

    const employeeRoleData = useMemo(() => {
        if (!dashboardData?.employeesByRole) return [];
        return dashboardData.employeesByRole.map((item, idx) => ({
            name: item.role || "Other", count: item.count, fill: COLORS[idx % COLORS.length]
        }));
    }, [dashboardData]);

    const leadsData = useMemo(() => {
        if (!dashboardData?.leadsByStatus) return [];
        return dashboardData.leadsByStatus.map((item, idx) => ({
            name: item.status || "Other", count: item.count, fill: COLORS[idx % COLORS.length]
        }));
    }, [dashboardData]);

    const topVisitorsData = useMemo(() => {
        if (!dashboardData?.topVisitors) return [];
        return dashboardData.topVisitors.slice(0, 6).map((item, idx) => ({
            name: item.employee_name?.split(' ')[0] || `Emp`, visits: item.visit_count || 0, fill: COLORS[idx % COLORS.length]
        }));
    }, [dashboardData]);

    // DataTable styles - VISIBLE HEADERS
    const customStyles = {
        table: { style: { borderRadius: "0 0 12px 12px", backgroundColor: "#fff", overflow: "hidden" } },
        headRow: { style: { backgroundColor: "#1e293b", minHeight: "50px" } },
        headCells: { style: { backgroundColor: "#1e293b", color: "#ffffff", fontWeight: "700", fontSize: "13px", padding: "14px 16px", textTransform: "uppercase", letterSpacing: "0.5px" } },
        rows: { style: { borderBottom: "1px solid #f1f5f9", fontSize: "14px", minHeight: "56px", "&:hover": { backgroundColor: "#f8fafc" } } },
        cells: { style: { padding: "14px 16px" } },
    };

    const agentColumns = [
        { name: "#", selector: (row, idx) => idx + 1, width: "50px", center: true },
        {
            name: "Agent Name", selector: row => row.employee_name, sortable: true,
            cell: row => (
                <div className="d-flex align-items-center gap-2">
                    <div className="rounded-circle d-flex align-items-center justify-content-center" style={{ width: 34, height: 34, background: "#2e3b48", color: "#fff", fontWeight: 600, fontSize: "13px" }}>
                        {row.employee_name?.charAt(0) || "?"}
                    </div>
                    <span className="fw-semibold" style={{ fontSize: "13px", color: "#1a1a2e" }}>{row.employee_name}</span>
                </div>
            )
        },
        { name: "Visits", selector: row => row.visit_count, sortable: true, right: true, cell: row => <span className="badge px-3 py-2" style={{ background: "#22C55E", color: "#fff", fontSize: "12px", fontWeight: 600, borderRadius: "8px" }}>{row.visit_count || 0}</span> }
    ];

    const customerColumns = [
        { name: "#", selector: (row, idx) => idx + 1, width: "50px", center: true },
        {
            name: "Customer", selector: row => row.name, sortable: true,
            cell: row => (
                <div className="d-flex align-items-center gap-2">
                    <div className="rounded-circle d-flex align-items-center justify-content-center" style={{ width: 34, height: 34, background: "linear-gradient(135deg, #22C55E 0%, #16A34A 100%)", color: "#fff", fontWeight: 600, fontSize: "13px" }}>
                        {row.name?.charAt(0) || "?"}
                    </div>
                    <span className="fw-semibold" style={{ fontSize: "13px", color: "#1a1a2e" }}>{row.name}</span>
                </div>
            )
        },
        { name: "Orders", selector: row => row.order_count, sortable: true, center: true, cell: row => <span className="badge px-2 py-1" style={{ background: "#4facfe", color: "#fff", fontSize: "12px", borderRadius: "6px" }}>{row.order_count || 0}</span> },
        { name: "Value", selector: row => row.total_value, sortable: true, right: true, cell: row => <span className="fw-bold" style={{ color: "#22C55E", fontSize: "13px" }}>{formatCurrency(row.total_value || 0)}</span> }
    ];

    const orderColumns = [
        { name: "ID", selector: row => row.id, width: "70px", cell: row => <span className="fw-semibold" style={{ color: "#667eea", fontSize: "13px" }}>#{row.id}</span> },
        { name: "Customer", selector: row => row.customer_name, cell: row => <span style={{ fontSize: "13px" }}>{row.customer_name || "-"}</span> },
        { name: "Amount", selector: row => row.total, cell: row => <span className="fw-bold" style={{ color: "#1a1a2e", fontSize: "13px" }}>{formatCurrency(row.total || 0)}</span> },
        {
            name: "Status", selector: row => row.status,
            cell: row => {
                const statusColors = { pending: "#F59E0B", completed: "#22C55E", cancelled: "#EF4444", processing: "#4facfe" };
                return <span className="badge px-2 py-1" style={{ background: statusColors[row.status?.toLowerCase()] || "#6b7280", color: "#fff", fontSize: "11px", borderRadius: "6px", textTransform: "capitalize" }}>{row.status || "N/A"}</span>;
            }
        }
    ];

    const CustomTooltip = ({ active, payload, label }) => {
        if (active && payload?.length) {
            return (
                <div style={{ backgroundColor: "#fff", padding: "12px 16px", borderRadius: "10px", boxShadow: "rgba(0, 0, 0, 0.24) 0px 3px 8px", border: "1px solid #e5e7eb" }}>
                    <p className="mb-1 fw-bold" style={{ color: "#1a1a2e", fontSize: "13px" }}>{label}</p>
                    {payload.map((entry, idx) => (
                        <p key={idx} className="mb-0" style={{ color: entry.color || entry.fill, fontSize: "12px" }}>{entry.name}: <strong>{entry.value}</strong></p>
                    ))}
                </div>
            );
        }
        return null;
    };

    const cardStyle = { border: "1px solid #e5e7eb", borderRadius: "16px" };

    if (loading) {
        return (
            <div className="page-wrapper">
                <div className="content d-flex justify-content-center align-items-center" style={{ minHeight: "80vh" }}>
                    <div className="text-center">
                        <div className="spinner-border" style={{ width: "3rem", height: "3rem", color: "#667eea" }} role="status"></div>
                        <p className="mt-3" style={{ fontSize: "16px", color: "#6b7280", fontWeight: 500 }}>Loading Dashboard...</p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="page-wrapper">
            <div className="content">

                {/* ========== WELCOME SECTION - FULL WIDTH ========== */}
                <div className="card mb-4" style={{
                    background: "#fff",
                    borderRadius: "16px",
                    border: "1px solid #e5e7eb",
                    overflow: "hidden"
                }}>
                    <div className="card-body p-4">
                        <div className="row g-4">
                            <div className="col-lg-7">
                                <div className="d-flex align-items-center gap-3 mb-3">
                                    <div className="d-flex align-items-center justify-content-center" style={{ width: "56px", height: "56px", backgroundColor: "rgba(251, 191, 36, 0.1)", borderRadius: "12px" }}>
                                        <i className="isax isax-sun-1" style={{ color: "#fbbf24", fontSize: "28px" }}></i>
                                    </div>
                                    <div>
                                        <h2 className="fw-bold mb-1" style={{ color: "#1a1a2e", fontSize: "32px", lineHeight: 1.2 }}>{getGreeting()}, Admin! 👋</h2>
                                        <span style={{ color: "#6b7280", fontSize: "14px" }}>{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span>
                                    </div>
                                </div>
                                <p className="mb-0" style={{ color: "#64748b", fontSize: "15px", lineHeight: 1.6 }}>
                                    Here's a quick overview of what's happening with your business today
                                </p>
                            </div>
                            <div className="col-lg-5">
                                <div className="d-flex flex-column gap-3 h-100 justify-content-between">
                                    <div className="d-flex gap-2" style={{ flexWrap: "nowrap" }}>
                                        <div className="d-flex align-items-center gap-2 px-2 py-2 flex-grow-1" style={{ backgroundColor: "#f8fafc", borderRadius: "10px", border: "1px solid #e2e8f0", minWidth: "fit-content" }}>
                                            <div className="d-flex align-items-center justify-content-center" style={{ width: "36px", height: "36px", borderRadius: "8px", background: "#64748b" }}>
                                                <i className="isax isax-profile-2user" style={{ color: "#fff", fontSize: "18px" }}></i>
                                            </div>
                                            <div>
                                                <p className="mb-0" style={{ fontSize: "12px", color: "#64748b", fontWeight: 500 }}>Employees</p>
                                                <p className="mb-0 fw-bold" style={{ fontSize: "18px", color: "#1a1a2e", lineHeight: 1 }}>{dashboardData?.totalEmployees || 0}</p>
                                            </div>
                                        </div>
                                        <div className="d-flex align-items-center gap-2 px-2 py-2 flex-grow-1" style={{ backgroundColor: "#f8fafc", borderRadius: "10px", border: "1px solid #e2e8f0", minWidth: "fit-content" }}>
                                            <div className="d-flex align-items-center justify-content-center" style={{ width: "36px", height: "36px", borderRadius: "8px", background: "#64748b" }}>
                                                <i className="isax isax-shopping-cart" style={{ color: "#fff", fontSize: "18px" }}></i>
                                            </div>
                                            <div>
                                                <p className="mb-0" style={{ fontSize: "12px", color: "#64748b", fontWeight: 500 }}>Orders</p>
                                                <p className="mb-0 fw-bold" style={{ fontSize: "18px", color: "#1a1a2e", lineHeight: 1 }}>{dashboardData?.totalOrdersThisMonth || 0}</p>
                                            </div>
                                        </div>
                                        <div className="d-flex align-items-center gap-2 px-2 py-2 flex-grow-1" style={{ backgroundColor: "#f8fafc", borderRadius: "10px", border: "1px solid #e2e8f0", minWidth: "fit-content" }}>
                                            <div className="d-flex align-items-center justify-content-center" style={{ width: "36px", height: "36px", borderRadius: "8px", background: "#64748b" }}>
                                                <i className="isax isax-people" style={{ color: "#fff", fontSize: "18px" }}></i>
                                            </div>
                                            <div>
                                                <p className="mb-0" style={{ fontSize: "12px", color: "#64748b", fontWeight: 500 }}>Customers</p>
                                                <p className="mb-0 fw-bold" style={{ fontSize: "18px", color: "#1a1a2e", lineHeight: 1 }}>{dashboardData?.totalCustomers || 0}</p>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="d-flex gap-2">
                                        <button
                                            className="btn d-flex align-items-center justify-content-center gap-2 flex-grow-1"
                                            style={{
                                                background: "linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)",
                                                color: "#fff",
                                                borderRadius: "10px",
                                                fontSize: "14px",
                                                fontWeight: 600,
                                                border: "none",
                                                padding: "12px 20px",
                                                boxShadow: "0 1px 3px rgba(0, 0, 0, 0.1)",
                                                transition: "all 0.2s ease"
                                            }}
                                            onClick={() => navigate('/employeereports')}
                                            onMouseEnter={(e) => { e.currentTarget.style.transform = "translateY(-1px)"; e.currentTarget.style.boxShadow = "0 4px 12px rgba(59, 130, 246, 0.4)"; }}
                                            onMouseLeave={(e) => { e.currentTarget.style.transform = "translateY(0)"; e.currentTarget.style.boxShadow = "0 1px 3px rgba(0, 0, 0, 0.1)"; }}
                                        >
                                            <i className="isax isax-chart-2" style={{ fontSize: "18px" }}></i>
                                            <span>View Reports</span>
                                        </button>
                                        <button
                                            className="btn d-flex align-items-center justify-content-center gap-2"
                                            style={{
                                                backgroundColor: "#f8fafc",
                                                color: "#475569",
                                                borderRadius: "10px",
                                                fontSize: "14px",
                                                fontWeight: 600,
                                                border: "1px solid #e2e8f0",
                                                padding: "12px 20px",
                                                transition: "all 0.2s ease"
                                            }}
                                            onClick={fetchDashboardData}
                                            disabled={refreshing}
                                            onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = "#f1f5f9"; e.currentTarget.style.borderColor = "#cbd5e1"; }}
                                            onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = "#f8fafc"; e.currentTarget.style.borderColor = "#e2e8f0"; }}
                                        >
                                            <i className={`isax isax-refresh-2 ${refreshing ? "fa-spin" : ""}`} style={{ fontSize: "18px" }}></i>
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* ========== ROW 1: Stats Cards - 3 per row ========== */}
                <div className="row g-3 mb-4">
                    {[
                        { icon: "isax-profile-2user", gradient: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)", lightBg: "rgba(102, 126, 234, 0.08)", color: "#667eea", label: "Total Employees", value: dashboardData?.totalEmployees || 0, subLabel: `${dashboardData?.employeesByRole?.length || 0} roles`, link: "/manageUsers" },
                        { icon: "isax-tick-circle", gradient: "linear-gradient(135deg, #22C55E 0%, #16A34A 100%)", lightBg: "rgba(34, 197, 94, 0.08)", color: "#22C55E", label: "Present Today", value: dashboardData?.presentToday || 0, subLabel: `${dashboardData?.lateCheckins || 0} late check-ins`, link: "/attendances" },
                        { icon: "isax-shopping-cart", gradient: "linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)", lightBg: "rgba(79, 172, 254, 0.08)", color: "#4facfe", label: "Total Orders", value: dashboardData?.totalOrdersThisMonth || 0, subLabel: "This month", link: "/OrderSummary" },
                    ].map((item, index) => (
                        <div key={index} className="col-md-4">
                            <div className="card h-100 position-relative overflow-hidden" style={{ ...cardStyle, cursor: "pointer", transition: "all 0.3s ease" }}
                                onClick={() => navigate(item.link)}
                                onMouseEnter={(e) => { e.currentTarget.style.transform = "translateY(-4px)"; e.currentTarget.style.borderColor = "#cbd5e1"; }}
                                onMouseLeave={(e) => { e.currentTarget.style.transform = "translateY(0)"; e.currentTarget.style.borderColor = "#e5e7eb"; }}>
                                <div style={{ position: "absolute", top: 0, right: 0, width: "80px", height: "80px", background: item.lightBg, borderRadius: "0 16px 0 100%", opacity: 0.6 }} />
                                <div className="card-body p-4 position-relative">
                                    <div className="d-flex align-items-start justify-content-between">
                                        <div className="flex-grow-1">
                                            <p className="mb-1 text-uppercase fw-semibold" style={{ fontSize: "12px", letterSpacing: "0.5px", color: "#6b7280" }}>{item.label}</p>
                                            <h3 className="mb-1 fw-bold" style={{ fontSize: "28px", color: "#1a1a2e", lineHeight: 1.2 }}>{item.value}</h3>
                                            <span style={{ fontSize: "13px", color: "#9ca3af" }}>{item.subLabel}</span>
                                        </div>
                                        <div className="d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: "52px", height: "52px", borderRadius: "14px", background: item.gradient, boxShadow: `0 8px 20px ${item.color}30` }}>
                                            <i className={`isax ${item.icon}`} style={{ fontSize: "24px", color: "#fff" }} />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                {/* ========== ROW 2: Stats Cards - 3 per row ========== */}
                <div className="row g-3 mb-4">
                    {[
                        { icon: "isax-money-recive", gradient: "linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)", lightBg: "rgba(67, 233, 123, 0.08)", color: "#43e97b", label: "Monthly Revenue", value: formatCurrency(dashboardData?.monthlyRevenue || 0), subLabel: "Total revenue", link: "/OrderSummary" },
                        { icon: "isax-shop", gradient: "linear-gradient(135deg, #fa709a 0%, #fee140 100%)", lightBg: "rgba(250, 112, 154, 0.08)", color: "#fa709a", label: "Shop Visits", value: dashboardData?.shopVisitsToday || 0, subLabel: `${dashboardData?.shopVisitsThisMonth || 0} this month`, link: "/shopattendance" },
                        { icon: "isax-wallet-money", gradient: "linear-gradient(135deg, #a18cd1 0%, #fbc2eb 100%)", lightBg: "rgba(161, 140, 209, 0.08)", color: "#a18cd1", label: "Pending Expenses", value: dashboardData?.pendingExpenses?.count || 0, subLabel: `₹${(dashboardData?.pendingExpenses?.amount || 0).toLocaleString('en-IN')}`, link: "/expenseClaims" },
                    ].map((item, index) => (
                        <div key={index} className="col-md-4">
                            <div className="card h-100 position-relative overflow-hidden" style={{ ...cardStyle, cursor: "pointer", transition: "all 0.3s ease" }}
                                onClick={() => navigate(item.link)}
                                onMouseEnter={(e) => { e.currentTarget.style.transform = "translateY(-4px)"; e.currentTarget.style.borderColor = "#cbd5e1"; }}
                                onMouseLeave={(e) => { e.currentTarget.style.transform = "translateY(0)"; e.currentTarget.style.borderColor = "#e5e7eb"; }}>
                                <div style={{ position: "absolute", top: 0, right: 0, width: "80px", height: "80px", background: item.lightBg, borderRadius: "0 16px 0 100%", opacity: 0.6 }} />
                                <div className="card-body p-4 position-relative">
                                    <div className="d-flex align-items-start justify-content-between">
                                        <div className="flex-grow-1">
                                            <p className="mb-1 text-uppercase fw-semibold" style={{ fontSize: "12px", letterSpacing: "0.5px", color: "#6b7280" }}>{item.label}</p>
                                            <h3 className="mb-1 fw-bold" style={{ fontSize: "28px", color: "#1a1a2e", lineHeight: 1.2 }}>{item.value}</h3>
                                            <span style={{ fontSize: "13px", color: "#9ca3af" }}>{item.subLabel}</span>
                                        </div>
                                        <div className="d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: "52px", height: "52px", borderRadius: "14px", background: item.gradient, boxShadow: `0 8px 20px ${item.color}30` }}>
                                            <i className={`isax ${item.icon}`} style={{ fontSize: "24px", color: "#fff" }} />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                {/* ========== ROW 3: 2 Graphs + 2 Tables ========== */}
                <div className="row g-3 mb-4">
                    {/* Attendance Pie Chart */}
                    <div className="col-md-4">
                        <div className="card h-100" style={cardStyle}>
                            <div className="card-header bg-white border-0 p-3 d-flex align-items-center justify-content-between" style={{ borderBottom: "1px solid #f1f5f9" }}>
                                <div className="d-flex align-items-center gap-2">
                                    <div className="d-flex align-items-center justify-content-center" style={{ width: "32px", height: "32px", borderRadius: "8px", background: "#64748b" }}>
                                        <i className="isax isax-truck-fast" style={{ color: "#fff", fontSize: "16px" }}></i>
                                    </div>
                                    <h6 className="mb-0 fw-bold" style={{ fontSize: "14px", color: "#1a1a2e" }}>Delivery Overview</h6>
                                </div>
                                <span style={{ fontSize: "11px", color: "#6b7280", fontWeight: 600 }}>Today</span>
                            </div>
                            <div className="card-body p-3">
                                <div className="row g-2">
                                    {/* Pending Deliveries */}
                                    <div className="col-6">
                                        <div className="p-3 rounded text-center" style={{ background: "#f8fafc", border: "1px solid #e2e8f0" }}>
                                            <div className="d-flex justify-content-center mb-2">
                                                <div style={{ width: "40px", height: "40px", borderRadius: "10px", background: "#64748b", display: "flex", alignItems: "center", justifyContent: "center" }}>
                                                    <i className="isax isax-box-time" style={{ color: "#fff", fontSize: "20px" }}></i>
                                                </div>
                                            </div>
                                            <h4 className="mb-0 fw-bold" style={{ color: "#1a1a2e", fontSize: "24px" }}>0</h4>
                                            <p className="mb-0" style={{ fontSize: "11px", color: "#64748b", fontWeight: 500 }}>Pending</p>
                                        </div>
                                    </div>

                                    {/* Completed Deliveries */}
                                    <div className="col-6">
                                        <div className="p-3 rounded text-center" style={{ background: "#f8fafc", border: "1px solid #e2e8f0" }}>
                                            <div className="d-flex justify-content-center mb-2">
                                                <div style={{ width: "40px", height: "40px", borderRadius: "10px", background: "#64748b", display: "flex", alignItems: "center", justifyContent: "center" }}>
                                                    <i className="isax isax-tick-circle" style={{ color: "#fff", fontSize: "20px" }}></i>
                                                </div>
                                            </div>
                                            <h4 className="mb-0 fw-bold" style={{ color: "#1a1a2e", fontSize: "24px" }}>0</h4>
                                            <p className="mb-0" style={{ fontSize: "11px", color: "#64748b", fontWeight: 500 }}>Completed</p>
                                        </div>
                                    </div>

                                    {/* In Transit */}
                                    <div className="col-6">
                                        <div className="p-3 rounded text-center" style={{ background: "#f8fafc", border: "1px solid #e2e8f0" }}>
                                            <div className="d-flex justify-content-center mb-2">
                                                <div style={{ width: "40px", height: "40px", borderRadius: "10px", background: "#64748b", display: "flex", alignItems: "center", justifyContent: "center" }}>
                                                    <i className="isax isax-routing" style={{ color: "#fff", fontSize: "20px" }}></i>
                                                </div>
                                            </div>
                                            <h4 className="mb-0 fw-bold" style={{ color: "#1a1a2e", fontSize: "24px" }}>0</h4>
                                            <p className="mb-0" style={{ fontSize: "11px", color: "#64748b", fontWeight: 500 }}>In Transit</p>
                                        </div>
                                    </div>

                                    {/* Failed/Refused */}
                                    <div className="col-6">
                                        <div className="p-3 rounded text-center" style={{ background: "#f8fafc", border: "1px solid #e2e8f0" }}>
                                            <div className="d-flex justify-content-center mb-2">
                                                <div style={{ width: "40px", height: "40px", borderRadius: "10px", background: "#64748b", display: "flex", alignItems: "center", justifyContent: "center" }}>
                                                    <i className="isax isax-close-circle" style={{ color: "#fff", fontSize: "20px" }}></i>
                                                </div>
                                            </div>
                                            <h4 className="mb-0 fw-bold" style={{ color: "#1a1a2e", fontSize: "24px" }}>0</h4>
                                            <p className="mb-0" style={{ fontSize: "11px", color: "#64748b", fontWeight: 500 }}>Failed</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Today's Revenue & Performance */}
                    <div className="col-lg-4">
                        <div className="card h-100" style={cardStyle}>
                            <div className="card-header bg-white border-0 p-3 d-flex align-items-center justify-content-between" style={{ borderBottom: "1px solid #f1f5f9" }}>
                                <div className="d-flex align-items-center gap-2">
                                    <div className="d-flex align-items-center justify-content-center" style={{ width: "32px", height: "32px", borderRadius: "8px", background: "#64748b" }}>
                                        <i className="isax isax-chart-success" style={{ color: "#fff", fontSize: "16px" }}></i>
                                    </div>
                                    <h6 className="mb-0 fw-bold" style={{ fontSize: "14px", color: "#1a1a2e" }}>Today's Performance</h6>
                                </div>
                            </div>
                            <div className="card-body p-3">
                                {/* Today's Revenue */}
                                <div className="p-3 rounded mb-3" style={{ background: "#f8fafc", border: "1px solid #e2e8f0" }}>
                                    <div className="d-flex align-items-center justify-content-between">
                                        <div>
                                            <p className="mb-1" style={{ fontSize: "12px", color: "#64748b", fontWeight: 500 }}>Today's Revenue</p>
                                            <h3 className="mb-0 fw-bold" style={{ color: "#1a1a2e", fontSize: "28px" }}>₹0</h3>
                                        </div>
                                        <div className="d-flex align-items-center justify-content-center" style={{ width: "50px", height: "50px", borderRadius: "12px", background: "#64748b" }}>
                                            <i className="isax isax-wallet-add" style={{ color: "#fff", fontSize: "28px" }}></i>
                                        </div>
                                    </div>
                                </div>

                                {/* Performance Metrics */}
                                <div className="d-flex flex-column gap-2">
                                    <div className="d-flex align-items-center justify-content-between p-2 rounded" style={{ background: "#f8fafc", border: "1px solid #e2e8f0" }}>
                                        <div className="d-flex align-items-center gap-2">
                                            <div style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#3b82f6" }}></div>
                                            <span style={{ fontSize: "13px", color: "#475569", fontWeight: 500 }}>Orders Today</span>
                                        </div>
                                        <span className="fw-bold" style={{ fontSize: "14px", color: "#1a1a2e" }}>0</span>
                                    </div>

                                    <div className="d-flex align-items-center justify-content-between p-2 rounded" style={{ background: "#f8fafc", border: "1px solid #e2e8f0" }}>
                                        <div className="d-flex align-items-center gap-2">
                                            <div style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#22c55e" }}></div>
                                            <span style={{ fontSize: "13px", color: "#475569", fontWeight: 500 }}>Active Routes</span>
                                        </div>
                                        <span className="fw-bold" style={{ fontSize: "14px", color: "#1a1a2e" }}>0</span>
                                    </div>

                                    <div className="d-flex align-items-center justify-content-between p-2 rounded" style={{ background: "#f8fafc", border: "1px solid #e2e8f0" }}>
                                        <div className="d-flex align-items-center gap-2">
                                            <div style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#f59e0b" }}></div>
                                            <span style={{ fontSize: "13px", color: "#475569", fontWeight: 500 }}>Live Agents</span>
                                        </div>
                                        <span className="fw-bold" style={{ fontSize: "14px", color: "#1a1a2e" }}>{dashboardData?.presentToday || 0}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Recent Activities Timeline */}
                    <div className="col-lg-4">
                        <div className="card h-100" style={cardStyle}>
                            <div className="card-header bg-white border-0 p-3 d-flex align-items-center justify-content-between" style={{ borderBottom: "1px solid #f1f5f9" }}>
                                <div className="d-flex align-items-center gap-2">
                                    <div className="d-flex align-items-center justify-content-center" style={{ width: "32px", height: "32px", borderRadius: "8px", background: "#64748b" }}>
                                        <i className="isax isax-clock" style={{ color: "#fff", fontSize: "16px" }}></i>
                                    </div>
                                    <h6 className="mb-0 fw-bold" style={{ fontSize: "14px", color: "#1a1a2e" }}>Recent Activities</h6>
                                </div>
                            </div>
                            <div className="card-body p-3" style={{ maxHeight: "300px", overflowY: "auto" }}>
                                <div className="d-flex flex-column gap-3">
                                    {/* Activity Item 1 */}
                                    <div className="d-flex gap-3">
                                        <div className="flex-shrink-0">
                                            <div style={{ width: "10px", height: "10px", borderRadius: "50%", background: "#94a3b8", marginTop: "5px" }}></div>
                                        </div>
                                        <div className="flex-grow-1">
                                            <p className="mb-0 fw-semibold" style={{ fontSize: "13px", color: "#1a1a2e" }}>New Order Placed</p>
                                            <p className="mb-0" style={{ fontSize: "11px", color: "#6b7280" }}>Order #1234 - ₹2,500</p>
                                            <span style={{ fontSize: "10px", color: "#9ca3af" }}>2 mins ago</span>
                                        </div>
                                    </div>

                                    {/* Activity Item 2 */}
                                    <div className="d-flex gap-3">
                                        <div className="flex-shrink-0">
                                            <div style={{ width: "10px", height: "10px", borderRadius: "50%", background: "#94a3b8", marginTop: "5px" }}></div>
                                        </div>
                                        <div className="flex-grow-1">
                                            <p className="mb-0 fw-semibold" style={{ fontSize: "13px", color: "#1a1a2e" }}>Employee Check-in</p>
                                            <p className="mb-0" style={{ fontSize: "11px", color: "#6b7280" }}>John Doe - Sales Agent</p>
                                            <span style={{ fontSize: "10px", color: "#9ca3af" }}>15 mins ago</span>
                                        </div>
                                    </div>

                                    {/* Activity Item 3 */}
                                    <div className="d-flex gap-3">
                                        <div className="flex-shrink-0">
                                            <div style={{ width: "10px", height: "10px", borderRadius: "50%", background: "#94a3b8", marginTop: "5px" }}></div>
                                        </div>
                                        <div className="flex-grow-1">
                                            <p className="mb-0 fw-semibold" style={{ fontSize: "13px", color: "#1a1a2e" }}>Expense Submitted</p>
                                            <p className="mb-0" style={{ fontSize: "11px", color: "#6b7280" }}>Fuel expenses - ₹1,200</p>
                                            <span style={{ fontSize: "10px", color: "#9ca3af" }}>30 mins ago</span>
                                        </div>
                                    </div>

                                    {/* Activity Item 4 */}
                                    <div className="d-flex gap-3">
                                        <div className="flex-shrink-0">
                                            <div style={{ width: "10px", height: "10px", borderRadius: "50%", background: "#94a3b8", marginTop: "5px" }}></div>
                                        </div>
                                        <div className="flex-grow-1">
                                            <p className="mb-0 fw-semibold" style={{ fontSize: "13px", color: "#1a1a2e" }}>Route Plan Created</p>
                                            <p className="mb-0" style={{ fontSize: "11px", color: "#6b7280" }}>North Zone - 8 locations</p>
                                            <span style={{ fontSize: "10px", color: "#9ca3af" }}>1 hour ago</span>
                                        </div>
                                    </div>

                                    {/* Activity Item 5 */}
                                    <div className="d-flex gap-3">
                                        <div className="flex-shrink-0">
                                            <div style={{ width: "10px", height: "10px", borderRadius: "50%", background: "#94a3b8", marginTop: "5px" }}></div>
                                        </div>
                                        <div className="flex-grow-1">
                                            <p className="mb-0 fw-semibold" style={{ fontSize: "13px", color: "#1a1a2e" }}>Issue Reported</p>
                                            <p className="mb-0" style={{ fontSize: "11px", color: "#6b7280" }}>Payment gateway error</p>
                                            <span style={{ fontSize: "10px", color: "#9ca3af" }}>2 hours ago</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* ========== ROW 3: 2 Graphs + 2 Tables ========== */}
                <div className="row g-3 mb-4">
                    {/* Attendance Pie Chart */}
                    <div className="col-md-4">
                        <div className="card h-100" style={cardStyle}>
                            <div className="card-body p-4">
                                <h6 className="card-title fw-bold mb-3" style={{ fontSize: "14px" }}>Today's Attendance</h6>
                                {attendancePieData.length > 0 ? (
                                    <>
                                        <ResponsiveContainer width="100%" height={150}>
                                            <PieChart>
                                                <Pie data={attendancePieData} cx="50%" cy="50%" innerRadius={35} outerRadius={60} paddingAngle={3} dataKey="value" stroke="none">
                                                    {attendancePieData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                                                </Pie>
                                                <Tooltip content={<CustomTooltip />} />
                                            </PieChart>
                                        </ResponsiveContainer>
                                        <div className="d-flex flex-wrap justify-content-center gap-2 mt-2">
                                            {attendancePieData.map((item, idx) => (
                                                <div key={idx} className="d-flex align-items-center gap-1">
                                                    <div style={{ width: 8, height: 8, borderRadius: "2px", backgroundColor: item.color }}></div>
                                                    <span style={{ fontSize: "11px", color: "#6b7280" }}>{item.name}: {item.value}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </>
                                ) : <div className="text-center py-5 text-muted" style={{ fontSize: "13px" }}>No data</div>}
                            </div>
                        </div>
                    </div>

                    {/* Employees by Role */}
                    <div className="col-md-4">
                        <div className="card h-100" style={cardStyle}>
                            <div className="card-body p-4">
                                <h6 className="card-title fw-bold mb-3" style={{ fontSize: "14px" }}>Employees by Role</h6>
                                {employeeRoleData.length > 0 ? (
                                    <ResponsiveContainer width="100%" height={180}>
                                        <BarChart data={employeeRoleData} layout="vertical" margin={{ left: 0, right: 10 }}>
                                            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" horizontal={true} vertical={false} />
                                            <XAxis type="number" tick={{ fontSize: 10, fill: "#6b7280" }} axisLine={false} tickLine={false} />
                                            <YAxis type="category" dataKey="name" tick={{ fontSize: 10, fill: "#374151" }} width={65} axisLine={false} tickLine={false} />
                                            <Tooltip content={<CustomTooltip />} />
                                            <Bar dataKey="count" radius={[0, 6, 6, 0]} barSize={14}>
                                                {employeeRoleData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.fill} />)}
                                            </Bar>
                                        </BarChart>
                                    </ResponsiveContainer>
                                ) : <div className="text-center py-5 text-muted" style={{ fontSize: "13px" }}>No data</div>}
                            </div>
                        </div>
                    </div>

                    {/* Top Agents Table */}
                    {/* <div className="col-md-4">
                        <div className="card border-0 h-100" style={cardStyle}>
                            <div className="card-header bg-white border-0 p-3 pb-0 d-flex justify-content-between align-items-center" style={{ borderRadius: "16px 16px 0 0" }}>
                                <h6 className="fw-bold mb-0" style={{ fontSize: "14px" }}>
                                    <i className="isax isax-ranking-1 me-2" style={{ color: "#667eea" }}></i>Top Agents
                                </h6>
                                <button className="btn btn-sm px-2 py-1" style={{ fontSize: "11px", borderRadius: "6px", backgroundColor: "#f1f5f9", color: "#374151" }} onClick={() => navigate('/manageUsers')}>View All</button>
                            </div>
                            <div className="card-body p-0">
                                <DataTable columns={agentColumns} data={[...(dashboardData?.deliveryAgentVisits || []), ...(dashboardData?.salesAgentVisits || [])].sort((a, b) => (b.visit_count || 0) - (a.visit_count || 0)).slice(0, 4)} customStyles={customStyles} pagination={false} noDataComponent={<div className="py-4 text-center" style={{ fontSize: "13px", color: "#9ca3af" }}>No agent data</div>} />
                            </div>
                        </div>
                    </div> */}

                    {/* Top Customers Table */}
                    <div className="col-md-4">
                        <div className="card h-100" style={cardStyle}>
                            <div className="card-header bg-white border-0 p-3 pb-0 d-flex justify-content-between align-items-center" style={{ borderRadius: "16px 16px 0 0" }}>
                                <h6 className="fw-bold mb-0" style={{ fontSize: "14px" }}>
                                    <i className="isax isax-people me-2" style={{ color: "#22C55E" }}></i>Top Customers
                                </h6>
                                <button className="btn btn-sm px-2 py-1" style={{ fontSize: "11px", borderRadius: "6px", backgroundColor: "#f1f5f9", color: "#374151" }} onClick={() => navigate('/viewCustomer')}>View All</button>
                            </div>
                            <div className="card-body p-0">
                                <DataTable columns={customerColumns} data={dashboardData?.topCustomers || []} customStyles={customStyles} pagination={false} noDataComponent={<div className="py-4 text-center" style={{ fontSize: "13px", color: "#9ca3af" }}>No customer data</div>} />
                            </div>
                        </div>
                    </div>
                </div>

                {/* ========== ROW 4: 2 Graphs + 2 Tables ========== */}
                <div className="row g-3 mb-4">
                    {/* Top Visitors Chart */}
                    <div className="col-md-4">
                        <div className="card h-100" style={cardStyle}>
                            <div className="card-body p-4">
                                <h6 className="card-title fw-bold mb-3" style={{ fontSize: "14px" }}>Top Shop Visitors</h6>
                                {topVisitorsData.length > 0 ? (
                                    <ResponsiveContainer width="100%" height={180}>
                                        <BarChart data={topVisitorsData} margin={{ left: -15, right: 10 }}>
                                            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                                            <XAxis dataKey="name" tick={{ fontSize: 9, fill: "#6b7280" }} axisLine={false} tickLine={false} />
                                            <YAxis tick={{ fontSize: 9, fill: "#6b7280" }} axisLine={false} tickLine={false} />
                                            <Tooltip content={<CustomTooltip />} />
                                            <Bar dataKey="visits" radius={[6, 6, 0, 0]} barSize={22} name="Visits">
                                                {topVisitorsData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.fill} />)}
                                            </Bar>
                                        </BarChart>
                                    </ResponsiveContainer>
                                ) : <div className="text-center py-5 text-muted" style={{ fontSize: "13px" }}>No data</div>}
                            </div>
                        </div>
                    </div>

                    {/* Orders by Status Chart */}
                    <div className="col-md-4">
                        <div className="card h-100" style={cardStyle}>
                            <div className="card-body p-4">
                                <h6 className="card-title fw-bold mb-3" style={{ fontSize: "14px" }}>Orders by Status</h6>
                                {orderStatusData.length > 0 ? (
                                    <ResponsiveContainer width="100%" height={180}>
                                        <BarChart data={orderStatusData} margin={{ left: -15, right: 10 }}>
                                            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                                            <XAxis dataKey="name" tick={{ fontSize: 9, fill: "#6b7280" }} axisLine={false} tickLine={false} />
                                            <YAxis tick={{ fontSize: 9, fill: "#6b7280" }} axisLine={false} tickLine={false} />
                                            <Tooltip content={<CustomTooltip />} />
                                            <Bar dataKey="value" radius={[6, 6, 0, 0]} barSize={26} name="Orders">
                                                {orderStatusData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                                            </Bar>
                                        </BarChart>
                                    </ResponsiveContainer>
                                ) : <div className="text-center py-5 text-muted" style={{ fontSize: "13px" }}>No data</div>}
                            </div>
                        </div>
                    </div>

                    {/* Recent Orders Table */}
                    {/* <div className="col-md-4">
                        <div className="card border-0 h-100" style={cardStyle}>
                            <div className="card-header bg-white border-0 p-3 pb-0 d-flex justify-content-between align-items-center" style={{ borderRadius: "16px 16px 0 0" }}>
                                <h6 className="fw-bold mb-0" style={{ fontSize: "14px" }}>
                                    <i className="isax isax-shopping-cart me-2" style={{ color: "#F59E0B" }}></i>Recent Orders
                                </h6>
                                <button className="btn btn-sm px-2 py-1" style={{ fontSize: "11px", borderRadius: "6px", backgroundColor: "#f1f5f9", color: "#374151" }} onClick={() => navigate('/OrderSummary')}>View All</button>
                            </div>
                            <div className="card-body p-0">
                                <DataTable columns={orderColumns} data={dashboardData?.recentOrders || []} customStyles={customStyles} pagination={false} noDataComponent={<div className="py-4 text-center" style={{ fontSize: "13px", color: "#9ca3af" }}>No orders data</div>} />
                            </div>
                        </div>
                    </div> */}

                    {/* Leads Summary */}
                    <div className="col-md-3">
                        <div className="card h-100" style={cardStyle}>
                            <div className="card-header bg-white border-0 p-3 pb-0 d-flex justify-content-between align-items-center" style={{ borderRadius: "16px 16px 0 0" }}>
                                <h6 className="fw-bold mb-0" style={{ fontSize: "14px" }}>
                                    <i className="isax isax-user-add me-2" style={{ color: "#EC4899" }}></i>Leads Summary
                                </h6>
                                <button className="btn btn-sm px-2 py-1" style={{ fontSize: "11px", borderRadius: "6px", backgroundColor: "#f1f5f9", color: "#374151" }} onClick={() => navigate('/viewLeads')}>View All</button>
                            </div>
                            <div className="card-body p-4">
                                {leadsData.length > 0 ? (
                                    <div className="d-flex flex-column gap-3">
                                        {leadsData.map((item, idx) => (
                                            <div key={idx} className="d-flex align-items-center justify-content-between p-3 rounded-3" style={{ backgroundColor: "#f8fafc", border: "1px solid #e5e7eb" }}>
                                                <div className="d-flex align-items-center gap-2">
                                                    <div style={{ width: 12, height: 12, borderRadius: "4px", backgroundColor: item.fill }}></div>
                                                    <span style={{ fontSize: "14px", color: "#374151" }}>{item.name}</span>
                                                </div>
                                                <span className="fw-bold" style={{ fontSize: "18px", color: "#1a1a2e" }}>{item.count}</span>
                                            </div>
                                        ))}
                                    </div>
                                ) : <div className="text-center py-4 text-muted">No leads data</div>}
                            </div>
                        </div>
                    </div>
                </div>
            </div >
        </div >
    );
}
