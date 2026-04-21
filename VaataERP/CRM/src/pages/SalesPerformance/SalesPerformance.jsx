import React, { useState, useEffect } from "react";
import axios from "axios";
import {
    LuAward as Award,
    LuTrendingUp as TrendingUp,
    LuCalendar as Calendar,
    LuCircleCheck as CheckCircle,
    LuStar as Star,
    LuGift as Gift,
    LuUsers as Users,
    LuArrowUpRight as ArrowUpRight,
    LuSearch as Search,
    LuUserPlus as UserPlus,
    LuShoppingBag as ShoppingBag,
    LuStore as Store,
    LuChevronLeft as ChevronLeft,
    LuArrowLeft as ArrowLeft
} from "react-icons/lu";
import {
    ResponsiveContainer,
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip
} from "recharts";
import DataTable from "react-data-table-component";

const SERVER_URL = "http://localhost:7000/";

const STATIC_DATA = {
    overview: {
        overallScore: 88,
        insight: "Your sales team's persistence is paying off! Customer satisfaction has increased by 12% this month.",
        trendData: [
            { name: "Week 1", score: 82 },
            { name: "Week 2", score: 85 },
            { name: "Week 3", score: 87 },
            { name: "Week 4", score: 88 },
        ],
        metrics: [
            { label: "Attendance", value: 96, color: "#e6fcf5", iconColor: "#20c997", trend: "+2%", isPercent: true, context: "Avg Att." },
            { label: "Shop Visits", value: 91, color: "#edf2ff", iconColor: "#4263eb", trend: "+5%", isPercent: true, context: "Avg Target" },
            { label: "Market Evaluation", value: 87, color: "#fff5f5", iconColor: "#ff6b6b", trend: "+4%", isPercent: true, context: "Avg Score" },
            { label: "Satisfaction", value: 94, color: "#f3f0ff", iconColor: "#7950f2", trend: "+8%", isPercent: true, context: "Avg Rating" },
        ],
        activities: [
            { id: 1, type: "Milestone", detail: "Monthly target achieved by 105%", time: new Date().toISOString(), color: "#e6fcf5", iconColor: "#20c997" },
            { id: 2, type: "New Order", detail: "Bulk order of ₹25,000 processed", time: new Date(Date.now() - 86400000).toISOString(), color: "#edf2ff", iconColor: "#4263eb" },
        ],
        topCustomers: [
            { id: "CUST001", name: "Modern Retail Corp", total_orders: 45, total_spent: 125000, performance_percentage: 95 },
            { id: "CUST002", name: "Global Supply Solutions", total_orders: 38, total_spent: 98000, performance_percentage: 88 },
            { id: "CUST003", name: "Heritage Distributors", total_orders: 32, total_spent: 76000, performance_percentage: 82 },
            { id: "CUST004", name: "Premium Goods Ltd", total_orders: 28, total_spent: 65000, performance_percentage: 75 },
            { id: "CUST005", name: "Metro Trading Co", total_orders: 22, total_spent: 45000, performance_percentage: 65 },
        ]
    },
    agent: {
        metrics: [
            { label: "Attendance", value: 92, color: "#e6fcf5", iconColor: "#20c997", trend: "+1%", isPercent: true, context: "20/22 Days" },
            { label: "Shop Visits", value: 88, color: "#edf2ff", iconColor: "#4263eb", trend: "+3%", isPercent: true, context: "45/50 Visits" },
            { label: "Market Evaluation", value: 82, color: "#fff5f5", iconColor: "#ff6b6b", trend: "+2%", isPercent: true, context: "Avg Score" },
            { label: "Satisfaction", value: 90, color: "#f3f0ff", iconColor: "#7950f2", trend: "+4%", isPercent: true, context: "4.5/5 Rating" },
        ],
        trendData: [
            { name: "Week 1", score: 78 },
            { name: "Week 2", score: 82 },
            { name: "Week 3", score: 85 },
            { name: "Week 4", score: 88 },
        ],
        insight: "Consistent field visits are improving customer retention scores."
    }
};

