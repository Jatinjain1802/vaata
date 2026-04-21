import React, { useState, useEffect, useMemo } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import DataTable from "react-data-table-component";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import { showSuccessToast, showErrorToast } from "../../utils/customToast";
import {
  BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar
} from 'recharts';

// Pie chart colors
const PIE_COLORS = ["#22C55E", "#F59E0B", "#EF4444", "#4facfe", "#8B5CF6"];

const SERVER_URL = import.meta.env.VITE_SERVER_URL || "";

// Function to format date
const formatDate = (dateString) => {
  if (!dateString) return "N/A";
  try {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    }).format(date);
  } catch (e) {
    return dateString;
  }
};

const ExpenseReport = () => {
  const navigate = useNavigate();

  // ============ STATE MANAGEMENT ============
  const [activeTab, setActiveTab] = useState("expenses");
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modal State
  const [selectedExpense, setSelectedExpense] = useState(null);
  const [showModal, setShowModal] = useState(false);

  // Filters
  const [searchText, setSearchText] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [globalDateFrom, setGlobalDateFrom] = useState("");
  const [globalDateTo, setGlobalDateTo] = useState("");

  // Chart Filter States
  const [pieChartFilter, setPieChartFilter] = useState("Monthly");
  const [barChartFilter, setBarChartFilter] = useState("Monthly");
  const [pieDropdownOpen, setPieDropdownOpen] = useState(false);
  const [barDropdownOpen, setBarDropdownOpen] = useState(false);

  // ============ FETCH EXPENSE DATA ============
  useEffect(() => {
    const fetchExpenses = async () => {
      setLoading(true);
      try {
        const res = await axios.get("http://localhost:7000/api/expenses", { withCredentials: true });
        const rawData = res.data;

        const processedData = Array.isArray(rawData) ? rawData.map((item) => {
          const formattedDate = formatDate(item.expense_date);
          const statusLabel = item.status === "approved" ? "Approved"
            : item.status === "rejected" ? "Rejected" : "Pending";
          const amountValue = parseFloat(item.amount) || 0;

          let receiptUrls = [];
          try {
            if (item.receipt_image_urls) {
              const parsed = JSON.parse(item.receipt_image_urls);
              // Handle both array and single string cases
              receiptUrls = Array.isArray(parsed) ? parsed : [parsed];
            }
          } catch (e) {
            // If JSON parse fails, treat it as a plain string
            if (typeof item.receipt_image_urls === 'string' && item.receipt_image_urls.trim()) {
              receiptUrls = [item.receipt_image_urls];
            }
          }


          return {
            id: `#${item.expense_code}` || `#E${item.id}`,
            rawId: item.id,
            employee: item.agent_name || "N/A",
            date: formattedDate,
            category: item.category ? item.category.charAt(0).toUpperCase() + item.category.slice(1) : "Uncategorized",
            amount: amountValue,
            amountFormatted: `₹${amountValue.toLocaleString('en-IN')}`,
            status: statusLabel,
            description: item.description || "No description provided",
            submittedBy: item.agent_name || "N/A",
            approvedBy: item.approved_by || "-",
            receipt: receiptUrls.length > 0 ? "Available" : "Missing",
            receiptUrls: receiptUrls,
            rawData: item,
            created_at: item.created_at,
          };
        }) : [];

        setExpenses(processedData);
      } catch (error) {
        console.error("Error fetching expense data:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchExpenses();
  }, []);

  // ============ STATS CALCULATION ============
  const stats = useMemo(() => {
    const totals = {
      totalExpenses: 0,
      approvedAmount: 0,
      rejectedAmount: 0,
      pendingAmount: 0,
      pendingCount: 0,
      approvedCount: 0,
      rejectedCount: 0,
    };

    expenses.forEach((expense) => {
      totals.totalExpenses += expense.amount;
      if (expense.status === "Approved") {
        totals.approvedAmount += expense.amount;
        totals.approvedCount++;
      } else if (expense.status === "Rejected") {
        totals.rejectedAmount += expense.amount;
        totals.rejectedCount++;
      } else if (expense.status === "Pending") {
        totals.pendingAmount += expense.amount;
        totals.pendingCount++;
      }
    });

    return totals;
  }, [expenses]);

  // ============ FILTERED DATA ============
  const filteredExpenses = useMemo(() => {
    return expenses.filter((expense) => {
      // Search filter
      const searchMatch = searchText === "" ||
        expense.id.toLowerCase().includes(searchText.toLowerCase()) ||
        expense.employee.toLowerCase().includes(searchText.toLowerCase()) ||
        expense.category.toLowerCase().includes(searchText.toLowerCase());

      // Status filter
      const statusMatch = statusFilter === "All" || expense.status === statusFilter;

      // Category filter
      const categoryMatch = categoryFilter === "All" || expense.category === categoryFilter;

      // Date filter
      let dateMatch = true;
      if (globalDateFrom && expense.created_at) {
        dateMatch = dateMatch && new Date(expense.created_at) >= new Date(globalDateFrom);
      }
      if (globalDateTo && expense.created_at) {
        const toDateEnd = new Date(globalDateTo);
        toDateEnd.setHours(23, 59, 59, 999);
        dateMatch = dateMatch && new Date(expense.created_at) <= toDateEnd;
      }

      return searchMatch && statusMatch && categoryMatch && dateMatch;
    });
  }, [expenses, searchText, statusFilter, categoryFilter, globalDateFrom, globalDateTo]);

  // Approved Expenses
  const approvedExpenses = useMemo(() => {
    return expenses.filter(e => e.status === "Approved");
  }, [expenses]);

  // Rejected Expenses
  const rejectedExpenses = useMemo(() => {
    return expenses.filter(e => e.status === "Rejected");
  }, [expenses]);

  // Get unique categories
  const categories = useMemo(() => {
    const cats = [...new Set(expenses.map(e => e.category))];
    return cats.filter(c => c && c !== "Uncategorized");
  }, [expenses]);

  // ============ CHART DATA ============
  const pieData = useMemo(() => {
    return [
      { name: "Approved", value: stats.approvedCount, color: "#22C55E" },
      { name: "Pending", value: stats.pendingCount, color: "#F59E0B" },
      { name: "Rejected", value: stats.rejectedCount, color: "#EF4444" },
    ].filter(item => item.value > 0);
  }, [stats]);

  const barData = useMemo(() => {
    return [
      { label: "Approved", count: stats.approvedCount, amount: stats.approvedAmount },
      { label: "Pending", count: stats.pendingCount, amount: stats.pendingAmount },
      { label: "Rejected", count: stats.rejectedCount, amount: stats.rejectedAmount },
    ];
  }, [stats]);

  const radarData = useMemo(() => {
    const categoryTotals = {};
    expenses.forEach(e => {
      if (!categoryTotals[e.category]) {
        categoryTotals[e.category] = 0;
      }
      categoryTotals[e.category] += e.amount;
    });
    return Object.entries(categoryTotals)
      .map(([name, value]) => ({ name, value: Math.round(value) }))
      .slice(0, 6);
  }, [expenses]);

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

  // ============ TABLE COLUMNS ============
  const columns = [
    {
      name: "Report ID",
      selector: row => row.id,
      sortable: true,
      width: "130px",
      cell: row => (
        <span
          className="fw-bold text-primary cursor-pointer"
          style={{ cursor: "pointer" }}
          onClick={() => {
            setSelectedExpense(row);
            setShowModal(true);
          }}
        >
          {row.id}
        </span>
      ),
    },
    {
      name: "Employee",
      selector: row => row.employee,
      sortable: true,
      minWidth: "140px",
    },
    {
      name: "Date",
      selector: row => row.date,
      sortable: true,
      width: "120px",
    },
    {
      name: "Category",
      selector: row => row.category,
      sortable: true,
      width: "130px",
      cell: row => (
        <span className="badge bg-light text-dark">{row.category}</span>
      ),
    },
    {
      name: "Amount",
      selector: row => row.amount,
      sortable: true,
      width: "120px",
      right: true,
      cell: row => <span className="fw-bold text-dark">{row.amountFormatted}</span>,
    },
    {
      name: "Status",
      selector: row => row.status,
      sortable: true,
      center: true,
      width: "120px",
      cell: row => {
        const statusConfig = {
          Approved: { bg: "bg-success-subtle", text: "text-success" },
          Pending: { bg: "bg-warning-subtle", text: "text-warning" },
          Rejected: { bg: "bg-danger-subtle", text: "text-danger" },
        };
        const config = statusConfig[row.status] || { bg: "bg-secondary-subtle", text: "text-secondary" };
        return (
          <span className={`badge py-2 px-3 fw-semibold ${config.bg} ${config.text}`} style={{ minWidth: "80px" }}>
            {row.status}
          </span>
        );
      },
    },
    {
      name: "Receipt",
      center: true,
      width: "100px",
      cell: row => (
        <span className={`badge ${row.receipt === "Available" ? "bg-success-subtle text-success" : "bg-danger-subtle text-danger"}`}>
          {row.receipt}
        </span>
      ),
    },
    {
      name: "Action",
      center: true,
      width: "80px",
      cell: row => (
        <div className="d-flex action-item">
          <button
            className="dropdown-item d-flex align-items-center"
            onClick={() => {
              setSelectedExpense(row);
              setShowModal(true);
            }}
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
  const exportToPDF = (data, title) => {
    try {
      if (!data || data.length === 0) {
        showErrorToast("No data available to export!");
        return;
      }

      const doc = new jsPDF();
      doc.text(title, 14, 15);
      doc.setFontSize(10);
      doc.text(`Generated: ${new Date().toLocaleString("en-IN")}`, 14, 22);

      autoTable(doc, {
        startY: 30,
        head: [["Report ID", "Employee", "Date", "Category", "Amount", "Status"]],
        body: data.map((e) => [
          e.id,
          e.employee,
          e.date,
          e.category,
          e.amountFormatted,
          e.status,
        ]),
        styles: { fontSize: 9 },
        headStyles: { fillColor: [99, 102, 241] },
      });

      doc.save(
        `${title.toLowerCase().replace(/ /g, "_")}_${new Date()
          .toISOString()
          .split("T")[0]}.pdf`
      );

      // ✅ SUCCESS TOAST
      showSuccessToast("PDF exported successfully!");
    } catch (error) {
      console.error("PDF export error:", error);

      // ❌ ERROR TOAST
      showErrorToast("Failed to export PDF!");
    }
  };

  const exportToExcel = (data, title) => {
    try {
      if (!data || data.length === 0) {
        showErrorToast("No data available to export!");
        return;
      }

      const worksheet = XLSX.utils.json_to_sheet(
        data.map((e, idx) => ({
          "S.No": idx + 1,
          "Report ID": e.id,
          Employee: e.employee,
          Date: e.date,
          Category: e.category,
          Amount: e.amount,
          Status: e.status,
          Description: e.description,
        }))
      );

      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Expenses");

      XLSX.writeFile(
        workbook,
        `${title.toLowerCase().replace(/ /g, "_")}_${new Date()
          .toISOString()
          .split("T")[0]}.xlsx`
      );

      // ✅ SUCCESS TOAST
      showSuccessToast("Excel exported successfully!");
    } catch (error) {
      console.error("Excel export error:", error);

      // ❌ ERROR TOAST
      showErrorToast("Failed to export Excel!");
    }
  };


  // Get Receipt Image URL
  const getReceiptImageURL = (expense) => {
    if (!expense.receiptUrls || expense.receiptUrls.length === 0) {
      return "/fallback-image.jpg";
    }
    const imageUrl = expense.receiptUrls[0];
    // Clean any quotes from the filename
    const cleanFile = typeof imageUrl === 'string' ? imageUrl.replace(/^"|"$/g, "") : imageUrl;
    // Use full server URL since /uploads is not proxied by vite
    return `http://localhost:7000//uploads/expenses/${cleanFile}`;
  };

  // Close modal
  const closeModal = () => {
    setShowModal(false);
    setSelectedExpense(null);
  };

  // Lock body scroll when modal is open
  useEffect(() => {
    if (showModal) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [showModal]);

  // ============ STATUS FILTER OPTIONS ============
  const statusOptions = ["All", "Approved", "Pending", "Rejected"];

  return (
    <div className="page-wrapper">
      <div className="content content-two">
        <div className="card" style={{ border: "1px solid #e5e7eb" }}>
          <div className="card-body">

            {/* HEADER WITH GLOBAL DATE FILTER */}
            <div className="d-flex align-items-center justify-content-between flex-wrap gap-3 mb-4">
              <div>
                <h5 className="fw-bold mb-1"><i className="isax isax-receipt-2 me-2"></i>Expense Reports</h5>
                <p className="text-muted mb-0 small">Comprehensive view of Expenses, Approvals, and Spending Trends</p>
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
                  { id: "expenses", label: "All Expenses", icon: "isax-receipt-2" },
                  { id: "approved", label: "Approved", icon: "isax-tick-circle" },
                  { id: "rejected", label: "Rejected", icon: "isax-close-circle" },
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
                    {tab.id === "approved" && <span className="badge bg-success ms-1">{stats.approvedCount}</span>}
                    {tab.id === "rejected" && <span className="badge bg-danger ms-1">{stats.rejectedCount}</span>}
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

              {/* ALL EXPENSES TAB */}
              {activeTab === "expenses" && (
                <div className="fade show active">

                  {/* 3 METRIC CARDS - Total, Approved, Rejected */}
                  <div className="row g-3 mb-4">
                    {[
                      {
                        icon: "isax-receipt-2",
                        gradient: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                        lightBg: "rgba(102, 126, 234, 0.08)",
                        color: "#667eea",
                        label: "Total Expenses",
                        value: loading ? "..." : `₹${stats.totalExpenses.toLocaleString('en-IN')}`,
                        subLabel: `${expenses.length} claims`,
                      },
                      {
                        icon: "isax-tick-circle",
                        gradient: "linear-gradient(135deg, #11998e 0%, #38ef7d 100%)",
                        lightBg: "rgba(17, 153, 142, 0.08)",
                        color: "#11998e",
                        label: "Approved",
                        value: loading ? "..." : `₹${stats.approvedAmount.toLocaleString('en-IN')}`,
                        subLabel: `${stats.approvedCount} approved`,
                      },
                      {
                        icon: "isax-close-circle",
                        gradient: "linear-gradient(135deg, #eb3349 0%, #f45c43 100%)",
                        lightBg: "rgba(235, 51, 73, 0.08)",
                        color: "#eb3349",
                        label: "Rejected",
                        value: loading ? "..." : `₹${stats.rejectedAmount.toLocaleString('en-IN')}`,
                        subLabel: `${stats.rejectedCount} rejected`,
                      },
                    ].map((item, index) => (
                      <div key={index} className="col-md-6 col-lg-4">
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
                              <div className="flex-grow-1">
                                <p
                                  className="mb-1 text-uppercase fw-semibold"
                                  style={{ fontSize: "11px", letterSpacing: "0.5px", color: "#6b7280" }}
                                >
                                  {item.label}
                                </p>
                                <h3
                                  className="mb-1 fw-bold"
                                  style={{ fontSize: "26px", color: "#1a1a2e", lineHeight: 1.2 }}
                                >
                                  {item.value}
                                </h3>
                                <span
                                  className="d-inline-flex align-items-center gap-1"
                                  style={{ fontSize: "12px", color: "#9ca3af" }}
                                >
                                  {item.subLabel}
                                </span>
                              </div>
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
                                <i className={`isax ${item.icon}`} style={{ fontSize: "22px", color: "#fff" }} />
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* CHARTS ROW - SAME AS EmployeeReports.jsx */}
                  <div className="row g-3 mb-4">
                    {/* Pie Chart - Expense Status */}
                    <div className="col-md-4">
                      <div
                        className="card h-100"
                        style={{ borderRadius: "16px", border: "1px solid #e5e7eb", overflow: "hidden" }}
                      >
                        <div className="card-body p-4">
                          <div className="d-flex justify-content-between align-items-center mb-3">
                            <h6 className="card-title fw-bold mb-0">Expense by Status</h6>
                            <div className="dropdown">
                              <button
                                className="btn btn-sm btn-outline-secondary d-flex align-items-center gap-2"
                                type="button"
                                onClick={() => setPieDropdownOpen(!pieDropdownOpen)}
                                style={{
                                  fontSize: 13,
                                  padding: "6px 12px",
                                }}
                              >
                                <span>{pieChartFilter}</span>
                                <i className={`isax isax-arrow-${pieDropdownOpen ? 'up' : 'down'}-1`} style={{ fontSize: 12 }}></i>
                              </button>
                              {pieDropdownOpen && (
                                <ul className="dropdown-menu show" style={{ minWidth: 120, position: "absolute", right: 0, top: "100%", marginTop: 4 }}>
                                  {["Weekly", "Monthly", "Yearly"].map((option) => (
                                    <li key={option}>
                                      <button
                                        className="dropdown-item"
                                        style={{ fontSize: 13, fontWeight: pieChartFilter === option ? 600 : 400 }}
                                        onClick={() => { setPieChartFilter(option); setPieDropdownOpen(false); }}
                                      >
                                        {option}
                                      </button>
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          </div>
                          <div style={{ height: 240 }} tabIndex={-1}>
                            {pieData.length === 0 ? (
                              <div className="d-flex flex-column align-items-center justify-content-center h-100">
                                <i className="isax isax-chart-1 text-muted" style={{ fontSize: "48px", opacity: 0.3 }}></i>
                                <p className="text-muted mt-3 mb-0" style={{ fontSize: "14px" }}>No expense data available</p>
                                <small className="text-muted" style={{ fontSize: "12px" }}>Data will appear when expenses are recorded</small>
                              </div>
                            ) : (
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
                                        <text x={x} y={y} fontSize="12" fill={pieData[index]?.color || "#666"} textAnchor={x > cx ? "start" : "end"} dominantBaseline="central" style={{ filter: "drop-shadow(0 0 1px rgba(0,0,0,0.2))", fontWeight: 600 }}>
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
                                  <Legend verticalAlign="bottom" layout="horizontal" iconType="circle" iconSize={12} payload={pieData.map(item => ({ value: item.name, type: "circle", color: item.color }))} formatter={(value) => (<span style={{ fontSize: 12, color: "#374151", marginLeft: 4, fontWeight: 500 }}>{value}</span>)} />
                                </PieChart>
                              </ResponsiveContainer>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Bar Chart - Amount by Status */}
                    <div className="col-md-4">
                      <div className="card h-100" style={{ borderRadius: "16px", border: "1px solid #e5e7eb", overflow: "hidden" }}>
                        <div className="card-body p-4">
                          <style>{`.recharts-wrapper *:focus { outline: none !important; }`}</style>
                          <div className="d-flex justify-content-between align-items-center mb-3">
                            <h6 className="card-title fw-bold mb-0">Amount Overview</h6>
                            <div className="dropdown position-relative">
                              <button
                                className="btn btn-sm btn-outline-secondary d-flex align-items-center gap-2"
                                type="button"
                                onClick={() => setBarDropdownOpen(!barDropdownOpen)}
                                style={{
                                  fontSize: 13,
                                  padding: "6px 12px",
                                }}
                              >
                                <span>{barChartFilter}</span>
                                <i className={`isax isax-arrow-${barDropdownOpen ? 'up' : 'down'}-1`} style={{ fontSize: 12 }}></i>
                              </button>
                              {barDropdownOpen && (
                                <ul className="dropdown-menu show" style={{ minWidth: 120, position: "absolute", right: 0, top: "100%", marginTop: 4, zIndex: 1000 }}>
                                  {["Weekly", "Monthly", "Yearly"].map((option) => (
                                    <li key={option}>
                                      <button className="dropdown-item" style={{ fontSize: 13, fontWeight: barChartFilter === option ? 600 : 400 }} onClick={() => { setBarChartFilter(option); setBarDropdownOpen(false); }}>
                                        {option}
                                      </button>
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          </div>
                          <div style={{ height: 250, marginTop: "15px" }}>
                            {barData.every(item => item.amount === 0) ? (
                              <div className="d-flex flex-column align-items-center justify-content-center h-100">
                                <i className="isax isax-chart-21 text-muted" style={{ fontSize: "48px", opacity: 0.3 }}></i>
                                <p className="text-muted mt-3 mb-0" style={{ fontSize: "14px" }}>No amount data available</p>
                                <small className="text-muted" style={{ fontSize: "12px" }}>Chart will display when expenses have amounts</small>
                              </div>
                            ) : (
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
                                  <Tooltip cursor={{ fill: "transparent" }} formatter={(value) => [`₹${value.toLocaleString('en-IN')}`, "Amount"]} />
                                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#bcbec3ff" />
                                  <Bar dataKey="amount" fill="url(#barGradient)" radius={[4, 4, 0, 0]} barSize={40} activeBar={{ fill: "#b48cff" }} />
                                </BarChart>
                              </ResponsiveContainer>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Radar Chart - By Category */}
                    <div className="col-md-4">
                      <div className="card h-100" style={{ borderRadius: "16px", border: "1px solid #e5e7eb", overflow: "hidden" }}>
                        <div className="card-body p-4">
                          <h6 className="card-title fw-bold mb-3">Expense by Category</h6>
                          <div style={{ height: 250 }}>
                            {radarData.length === 0 ? (
                              <div className="d-flex flex-column align-items-center justify-content-center h-100">
                                <i className="isax isax-category text-muted" style={{ fontSize: "48px", opacity: 0.3 }}></i>
                                <p className="text-muted mt-3 mb-0" style={{ fontSize: "14px" }}>No category data available</p>
                                <small className="text-muted" style={{ fontSize: "12px" }}>Data will appear when expenses are categorized</small>
                              </div>
                            ) : (
                              <ResponsiveContainer width="100%" height="100%">
                                <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                                  <PolarGrid />
                                  <PolarAngleAxis dataKey="name" tick={{ fontSize: 11 }} />
                                  <PolarRadiusAxis angle={30} domain={[0, 'auto']} />
                                  <PolarRadiusAxis angle={30} domain={[0, 'auto']} />
                                  <Radar name="Amount" dataKey="value" stroke="#2E3B48" fill="#e06c0e" fillOpacity={0.5} />
                                  <Tooltip formatter={(value) => [`₹${value.toLocaleString('en-IN')}`, "Amount"]} />
                                </RadarChart>
                              </ResponsiveContainer>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* MAIN TABLE SECTION */}
                  <div className="card overflow-hidden" style={{ borderRadius: "16px", border: "1px solid #e5e7eb" }}>
                    <div className="card-header bg-white border-0 py-3 px-4">
                      <div className="d-flex justify-content-between align-items-center flex-wrap gap-3">
                        <h6 className="mb-0 fw-bold text-dark">
                          <i className="isax isax-receipt-2 me-2"></i>
                          All Expenses
                        </h6>
                        <div className="d-flex align-items-center gap-2">
                          <button onClick={() => exportToPDF(filteredExpenses, "Expense Report")} className="btn btn-outline-danger btn-sm d-flex align-items-center gap-2">
                            <i className="isax isax-document"></i>Export PDF
                          </button>
                          <button onClick={() => exportToExcel(filteredExpenses, "Expense Report")} className="btn btn-outline-success btn-sm d-flex align-items-center gap-2">
                            <i className="isax isax-document-download"></i>Export Excel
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
                              placeholder="Search by ID, Employee, Category..."
                              style={{ minWidth: "280px" }}
                              value={searchText}
                              onChange={(e) => setSearchText(e.target.value)}
                            />
                            <i className="isax isax-search-normal position-absolute top-50 start-0 translate-middle-y ms-3 text-muted"></i>
                          </div>
                          <select className="form-select" style={{ width: "160px" }} value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
                            <option value="All">All Categories</option>
                            {categories.map(cat => (
                              <option key={cat} value={cat}>{cat}</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="d-flex align-items-center gap-2 flex-wrap">
                        {statusOptions.map((status) => (
                          <button
                            key={status}
                            className={`btn btn-sm px-3 py-1 ${statusFilter === status ? "btn-dark" : "btn-light border"}`}
                            style={{ borderRadius: "6px", fontSize: "13px", fontWeight: 500 }}
                            onClick={() => setStatusFilter(status)}
                          >
                            {status}
                            {status !== "All" && (
                              <span className={`ms-1 ${statusFilter === status ? "text-white opacity-75" : "text-muted"}`} style={{ fontSize: "12px" }}>
                                ({expenses.filter(e => e.status === status).length})
                              </span>
                            )}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="px-4 pb-4">
                      <DataTable
                        columns={columns}
                        data={filteredExpenses}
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
                            <p className="mt-2 text-muted">Loading expenses...</p>
                          </div>
                        }
                        noDataComponent={
                          <div className="py-5 text-center">
                            <i className="isax isax-receipt-1 text-muted" style={{ fontSize: "48px" }}></i>
                            <p className="mt-3 text-muted">No expenses found</p>
                          </div>
                        }
                        customStyles={customStyles}
                      />
                    </div>
                  </div>

                </div>
              )}

              {/* APPROVED TAB */}
              {activeTab === "approved" && (
                <div className="fade show active">
                  <div className="card overflow-hidden" style={{ borderRadius: "16px", border: "1px solid #e5e7eb" }}>
                    <div className="card-header bg-white border-0 py-3 px-4">
                      <div className="d-flex justify-content-between align-items-center flex-wrap gap-3">
                        <h6 className="mb-0 fw-bold text-success">
                          <i className="isax isax-tick-circle me-2"></i>
                          Approved Expenses ({stats.approvedCount})
                        </h6>
                        <div className="d-flex align-items-center gap-2">
                          <span className="badge bg-success-subtle text-success px-3 py-2">
                            Total: ₹{stats.approvedAmount.toLocaleString('en-IN')}
                          </span>
                          <button onClick={() => exportToPDF(approvedExpenses, "Approved Expenses")} className="btn btn-outline-danger btn-sm d-flex align-items-center gap-2">
                            <i className="isax isax-document"></i>Export PDF
                          </button>
                          <button onClick={() => exportToExcel(approvedExpenses, "Approved Expenses")} className="btn btn-outline-success btn-sm d-flex align-items-center gap-2">
                            <i className="isax isax-document-download"></i>Export Excel
                          </button>
                        </div>
                      </div>
                    </div>
                    <div className="px-4 pb-4">
                      <DataTable columns={columns} data={approvedExpenses} pagination paginationPerPage={10} highlightOnHover pointerOnHover customStyles={customStyles} noDataComponent={<div className="py-5 text-center text-muted">No approved expenses</div>} />
                    </div>
                  </div>
                </div>
              )}

              {/* REJECTED TAB */}
              {activeTab === "rejected" && (
                <div className="fade show active">
                  <div className="card overflow-hidden" style={{ borderRadius: "16px", border: "1px solid #e5e7eb" }}>
                    <div className="card-header bg-white border-0 py-3 px-4">
                      <div className="d-flex justify-content-between align-items-center flex-wrap gap-3">
                        <h6 className="mb-0 fw-bold text-danger">
                          <i className="isax isax-close-circle me-2"></i>
                          Rejected Expenses ({stats.rejectedCount})
                        </h6>
                        <div className="d-flex align-items-center gap-2">
                          <span className="badge bg-danger-subtle text-danger px-3 py-2">
                            Total: ₹{stats.rejectedAmount.toLocaleString('en-IN')}
                          </span>
                          <button onClick={() => exportToPDF(rejectedExpenses, "Rejected Expenses")} className="btn btn-outline-danger btn-sm d-flex align-items-center gap-2">
                            <i className="isax isax-document"></i>Export PDF
                          </button>
                          <button onClick={() => exportToExcel(rejectedExpenses, "Rejected Expenses")} className="btn btn-outline-success btn-sm d-flex align-items-center gap-2">
                            <i className="isax isax-document-download"></i>Export Excel
                          </button>
                        </div>
                      </div>
                    </div>
                    <div className="px-4 pb-4">
                      <DataTable columns={columns} data={rejectedExpenses} pagination paginationPerPage={10} highlightOnHover pointerOnHover customStyles={customStyles} noDataComponent={<div className="py-5 text-center text-muted">No rejected expenses</div>} />
                    </div>
                  </div>
                </div>
              )}

            </div>

          </div>
        </div>
      </div>

      {/* EXPENSE DETAIL MODAL - XL TWO-COLUMN LAYOUT with CRM STYLE */}
      {showModal && selectedExpense && (
        <div
          className="modal fade show"
          style={{
            display: "block",
            background: "rgba(0,0,0,0.5)",
            zIndex: 9999,
          }}
          onClick={(e) => { if (e.target === e.currentTarget) closeModal(); }}
        >
          <div className="modal-dialog modal-dialog-centered modal-xl">
            <div
              className="modal-content border-0 shadow-lg"
              style={{
                borderRadius: "14px",
                overflow: "hidden",
              }}
            >
              {/* HEADER INSIDE BODY */}
              <div className="modal-body p-4" >

                {/* HEADER ROW */}
                <div className="d-flex justify-content-between align-items-center mb-3">

                  <div className="d-flex align-items-center gap-3">
                    {/* ICON */}
                    <div
                      className="rounded-circle d-flex align-items-center justify-content-center shadow-sm"
                      style={{
                        width: "44px",
                        height: "44px",
                        background: "#ecf0f1",
                        color: "#34495e",
                        fontSize: "20px",
                      }}
                    >
                      <i className="fa-solid fa-receipt"></i>
                    </div>

                    <div>
                      <h6 className="fw-semibold mb-0">{selectedExpense.id}</h6>
                      <small className="text-muted">Expense Claim Details</small>
                    </div>
                  </div>

                  {/* STATUS + CLOSE */}
                  <div className="d-flex align-items-center gap-3">
                    <span className={`badge px-3 py-2 ${selectedExpense.status === "Approved" ? "bg-success" :
                      selectedExpense.status === "Rejected" ? "bg-danger" : "bg-warning"
                      }`}>
                      {selectedExpense.status}
                    </span>
                    <button
                      className="btn p-0"
                      onClick={closeModal}
                      style={{ width: "36px", height: "36px" }}
                    >
                      <i className="fa-solid fa-xmark" style={{ fontSize: "25px" }}></i>
                    </button>
                  </div>

                </div>

                <hr style={{ marginTop: "6px", marginBottom: "14px" }} />

                {/* TWO COLUMN LAYOUT */}
                <div className="row g-0">

                  {/* LEFT COLUMN - DETAILS */}
                  <div className="col-lg-7 pe-lg-4">

                    {/* Basic Info Section */}
                    <h6 className="fw-bold text-dark mb-3">
                      <i className="isax isax-info-circle me-2 text-primary"></i>
                      Basic Information
                    </h6>
                    <div className="row g-3 mb-4">
                      <div className="col-md-6">
                        <div className="border rounded-3 p-3">
                          <small className="text-muted d-block mb-1">Employee Name</small>
                          <span className="fw-semibold fs-14">{selectedExpense.employee}</span>
                        </div>
                      </div>
                      <div className="col-md-6">
                        <div className="border rounded-3 p-3 bg-success-subtle">
                          <small className="text-muted d-block mb-1">Expense Amount</small>
                          <span className="fw-bold fs-14 text-success">{selectedExpense.amountFormatted}</span>
                        </div>
                      </div>
                      <div className="col-md-6">
                        <div className="border rounded-3 p-3">
                          <small className="text-muted d-block mb-1">Category</small>
                          <span className="badge bg-light text-dark fs-14">{selectedExpense.category}</span>
                        </div>
                      </div>
                      <div className="col-md-6">
                        <div className="border rounded-3 p-3">
                          <small className="text-muted d-block mb-1">Expense Date</small>
                          <span className="fw-semibold">{selectedExpense.date}</span>
                        </div>
                      </div>
                    </div>

                    {/* Approval Info Section */}
                    <h6 className="fw-bold text-dark mb-3">
                      <i className="isax isax-user-tick me-2 text-primary"></i>
                      Approval Details
                    </h6>
                    <div className="row g-3 mb-4">
                      <div className="col-md-6">
                        <div className="border rounded-3 p-3">
                          <small className="text-muted d-block mb-1">Submitted By</small>
                          <span className="fw-semibold">{selectedExpense.submittedBy}</span>
                        </div>
                      </div>
                      <div className="col-md-6">
                        <div className="border rounded-3 p-3">
                          <small className="text-muted d-block mb-1">Approved/Reviewed By</small>
                          <span className="fw-semibold">{selectedExpense.approvedBy || "Pending Review"}</span>
                        </div>
                      </div>
                    </div>

                    {/* Description Section */}
                    <h6 className="fw-bold text-dark mb-3">
                      <i className="isax isax-document-text me-2 text-primary"></i>
                      Description / Remarks
                    </h6>
                    <div className="border rounded-3 p-3 bg-light">
                      <p className="mb-0" style={{ lineHeight: 1.6 }}>{selectedExpense.description}</p>
                    </div>
                  </div>

                  {/* RIGHT COLUMN - RECEIPT */}
                  <div className="col-lg-5 ps-lg-4 border-start mt-4 mt-lg-0">
                    <h6 className="fw-bold text-dark mb-3">
                      <i className="isax isax-image me-2 text-primary"></i>
                      Receipt / Proof
                    </h6>
                    {selectedExpense.receipt === "Available" && selectedExpense.receiptUrls && selectedExpense.receiptUrls.length > 0 ? (
                      <div className="text-center">
                        <div className="border rounded-3 p-3 bg-white" style={{ minHeight: "300px", display: "flex", alignItems: "center", justifyContent: "center" }}>
                          <img
                            src={getReceiptImageURL(selectedExpense)}
                            alt={`Receipt for ${selectedExpense.id}`}
                            style={{ maxWidth: '100%', maxHeight: '350px', objectFit: 'contain', borderRadius: '8px' }}
                            onError={(e) => {
                              e.target.onerror = null;
                              e.target.src = "/fallback-image.jpg";
                            }}
                          />
                        </div>
                        <p className="text-muted small mt-2 mb-0">Click to view larger</p>
                      </div>
                    ) : (
                      <div className="border rounded-3 p-5 bg-light text-center" style={{ minHeight: "300px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
                        <i className="fa-solid fa-image text-muted" style={{ fontSize: "64px", opacity: 0.3 }}></i>
                        <p className="text-muted mt-3 mb-0">No receipt attached</p>
                      </div>
                    )}
                  </div>

                </div>

              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ExpenseReport;