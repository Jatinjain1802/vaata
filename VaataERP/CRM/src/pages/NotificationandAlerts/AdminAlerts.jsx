import React, { useEffect, useState } from "react";
import DataTable from "react-data-table-component";
import axios from "axios";
import { toast } from "react-toastify";
import { io } from "socket.io-client";

const AdminAlerts = () => {
	const [rows, setRows] = useState([]);

	// Date Filter
	const [dateFilter, setDateFilter] = useState("today");
	const [customDate, setCustomDate] = useState("");
	// Active Tab Filter
	const [activeTab, setActiveTab] = useState("all");
	useEffect(() => {
		loadAlerts();

		const socket = io(`http://localhost:7000`);
		socket.on("new_customer", () => loadAlerts());
		socket.on("new_expense", () => loadAlerts());
		socket.on("new_order", () => loadAlerts());
		// Add other listeners as needed

		return () => socket.disconnect();
	}, []);

	const loadAlerts = async () => {
		try {
			const res = await axios.get("http://localhost:7000/api/notifications", { withCredentials: true });
			const data = Array.isArray(res.data) ? res.data : [];
			const mapped = data.map(n => ({
				id: n.id,
				time: n.created_at,
				source: n.entity_type ? n.entity_type.charAt(0).toUpperCase() + n.entity_type.slice(1) : 'System',
				type: n.type ? n.type.charAt(0).toUpperCase() + n.type.slice(1) : 'Info',
				message: n.message,
				status: n.type ? n.type.charAt(0).toUpperCase() + n.type.slice(1) : 'Info'
			}));
			setRows(mapped);
		} catch (err) {
			console.error(err);
			// toast.info("Showing sample admin alerts");
			setRows([
				{ id: 1, time: "2025-12-25 10:05", source: "System", type: "Info", message: "Daily backup completed", status: "Info" },
				{ id: 2, time: "2025-12-24 09:40", source: "Orders", type: "Warning", message: "Order #123 delayed", status: "Warning" },
				{ id: 3, time: "2025-12-20 08:20", source: "Payment", type: "Error", message: "Payment failure for order #98", status: "Error" },
				{ id: 4, time: "2025-12-15 14:30", source: "System", type: "Info", message: "System update completed", status: "Info" },
			]);
		}
	};

	// Date filter logic
	const getFilteredByDate = (data) => {
		const today = new Date();
		today.setHours(0, 0, 0, 0);

		return data.filter((r) => {
			const itemDate = new Date(r.time);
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

	// APPLY FILTER LOGIC
	const filtered = getFilteredByDate(rows).filter((r) => {
		if (activeTab !== "all" && r.type.toLowerCase() !== activeTab) return false;
		return true;
	});

	// Custom Styles
	const customStyles = {
		table: { style: { border: "1px solid #e5e7eb", borderRadius: "4px", backgroundColor: "#fff" } },
		headCells: { style: { backgroundColor: "#f9fafb", color: "#111827", fontWeight: "600", fontSize: "14px", borderBottom: "1px solid #e5e7eb", paddingTop: "4px", paddingBottom: "4px", lineHeight: "1.2" } },
		rows: { style: { borderBottom: "1px solid #f1f1f1", fontSize: "14px" } },
		cells: { style: { paddingTop: "12px", paddingBottom: "12px" } },
		pagination: { style: { borderTop: "1px solid #e5e7eb", backgroundColor: "#fff", padding: "10px" } },
	};

	// TABLE COLUMNS
	const columns = [
		{ name: "S.No", selector: (r, i) => i + 1, width: "80px" },
		{ name: "Time", selector: (r) => r.time, sortable: true },
		{ name: "Source", selector: (r) => r.source },
		{ name: "Type", selector: (r) => r.type },
		{ name: "Message", selector: (r) => r.message, grow: 2 },
		{
			name: "Status",
			selector: (r) => r.status,
			cell: (r) => {
				let badgeClass = "badge-soft-info";
				if (r.status.toLowerCase() === "warning") badgeClass = "badge-soft-warning";
				else if (r.status.toLowerCase() === "error") badgeClass = "badge-soft-danger";
				else if (r.status.toLowerCase() === "success") badgeClass = "badge-soft-success";
				return <span className={`badge badge-sm ${badgeClass}`}>{r.status}</span>;
			},
			sortable: true,
		},
	];

	// Tab counts
	const getTabCount = (type) => {
		const dateFiltered = getFilteredByDate(rows);
		if (type === "all") return dateFiltered.length;
		return dateFiltered.filter(r => r.type.toLowerCase() === type).length;
	};

	const tabs = [
		{ key: "all", label: "All", icon: "isax-note" },
		{ key: "info", label: "Info", icon: "isax-info-circle" },
		{ key: "warning", label: "Warning", icon: "isax-warning-2" },
		{ key: "error", label: "Error", icon: "isax-close-circle" },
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
						<h5 className="mb-0"><i className="isax isax-notification5 me-2"></i>Admin Alerts</h5>
					</div>
					<div className="card-body">
						{/* Tabs Row */}
						<div className="d-flex align-items-center justify-content-between flex-wrap gap-3 mb-3">
							{/* Left - Tab Chips */}
							<div className="d-flex align-items-center flex-wrap gap-2">
								{tabs.map((tab) => {
									const count = getTabCount(tab.key);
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
												<span className={`badge ${isActive ? "bg-white text-primary" : "bg-secondary text-white"} rounded-pill ms-2`}>
													{count}
												</span>
											)}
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
						</div>

						{/* Data Table */}
						<div className="table-responsive table-scroll-body rounded">
							<DataTable
								columns={columns}
								data={filtered}
								pagination
								highlightOnHover
								striped
								noDataComponent="No alerts found"
								customStyles={customStyles}
							/>
						</div>
					</div>
				</div>
			</div>
		</div>
	);
};

export default AdminAlerts;
