// src/pages/reportsmodule/DeliveryReport.jsx
import React, { useState, useMemo, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import DataTable from "react-data-table-component";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import { showSuccessToast, showErrorToast } from "../../utils/customToast";

import {
  BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, Legend,
  ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, CartesianGrid,
} from "recharts";

// Pie chart colors
const PIE_COLORS = ["#22C55E", "#F59E0B", "#EF4444", "#4facfe", "#8B5CF6"];

const DeliveryReport = () => {
  const navigate = useNavigate();

  // ============ STATE MANAGEMENT ============
  const [activeTab, setActiveTab] = useState("deliveries");
  const [deliveries, setDeliveries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);

  // Filters
  const [searchText, setSearchText] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [globalDateFrom, setGlobalDateFrom] = useState("");
  const [globalDateTo, setGlobalDateTo] = useState("");
  const [driverFilter, setDriverFilter] = useState("");

  // Chart Filter States
  const [pieChartFilter, setPieChartFilter] = useState("Today");
  const [barChartFilter, setBarChartFilter] = useState("Today");
  const [pieDropdownOpen, setPieDropdownOpen] = useState(false);
  const [barDropdownOpen, setBarDropdownOpen] = useState(false);

  // Stats
  const [stats, setStats] = useState({
    totalDeliveries: 0,
    delivered: 0,
    pending: 0,
    failed: 0,
    inTransit: 0,
    totalRevenue: 0,
    avgDeliveryTime: "0h 0m",
    todayDeliveries: 0,
  });

  // Delivery Agents List
  const [deliveryAgents, setDeliveryAgents] = useState([]);
  const [deliveryPlans, setDeliveryPlans] = useState([]);

  // ============ FETCH DELIVERY DATA ============
  useEffect(() => {
    const fetchDeliveryData = async () => {
      try {
        setLoading(true);
        const response = await axios.get("http://localhost:7000/api/orders", { withCredentials: true });

        if (response.data?.success && response.data?.data) {
          const ordersData = response.data.data.map((order, index) => ({
            id: order.order_id || order.id || `#D${String(index + 1).padStart(5, '0')}`,
            orderId: order.id,
            customer: order.customer_name || order.wa_name || "Unknown Customer",
            phone: order.wa_phone || order.phone || "-",
            address: order.shipping_address || order.address || "-",
            driver: order.delivery_agent_name || order.assigned_driver || "Unassigned",
            driverId: order.delivery_agent_id,
            status: order.delivery_status || order.status || "Pending",
            processingStatus: order.processing_status || "Received",
            amount: order.total_amount || order.amount || 0,
            items: order.item_count || order.items?.length || 0,
            date: order.created_at ? new Date(order.created_at).toLocaleDateString('en-IN') : "-",
            time: order.created_at ? new Date(order.created_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : "-",
            deliveredAt: order.delivered_at || null,
            createdAt: order.created_at,
          }));
          setDeliveries(ordersData);

          // Calculate stats
          const today = new Date().toISOString().split('T')[0];
          const todayDeliveries = ordersData.filter(d => d.createdAt && d.createdAt.startsWith(today)).length;
          const delivered = ordersData.filter(d => d.status === "Delivered").length;
          const pending = ordersData.filter(d => d.status === "Pending" || d.status === "Ready to Ship").length;
          const failed = ordersData.filter(d => d.status === "Failed" || d.status === "Returned" || d.status === "Cancelled").length;
          const inTransit = ordersData.filter(d => d.status === "In Transit" || d.status === "Out for Delivery").length;
          const totalRevenue = ordersData.filter(d => d.status === "Delivered").reduce((sum, d) => sum + (parseFloat(d.amount) || 0), 0);

          setStats({
            totalDeliveries: ordersData.length,
            delivered,
            pending,
            failed,
            inTransit,
            totalRevenue,
            avgDeliveryTime: "2h 15m",
            todayDeliveries,
          });
        }
      } catch (error) {
        console.error("Error fetching delivery data:", error);
      } finally {
        setLoading(false);
        setStatsLoading(false);
      }
    };

    fetchDeliveryData();
  }, []);

  // Fetch Delivery Agents
  useEffect(() => {
    const fetchDeliveryAgents = async () => {
      try {
        const response = await axios.get("http://localhost:7000/api/deliveryplans/resources", { withCredentials: true });
        if (response.data?.agents) {
          setDeliveryAgents(response.data.agents);
        }
      } catch (error) {
        console.error("Error fetching delivery agents:", error);
      }
    };
    fetchDeliveryAgents();
  }, []);

  // Fetch Delivery Plans
  useEffect(() => {
    const fetchDeliveryPlans = async () => {
      try {
        const response = await axios.get("http://localhost:7000/api/deliveryplans/get", { withCredentials: true });
        if (Array.isArray(response.data)) {
          setDeliveryPlans(response.data);
        }
      } catch (error) {
        console.error("Error fetching delivery plans:", error);
      }
    };
    fetchDeliveryPlans();
  }, []);

  // ============ CHART DATA ============
  const pieData = useMemo(() => {
    return [
      { name: "Delivered", value: stats.delivered, color: "#22C55E" },
      { name: "Pending", value: stats.pending, color: "#F59E0B" },
      { name: "In Transit", value: stats.inTransit, color: "#4facfe" },
      { name: "Failed", value: stats.failed, color: "#EF4444" },
    ].filter(item => item.value > 0);
  }, [stats]);

  const barData = useMemo(() => {
    return [
      { label: "Delivered", count: stats.delivered },
      { label: "Pending", count: stats.pending },
      { label: "In Transit", count: stats.inTransit },
      { label: "Failed", count: stats.failed },
    ];
  }, [stats]);

  const radarData = useMemo(() => {
    // Group by driver
    const driverStats = {};
    deliveries.forEach(d => {
      if (d.driver && d.driver !== "Unassigned") {
        if (!driverStats[d.driver]) {
          driverStats[d.driver] = { name: d.driver, deliveries: 0 };
        }
        driverStats[d.driver].deliveries++;
      }
    });
    return Object.values(driverStats).slice(0, 6);
  }, [deliveries]);

  // Custom Label Line for Pie Chart
  const CustomLabelLine = ({ points, index }) => {
    const [start, end] = points;
    return (
      <line
        x1={start.x}
        y1={start.y}
        x2={end.x}
        y2={end.y}
        stroke={PIE_COLORS[index % PIE_COLORS.length]}
        strokeWidth={1.8}
      />
    );
  };

  // ============ FILTERED DATA ============
  const filteredDeliveries = useMemo(() => {
    return deliveries.filter((delivery) => {
      const searchMatch = searchText === "" ||
        (delivery.id && delivery.id.toLowerCase().includes(searchText.toLowerCase())) ||
        (delivery.customer && delivery.customer.toLowerCase().includes(searchText.toLowerCase())) ||
        (delivery.phone && delivery.phone.includes(searchText)) ||
        (delivery.driver && delivery.driver.toLowerCase().includes(searchText.toLowerCase()));

      const statusMatch = statusFilter === "All" || delivery.status === statusFilter;
      const driverMatch = !driverFilter || delivery.driverId === parseInt(driverFilter);

      let dateMatch = true;
      if (globalDateFrom && delivery.createdAt) {
        dateMatch = dateMatch && new Date(delivery.createdAt) >= new Date(globalDateFrom);
      }
      if (globalDateTo && delivery.createdAt) {
        const toDateEnd = new Date(globalDateTo);
        toDateEnd.setHours(23, 59, 59, 999);
        dateMatch = dateMatch && new Date(delivery.createdAt) <= toDateEnd;
      }

      return searchMatch && statusMatch && driverMatch && dateMatch;
    });
  }, [deliveries, searchText, statusFilter, driverFilter, globalDateFrom, globalDateTo]);

  // ============ TABLE COLUMNS ============
  const columns = [
    {
      name: "Order ID",
      selector: row => row.id,
      sortable: true,
      width: "120px",
      cell: row => <span className="fw-semibold text-primary">{row.id}</span>,
    },
    {
      name: "Customer",
      selector: row => row.customer,
      sortable: true,
      minWidth: "160px",
      cell: row => (
        <div>
          <p className="mb-0 fw-medium">{row.customer}</p>
          <small className="text-muted">{row.phone}</small>
        </div>
      ),
    },
    {
      name: "Driver",
      selector: row => row.driver,
      sortable: true,
      minWidth: "140px",
    },
    {
      name: "Amount",
      selector: row => row.amount,
      sortable: true,
      width: "120px",
      cell: row => <span className="fw-semibold">₹{parseFloat(row.amount || 0).toLocaleString('en-IN')}</span>,
    },
    {
      name: "Date",
      selector: row => row.date,
      sortable: true,
      width: "120px",
      cell: row => (
        <div>
          <p className="mb-0">{row.date}</p>
          <small className="text-muted">{row.time}</small>
        </div>
      ),
    },
    {
      name: "Status",
      selector: row => row.status,
      sortable: true,
      center: true,
      width: "140px",
      cell: row => {
        const statusConfig = {
          Delivered: { bg: "bg-success-subtle", text: "text-success" },
          Pending: { bg: "bg-warning-subtle", text: "text-warning" },
          "In Transit": { bg: "bg-info-subtle", text: "text-info" },
          "Out for Delivery": { bg: "bg-info-subtle", text: "text-info" },
          "Ready to Ship": { bg: "bg-primary-subtle", text: "text-primary" },
          Failed: { bg: "bg-danger-subtle", text: "text-danger" },
          Returned: { bg: "bg-danger-subtle", text: "text-danger" },
          Cancelled: { bg: "bg-secondary-subtle", text: "text-secondary" },
        };
        const config = statusConfig[row.status] || { bg: "bg-secondary-subtle", text: "text-secondary" };
        return (
          <span className={`badge py-2 px-3 fw-semibold ${config.bg} ${config.text}`} style={{ minWidth: "90px" }}>
            {row.status}
          </span>
        );
      },
    },
    {
      name: "Action",
      center: true,
      width: "80px",
      cell: row => (
        <div className="d-flex action-item">
          <button
            className="dropdown-item d-flex align-items-center"
            onClick={() => navigate(`/order-details/${row.orderId}`)}
            title="View Details"
          >
            <i className="isax isax-eye"></i>
          </button>
        </div>
      ),
    },
  ];

  // ============ TABLE STYLES (Matching EmployeeReports.jsx) ============
  const customStyles = {
    table: {
      style: {
        border: "1px solid #e5e7eb",
        borderRadius: "10px",
        backgroundColor: "#fff",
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

  // ============ EXPORT FUNCTIONS ============
  const exportToPDF = () => {
    try {
      const doc = new jsPDF();
      doc.text("Delivery Report", 14, 15);
      doc.setFontSize(10);
      doc.text(`Generated: ${new Date().toLocaleString("en-IN")}`, 14, 22);

      autoTable(doc, {
        startY: 30,
        head: [["Order ID", "Customer", "Driver", "Amount", "Date", "Status"]],
        body: filteredDeliveries.map((d) => [
          d.id,
          d.customer,
          d.driver,
          `₹${parseFloat(d.amount || 0).toLocaleString("en-IN")}`,
          d.date,
          d.status,
        ]),
        styles: { fontSize: 9 },
        headStyles: { fillColor: [99, 102, 241] },
      });

      doc.save(
        `delivery_report_${new Date().toISOString().split("T")[0]}.pdf`
      );

      // ✅ SUCCESS TOAST
      showSuccessToast("PDF exported successfully!");
    } catch (error) {
      console.error("PDF export error:", error);

      // ❌ ERROR TOAST
      showErrorToast("Failed to export PDF!");
    }
  };


  const exportToExcel = () => {
    try {
      const worksheet = XLSX.utils.json_to_sheet(
        filteredDeliveries.map((d, idx) => ({
          "S.No": idx + 1,
          "Order ID": d.id,
          Customer: d.customer,
          Phone: d.phone,
          Address: d.address,
          Driver: d.driver,
          Amount: d.amount,
          Date: d.date,
          Time: d.time,
          Status: d.status,
        }))
      );

      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Deliveries");

      XLSX.writeFile(
        workbook,
        `delivery_report_${new Date().toISOString().split("T")[0]}.xlsx`
      );

      // ✅ SUCCESS TOAST
      showSuccessToast("Excel exported successfully!");
    } catch (error) {
      console.error("Excel export error:", error);

      // ❌ ERROR TOAST
      showErrorToast("Failed to export Excel!");
    }
  };


  // ============ STATUS FILTER OPTIONS ============
  const statusOptions = ["All", "Delivered", "Pending", "In Transit", "Out for Delivery", "Failed", "Returned"];

  return (
    <div className="page-wrapper">
      <div className="content content-two">
        <div className="card" style={{ border: "1px solid #e5e7eb" }}>
          <div className="card-body">

            {/* HEADER WITH GLOBAL DATE FILTER */}
            <div className="d-flex align-items-center justify-content-between flex-wrap gap-3 mb-4">
              <div>
                <h5 className="fw-bold mb-1"><i className="isax isax-truck me-2"></i>Delivery Reports</h5>
                <p className="text-muted mb-0 small">Comprehensive view of Deliveries, Routes, and Operational Efficiency</p>
              </div>

              {/* Global Date Filter */}
              <div className="d-flex align-items-center gap-2 flex-wrap">
                <div className="d-flex align-items-center gap-2">
                  <label className="text-muted small mb-0">From:</label>
                  <input
                    type="date"
                    className="form-control form-control-sm"
                    style={{ width: "150px" }}
                    value={globalDateFrom}
                    onChange={(e) => setGlobalDateFrom(e.target.value)}
                  />
                </div>
                <div className="d-flex align-items-center gap-2">
                  <label className="text-muted small mb-0">To:</label>
                  <input
                    type="date"
                    className="form-control form-control-sm"
                    style={{ width: "150px" }}
                    value={globalDateTo}
                    onChange={(e) => setGlobalDateTo(e.target.value)}
                  />
                </div>
                <button
                  className="btn btn-outline-primary btn-sm"
                  onClick={() => {
                    const today = new Date();
                    const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
                    setGlobalDateFrom(firstDay.toISOString().split('T')[0]);
                    setGlobalDateTo(today.toISOString().split('T')[0]);
                  }}
                >
                  This Month
                </button>
                <button
                  className="btn btn-outline-secondary btn-sm"
                  onClick={() => {
                    setGlobalDateFrom("");
                    setGlobalDateTo("");
                  }}
                >
                  Clear
                </button>
              </div>
            </div>

            {/* PREMIUM ANIMATED UNDERLINE TABS - SAME AS EmployeeReports.jsx */}
            <div className="mb-3">
              <div className="nav nav-tabs border-0 gap-4 pb-3 position-relative" role="tablist">
                {[
                  { id: "deliveries", label: "Deliveries", icon: "isax-truck" },
                  { id: "performance", label: "Performance", icon: "isax-chart-21" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`d-flex align-items-center gap-2 pb-3 border-0 bg-transparent position-relative fw-semibold transition-all
                      ${activeTab === tab.id ? "text-primary" : "text-muted hover-text-primary"}`}
                    style={{ fontSize: "15.5px", outline: "none" }}
                  >
                    <i className={`isax ${tab.icon}`} style={{ fontSize: "15px" }}></i>
                    {tab.label}
                    {activeTab === tab.id && (
                      <span
                        className="position-absolute start-0 bottom-0 w-100 bg-primary rounded-pill"
                        style={{
                          height: "4px",
                          bottom: "-2px",
                          animation: "growLine 0.4s ease-out forwards",
                        }}
                      />
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Animation Keyframe */}
            <style jsx>{`
              @keyframes growLine {
                from { transform: scaleX(0); transform-origin: left; }
                to { transform: scaleX(1); transform-origin: left; }
              }
              button:hover { transform: translateY(-1px); }
            `}</style>

            {/* TAB CONTENT */}
            <div className="tab-content">

              {/* DELIVERIES TAB */}
              {activeTab === "deliveries" && (
                <div className="fade show active">

                  {/* 8 PREMIUM METRIC CARDS - SAME AS EmployeeReports.jsx */}
                  <div className="row g-3 mb-4">
                    {[
                      {
                        icon: "isax-box",
                        gradient: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                        lightBg: "rgba(102, 126, 234, 0.08)",
                        color: "#667eea",
                        label: "Total Orders",
                        value: statsLoading ? "..." : stats.totalDeliveries,
                        subLabel: "All orders",
                      },
                      {
                        icon: "isax-tick-circle",
                        gradient: "linear-gradient(135deg, #11998e 0%, #38ef7d 100%)",
                        lightBg: "rgba(17, 153, 142, 0.08)",
                        color: "#11998e",
                        label: "Delivered",
                        value: statsLoading ? "..." : stats.delivered,
                        subLabel: "Successfully delivered",
                      },
                      {
                        icon: "isax-timer",
                        gradient: "linear-gradient(135deg, #f093fb 0%, #f5576c 100%)",
                        lightBg: "rgba(240, 147, 251, 0.08)",
                        color: "#f093fb",
                        label: "Pending",
                        value: statsLoading ? "..." : stats.pending,
                        subLabel: "Awaiting dispatch",
                      },
                      {
                        icon: "isax-clock",
                        gradient: "linear-gradient(135deg, #eb3349 0%, #f45c43 100%)",
                        lightBg: "rgba(235, 51, 73, 0.08)",
                        color: "#eb3349",
                        label: "Failed/Returned",
                        value: statsLoading ? "..." : stats.failed,
                        subLabel: "Delivery failed",
                      },
                      {
                        icon: "isax-truck-fast",
                        gradient: "linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)",
                        lightBg: "rgba(79, 172, 254, 0.08)",
                        color: "#4facfe",
                        label: "In Transit",
                        value: statsLoading ? "..." : stats.inTransit,
                        subLabel: "Out for delivery",
                      },
                      {
                        icon: "isax-money-recive",
                        gradient: "linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)",
                        lightBg: "rgba(67, 233, 123, 0.08)",
                        color: "#43e97b",
                        label: "Total Revenue",
                        value: statsLoading ? "..." : `₹${stats.totalRevenue.toLocaleString('en-IN')}`,
                        subLabel: "From delivered orders",
                      },
                      {
                        icon: "isax-calendar-tick",
                        gradient: "linear-gradient(135deg, #fa709a 0%, #fee140 100%)",
                        lightBg: "rgba(250, 112, 154, 0.08)",
                        color: "#fa709a",
                        label: "Today's Orders",
                        value: statsLoading ? "..." : stats.todayDeliveries,
                        subLabel: "Orders today",
                      },
                      {
                        icon: "isax-profile-2user",
                        gradient: "linear-gradient(135deg, #a18cd1 0%, #fbc2eb 100%)",
                        lightBg: "rgba(161, 140, 209, 0.08)",
                        color: "#a18cd1",
                        label: "Active Drivers",
                        value: statsLoading ? "..." : deliveryAgents.length,
                        subLabel: "Delivery agents",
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
                                  {item.subLabel}
                                </span>
                              </div>

                              {/* Right side - Icon with gradient */}
                              <div
                                className="d-flex align-items-center justify-content-center flex-shrink-0"
                                style={{
                                  width: "48px",
                                  height: "48px",
                                  borderRadius: "14px",
                                  background: item.gradient,
                                  boxShadow: `0 8px 20px ${item.color}30`,
                                }}
                              >
                                <i
                                  className={`isax ${item.icon}`}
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
                    ))}
                  </div>

                  {/* CHARTS ROW - SAME AS EmployeeReports.jsx */}
                  <div className="row g-3 mb-4">
                    {/* Pie Chart - Delivery Status */}
                    <div className="col-md-4">
                      <div
                        className="card h-100"
                        style={{
                          borderRadius: "16px",
                          border: "1px solid #e5e7eb",
                          overflow: "hidden"
                        }}
                      >
                        <div className="card-body p-4">
                          <div className="d-flex justify-content-between align-items-center mb-3">
                            <h6 className="card-title fw-bold mb-0">Delivery by Status</h6>
                            <div className="dropdown">
                              <button
                                className="btn btn-sm d-flex align-items-center gap-2"
                                type="button"
                                onClick={() => setPieDropdownOpen(!pieDropdownOpen)}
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
                                <span>{pieChartFilter}</span>
                                <i className={`isax isax-arrow-${pieDropdownOpen ? 'up' : 'down'}-1`} style={{ fontSize: 12, color: "#9ca3af" }}></i>
                              </button>
                              {pieDropdownOpen && (
                                <ul
                                  className="dropdown-menu show shadow-lg border-0"
                                  style={{
                                    minWidth: 130,
                                    borderRadius: 10,
                                    padding: "8px 0",
                                    position: "absolute",
                                    right: 0,
                                    top: "100%",
                                    marginTop: 4,
                                  }}
                                >
                                  {["Today", "Weekly", "Monthly", "Yearly"].map((option) => (
                                    <li key={option}>
                                      <button
                                        className={`dropdown-item d-flex align-items-center gap-2 ${pieChartFilter === option ? 'active' : ''}`}
                                        style={{
                                          fontSize: 13,
                                          padding: "8px 16px",
                                          color: pieChartFilter === option ? "#667eea" : "#374151",
                                          fontWeight: pieChartFilter === option ? 600 : 400,
                                          background: pieChartFilter === option ? "#f0f1ff" : "transparent",
                                        }}
                                        onClick={() => {
                                          setPieChartFilter(option);
                                          setPieDropdownOpen(false);
                                        }}
                                      >
                                        {pieChartFilter === option && <i className="isax isax-tick-circle" style={{ fontSize: 14, color: "#667eea" }}></i>}
                                        {option}
                                      </button>
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          </div>
                          <div style={{ height: 240 }} tabIndex={-1}>
                            <ResponsiveContainer width="100%" height="100%">
                              <PieChart>
                                <Pie
                                  data={pieData}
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
                                        fill={pieData[index]?.color || "#666"}
                                        textAnchor={x > cx ? "start" : "end"}
                                        dominantBaseline="central"
                                        style={{ filter: "drop-shadow(0 0 1px rgba(0,0,0,0.2))", fontWeight: 600 }}
                                      >
                                        {(percent * 100).toFixed(0)}%
                                      </text>
                                    );
                                  }}
                                  labelLine={<CustomLabelLine />}
                                >
                                  {pieData.map((entry, index) => (
                                    <Cell key={index} fill={entry.color || PIE_COLORS[index % PIE_COLORS.length]} style={{ outline: "none" }} />
                                  ))}
                                </Pie>
                                <Tooltip contentStyle={{ borderRadius: "12px", padding: "8px 12px", border: "none", boxShadow: "0 2px 10px rgba(0,0,0,0.12)" }} />
                                <Legend
                                  verticalAlign="bottom"
                                  layout="horizontal"
                                  iconType="circle"
                                  iconSize={12}
                                  payload={pieData.map(item => ({ value: item.name, type: "circle", color: item.color }))}
                                  formatter={(value) => (
                                    <span style={{ fontSize: 12, color: "#374151", marginLeft: 4, fontWeight: 500 }}>{value}</span>
                                  )}
                                />
                              </PieChart>
                            </ResponsiveContainer>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Bar Chart - Delivery Status */}
                    <div className="col-md-4">
                      <div
                        className="card h-100"
                        style={{
                          borderRadius: "16px",
                          border: "1px solid #e5e7eb",
                          overflow: "hidden"
                        }}
                      >
                        <div className="card-body p-4">
                          <style>{`.recharts-wrapper *:focus { outline: none !important; }`}</style>
                          <div className="d-flex justify-content-between align-items-center mb-3">
                            <h6 className="card-title fw-bold mb-0">Delivery Overview</h6>
                            <div className="dropdown position-relative">
                              <button
                                className="btn btn-sm d-flex align-items-center gap-2"
                                type="button"
                                onClick={() => setBarDropdownOpen(!barDropdownOpen)}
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
                                <i className="isax isax-calendar-2" style={{ fontSize: 14, color: "#11998e" }}></i>
                                <span>{barChartFilter}</span>
                                <i className={`isax isax-arrow-${barDropdownOpen ? 'up' : 'down'}-1`} style={{ fontSize: 12, color: "#9ca3af" }}></i>
                              </button>
                              {barDropdownOpen && (
                                <ul
                                  className="dropdown-menu show shadow-lg border-0"
                                  style={{
                                    minWidth: 130,
                                    borderRadius: 10,
                                    padding: "8px 0",
                                    position: "absolute",
                                    right: 0,
                                    top: "100%",
                                    marginTop: 4,
                                    zIndex: 1000,
                                  }}
                                >
                                  {["Today", "Weekly", "Monthly", "Yearly"].map((option) => (
                                    <li key={option}>
                                      <button
                                        className="dropdown-item d-flex align-items-center gap-2"
                                        style={{
                                          fontSize: 13,
                                          padding: "8px 16px",
                                          color: barChartFilter === option ? "#11998e" : "#374151",
                                          fontWeight: barChartFilter === option ? 600 : 400,
                                          background: barChartFilter === option ? "#e6f7f5" : "transparent",
                                        }}
                                        onClick={() => {
                                          setBarChartFilter(option);
                                          setBarDropdownOpen(false);
                                        }}
                                      >
                                        {barChartFilter === option && <i className="isax isax-tick-circle" style={{ fontSize: 14, color: "#11998e" }}></i>}
                                        {option}
                                      </button>
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          </div>
                          <div style={{ height: 250, marginTop: "15px" }}>
                            <ResponsiveContainer width="100%" height="100%">
                              <BarChart data={barData}>
                                <defs>
                                  <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0%" stopColor="#2E3B48" stopOpacity={0.9} />
                                    <stop offset="100%" stopColor="#e06c0e" stopOpacity={0.9} />
                                  </linearGradient>
                                </defs>
                                <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                                <YAxis tick={{ fontSize: 12 }} />
                                <Tooltip cursor={{ fill: "transparent" }} />
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#bcbec3ff" />
                                <Bar dataKey="count" fill="url(#barGradient)" radius={[4, 4, 0, 0]} barSize={40} activeBar={{ fill: "#b48cff" }} />
                              </BarChart>
                            </ResponsiveContainer>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Radar Chart - Deliveries by Driver */}
                    <div className="col-md-4">
                      <div
                        className="card h-100"
                        style={{
                          borderRadius: "16px",
                          border: "1px solid #e5e7eb",
                          overflow: "hidden"
                        }}
                      >
                        <div className="card-body p-4">
                          <h6 className="card-title fw-bold mb-3">Deliveries by Driver</h6>
                          <div style={{ height: 250 }}>
                            <ResponsiveContainer width="100%" height="100%">
                              <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                                <PolarGrid />
                                <PolarAngleAxis dataKey="name" tick={{ fontSize: 11 }} />
                                <PolarRadiusAxis angle={30} domain={[0, 'auto']} />
                                <Radar name="Deliveries" dataKey="deliveries" stroke="#2E3B48" fill="#e06c0e" fillOpacity={0.5} />
                                <Tooltip />
                              </RadarChart>
                            </ResponsiveContainer>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* DELIVERY AGENTS PERFORMANCE */}
                  <div className="row g-4 mb-4">
                    <div className="col-12">
                      <div className="card h-100">
                        <div className="card-header bg-white d-flex align-items-center justify-content-between">
                          <h6 className="mb-0 fw-bold">
                            <i className="isax isax-truck me-2 text-primary"></i>
                            Delivery Agent Performance
                          </h6>
                          <span className="badge bg-primary-light text-primary">
                            {deliveryAgents.length} Agents
                          </span>
                        </div>
                        <div className="card-body p-0">
                          <DataTable
                            columns={[
                              {
                                name: "Agent",
                                selector: row => row.name,
                                sortable: true,
                                cell: row => (
                                  <div className="d-flex align-items-center gap-2">
                                    <div
                                      className="rounded-circle bg-primary-subtle d-flex align-items-center justify-content-center"
                                      style={{ width: "36px", height: "36px" }}
                                    >
                                      <i className="isax isax-user text-primary"></i>
                                    </div>
                                    <span className="fw-medium">{row.name}</span>
                                  </div>
                                ),
                              },
                              {
                                name: "Total Deliveries",
                                selector: row => deliveries.filter(d => d.driverId === row.id).length,
                                sortable: true,
                                center: true,
                                cell: row => (
                                  <span className="badge bg-primary">
                                    {deliveries.filter(d => d.driverId === row.id).length}
                                  </span>
                                ),
                              },
                              {
                                name: "Delivered",
                                selector: row => deliveries.filter(d => d.driverId === row.id && d.status === "Delivered").length,
                                sortable: true,
                                center: true,
                                cell: row => (
                                  <span className="badge bg-success">
                                    {deliveries.filter(d => d.driverId === row.id && d.status === "Delivered").length}
                                  </span>
                                ),
                              },
                              {
                                name: "Pending",
                                selector: row => deliveries.filter(d => d.driverId === row.id && (d.status === "Pending" || d.status === "In Transit")).length,
                                sortable: true,
                                center: true,
                                cell: row => (
                                  <span className="badge bg-warning">
                                    {deliveries.filter(d => d.driverId === row.id && (d.status === "Pending" || d.status === "In Transit")).length}
                                  </span>
                                ),
                              },
                              {
                                name: "Failed",
                                selector: row => deliveries.filter(d => d.driverId === row.id && d.status === "Failed").length,
                                sortable: true,
                                center: true,
                                cell: row => (
                                  <span className="badge bg-danger">
                                    {deliveries.filter(d => d.driverId === row.id && d.status === "Failed").length}
                                  </span>
                                ),
                              },
                            ]}
                            data={deliveryAgents}
                            pagination
                            paginationPerPage={5}
                            customStyles={customStyles}
                            noDataComponent={
                              <div className="py-4 text-center text-muted">
                                <i className="isax isax-user-remove" style={{ fontSize: 32 }}></i>
                                <p className="mt-2">No delivery agents found</p>
                              </div>
                            }
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* MAIN TABLE SECTION */}
                  <div className="card overflow-hidden" style={{ borderRadius: "16px", border: "1px solid #e5e7eb" }}>
                    <div className="card-header bg-white border-0 py-3 px-4">
                      <div className="d-flex justify-content-between align-items-center flex-wrap gap-3">
                        <h6 className="mb-0 fw-bold text-dark">
                          <i className="isax isax-box me-2"></i>
                          Recent Deliveries
                        </h6>
                        <div className="d-flex align-items-center gap-2">
                          <button onClick={exportToPDF} className="btn btn-outline-danger btn-sm d-flex align-items-center gap-2">
                            <i className="isax isax-document"></i>Export PDF
                          </button>
                          <button onClick={exportToExcel} className="btn btn-outline-success btn-sm d-flex align-items-center gap-2">
                            <i className="isax isax-document-text"></i>Export Excel
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* FILTERS ROW */}
                    <div className="px-4 pb-3">
                      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
                        <div className="d-flex align-items-center gap-2">
                          <div className="position-relative">
                            <input
                              type="text"
                              className="form-control ps-5"
                              placeholder="Search by ID, Customer, Phone..."
                              style={{ minWidth: "280px" }}
                              value={searchText}
                              onChange={(e) => setSearchText(e.target.value)}
                            />
                            <i className="isax isax-search-normal position-absolute top-50 start-0 translate-middle-y ms-3 text-muted"></i>
                          </div>
                          <select
                            className="form-select"
                            style={{ width: "180px" }}
                            value={driverFilter}
                            onChange={(e) => setDriverFilter(e.target.value)}
                          >
                            <option value="">All Drivers</option>
                            {deliveryAgents.map(agent => (
                              <option key={agent.id} value={agent.id}>{agent.name}</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="d-flex align-items-center gap-2 flex-wrap">
                        {statusOptions.map((status) => (
                          <button
                            key={status}
                            className={`btn btn-sm px-3 py-2 fw-medium ${statusFilter === status ? "btn-primary" : "btn-outline-secondary"}`}
                            style={{ borderRadius: "20px", fontSize: "13px", transition: "all 0.2s ease" }}
                            onClick={() => setStatusFilter(status)}
                          >
                            {status}
                            {status !== "All" && (
                              <span className="ms-1 badge bg-white text-dark" style={{ fontSize: "11px" }}>
                                {deliveries.filter(d => status === "All" ? true : d.status === status).length}
                              </span>
                            )}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="px-4 pb-4">
                      <DataTable
                        columns={columns}
                        data={filteredDeliveries}
                        pagination
                        paginationPerPage={10}
                        paginationRowsPerPageOptions={[10, 25, 50, 100]}
                        highlightOnHover
                        pointerOnHover
                        progressPending={loading}
                        progressComponent={
                          <div className="py-5 text-center">
                            <div className="spinner-border text-primary" role="status">
                              <span className="visually-hidden">Loading...</span>
                            </div>
                            <p className="mt-2 text-muted">Loading deliveries...</p>
                          </div>
                        }
                        noDataComponent={
                          <div className="py-5 text-center">
                            <i className="isax isax-box-1 text-muted" style={{ fontSize: "48px" }}></i>
                            <p className="mt-3 text-muted">No deliveries found</p>
                          </div>
                        }
                        customStyles={customStyles}
                      />
                    </div>
                  </div>

                </div>
              )}

              {/* PERFORMANCE TAB */}
              {activeTab === "performance" && (
                <div className="fade show active">
                  <div className="row g-4">
                    <div className="col-12">
                      <div className="card">
                        <div className="card-header bg-white">
                          <h6 className="mb-0 fw-bold">
                            <i className="isax isax-chart-21 me-2 text-success"></i>
                            Delivery Performance Analytics
                          </h6>
                        </div>
                        <div className="card-body">
                          <div className="row g-4">
                            <div className="col-md-6">
                              <div className="card border h-100">
                                <div className="card-body text-center py-5">
                                  <h2 className="fw-bold text-success mb-2">
                                    {stats.totalDeliveries > 0 ? ((stats.delivered / stats.totalDeliveries) * 100).toFixed(1) : 0}%
                                  </h2>
                                  <p className="text-muted mb-0">Delivery Success Rate</p>
                                </div>
                              </div>
                            </div>
                            <div className="col-md-6">
                              <div className="card border h-100">
                                <div className="card-body text-center py-5">
                                  <h2 className="fw-bold text-primary mb-2">{stats.avgDeliveryTime}</h2>
                                  <p className="text-muted mb-0">Average Delivery Time</p>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

            </div>

          </div>
        </div>
      </div>
    </div>
  );
};

export default DeliveryReport;
