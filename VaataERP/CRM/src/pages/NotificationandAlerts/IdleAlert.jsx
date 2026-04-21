import React, { useEffect, useState, useMemo } from "react";
import DataTable from "react-data-table-component";
import axios from "axios";
import { toast } from "react-toastify";

const IdleAlert = ({ isEmbedded = false }) => {
    const [rows, setRows] = useState([]);
    const [selectedLog, setSelectedLog] = useState(null);
    const [activeTab, setActiveTab] = useState("all");
    const [dateFilter, setDateFilter] = useState("today");
    const [customDate, setCustomDate] = useState("");

    useEffect(() => {
        loadIdleAlerts();
    }, []);

    const loadIdleAlerts = async () => {
        try {
            const res = await axios.get("http://localhost:7000/api/attendance/idle", { withCredentials: true });
            setRows(Array.isArray(res.data) ? res.data : []);
        } catch (err) {
            console.warn("Failed to fetch idle alerts", err?.message);
            setRows([
                { id: 1, agent_name: "Amit Kumar", last_activity: "2025-12-25T10:15:00", idle_since: "2025-12-25T09:30:00", current_task: "Visiting ABC Store", status: "Idle", notes: "No movement detected" },
                { id: 2, agent_name: "Priya Singh", last_activity: "2025-12-24T08:55:00", idle_since: "2025-12-24T06:55:00", current_task: "Break", status: "Idle", notes: "Lunch break" },
                { id: 3, agent_name: "Rahul Verma", last_activity: "2025-12-25T11:00:00", idle_since: "2025-12-25T10:55:00", current_task: "Delivering order", status: "Active", notes: "Moving" },
            ]);
        }
    };

    const formatDateTime = (dateTimeString) => {
        if (!dateTimeString) return "-";
        const d = new Date(dateTimeString);
        if (isNaN(d)) return dateTimeString;
        const date = d.toLocaleDateString("en-GB");
        const time = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true }).toUpperCase();
        return `${date} ${time}`;
    };

    const customStyles = {
        table: { style: { border: "1px solid #e5e7eb", borderRadius: "4px", backgroundColor: "#fff" } },
        headCells: { style: { backgroundColor: "#f9fafb", color: "#111827", fontWeight: "600", fontSize: "14px", borderBottom: "1px solid #e5e7eb", paddingTop: "4px", paddingBottom: "4px", lineHeight: "1.2" } },
        rows: { style: { borderBottom: "1px solid #f1f1f1", fontSize: "14px" } },
        cells: { style: { paddingTop: "12px", paddingBottom: "12px" } },
        pagination: { style: { borderTop: "1px solid #e5e7eb", backgroundColor: "#fff", padding: "10px" } },
    };

    // Date filter logic
    const getFilteredByDate = (data) => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        return data.filter((r) => {
            const itemDate = new Date(r.last_activity || r.idle_since);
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

    // Filtered Data
    const filtered = useMemo(() => {
        return getFilteredByDate(rows).filter((r) => {
            if (activeTab === "all") return true;
            if (activeTab === "idle") return r.status === "Idle";
            if (activeTab === "active") return r.status === "Active";
            return true;
        });
    }, [rows, activeTab, dateFilter, customDate]);

    const getTabCount = (tab) => {
        const dateFiltered = getFilteredByDate(rows);
        if (tab === "all") return dateFiltered.length;
        if (tab === "idle") return dateFiltered.filter(r => r.status === "Idle").length;
        if (tab === "active") return dateFiltered.filter(r => r.status === "Active").length;
        return 0;
    };

    const columns = [
        { name: "S.No", selector: (r, i) => i + 1, width: "70px" },
        { name: "Employee Name", selector: (r) => r.agent_name, sortable: true },
        { name: "Last Activity", selector: (r) => formatDateTime(r.last_activity) },
        { name: "Idle Since", selector: (r) => formatDateTime(r.idle_since) },
        { name: "Current Task", selector: (r) => r.current_task, grow: 2 },
        {
            name: "Status",
            cell: (r) => <span className={`badge badge-sm ${r.status === "Idle" ? "badge-soft-danger" : "badge-soft-success"}`}>{r.status}</span>,
        },
        {
            name: "Action",
            width: "100px",
            cell: (row) => (
                <div className="d-flex action-item gap-2">
                    <button className="dropdown-item d-flex align-items-center" title="View" onClick={() => { setSelectedLog(row); const modalEl = document.getElementById("view_idle_log"); if (modalEl && window.bootstrap?.Modal) { window.bootstrap.Modal.getOrCreateInstance(modalEl).show(); } }}>
                        <i className="isax isax-eye"></i>
                    </button>
                    <button className="dropdown-item d-flex align-items-center" title="Delete" onClick={() => { setSelectedLog(row); const modalEl = document.getElementById("delete_modal"); if (modalEl && window.bootstrap?.Modal) { window.bootstrap.Modal.getOrCreateInstance(modalEl).show(); } }}>
                        <i className="isax isax-trash"></i>
                    </button>
                </div>
            ),
            ignoreRowClick: true,
            button: true,
        },
    ];

    const Wrapper = ({ children }) => isEmbedded ? children : (<div className="page-wrapper"><div className="content content-two">{children}</div></div>);

    const Card = ({ children }) => isEmbedded ? children : (
        <div className="card">
            <div className="card-header d-flex align-items-center justify-content-between">
                <h5 className="mb-0"><i className="isax isax-location me-2"></i>Idle Tracking Alerts</h5>
            </div>
            <div className="card-body">{children}</div>
        </div>
    );

    const tabs = [
        { key: "all", label: "All", icon: "isax-user-octagon" },
        { key: "idle", label: "Idle", icon: "isax-clock" },
        { key: "active", label: "Active", icon: "isax-tick-circle" },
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
        <Wrapper>
            <Card>
                {/* Tabs Row */}
                <div className="d-flex align-items-center justify-content-between flex-wrap gap-3 mb-3">
                    {/* Left - Tab Chips */}
                    <div className="d-flex align-items-center flex-wrap gap-2">
                        {tabs.map((tab) => {
                            const count = getTabCount(tab.key);
                            const isActive = activeTab === tab.key;
                            return (
                                <button key={tab.key} type="button" className={`btn btn-sm ${isActive ? "btn-primary" : "btn-outline-secondary"}`} onClick={() => setActiveTab(tab.key)} style={{ borderRadius: "20px", padding: "6px 16px" }}>
                                    <i className={`isax ${tab.icon} me-1`}></i>
                                    {tab.label}
                                    {count > 0 && <span className={`badge ${isActive ? "bg-white text-primary" : "bg-secondary text-white"} rounded-pill ms-2`}>{count}</span>}
                                </button>
                            );
                        })}
                    </div>

                    {/* Right - Date Filters */}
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
                            <button className="btn btn-primary dropdown-toggle d-flex align-items-center gap-2" type="button" data-bs-toggle="dropdown" aria-expanded="false" style={{ minWidth: "140px" }}>
                                <i className="isax isax-calendar"></i>
                                {getDateLabel()}
                            </button>
                            <ul className="dropdown-menu dropdown-menu-end shadow-lg border-0" style={{ minWidth: "180px" }}>
                                {dateOptions.map((option) => (
                                    <li key={option.value}>
                                        <a className={`dropdown-item d-flex align-items-center gap-2 py-2 ${dateFilter === option.value ? "active bg-primary text-white" : ""}`} href="#" onClick={(e) => { e.preventDefault(); setDateFilter(option.value); setCustomDate(""); }}>
                                            <i className={`isax ${option.icon}`}></i>
                                            {option.label}
                                        </a>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                </div>

                {/* DataTable */}
                <div className="table-responsive table-scroll-body rounded">
                    <DataTable columns={columns} data={filtered} pagination highlightOnHover striped noDataComponent="No idle alerts found" customStyles={customStyles} />
                </div>
            </Card>

            {/* View Modal */}
            <div className="modal fade" id="view_idle_log" tabIndex="-1" aria-hidden="true">
                <div className="modal-dialog modal-dialog-centered modal-md">
                    <div className="modal-content border-0 shadow rounded-4">
                        <div className="modal-header bg-light border-bottom">
                            <h4 className="modal-title fw-bold text-dark">Idle Log</h4>
                            <button type="button" className="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div className="modal-body bg-white p-4">
                            {selectedLog ? (
                                <>
                                    <div className="row gy-3">
                                        <div className="col-md-6 d-flex align-items-center"><i className="isax isax-profile-circle fs-cust-icon text-primary me-2"></i><div><small className="text-muted d-block">Agent</small><span className="fw-semibold text-black">{selectedLog.agent_name}</span></div></div>
                                        <div className="col-md-6 d-flex align-items-center"><i className="isax isax-task-square fs-cust-icon text-success me-2"></i><div><small className="text-muted d-block">Current Task</small><span className="fw-semibold text-black">{selectedLog.current_task || "—"}</span></div></div>
                                    </div>
                                    <div className="row gy-3 mt-1">
                                        <div className="col-md-6 d-flex align-items-center"><i className="isax isax-timer-start fs-cust-icon text-warning me-2"></i><div><small className="text-muted d-block">Last Activity</small><span className="fw-semibold text-black">{formatDateTime(selectedLog.last_activity)}</span></div></div>
                                        <div className="col-md-6 d-flex align-items-center"><i className="isax isax-timer fs-cust-icon text-danger me-2"></i><div><small className="text-muted d-block">Idle Since</small><span className="fw-semibold text-black">{formatDateTime(selectedLog.idle_since)}</span></div></div>
                                    </div>
                                    {selectedLog.notes && (<div className="mt-4"><h6 className="fw-semibold mb-2"><i className="isax isax-document-text text-primary me-2"></i>Notes</h6><div className="p-3 bg-light border rounded-3 text-dark">{selectedLog.notes}</div></div>)}
                                </>
                            ) : (<p className="text-muted">No log selected</p>)}
                        </div>
                    </div>
                </div>
            </div>

            {/* Delete Modal */}
            <div className="modal fade" id="delete_modal" tabIndex="-1" aria-hidden="true">
                <div className="modal-dialog modal-dialog-centered modal-sm">
                    <div className="modal-content">
                        <div className="modal-body text-center">
                            <div className="mb-3"><img src="assets/img/icons/delete.svg" alt="delete" /></div>
                            <h6 className="mb-1">Delete Record</h6>
                            <p className="mb-0">Are you sure you want to delete?</p>
                        </div>
                        <div className="modal-footer d-flex justify-content-center">
                            <button type="button" className="btn btn-outline-secondary me-2" data-bs-dismiss="modal">Cancel</button>
                            <button type="button" className="btn btn-danger" onClick={() => { setRows(rows.filter((r) => r.id !== selectedLog.id)); const modalEl = document.getElementById("delete_modal"); if (modalEl && window.bootstrap?.Modal) window.bootstrap.Modal.getInstance(modalEl)?.hide(); toast.success("Record deleted!"); }}>Delete</button>
                        </div>
                    </div>
                </div>
            </div>
        </Wrapper>
    );
};

export default IdleAlert;
