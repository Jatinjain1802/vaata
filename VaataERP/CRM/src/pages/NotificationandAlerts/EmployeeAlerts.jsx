import React, { useState, useEffect } from "react";
import axios from "axios";
import DataTable from "react-data-table-component";
import { format } from "date-fns";
import { Link } from "react-router-dom";
import { io } from "socket.io-client";
import IdleAlert from "./IdleAlert";

const EmployeeAlerts = () => {
    const [notifications, setNotifications] = useState([]);
    const [activeTab, setActiveTab] = useState("Profile");
    const [idleCount, setIdleCount] = useState(0);
    const [dateFilter, setDateFilter] = useState("today");
    const [customDate, setCustomDate] = useState("");

    useEffect(() => {
        fetchNotifications();
        const socket = io(`http://localhost:7000`);

        socket.on("new_profile_update", () => fetchNotifications());
        socket.on("new_expense", () => fetchNotifications());
        socket.on("new_attendance", () => fetchNotifications());
        socket.on("new_stock_request", () => fetchNotifications());
        socket.on("new_issue_report", () => fetchNotifications());
        socket.on("new_leave_request", () => fetchNotifications());
        socket.on("new_notification", () => fetchNotifications());
        socket.on("notification_update", () => fetchNotifications());
        socket.on("new_mid_day_plan_request", () => fetchNotifications());

        return () => {
            socket.disconnect();
        };
    }, []);

    const fetchNotifications = async () => {
        try {
            const response = await axios.get("http://localhost:7000/api/notifications", {
                withCredentials: true,
            });
            setNotifications(response.data);

            try {
                const idleResponse = await axios.get("http://localhost:7000/api/attendance/idle", {
                    withCredentials: true,
                });
                if (Array.isArray(idleResponse.data)) {
                    const count = idleResponse.data.filter(item => item.status === "Idle").length;
                    setIdleCount(count);
                }
            } catch (err) {
                console.error("Error fetching idle alerts:", err);
            }
        } catch (error) {
            console.error("Error fetching notifications:", error);
        }
    };

    // Date filter logic
    const getFilteredByDate = (data) => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        return data.filter((item) => {
            const itemDate = new Date(item.created_at);
            itemDate.setHours(0, 0, 0, 0);

            switch (dateFilter) {
                case "today":
                    return itemDate.getTime() === today.getTime();
                case "yesterday":
                    const yesterday = new Date(today);
                    yesterday.setDate(today.getDate() - 1);
                    return itemDate.getTime() === yesterday.getTime();
                case "last_week":
                    const lastWeek = new Date(today);
                    lastWeek.setDate(today.getDate() - 7);
                    return itemDate >= lastWeek && itemDate <= today;
                case "this_month":
                    return itemDate.getMonth() === today.getMonth() && itemDate.getFullYear() === today.getFullYear();
                case "custom":
                    if (!customDate) return true;
                    const selectedDate = new Date(customDate);
                    selectedDate.setHours(0, 0, 0, 0);
                    return itemDate.getTime() === selectedDate.getTime();
                case "all":
                    return true;
                default:
                    return true;
            }
        });
    };

    const getUnreadCount = (type) => {
        const dateFiltered = getFilteredByDate(notifications);
        let count = 0;
        switch (type) {
            case "Profile":
                count = dateFiltered.filter(n => (n.title.includes("Profile") || n.title.includes("Password") || n.entity_type === "employee") && !n.is_read).length;
                break;
            case "Expense":
                count = dateFiltered.filter(n => (n.title.includes("Expense") || n.entity_type === "expense") && !n.is_read).length;
                break;
            case "Attendance":
                count = dateFiltered.filter(n => (n.title.includes("Attendance") || n.entity_type === "attendance" || n.title.includes("Leave") || n.entity_type === "leave" || n.entity_type === "tracking") && !n.is_read).length;
                break;
            case "Stock":
                count = dateFiltered.filter(n => (n.title.includes("Stock") || n.entity_type === "stock") && !n.is_read).length;
                break;
            case "Issue":
                count = dateFiltered.filter(n => (n.title.includes("Issue") || n.entity_type === "issue") && !n.is_read).length;
                break;
            case "Leads":
                count = notifications.filter(n => (n.title.includes("Lead") || n.entity_type === "lead") && !n.is_read).length;
                break;
            case "Collateral":
                count = notifications.filter(n => (n.title.includes("Collateral") || n.entity_type === "collateral") && !n.is_read).length;
                break;
            case "DayPlan":
                count = dateFiltered.filter(n => (n.title.includes("Mid-Day Plan") || n.title.includes("Plan Request") || n.entity_type === "mid_day_plan_request") && !n.is_read).length;
                break;
            default:
                count = 0;
        }
        return count;
    };

    const handleMarkAsRead = async (id) => {
        try {
            await axios.put(`http://localhost:7000/api/notifications/${id}/read`, {}, { withCredentials: true });
            fetchNotifications();
        } catch (error) {
            console.error("Error marking read:", error);
        }
    };

    const getFilteredData = () => {
        let categoryData = [];
        switch (activeTab) {
            case "Profile":
                categoryData = notifications.filter(n => n.title.includes("Profile") || n.title.includes("Password") || n.entity_type === "employee");
                break;
            case "Expense":
                categoryData = notifications.filter(n => n.title.includes("Expense") || n.entity_type === "expense");
                break;
            case "Attendance":
                categoryData = notifications.filter(n => n.title.includes("Attendance") || n.entity_type === "attendance" || n.title.includes("Leave") || n.entity_type === "leave" || n.entity_type === "tracking");
                break;
            case "Stock":
                categoryData = notifications.filter(n => n.title.includes("Stock") || n.entity_type === "stock");
                break;
            case "Issue":
                categoryData = notifications.filter(n => n.title.includes("Issue") || n.entity_type === "issue");
                break;
            case "Leads":
                categoryData = notifications.filter(n => n.title.includes("Lead") || n.entity_type === "lead");
                break;
            case "Collateral":
                categoryData = notifications.filter(n => n.title.includes("Collateral") || n.entity_type === "collateral");
                break;
            case "DayPlan":
                categoryData = notifications.filter(n => n.title.includes("Mid-Day Plan") || n.title.includes("Plan Request") || n.entity_type === "mid_day_plan_request");
                break;
            default:
                categoryData = [];
        }

        return getFilteredByDate(categoryData);
    };

    const customStyles = {
        table: { style: { border: "1px solid #e5e7eb", borderRadius: "4px", backgroundColor: "#fff" } },
        headCells: { style: { backgroundColor: "#f9fafb", color: "#111827", fontWeight: "600", fontSize: "14px", borderBottom: "1px solid #e5e7eb", paddingTop: "4px", paddingBottom: "4px", lineHeight: "1.2" } },
        rows: { style: { borderBottom: "1px solid #f1f1f1", fontSize: "14px" } },
        cells: { style: { paddingTop: "12px", paddingBottom: "12px" } },
        pagination: { style: { borderTop: "1px solid #e5e7eb", backgroundColor: "#fff", padding: "10px" } },
    };

    const columns = [
        {
            name: "Date",
            selector: (row) => row.created_at,
            cell: (row) => (<span>{format(new Date(row.created_at), "dd MMM yyyy, hh:mm a")}</span>),
            sortable: true,
        },
        { name: "Title", selector: (row) => row.title, sortable: true },
        { name: "Message", selector: (row) => row.message, sortable: true, wrap: true, grow: 2 },
        {
            name: "Status",
            selector: (row) => row.is_read,
            cell: (row) => (<span className={`badge badge-sm ${row.is_read ? "badge-soft-secondary" : "badge-soft-success"}`}>{row.is_read ? "Read" : "New"}</span>),
            sortable: true,
            width: "100px",
        },
        {
            name: "Action",
            width: "120px",
            cell: (row) => {
                const actionBtnStyle = { width: "36px", height: "36px", display: "flex", alignItems: "center", justifyContent: "center", padding: "0", border: "1px solid #e5e7eb", borderRadius: "4px", fontSize: "16px", cursor: "pointer" };
                return (
                    <div className="d-flex action-item gap-2">
                        {activeTab === "Profile" && (<Link to="/manageUsers" className="dropdown-item" title="View Employee" style={actionBtnStyle}><i className="isax isax-eye"></i></Link>)}
                        {activeTab === "Expense" && (<Link to="/expenseClaims" className="dropdown-item" title="View Claim" style={actionBtnStyle}><i className="isax isax-eye"></i></Link>)}
                        {activeTab === "Attendance" && (row.entity_type === "leave" || row.title.includes("Leave") ? (<Link to="/leaveRequest" className="dropdown-item" title="View Leave" style={actionBtnStyle}><i className="isax isax-eye"></i></Link>) :
                            (<Link to="/attendances" className="dropdown-item" title="View Attendance" style={actionBtnStyle}><i className="isax isax-eye"></i></Link>))}
                        {activeTab === "Stock" && (<Link to="/stockApproval" className="dropdown-item" title="View Request" style={actionBtnStyle}><i className="isax isax-eye"></i></Link>)}
                        {activeTab === "Issue" && (<Link to="/report-issue" className="dropdown-item" title="View Issue" style={actionBtnStyle}><i className="isax isax-eye"></i></Link>)}
                        {activeTab === "Leads" && (<Link to="/viewLeads" className="dropdown-item" title="View Lead" style={actionBtnStyle}><i className="isax isax-eye"></i></Link>)}
                        {activeTab === "Collateral" && (<Link to="/CollateralRequests" className="dropdown-item" title="View Request" style={actionBtnStyle}><i className="isax isax-eye"></i></Link>)}
                        {activeTab === "DayPlan" && (<Link to="/mid-day-plan-requests" className="dropdown-item" title="View Request" style={actionBtnStyle}><i className="isax isax-eye"></i></Link>)}
                        {!row.is_read &&
                            (<button className="dropdown-item"
                                title="Mark as Read"
                                style={actionBtnStyle}
                                onClick={() => handleMarkAsRead(row.id)}>
                                <i className="isax isax-tick-circle text-success"></i>
                            </button>)}
                    </div>
                );
            },
        },
    ];

    const tabs = [
        { key: "Profile", label: "Profile", icon: "isax-user-edit" },
        { key: "Expense", label: "Expense", icon: "isax-money-send" },
        { key: "Attendance", label: "Attendance", icon: "isax-calendar-tick" },
        { key: "Stock", label: "Stock", icon: "isax-box" },
        { key: "Issue", label: "Issues", icon: "isax-warning-2" },
        { key: "Leads", label: "Leads", icon: "isax-profile-2user" },
        { key: "Collateral", label: "Marketing Collateral", icon: "isax-briefcase" },
        { key: "DayPlan", label: "Mid-Day Plan", icon: "isax-task-square" },
        { key: "Tracking", label: "Tracking", icon: "isax-location" },
    ];

    const dateOptions = [
        { label: "Today", value: "today", icon: "isax-calendar-1" },
        { label: "Yesterday", value: "yesterday", icon: "isax-calendar" },
        { label: "Last 7 Days", value: "last_week", icon: "isax-calendar-tick" },
        { label: "This Month", value: "this_month", icon: "isax-calendar-2" },
        { label: "All Time", value: "all", icon: "isax-calendar-search" },
    ];

    const getDateLabel = () => {
        if (dateFilter === "custom" && customDate) {
            return new Date(customDate).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
        }
        return dateOptions.find(d => d.value === dateFilter)?.label || "Today";
    };

    return (
        <div className="page-wrapper">
            <div className="content content-two">
                <div className="card">
                    <div className="card-header d-flex align-items-center justify-content-between">
                        <h5 className="mb-0"><i className="isax isax-notification5 me-2"></i>Notifications & Alerts</h5>
                    </div>
                    <div className="card-body">
                        {/* Tabs Row */}
                        <div className="d-flex align-items-center justify-content-between flex-wrap gap-3 mb-3">
                            {/* Left - Tab Chips */}
                            <div className="d-flex align-items-center flex-wrap gap-2">
                                {tabs.map((tab) => {
                                    const count = tab.key === "Tracking" ? idleCount : getUnreadCount(tab.key);
                                    const isActive = activeTab === tab.key;
                                    return (
                                        <button
                                            key={tab.key}
                                            type="button"
                                            className={`btn btn-sm ${isActive ? "btn-primary" : "btn-outline-secondary"}`}
                                            onClick={() => setActiveTab(tab.key)}
                                            style={{ borderRadius: "20px", padding: "6px 16px" }}
                                        >
                                            <i className={`isax ${tab.icon} me-1`}></i>
                                            {tab.label}
                                            {count > 0 && (
                                                <span className={`badge ${isActive ? "bg-white text-primary" : "bg-danger text-white"} rounded-pill ms-2`}>
                                                    {count}
                                                </span>
                                            )}
                                        </button>
                                    );
                                })}
                            </div>

                            {/* Right - Date Filters */}
                            {activeTab !== "Tracking" && (
                                <div className="d-flex align-items-center gap-2">
                                    {/* Custom Date Picker */}
                                    <div className="position-relative">
                                        <input
                                            type="date"
                                            className="form-control"
                                            value={customDate}
                                            onChange={(e) => {
                                                setCustomDate(e.target.value);
                                                setDateFilter("custom");
                                            }}
                                            style={{ width: "160px" }}
                                        />
                                    </div>

                                    {/* Quick Filter Dropdown */}
                                    <div className="dropdown">
                                        <button
                                            className="btn btn-primary dropdown-toggle d-flex align-items-center gap-2"
                                            type="button"
                                            data-bs-toggle="dropdown"
                                            aria-expanded="false"
                                            style={{ minWidth: "140px" }}
                                        >
                                            <i className="isax isax-calendar"></i>
                                            {getDateLabel()}
                                        </button>
                                        <ul className="dropdown-menu dropdown-menu-end shadow-lg border-0" style={{ minWidth: "180px" }}>
                                            {dateOptions.map((option) => (
                                                <li key={option.value}>
                                                    <a
                                                        className={`dropdown-item d-flex align-items-center gap-2 py-2 ${dateFilter === option.value ? "active bg-primary text-white" : ""}`}
                                                        href="#"
                                                        onClick={(e) => { e.preventDefault(); setDateFilter(option.value); setCustomDate(""); }}
                                                    >
                                                        <i className={`isax ${option.icon}`}></i>
                                                        {option.label}
                                                    </a>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Content Area */}
                        <div className="table-responsive table-scroll-body rounded">
                            {activeTab === "Tracking" ? (
                                <IdleAlert isEmbedded={true} />
                            ) : (
                                <DataTable
                                    columns={columns}
                                    data={getFilteredData()}
                                    pagination
                                    highlightOnHover
                                    striped
                                    noDataComponent="No notifications found"
                                    customStyles={customStyles}
                                />
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default EmployeeAlerts;