const SalesPerformance = () => {
    const [timeframe, setTimeframe] = useState("Week");
    const [viewMode, setViewMode] = useState("overall"); // overall or agent
    const [selectedAgent, setSelectedAgent] = useState(null);
    const [searchQuery, setSearchQuery] = useState("");
    const [dynamicAgents, setDynamicAgents] = useState([]);
    const [loadingAgents, setLoadingAgents] = useState(true);
    const [performanceData, setPerformanceData] = useState(null);
    const [loading, setLoading] = useState(true);

    const fetchData = async () => {
        setLoading(true);
        try {
            const params = {
                timeframe: timeframe.toLowerCase(),
                agentId: selectedAgent?.id || null,
                month: new Date().getMonth() + 1,
                year: new Date().getFullYear()
            };
            const response = await axios.get("/api/sales-performance/get", {
                params,
                withCredentials: true
            });
            if (response.data.success) {
                setPerformanceData(response.data.data);
                if (response.data.data.agents) {
                    setDynamicAgents(response.data.data.agents);
                }
            }
        } catch (error) {
            console.error("Error fetching sales performance data:", error);
        } finally {
            setLoading(false);
            setLoadingAgents(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, [timeframe, selectedAgent]);

    const handleAgentClick = (agent) => {
        setSelectedAgent(agent);
        setViewMode("agent");
    };

    const handleBack = () => {
        if (viewMode === "agent") {
            setViewMode("overall");
            setSelectedAgent(null);
        } else {
            window.history.back();
        }
    };

    // Use dynamic data if available, otherwise static
    const displayData = performanceData || (viewMode === "agent" ? STATIC_DATA.agent : STATIC_DATA.overview);
    const score = displayData.overallScore || 0;
    const metrics = displayData.metrics || (viewMode === "agent" ? STATIC_DATA.agent.metrics : STATIC_DATA.overview.metrics);
    const trendData = displayData.trendData || (viewMode === "agent" ? STATIC_DATA.agent.trendData : STATIC_DATA.overview.trendData);
    const insight = displayData.insight || (viewMode === "agent" ? STATIC_DATA.agent.insight : STATIC_DATA.overview.insight);
    const topCustomers = displayData.topCustomers || [];

    const customStyles = {
        table: { style: { border: "1px solid #e5e7eb", borderRadius: "10px", backgroundColor: "#fff" } },
        headCells: {
            style: {
                backgroundColor: "#f9fafb",
                color: "#111827",
                fontWeight: "600",
                fontSize: "14px",
                borderBottom: "1px solid #e5e7eb",
                paddingTop: "10px",
                paddingBottom: "10px",
                lineHeight: "1.2",
            },
        },
        rows: {
            style: {
                borderBottom: "1px solid #f1f1f1",
                fontSize: "14px",
                minHeight: "35px",
                "&:hover": { backgroundColor: "#f9fafb", cursor: "pointer" },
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

    const columns = [
        {
            name: "S.No",
            selector: (row, index) => index + 1,
            width: "70px",
            sortable: false,
        },
        {
            name: "Agent",
            sortable: true,
            selector: (row) => row.name,
            cell: (row) => (
                <div className="d-flex align-items-center gap-2">
                    <img
                        src={`${SERVER_URL}/uploads/profile/${row.profile_pic}`}
                        className="rounded-circle shadow-sm"
                        style={{ width: "35px", height: "35px", objectFit: "cover" }}
                        alt="agent"
                        onError={(e) => (e.currentTarget.src = "/assets/img/profile.png")}
                    />
                    <div className="d-flex flex-column">
                        <span className="fw-bold text-dark">{row.name}</span>
                    </div>
                </div>
            ),
        },
        {
            name: "Employee ID",
            selector: (row) => row.id,
            sortable: true,
            cell: (row) => <span className="text-muted">{row.id || "N/A"}</span>,
        },
        {
            name: "Role",
            selector: (row) => row.role,
            sortable: true,
            cell: (row) => <span className="text-muted">{row.role}</span>,
        },
        {
            name: "Performance",
            selector: (row) => row.performance,
            sortable: true,
            center: true,
            cell: (row) => (
                <span
                    className="badge bg-soft-info text-info"
                    style={{
                        backgroundColor: row.performance >= 80 ? "#e6fcf5" : "#fff7ed",
                        color: row.performance >= 80 ? "#20c997" : "#e67e22",
                        fontSize: "12px",
                        fontWeight: "600",
                    }}
                >
                    {row.performance}% Score
                </span>
            ),
        },
        {
            name: "Action",
            width: "100px",
            center: true,
            cell: (row) => (
                <div className="d-flex action-item">
                    <button
                        onClick={() => handleAgentClick(row)}
                        className="dropdown-item d-flex align-items-center me-2"
                        title="View Performance"
                    >
                        <i className="isax isax-eye"></i>
                    </button>
                </div>
            ),
        },
    ];

    return (
        <div className="page-wrapper position-relative">
            <div className="content content-two ">
                <div className="card mb-4">

                    <div className="card-body">
                        {/* Header */}
                        <div className="d-flex align-items-center justify-content-between mb-4">
                            <div className="d-flex align-items-center gap-3">
                                {viewMode === "agent" && (
                                    <button onClick={handleBack} className="btn btn-black  p-2 border-0">
                                        <ArrowLeft size={20} />
                                    </button>
                                )}
                                <div>
                                    <h5 className="fw-bold mb-0" style={{ color: "#222" }}><i className="isax isax-trend-up me-2" />

                                        {viewMode === "overall" ? "Sales Team Performance" : `${selectedAgent?.name}'s Performance`}
                                    </h5>
                                    <p className="text-muted mb-0 small">
                                        Tracking performance for Sales Agents
                                    </p>
                                </div>
                            </div>
                            {/* Search */}
                            <div className="position-relative">
                                <input
                                    type="text"
                                    className="form-control form-control-sm ps-5"
                                    placeholder="Search employees..."
                                    style={{ width: "200px" }}
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                />
                                <i className="isax isax-search-normal position-absolute top-50 start-0 translate-middle-y ms-3 text-muted"></i>
                            </div>
                        </div>

                        {/* Timeframe Selectors */}
                        {/* PREMIUM ANIMATED UNDERLINE TABS - 2025 STYLE */}
                        <div className="mb-4">
                            <div className="nav nav-tabs border-0 gap-4 pb-3 position-relative" role="tablist" style={{ overflowX: "auto", whiteSpace: "nowrap", scrollbarWidth: "none" }}>
                                {[
                                    { id: "Week", label: "Week", icon: "isax-calendar" },
                                    { id: "Month", label: "Month", icon: "isax-calendar-1" },
                                    { id: "Quarter", label: "Quarter", icon: "isax-calendar-2" },
                                    { id: "Half", label: "Half", icon: "isax-calendar-tick" },
                                    { id: "Year", label: "Year", icon: "isax-calendar-circle" },
                                ].map((t) => (
                                    <button
                                        key={t.id}
                                        onClick={() => setTimeframe(t.id)}
                                        className={`d-flex align-items-center gap-2 pb-3 border-0 bg-transparent position-relative fw-semibold transition-all
                                            ${timeframe === t.id ? "text-primary"
                                                : "text-muted hover-text-primary"}`}
                                        style={{
                                            fontSize: "15.5px",
                                            outline: "none",
                                            color: timeframe === t.id ? "#000" : undefined
                                        }}
                                    >
                                        <i className={`isax ${t.icon}`} style={{ fontSize: "17px" }}></i>
                                        {t.label}

                                        {timeframe === t.id && (
                                            <span
                                                className="position-absolute start-0 bottom-0 w-100 rounded-pill"
                                                style={{
                                                    height: "4px",
                                                    bottom: "-2px",
                                                    backgroundColor: "#000",
                                                    animation: "growLine 0.4s ease-out forwards",
                                                }}
                                            />
                                        )}
                                    </button>
                                ))}
                            </div>
                            <style jsx>{`
                                @keyframes growLine {
                                    from { transform: scaleX(0); transform-origin: left; }
                                    to { transform: scaleX(1); transform-origin: left; }
                                }
                                .nav-tabs button:hover {
                                    transform: translateY(-1px);
                                    color: #000 !important;
                                }
                            `}</style>
                        </div>
                        {/* Metrics Cards */}
                        <div className="row g-3 mb-4">
                            {(metrics || []).map((metric, idx) => {
                                const cardConfig = {
                                    "Attendance": { icon: "isax-calendar-1", gradient: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)", lightBg: "rgba(102, 126, 234, 0.08)", color: "#667eea", subLabel: "This period" },
                                    "Shop Visits": { icon: "isax-shop", gradient: "linear-gradient(135deg, #fa709a 0%, #fee140 100%)", lightBg: "rgba(250, 112, 154, 0.08)", color: "#fa709a", subLabel: "Completed visits" },
                                    "Market Evaluation": { icon: "isax-chart-square", gradient: "linear-gradient(135deg, #f5576c 0%, #ff6b6b 100%)", lightBg: "rgba(245, 87, 108, 0.08)", color: "#f5576c", subLabel: "Evaluation score" },
                                    "Satisfaction": { icon: "isax-star-1", gradient: "linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)", lightBg: "rgba(79, 172, 254, 0.08)", color: "#4facfe", subLabel: "Customer rating" },
                                    "Tasks": { icon: "isax-tick-circle", gradient: "linear-gradient(135deg, #11998e 0%, #38ef7d 100%)", lightBg: "rgba(17, 153, 142, 0.08)", color: "#11998e", subLabel: "Completed tasks" },
                                    "Productivity": { icon: "isax-trend-up", gradient: "linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)", lightBg: "rgba(67, 233, 123, 0.08)", color: "#43e97b", subLabel: "Efficiency rate" },
                                    "Lead Generation": { icon: "isax-search-normal", gradient: "linear-gradient(135deg, #a18cd1 0%, #fbc2eb 100%)", lightBg: "rgba(161, 140, 209, 0.08)", color: "#a18cd1", subLabel: "New leads" },
                                    "Customer Acquisition": { icon: "isax-user-add", gradient: "linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)", lightBg: "rgba(252, 182, 159, 0.08)", color: "#fcb69f", subLabel: "New customers" },
                                    "Total Orders": { icon: "isax-shopping-cart", gradient: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)", lightBg: "rgba(102, 126, 234, 0.08)", color: "#667eea", subLabel: "This month" },
                                };
                                const config = cardConfig[metric.label] || { icon: "isax-chart-21", gradient: `linear-gradient(135deg, ${metric.iconColor}, ${metric.iconColor}88)`, lightBg: `${metric.iconColor}14`, color: metric.iconColor, subLabel: "Performance" };
                                return (
                                    <div key={idx} className="col-6 col-lg-3">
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
                                                    background: config.lightBg,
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
                                                            {metric.label}
                                                        </p>
                                                        <h3
                                                            className="mb-1 fw-bold"
                                                            style={{
                                                                fontSize: "26px",
                                                                color: "#1a1a2e",
                                                                lineHeight: 1.2,
                                                            }}
                                                        >
                                                            {metric.value}{metric.isPercent !== false ? "%" : ""}
                                                        </h3>
                                                        <span
                                                            className="d-inline-flex align-items-center gap-1"
                                                            style={{
                                                                fontSize: "12px",
                                                                color: "#9ca3af",
                                                            }}
                                                        >
                                                            {config.subLabel}
                                                        </span>
                                                    </div>

                                                    {/* Right side - Icon with gradient */}
                                                    <div
                                                        className="d-flex align-items-center justify-content-center flex-shrink-0"
                                                        style={{
                                                            width: "48px",
                                                            height: "48px",
                                                            borderRadius: "14px",
                                                            background: config.gradient,
                                                            boxShadow: `0 8px 20px ${config.color}30`,
                                                        }}
                                                    >
                                                        <i
                                                            className={`isax ${config.icon}`}
                                                            style={{
                                                                fontSize: "22px",
                                                                color: "#fff",
                                                            }}
                                                        />
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>



                        <div className="row g-4">
                            {/* Overall Score Card */}
                            <div className="col-12 col-lg-6 d-flex">
                                <div className="card w-100 h-100"
                                    style={{
                                        background: "linear-gradient(135deg, #fff7ed 0%, #ffedd5 100%)",
                                        borderRadius: "15px"
                                    }}>
                                    <div className="card-body p-4 d-flex flex-column justify-content-between">

                                        <div>
                                            <div className="d-flex justify-content-between align-items-start mb-2">
                                                <div>
                                                    <h5 className="fw-bold mb-1" style={{ color: "#444" }}>
                                                        {viewMode === "overall" ? "Overall Team Score" : "Agent Performance Score"}
                                                    </h5>
                                                    <p className="text-muted mb-0" style={{ fontSize: "13px" }}>
                                                        Aggregated from all sales KPIs
                                                    </p>
                                                </div>
                                                <div className="rounded-circle d-flex align-items-center justify-content-center shadow-sm"
                                                    style={{ width: "50px", height: "50px", backgroundColor: "#fff" }}>
                                                    <Award size={30} style={{ color: "#e67e22" }} />
                                                </div>
                                            </div>

                                            <div className="d-flex align-items-baseline gap-1 my-3">
                                                <span className="fw-bold"
                                                    style={{ fontSize: "56px", color: "#e67e22", letterSpacing: "-1px" }}>
                                                    {score}
                                                </span>
                                                <span className="text-muted fw-bold" style={{ fontSize: "28px" }}>
                                                    /100
                                                </span>
                                            </div>

                                            <div className="progress mb-3"
                                                style={{ height: "12px", borderRadius: "10px", backgroundColor: "rgba(0,0,0,0.05)" }}>
                                                <div className="progress-bar shadow-sm"
                                                    style={{
                                                        width: `${score}%`,
                                                        backgroundColor: "#e67e22",
                                                        borderRadius: "10px"
                                                    }}>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="d-flex align-items-center gap-2">
                                            <div className="badge rounded-pill bg-success text-white px-2 py-1"
                                                style={{ fontSize: "11px" }}>
                                                <ArrowUpRight size={12} className="me-1" /> +4.2%
                                            </div>
                                            <span className="text-muted" style={{ fontSize: "12px" }}>
                                                Progress since last {timeframe.toLowerCase()}
                                            </span>
                                        </div>

                                    </div>
                                </div>
                            </div>


                            {/* Performance Trend Chart */}
                            <div className="col-12 col-lg-6 d-flex">
                                <div className="card w-100 h-100"
                                    style={{ borderRadius: "15px", backgroundColor: "#fff" }}>
                                    <div className="card-body p-4">

                                        <div className="d-flex align-items-center gap-2 mb-4">
                                            <TrendingUp size={20} style={{ color: "#e67e22" }} />
                                            <h6 className="fw-bold mb-0">Performance Trend</h6>
                                        </div>

                                        <div style={{ height: "300px" }}>
                                            <ResponsiveContainer width="100%" height="100%">
                                                <AreaChart data={trendData}>
                                                    <defs>
                                                        <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                                                            <stop offset="5%" stopColor="#e67e22" stopOpacity={0.3} />
                                                            <stop offset="95%" stopColor="#e67e22" stopOpacity={0} />
                                                        </linearGradient>
                                                    </defs>
                                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                                                    <XAxis dataKey="name" axisLine={false} tickLine={false} />
                                                    <YAxis hide domain={[70, 100]} />
                                                    <Tooltip />
                                                    <Area
                                                        type="monotone"
                                                        dataKey="score"
                                                        stroke="#e67e22"
                                                        strokeWidth={4}
                                                        fillOpacity={1}
                                                        fill="url(#colorScore)"
                                                    />
                                                </AreaChart>
                                            </ResponsiveContainer>
                                        </div>

                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div className="mt-2">
                        {viewMode === "overall" && (
                            <div className="mb-4  p-4">
                                <div className="card">
                                    <div className="card-header d-flex align-items-center justify-content-between">
                                        <h5 className="mb-0"><i className="isax isax-user me-2"></i>Sales Agents</h5>
                                    </div>

                                    <div className="card-body">
                                        <DataTable
                                            columns={columns}
                                            data={dynamicAgents.filter(a => a.name.toLowerCase().includes(searchQuery.toLowerCase()))}
                                            pagination
                                            highlightOnHover
                                            responsive
                                            striped
                                            persistTableHead
                                            progressPending={loadingAgents}
                                            progressComponent={
                                                <div className="text-center py-4">
                                                    <div className="spinner-border text-primary" role="status">
                                                        <span className="visually-hidden">Loading...</span>
                                                    </div>
                                                    <p className="mt-2 text-muted">Fetching Agents Data...</p>
                                                </div>
                                            }
                                            noDataComponent={
                                                <div className="text-center py-4">
                                                    <p className="text-muted">No sales agents found</p>
                                                </div>
                                            }
                                            customStyles={customStyles}
                                            onRowClicked={(row) => handleAgentClick(row)}
                                        />
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Loading UI */}
                    {loading && (
                        <div className="position-absolute top-0 start-0 w-100 h-100 bg-white bg-opacity-75"
                            style={{ zIndex: 99 }}>
                            <div className="sticky-top d-flex align-items-center justify-content-center" style={{ height: "80vh" }}>
                                <div className="text-center py-5">
                                    <div className="spinner-border text-primary" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    <p className="mt-2 text-muted">Loading sales agent performance data...</p>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>

    );
};

export default SalesPerformance;
