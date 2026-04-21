// src/pages/reportsmodule/CustomReport.jsx
import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import DataTable from "react-data-table-component";
import Select from "react-select";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import { showSuccessToast, showErrorToast } from "../../utils/customToast";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import {
  BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer
} from 'recharts';

// Chart colors
const CHART_COLORS = ["#22C55E", "#F59E0B", "#EF4444", "#6366f1", "#0EA5E9", "#8B5CF6"];

const CustomReport = () => {
  const navigate = useNavigate();

  // ============ REPORT TYPE & FILTERS ============
  const [reportType, setReportType] = useState("attendance");
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [searchText, setSearchText] = useState("");
  const [loading, setLoading] = useState(false);

  // ============ DATA STATES ============
  const [employees, setEmployees] = useState([]);
  const [products, setProducts] = useState([]);
  const [reportData, setReportData] = useState([]);

  // Check if report type is product-related
  const isProductReport = ["product", "stock"].includes(reportType);

  // Report type options - grouped by category
  const reportTypes = [
    { value: "attendance", label: "Attendance Report", icon: "isax-calendar-tick", category: "Employee" },
    { value: "expense", label: "Expense Report", icon: "isax-money-4", category: "Employee" },
    { value: "leave", label: "Leave Report", icon: "isax-calendar-remove", category: "Employee" },
    { value: "shopvisit", label: "Shop Visit Report", icon: "isax-shop", category: "Activity" },
    { value: "order", label: "Order Report", icon: "isax-box", category: "Business" },
    { value: "delivery", label: "Delivery Report", icon: "isax-truck", category: "Business" },
    { value: "product", label: "Product Report", icon: "isax-box-1", category: "Inventory" },
    { value: "stock", label: "Stock Report", icon: "isax-archive", category: "Inventory" },
    { value: "lead", label: "Leads Report", icon: "isax-user-add", category: "CRM" },
    { value: "customer", label: "Customer Report", icon: "isax-people", category: "CRM" },
    { value: "target", label: "Target Report", icon: "isax-chart-2", category: "Performance" },
  ];

  // react-select options format
  const reportTypeOptions = reportTypes.map(type => ({
    value: type.value,
    label: type.label,
    icon: type.icon
  }));

  // Use emp.id which matches agent_id in expenses and other tables
  const employeeOptions = employees.map(emp => ({
    value: emp.id || emp.employee_id,
    label: `${emp.name || emp.employee_name} (${emp.id || emp.employee_id})`
  }));

  const productOptions = products.map(prod => ({
    value: prod.code || prod.product_code || prod.id,
    label: `${prod.name || prod.product_name} (${prod.code || prod.product_code || prod.id})`
  }));

  // Fetch all employees and products on mount
  useEffect(() => {
    const fetchEmployees = async () => {
      try {
        const response = await axios.get("http://localhost:7000/api/employees/details/allemployees", { withCredentials: true });
        if (Array.isArray(response.data)) {
          setEmployees(response.data);
        }
      } catch (error) {
        console.error("Error fetching employees:", error);
      }
    };

    const fetchProducts = async () => {
      try {
        const response = await axios.get("http://localhost:7000/api/products/get", { withCredentials: true });
        if (Array.isArray(response.data)) {
          setProducts(response.data);
        }
      } catch (error) {
        console.error("Error fetching products:", error);
      }
    };
    fetchEmployees();
    fetchProducts();
  }, []);

  // Fetch report data based on type and filters
  useEffect(() => {
    const fetchReportData = async () => {
      setLoading(true);
      try {
        let url = "";
        let data = [];

        switch (reportType) {
          case "attendance":
            url = "http://localhost:7000/api/attendance/get";
            break;
          case "expense":
            url = "http://localhost:7000/api/expenses/"; // Base route for getAllExpenses
            break;
          case "leave":
            url = "http://localhost:7000/api/leaves/get";
            break;
          case "shopvisit":
            url = "http://localhost:7000/api/shop_visits/get";
            break;
          case "order":
            url = "http://localhost:7000/api/orders/";
            break;
          case "delivery":
            url = "http://localhost:7000/api/orders/"; // Filter for delivered orders
            break;
          case "product":
            url = "http://localhost:7000/api/products/get";
            break;
          case "stock":
            url = "http://localhost:7000/api/stocks/all";
            break;
          case "lead":
            url = "http://localhost:7000/api/leads/get";
            break;
          case "customer":
            url = "http://localhost:7000/api/customers/get"; // Correct path
            break;
          case "target":
            url = "http://localhost:7000/api/targets/get";
            break;
          default:
            url = "http://localhost:7000/api/attendance/get";
        }


        const response = await axios.get(url, { withCredentials: true });
        data = Array.isArray(response.data) ? response.data : (response.data?.data ? response.data.data : []);

        // Helper function to get employee ID based on report type
        const getEmployeeId = (item, type) => {
          switch (type) {
            case "expense":
              return item.agent_id;
            case "order":
            case "delivery":
              return item.sales_agent_id || item.agent_id || item.employee_id;
            case "stock":
              return item.sales_agent_id || item.agent_id;
            case "target":
              return item.employee_id || item.agent_id;
            default:
              return item.employee_id;
          }
        };

        // Helper function to get date based on report type
        const getItemDate = (item, type) => {
          let dateValue;
          switch (type) {
            case "attendance":
              dateValue = item.date;
              break;
            case "expense":
              dateValue = item.expense_date;
              break;
            case "leave":
              dateValue = item.start_date || item.from_date || item.created_at;
              break;
            case "shopvisit":
              dateValue = item.check_in_time || item.date_time || item.created_at;
              break;
            case "order":
            case "delivery":
              dateValue = item.order_date || item.created_at;
              break;
            case "stock":
              dateValue = item.created_at || item.stock_date;
              break;
            case "lead":
            case "customer":
              dateValue = item.created_at;
              break;
            case "target":
              dateValue = item.created_at || item.target_date;
              break;
            default:
              dateValue = item.date || item.created_at;
          }
          // Normalize date format (handle ISO dates)
          if (dateValue && typeof dateValue === 'string') {
            return dateValue.split('T')[0];
          }
          return dateValue;
        };

        // Apply employee filter (for non-product reports)
        if (selectedEmployee && !["product", "stock"].includes(reportType)) {
          data = data.filter(item => {
            const empId = getEmployeeId(item, reportType);
            return String(empId) === String(selectedEmployee);
          });
        }

        // Apply product filter (for product-related reports)
        if (selectedProduct && ["product", "stock"].includes(reportType)) {
          data = data.filter(item => {
            const prodId = item.code || item.product_code || item.product_id || item.id;
            return String(prodId) === String(selectedProduct);
          });
        }

        // Apply date filter
        if (dateFrom) {
          data = data.filter(item => {
            const itemDate = getItemDate(item, reportType);
            return itemDate && itemDate >= dateFrom;
          });
        }
        if (dateTo) {
          data = data.filter(item => {
            const itemDate = getItemDate(item, reportType);
            return itemDate && itemDate <= dateTo;
          });
        }

        setReportData(data);
      } catch (error) {
        console.error("Error fetching report data:", error);
        setReportData([]);
      } finally {
        setLoading(false);
      }
    };

    fetchReportData();
  }, [reportType, selectedEmployee, selectedProduct, dateFrom, dateTo]);

  const stats = useMemo(() => {
    switch (reportType) {
      case "attendance":
        // Use actual status field from database, not derived from check_in_time
        const presentCount = reportData.filter(r => r.status === 'Present' || r.status === 'present').length;
        const absentCount = reportData.filter(r => r.status === 'Absent' || r.status === 'absent').length;
        const leaveCount = reportData.filter(r => r.status === 'Leave' || r.status === 'leave').length;
        const halfDayCount = reportData.filter(r => r.status === 'Half day' || r.status === 'half day').length;
        const lateCount = reportData.filter(r => {
          if (!r.check_in_time) return false;
          const checkIn = new Date(`2000-01-01 ${r.check_in_time}`);
          return checkIn.getHours() >= 10;
        }).length;
        return [
          { label: "Total Records", value: reportData.length, icon: "isax-document", gradient: "linear-gradient(135deg, #6366f1, #c5b3ef)" },
          { label: "Present", value: presentCount, icon: "isax-tick-circle", gradient: "linear-gradient(135deg, #22c55e, #beeed0)" },
          { label: "Absent", value: absentCount, icon: "isax-close-circle", gradient: "linear-gradient(135deg, #ef4444, #ecb8b8)" },
          { label: "On Leave", value: leaveCount, icon: "isax-calendar-remove", gradient: "linear-gradient(135deg, #f59e0b, #e8deb5)" },
        ];

      case "expense":
        const totalAmount = reportData.reduce((sum, r) => sum + (parseFloat(r.amount) || 0), 0);
        const approvedAmount = reportData.filter(r => r.status === "approved").reduce((sum, r) => sum + (parseFloat(r.amount) || 0), 0);
        const pendingAmount = reportData.filter(r => r.status === "pending").reduce((sum, r) => sum + (parseFloat(r.amount) || 0), 0);
        const rejectedAmount = reportData.filter(r => r.status === "rejected").reduce((sum, r) => sum + (parseFloat(r.amount) || 0), 0);
        return [
          { label: "Total Expenses", value: `₹${totalAmount.toLocaleString('en-IN')}`, icon: "isax-money-4", gradient: "linear-gradient(135deg, #6366f1, #c5b3ef)" },
          { label: "Approved", value: `₹${approvedAmount.toLocaleString('en-IN')}`, icon: "isax-tick-circle", gradient: "linear-gradient(135deg, #22c55e, #beeed0)" },
          { label: "Pending", value: `₹${pendingAmount.toLocaleString('en-IN')}`, icon: "isax-timer", gradient: "linear-gradient(135deg, #f59e0b, #e8deb5)" },
          { label: "Rejected", value: `₹${rejectedAmount.toLocaleString('en-IN')}`, icon: "isax-close-circle", gradient: "linear-gradient(135deg, #ef4444, #ecb8b8)" },
        ];

      case "leave":
        const approvedLeaves = reportData.filter(r => r.status === "approved").length;
        const pendingLeaves = reportData.filter(r => r.status === "pending").length;
        const rejectedLeaves = reportData.filter(r => r.status === "rejected").length;
        return [
          { label: "Total Requests", value: reportData.length, icon: "isax-calendar-remove", gradient: "linear-gradient(135deg, #6366f1, #c5b3ef)" },
          { label: "Approved", value: approvedLeaves, icon: "isax-tick-circle", gradient: "linear-gradient(135deg, #22c55e, #beeed0)" },
          { label: "Pending", value: pendingLeaves, icon: "isax-timer", gradient: "linear-gradient(135deg, #f59e0b, #e8deb5)" },
          { label: "Rejected", value: rejectedLeaves, icon: "isax-close-circle", gradient: "linear-gradient(135deg, #ef4444, #ecb8b8)" },
        ];

      case "shopvisit":
        const uniqueShops = [...new Set(reportData.map(r => r.shop_id))].length;
        const uniqueEmployees = [...new Set(reportData.map(r => r.employee_id))].length;
        return [
          { label: "Total Visits", value: reportData.length, icon: "isax-shop", gradient: "linear-gradient(135deg, #6366f1, #c5b3ef)" },
          { label: "Unique Shops", value: uniqueShops, icon: "isax-location", gradient: "linear-gradient(135deg, #22c55e, #beeed0)" },
          { label: "Active Employees", value: uniqueEmployees, icon: "isax-people", gradient: "linear-gradient(135deg, #f59e0b, #e8deb5)" },
          { label: "Avg Visits/Day", value: Math.round(reportData.length / 30) || 0, icon: "isax-chart-2", gradient: "linear-gradient(135deg, #0EA5E9, #bae6fd)" },
        ];

      case "order":
        const totalRevenue = reportData.reduce((sum, r) => sum + (parseFloat(r.total_amount) || 0), 0);
        const deliveredOrders = reportData.filter(r => r.delivery_status === "delivered" || r.delivery_status === "Delivered").length;
        const pendingOrders = reportData.filter(r => r.delivery_status === "pending" || r.delivery_status === "Pending").length;
        return [
          { label: "Total Orders", value: reportData.length, icon: "isax-box", gradient: "linear-gradient(135deg, #6366f1, #c5b3ef)" },
          { label: "Total Revenue", value: `₹${totalRevenue.toLocaleString('en-IN')}`, icon: "isax-money-4", gradient: "linear-gradient(135deg, #22c55e, #beeed0)" },
          { label: "Delivered", value: deliveredOrders, icon: "isax-tick-circle", gradient: "linear-gradient(135deg, #0EA5E9, #bae6fd)" },
          { label: "Pending", value: pendingOrders, icon: "isax-timer", gradient: "linear-gradient(135deg, #f59e0b, #e8deb5)" },
        ];

      case "delivery":
        const delRevenue = reportData.reduce((sum, r) => sum + (parseFloat(r.total_amount) || 0), 0);
        const delDelivered = reportData.filter(r => r.delivery_status === "delivered" || r.delivery_status === "Delivered").length;
        const delPending = reportData.filter(r => r.delivery_status === "pending" || r.delivery_status === "Pending").length;
        return [
          { label: "Total Deliveries", value: reportData.length, icon: "isax-truck", gradient: "linear-gradient(135deg, #6366f1, #c5b3ef)" },
          { label: "Revenue", value: `₹${delRevenue.toLocaleString('en-IN')}`, icon: "isax-money-4", gradient: "linear-gradient(135deg, #22c55e, #beeed0)" },
          { label: "Completed", value: delDelivered, icon: "isax-tick-circle", gradient: "linear-gradient(135deg, #0EA5E9, #bae6fd)" },
          { label: "Pending", value: delPending, icon: "isax-timer", gradient: "linear-gradient(135deg, #f59e0b, #e8deb5)" },
        ];

      case "product":
        const activeProducts = reportData.filter(r => r.status === "active" || r.is_active).length;
        const inactiveProducts = reportData.filter(r => r.status === "inactive" || !r.is_active).length;
        return [
          { label: "Total Products", value: reportData.length, icon: "isax-box-1", gradient: "linear-gradient(135deg, #6366f1, #c5b3ef)" },
          { label: "Active", value: activeProducts || reportData.length, icon: "isax-tick-circle", gradient: "linear-gradient(135deg, #22c55e, #beeed0)" },
          { label: "Inactive", value: inactiveProducts, icon: "isax-close-circle", gradient: "linear-gradient(135deg, #ef4444, #ecb8b8)" },
          { label: "Categories", value: [...new Set(reportData.map(r => r.category_id))].length, icon: "isax-category", gradient: "linear-gradient(135deg, #f59e0b, #e8deb5)" },
        ];

      case "stock":
        const totalStock = reportData.reduce((sum, r) => sum + (parseInt(r.quantity) || 0), 0);
        const pendingStock = reportData.filter(r => r.status === "pending").length;
        const approvedStock = reportData.filter(r => r.status === "approved").length;
        return [
          { label: "Total Transactions", value: reportData.length, icon: "isax-archive", gradient: "linear-gradient(135deg, #6366f1, #c5b3ef)" },
          { label: "Total Quantity", value: totalStock, icon: "isax-box", gradient: "linear-gradient(135deg, #22c55e, #beeed0)" },
          { label: "Approved", value: approvedStock, icon: "isax-tick-circle", gradient: "linear-gradient(135deg, #0EA5E9, #bae6fd)" },
          { label: "Pending", value: pendingStock, icon: "isax-timer", gradient: "linear-gradient(135deg, #f59e0b, #e8deb5)" },
        ];

      case "lead":
        const hotLeads = reportData.filter(r => r.lead_status === "hot" || r.status === "hot").length;
        const warmLeads = reportData.filter(r => r.lead_status === "warm" || r.status === "warm").length;
        const coldLeads = reportData.filter(r => r.lead_status === "cold" || r.status === "cold").length;
        return [
          { label: "Total Leads", value: reportData.length, icon: "isax-user-add", gradient: "linear-gradient(135deg, #6366f1, #c5b3ef)" },
          { label: "Hot Leads", value: hotLeads, icon: "isax-flash", gradient: "linear-gradient(135deg, #ef4444, #ecb8b8)" },
          { label: "Warm Leads", value: warmLeads, icon: "isax-timer", gradient: "linear-gradient(135deg, #f59e0b, #e8deb5)" },
          { label: "Cold Leads", value: coldLeads, icon: "isax-cloud", gradient: "linear-gradient(135deg, #0EA5E9, #bae6fd)" },
        ];

      case "customer":
        const activeCustomers = reportData.filter(r => r.status === "active").length;
        return [
          { label: "Total Customers", value: reportData.length, icon: "isax-people", gradient: "linear-gradient(135deg, #6366f1, #c5b3ef)" },
          { label: "Active", value: activeCustomers || reportData.length, icon: "isax-tick-circle", gradient: "linear-gradient(135deg, #22c55e, #beeed0)" },
          { label: "Unique Cities", value: [...new Set(reportData.map(r => r.city))].filter(Boolean).length, icon: "isax-location", gradient: "linear-gradient(135deg, #f59e0b, #e8deb5)" },
          { label: "With GST", value: reportData.filter(r => r.gst_number).length, icon: "isax-document", gradient: "linear-gradient(135deg, #0EA5E9, #bae6fd)" },
        ];

      case "target":
        const totalTarget = reportData.reduce((sum, r) => sum + (parseFloat(r.target) || 0), 0);
        const achieved = reportData.reduce((sum, r) => sum + (parseFloat(r.achieved) || 0), 0);
        const completion = totalTarget > 0 ? Math.round((achieved / totalTarget) * 100) : 0;
        return [
          { label: "Total Targets", value: reportData.length, icon: "isax-chart-2", gradient: "linear-gradient(135deg, #6366f1, #c5b3ef)" },
          { label: "Target Amount", value: `₹${totalTarget.toLocaleString('en-IN')}`, icon: "isax-flag", gradient: "linear-gradient(135deg, #f59e0b, #e8deb5)" },
          { label: "Achieved", value: `₹${achieved.toLocaleString('en-IN')}`, icon: "isax-tick-circle", gradient: "linear-gradient(135deg, #22c55e, #beeed0)" },
          { label: "Completion", value: `${completion}%`, icon: "isax-chart-1", gradient: "linear-gradient(135deg, #0EA5E9, #bae6fd)" },
        ];

      default:
        return [];
    }
  }, [reportData, reportType]);

  const chartData = useMemo(() => {
    switch (reportType) {
      case "attendance":
        const present = reportData.filter(r => r.check_in_time).length;
        const absent = reportData.filter(r => !r.check_in_time).length;
        return [
          { name: "Present", value: present },
          { name: "Absent", value: absent },
        ];

      case "expense":
      case "leave":
        return [
          { name: "Approved", value: reportData.filter(r => r.status === "approved").length },
          { name: "Pending", value: reportData.filter(r => r.status === "pending").length },
          { name: "Rejected", value: reportData.filter(r => r.status === "rejected").length },
        ];

      case "shopvisit":
        // Group by date
        const visitsByDate = {};
        reportData.forEach(r => {
          const date = r.date_time?.split('T')[0] || r.created_at?.split('T')[0] || "Unknown";
          visitsByDate[date] = (visitsByDate[date] || 0) + 1;
        });
        return Object.entries(visitsByDate).slice(-7).map(([date, count]) => ({ name: date.slice(5), value: count }));

      case "order":
        return [
          { name: "Delivered", value: reportData.filter(r => r.delivery_status === "delivered" || r.delivery_status === "Delivered").length },
          { name: "Pending", value: reportData.filter(r => r.delivery_status === "pending" || r.delivery_status === "Pending").length },
          { name: "Processing", value: reportData.filter(r => r.processing_status === "processing" || r.processing_status === "Processing").length },
        ];

      default:
        return [];
    }
  }, [reportData, reportType]);

  // ============ TABLE COLUMNS ============
  const columns = useMemo(() => {
    const baseStyles = {
      cell: (row) => <span className="fw-semibold">{row}</span>
    };

    switch (reportType) {
      case "attendance":
        return [
          {
            name: "Employee ID",
            selector: r => r.employee_id,
            sortable: true,
            width: "150px",
            cell: r => (
              <span className="badge bg-soft-primary text-primary" style={{ fontWeight: 600 }}>
                {r.employee_id}
              </span>
            )
          },
          {
            name: "Employee Name",
            selector: r => r.employee_name || r.name || "N/A",
            sortable: true,
            cell: r => (
              <div className="d-flex align-items-center gap-2">
                <img
                  src={`http://localhost:7000//uploads/profile/${r.selfie_pic || r.profile_pic}`}
                  className="rounded-circle"
                  style={{ width: "36px", height: "36px", objectFit: "cover" }}
                  alt="user"
                  onError={(e) => (e.currentTarget.src = "assets/img/profile.png")}
                />
                <span>{r.employee_name || r.name || "N/A"}</span>
              </div>
            )
          },
          { name: "Date", selector: r => r.date, sortable: true, },
          { name: "Check-In", selector: r => r.check_in_time || "-", sortable: true },
          { name: "Check-Out", selector: r => r.check_out_time || "-", sortable: true },
          {
            name: "Status", cell: r => {
              // Use actual status field from database
              const status = r.status || 'Present';
              const statusLower = status.toLowerCase();
              let badgeClass = 'bg-secondary-subtle text-secondary';
              if (statusLower === 'present') badgeClass = 'bg-success-subtle text-success';
              else if (statusLower === 'absent') badgeClass = 'bg-danger-subtle text-danger';
              else if (statusLower === 'leave') badgeClass = 'bg-warning-subtle text-warning';
              else if (statusLower === 'half day') badgeClass = 'bg-info-subtle text-info';
              else if (statusLower === 'weekly off') badgeClass = 'bg-secondary-subtle text-secondary';
              return (
                <span className={`badge ${badgeClass}`}>
                  {status}
                </span>
              );
            }, width: "150px"
          },
        ];

      case "expense":
        return [
          { name: "Expense Code", selector: r => r.expense_code, sortable: true, width: "140px", cell: r => <span className="fw-bold text-primary">{r.expense_code}</span> },
          { name: "Employee", selector: r => r.agent_name || "N/A", sortable: true },
          { name: "Category", selector: r => r.category, sortable: true, width: "120px" },
          { name: "Amount", selector: r => `₹${r.amount}`, sortable: true, width: "100px", cell: r => <span className="fw-bold text-success">₹{r.amount}</span> },
          { name: "Date", selector: r => r.expense_date?.split('T')[0], sortable: true, width: "110px" },
          {
            name: "Status", cell: r => (
              <span className={`badge ${r.status === 'approved' ? 'bg-success-subtle text-success' : r.status === 'rejected' ? 'bg-danger-subtle text-danger' : 'bg-warning-subtle text-warning'}`}>
                {r.status?.charAt(0).toUpperCase() + r.status?.slice(1)}
              </span>
            ), width: "100px"
          },
        ];

      case "leave":
        return [
          {
            name: "Employee ID",
            selector: r => r.employee_id,
            sortable: true,
            width: "140px",
            cell: r => (
              <span className="badge bg-soft-primary text-primary" style={{ fontWeight: 600 }}>
                {r.employee_id}
              </span>
            )
          },
          {
            name: "Employee Name",
            selector: r => r.employee_name || r.name || "N/A",
            sortable: true,
            width: "200px",
            cell: r => (
              <div className="d-flex align-items-center gap-2">
                <img
                  src={`http://localhost:7000//uploads/profile/${r.profile_pic}`}
                  className="rounded-circle"
                  style={{ width: "36px", height: "36px", objectFit: "cover" }}
                  alt="user"
                  onError={(e) => (e.currentTarget.src = "assets/img/profile.png")}
                />
                <span>{r.employee_name || r.name || "N/A"}</span>
              </div>
            )
          },
          {
            name: "Leave Type",
            selector: r => r.leave_type || r.type,
            sortable: true,
            width: "120px",
            cell: r => (
              <span className="badge bg-soft-info text-info">
                {r.leave_type || r.type}
              </span>
            )
          },
          { name: "From", selector: r => r.start_date?.split('T')[0], sortable: true, width: "110px" },
          { name: "To", selector: r => r.end_date?.split('T')[0], sortable: true, width: "110px" },
          { name: "Reason", selector: r => r.reason, sortable: true },
          {
            name: "Status", cell: r => (
              <span className={`badge ${r.status === 'approved' || r.status === 'Approved' ? 'bg-success-subtle text-success' : r.status === 'rejected' || r.status === 'Rejected' ? 'bg-danger-subtle text-danger' : 'bg-warning-subtle text-warning'}`}>
                {r.status?.charAt(0).toUpperCase() + r.status?.slice(1)}
              </span>
            ), width: "100px"
          },
        ];

      case "shopvisit":
        return [
          {
            name: "Employee ID",
            selector: r => r.employee_id,
            sortable: true,
            width: "140px",
            cell: r => (
              <span className="badge bg-soft-primary text-primary" style={{ fontWeight: 600 }}>
                {r.employee_id}
              </span>
            )
          },
          {
            name: "Shop Name",
            selector: r => r.shop_name || "N/A",
            sortable: true,
            cell: r => (
              <span className="fw-semibold">{r.shop_name || "N/A"}</span>
            )
          },
          { name: "Date/Time", selector: r => r.date_time?.replace('T', ' ').slice(0, 16) || r.created_at?.slice(0, 16), sortable: true, width: "160px" },
          {
            name: "Purpose",
            selector: r => r.purpose || "-",
            sortable: true,
            width: "120px",
            cell: r => (
              <span className="badge bg-soft-info text-info">
                {r.purpose || "-"}
              </span>
            )
          },
          { name: "Remarks", selector: r => r.remarks || "-", sortable: true },
        ];

      case "order":
        return [
          {
            name: "Order ID",
            selector: r => r.id,
            sortable: true,
            width: "120px",
            cell: r => (
              <span className="badge bg-soft-primary text-primary" style={{ fontWeight: 600 }}>
                #{r.id}
              </span>
            )
          },
          {
            name: "Customer",
            selector: r => r.customer_name || r.shop_name || "N/A",
            sortable: true,
            cell: r => (
              <span className="fw-semibold">{r.customer_name || r.shop_name || "N/A"}</span>
            )
          },
          {
            name: "Total",
            selector: r => `₹${r.total_amount || 0}`,
            sortable: true,
            width: "120px",
            cell: r => (
              <span className="badge bg-soft-success text-success" style={{ fontWeight: 600 }}>
                ₹{r.total_amount || 0}
              </span>
            )
          },
          { name: "Date", selector: r => r.order_date?.split('T')[0] || r.created_at?.split('T')[0], sortable: true },
          {
            name: "Processing",
            width: "130px",
            cell: r => (
              <span className={`badge ${r.processing_status === 'completed' ? 'bg-success-subtle text-success' : 'bg-warning-subtle text-warning'}`}>
                {r.processing_status || "Pending"}
              </span>
            )
          },
          {
            name: "Delivery",
            width: "130px",
            cell: r => (
              <span className={`badge ${r.delivery_status === 'delivered' || r.delivery_status === 'Delivered' ? 'bg-success-subtle text-success' : 'bg-info-subtle text-info'}`}>
                {r.delivery_status || "Pending"}
              </span>
            )
          },
        ];

      case "delivery":
        return [
          { name: "Order ID", selector: r => r.id, sortable: true, width: "100px", cell: r => <span className="fw-bold text-primary">#{r.id}</span> },
          { name: "Customer", selector: r => r.customer_name || r.shop_name || "N/A", sortable: true },
          { name: "Amount", selector: r => `₹${r.total_amount || 0}`, sortable: true, width: "100px", cell: r => <span className="fw-bold text-success">₹{r.total_amount || 0}</span> },
          { name: "Date", selector: r => r.order_date?.split('T')[0] || r.created_at?.split('T')[0], sortable: true, width: "110px" },
          { name: "Delivery Agent", selector: r => r.delivery_agent_name || "Unassigned", sortable: true },
          {
            name: "Status", cell: r => (
              <span className={`badge ${r.delivery_status === 'delivered' || r.delivery_status === 'Delivered' ? 'bg-success-subtle text-success' : 'bg-warning-subtle text-warning'}`}>
                {r.delivery_status || "Pending"}
              </span>
            ), width: "100px"
          },
        ];

      case "product":
        return [
          {
            name: "Code",
            selector: r => r.code || r.product_code,
            sortable: true,
            width: "140px",
            cell: r => (
              <span className="badge bg-soft-primary text-primary" style={{ fontWeight: 600 }}>
                {r.code || r.product_code}
              </span>
            )
          },
          {
            name: "Product Name",
            selector: r => r.name || r.product_name,
            sortable: true,
            cell: r => (
              <span className="fw-semibold">{r.name || r.product_name}</span>
            )
          },
          {
            name: "Category",
            selector: r => r.category_name || r.category || "N/A",
            sortable: true,
            width: "140px",
            cell: r => (
              <span className="badge bg-soft-info text-info">
                {r.category_name || r.category || "N/A"}
              </span>
            )
          },
          {
            name: "Price",
            selector: r => `₹${r.selling_price || r.original_price || r.price || 0}`,
            sortable: true,
            width: "120px",
            cell: r => (
              <span className="badge bg-soft-success text-success" style={{ fontWeight: 600 }}>
                ₹{r.selling_price || r.original_price || r.price || 0}
              </span>
            )
          },
          {
            name: "Stock",
            selector: r => r.stock_quantity || r.stock || r.quantity || 0,
            sortable: true,
            width: "100px",
            cell: r => (
              <span className="fw-semibold">{r.stock_quantity || r.stock || r.quantity || 0}</span>
            )
          },
          {
            name: "Status",
            width: "120px",
            cell: r => (
              <span className={`badge ${r.status === 'active' || r.is_active ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'}`}>
                {r.status === 'active' || r.is_active ? "Active" : "Inactive"}
              </span>
            )
          },
        ];

      case "stock":
        return [
          { name: "Transaction ID", selector: r => r.transaction_id || r.id, sortable: true, width: "130px", cell: r => <span className="fw-bold text-primary">{r.transaction_id || r.id}</span> },
          { name: "Product", selector: r => r.product_name || "N/A", sortable: true },
          { name: "Agent", selector: r => r.agent_name || r.sales_agent_name || "N/A", sortable: true },
          { name: "Quantity", selector: r => r.quantity, sortable: true, width: "100px" },
          { name: "Date", selector: r => r.created_at?.split('T')[0], sortable: true, width: "110px" },
          {
            name: "Status", cell: r => (
              <span className={`badge ${r.status === 'approved' ? 'bg-success-subtle text-success' : 'bg-warning-subtle text-warning'}`}>
                {r.status?.charAt(0).toUpperCase() + r.status?.slice(1) || "Pending"}
              </span>
            ), width: "100px"
          },
        ];

      case "lead":
        return [
          { name: "Lead ID", selector: r => r.id || r.lead_id, sortable: true, width: "100px", cell: r => <span className="fw-bold text-primary">#{r.id || r.lead_id}</span> },
          { name: "Name", selector: r => r.name || r.lead_name || r.business_name, sortable: true },
          { name: "Phone", selector: r => r.phone || r.mobile || "N/A", sortable: true, width: "120px" },
          { name: "City", selector: r => r.city || "N/A", sortable: true, width: "120px" },
          { name: "Source", selector: r => r.source || "N/A", sortable: true, width: "100px" },
          {
            name: "Status", cell: r => {
              const status = r.lead_status || r.status || "cold";
              return (
                <span className={`badge ${status === 'hot' ? 'bg-danger-subtle text-danger' : status === 'warm' ? 'bg-warning-subtle text-warning' : 'bg-info-subtle text-info'}`}>
                  {status.charAt(0).toUpperCase() + status.slice(1)}
                </span>
              );
            }, width: "90px"
          },
        ];

      case "customer":
        return [
          { name: "ID", selector: r => r.id || r.customer_id, sortable: true, width: "80px" },
          { name: "Name", selector: r => r.name || r.customer_name || r.business_name, sortable: true },
          { name: "Phone", selector: r => r.phone || r.mobile || "N/A", sortable: true, width: "120px" },
          { name: "City", selector: r => r.city || "N/A", sortable: true, width: "120px" },
          { name: "GST", selector: r => r.gst_number || "-", sortable: true, width: "140px" },
          {
            name: "Status", cell: r => (
              <span className={`badge ${r.status === 'active' ? 'bg-success-subtle text-success' : 'bg-secondary-subtle text-secondary'}`}>
                {r.status?.charAt(0).toUpperCase() + r.status?.slice(1) || "Active"}
              </span>
            ), width: "90px"
          },
        ];

      case "target":
        return [
          { name: "ID", selector: r => r.id, sortable: true, width: "80px" },
          { name: "Employee", selector: r => r.employee_name || r.agent_name || "N/A", sortable: true },
          { name: "Month", selector: r => r.month || r.target_month || "N/A", sortable: true, width: "100px" },
          { name: "Target", selector: r => `₹${r.target || 0}`, sortable: true, width: "120px", cell: r => <span className="fw-bold text-primary">₹{r.target || 0}</span> },
          { name: "Achieved", selector: r => `₹${r.achieved || 0}`, sortable: true, width: "120px", cell: r => <span className="fw-bold text-success">₹{r.achieved || 0}</span> },
          {
            name: "Progress", cell: r => {
              const percent = r.target > 0 ? Math.round((r.achieved / r.target) * 100) : 0;
              return (
                <div className="progress" style={{ width: "80px", height: "8px" }}>
                  <div className={`progress-bar ${percent >= 100 ? 'bg-success' : percent >= 50 ? 'bg-warning' : 'bg-danger'}`} style={{ width: `${Math.min(percent, 100)}%` }}></div>
                </div>
              );
            }, width: "100px"
          },
        ];

      default:
        return [];
    }
  }, [reportType]);

  // ============ FILTERED DATA ============
  const filteredData = useMemo(() => {
    if (!searchText) return reportData;
    return reportData.filter(item => {
      const searchStr = searchText.toLowerCase();
      return Object.values(item).some(val =>
        val && val.toString().toLowerCase().includes(searchStr)
      );
    });
  }, [reportData, searchText]);

  // ============ EXPORT FUNCTIONS ============
  const exportToPDF = () => {
    try {
      if (!filteredData || filteredData.length === 0) {
        showErrorToast("No data available to export!");
        return;
      }

      const doc = new jsPDF();
      const title =
        reportTypes.find(r => r.value === reportType)?.label || "Custom Report";

      doc.setFontSize(16);
      doc.text(title, 14, 15);
      doc.setFontSize(10);
      doc.text(
        `Generated on: ${new Date().toLocaleString("en-IN")}`,
        14,
        22
      );

      const tableColumns = columns.map(c => c.name);
      const tableData = filteredData.map(row =>
        columns.map(col => (col.selector ? col.selector(row) : ""))
      );

      autoTable(doc, {
        head: [tableColumns],
        body: tableData,
        startY: 30,
        styles: { fontSize: 8 },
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

  const exportToExcel = () => {
    try {
      if (!filteredData || filteredData.length === 0) {
        showErrorToast("No data available to export!");
        return;
      }

      const title =
        reportTypes.find(r => r.value === reportType)?.label || "Custom Report";

      const exportData = filteredData.map(row => {
        const obj = {};
        columns.forEach(col => {
          if (col.selector) obj[col.name] = col.selector(row);
        });
        return obj;
      });

      const worksheet = XLSX.utils.json_to_sheet(exportData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Report");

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

  // ============ TABLE STYLES - Matches CRM Design ============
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
    rows: { style: { borderBottom: "1px solid #f1f1f1", fontSize: "14px" } },
    cells: { style: { paddingTop: "12px", paddingBottom: "12px" } },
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
        <div className="d-flex flex-column flex-lg-row" style={{ gap: "24px" }}>

          {/* MAIN CONTENT */}
          <div className="flex-fill">

            {/* HEADER & FILTERS */}
            <div className="card mb-4" style={{ borderRadius: "8px", border: "1px solid #e5e7eb" }}>
              <div className="card-body p-4">
                <div className="d-flex align-items-center gap-2 mb-4">
                  <i className="isax isax-chart-21 text-primary" style={{ fontSize: "20px" }}></i>
                  <h5 className="fw-bold mb-0">Custom Report Builder</h5>
                </div>
                <div className="row g-3">
                  {/* Report Type */}
                  <div className="col-md-3">
                    <label className="form-label fw-semibold mb-2" style={{ color: "#374151", fontSize: "13px" }}>
                      Report Type
                    </label>
                    <Select
                      options={reportTypeOptions}
                      value={reportTypeOptions.find(opt => opt.value === reportType)}
                      onChange={(selected) => setReportType(selected?.value || "attendance")}
                      classNamePrefix="react-select"
                      placeholder="Select Report Type..."
                      isSearchable
                    />
                  </div>

                  {/* Employee/Product Filter - Conditional */}
                  <div className="col-md-3">
                    {isProductReport ? (
                      <>
                        <label className="form-label fw-semibold mb-2" style={{ color: "#374151", fontSize: "13px" }}>
                          Product
                        </label>
                        <Select
                          options={[{ value: null, label: "All Products" }, ...productOptions]}
                          value={selectedProduct ? productOptions.find(opt => opt.value === selectedProduct) : { value: null, label: "All Products" }}
                          onChange={(selected) => setSelectedProduct(selected?.value || null)}
                          classNamePrefix="react-select"
                          placeholder="Select Product..."
                          isClearable
                          isSearchable
                        />
                      </>
                    ) : (
                      <>
                        <label className="form-label fw-semibold mb-2" style={{ color: "#374151", fontSize: "13px" }}>
                          Employee
                        </label>
                        <Select
                          options={[{ value: null, label: "All Employees" }, ...employeeOptions]}
                          value={selectedEmployee ? employeeOptions.find(opt => opt.value === selectedEmployee) : { value: null, label: "All Employees" }}
                          onChange={(selected) => setSelectedEmployee(selected?.value || null)}
                          classNamePrefix="react-select"
                          placeholder="Select Employee..."
                          isClearable
                          isSearchable
                        />
                      </>
                    )}
                  </div>

                  {/* Date From */}
                  <div className="col-md-2">
                    <label className="form-label fw-semibold mb-2" style={{ color: "#374151", fontSize: "13px" }}>
                      From Date
                    </label>
                    <input
                      type="date"
                      className="form-control"
                      value={dateFrom}
                      onChange={(e) => setDateFrom(e.target.value)}
                    />
                  </div>

                  {/* Date To */}
                  <div className="col-md-2">
                    <label className="form-label fw-semibold mb-2" style={{ color: "#374151", fontSize: "13px" }}>
                      To Date
                    </label>
                    <input
                      type="date"
                      className="form-control"
                      value={dateTo}
                      onChange={(e) => setDateTo(e.target.value)}
                    />
                  </div>

                  {/* Generate Button */}
                  <div className="col-md-2">
                    <label className="form-label fw-semibold mb-2" style={{ color: "#374151", fontSize: "13px", visibility: "hidden" }}>
                      Action
                    </label>
                    <button
                      className="btn btn-primary w-100"
                      onClick={() => { }}
                      disabled={loading}
                    >
                      <i className="isax isax-refresh me-2"></i>
                      {loading ? "Loading..." : "Generate"}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* STATS CARDS */}
            <div className="row g-3 mb-4">
              {stats.map((item, index) => (
                <div key={index} className="col-sm-6 col-xl-3">
                  <div
                    className="card h-100"
                    style={{
                      borderRadius: "8px",
                      border: "1px solid #e5e7eb",
                      transition: "all 0.3s ease",
                    }}
                  >
                    <div className="card-body p-3 position-relative overflow-hidden">
                      {/* Gradient glow */}
                      <div
                        style={{
                          position: "absolute",
                          top: "-40px",
                          right: "-40px",
                          width: "120px",
                          height: "120px",
                          borderRadius: "50%",
                          background: item.gradient,
                          opacity: 0.15,
                        }}
                      />
                      <div className="d-flex align-items-start justify-content-between">
                        <div>
                          <p className="mb-1 text-muted small fw-semibold text-uppercase">{item.label}</p>
                          <h4 className="fw-bold mb-0">{item.value}</h4>
                        </div>
                        <div
                          style={{
                            width: "48px",
                            height: "48px",
                            borderRadius: "8px",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            background: item.gradient,
                            color: "#fff",
                            fontSize: "20px",
                          }}
                        >
                          <i className={`isax ${item.icon}`}></i>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* CHARTS ROW */}
            <div className="row g-4 mb-4">
              {/* Pie Chart */}
              <div className="col-md-5">
                <div className="card h-100" style={{ borderRadius: "16px", border: "1px solid #e5e7eb" }}>
                  <div className="card-header bg-white border-0 py-3 px-4">
                    <h6 className="mb-0 fw-bold">
                      <i className="isax isax-chart me-2 text-primary"></i>
                      Distribution
                    </h6>
                  </div>
                  <div className="card-body">
                    <ResponsiveContainer width="100%" height={220}>
                      <PieChart>
                        <Pie
                          data={chartData}
                          cx="50%"
                          cy="50%"
                          innerRadius={50}
                          outerRadius={80}
                          paddingAngle={3}
                          dataKey="value"
                          label={({ name, value }) => `${name}: ${value}`}
                        >
                          {chartData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                        <Legend verticalAlign="bottom" height={36} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Bar Chart */}
              <div className="col-md-7">
                <div className="card h-100" style={{ borderRadius: "16px", border: "1px solid #e5e7eb" }}>
                  <div className="card-header bg-white border-0 py-3 px-4">
                    <h6 className="mb-0 fw-bold">
                      <i className="isax isax-chart-2 me-2 text-primary"></i>
                      Overview
                    </h6>
                  </div>
                  <div className="card-body">
                    <ResponsiveContainer width="100%" height={220}>
                      <BarChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                        <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                        <YAxis tick={{ fontSize: 12 }} />
                        <Tooltip />
                        <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                          {chartData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </div>

            {/* DATA TABLE */}
            <div className="card" style={{ borderRadius: "16px", border: "1px solid #e5e7eb" }}>
              <div className="card-header bg-white border-0 py-3 px-4">
                <div className="d-flex justify-content-between align-items-center flex-wrap gap-3">
                  <h6 className="mb-0 fw-bold">
                    <i className={`isax ${reportTypes.find(r => r.value === reportType)?.icon} me-2`}></i>
                    {reportTypes.find(r => r.value === reportType)?.label}
                    <span className="badge bg-primary-subtle text-primary ms-2">{filteredData.length}</span>
                  </h6>
                </div>
              </div>

              {/* Search & Export Buttons */}
              <div className="px-4 pb-3">
                <div className="d-flex justify-content-between align-items-center gap-3 flex-wrap">
                  <div className="d-flex align-items-center gap-2 flex-wrap">
                    <div className="position-relative">
                      <input
                        type="text"
                        className="form-control ps-5"
                        placeholder="Search..."
                        value={searchText}
                        onChange={(e) => setSearchText(e.target.value)}
                      />
                      <i className="isax isax-search-normal position-absolute top-50 start-0 translate-middle-y ms-3 text-muted"></i>
                    </div>
                    <a
                      className="btn btn-outline-white fw-normal d-inline-flex align-items-center"
                      href="#"
                      data-bs-toggle="offcanvas"
                      data-bs-target="#filterOffcanvas"
                    >
                      <i className="isax isax-filter me-1"></i>
                      Filter
                    </a>
                  </div>
                  <div className="d-flex align-items-center gap-2">
                    <button onClick={exportToPDF} className="btn btn-outline-danger btn-sm d-flex align-items-center">
                      <i className="isax isax-document-text me-1"></i>Export PDF
                    </button>
                    <button onClick={exportToExcel} className="btn btn-outline-success btn-sm d-flex align-items-center">
                      <i className="isax isax-document-download me-1"></i>Export Excel
                    </button>
                  </div>
                </div>
              </div>

              <div className="px-4 pb-4">
                <DataTable
                  columns={columns}
                  data={filteredData}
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
                      <p className="mt-2 text-muted">Loading data...</p>
                    </div>
                  }
                  noDataComponent={
                    <div className="py-5 text-center">
                      <i className="isax isax-document-text text-muted" style={{ fontSize: "48px" }}></i>
                      <p className="mt-3 text-muted">No data found for selected filters</p>
                    </div>
                  }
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
          id="filterOffcanvas"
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
              const offcanvasEl = document.getElementById("filterOffcanvas");
              if (offcanvasEl) {
                const bsOffcanvas = window.bootstrap?.Offcanvas?.getInstance(offcanvasEl) || new window.bootstrap.Offcanvas(offcanvasEl);
                bsOffcanvas?.hide();
              }
            }}>
              {/* Filter by Employee/Product */}
              {!isProductReport ? (
                <div className="mb-3">
                  <label className="form-label">Select Employee</label>
                  <Select
                    options={[{ value: null, label: "All Employees" }, ...employeeOptions]}
                    value={selectedEmployee ? employeeOptions.find(opt => opt.value === selectedEmployee) : { value: null, label: "All Employees" }}
                    onChange={(selected) => setSelectedEmployee(selected?.value || null)}
                    placeholder="Select Employee..."
                    classNamePrefix="react-select"
                    isClearable
                    styles={{
                      control: (base) => ({
                        ...base,
                        borderColor: "#e5e7eb",
                        boxShadow: "none",
                        "&:hover": { borderColor: "var(--bs-primary)" },
                      }),
                      menu: (base) => ({
                        ...base,
                        zIndex: 9999,
                      }),
                    }}
                  />
                </div>
              ) : (
                <div className="mb-3">
                  <label className="form-label">Select Product</label>
                  <Select
                    options={[{ value: null, label: "All Products" }, ...productOptions]}
                    value={selectedProduct ? productOptions.find(opt => opt.value === selectedProduct) : { value: null, label: "All Products" }}
                    onChange={(selected) => setSelectedProduct(selected?.value || null)}
                    placeholder="Select Product..."
                    classNamePrefix="react-select"
                    isClearable
                    styles={{
                      control: (base) => ({
                        ...base,
                        borderColor: "#e5e7eb",
                        boxShadow: "none",
                        "&:hover": { borderColor: "var(--bs-primary)" },
                      }),
                      menu: (base) => ({
                        ...base,
                        zIndex: 9999,
                      }),
                    }}
                  />
                </div>
              )}

              {/* Filter by Date */}
              <div className="mb-4">
                <label className="form-label" style={{ fontWeight: 500 }}>Filter by Date</label>
                <div className="row g-2">
                  <div className="col-6">
                    <label className="form-label small text-muted mb-1">From Date</label>
                    <div className="position-relative">
                      <DatePicker
                        selected={dateFrom ? new Date(dateFrom) : null}
                        onChange={(date) => setDateFrom(date ? date.toISOString().split('T')[0] : "")}
                        selectsStart
                        startDate={dateFrom ? new Date(dateFrom) : null}
                        endDate={dateTo ? new Date(dateTo) : null}
                        placeholderText="Select"
                        className="form-control"
                        dateFormat="dd MMM yyyy"
                      />
                    </div>
                  </div>
                  <div className="col-6">
                    <label className="form-label small text-muted mb-1">To Date</label>
                    <div className="position-relative">
                      <DatePicker
                        selected={dateTo ? new Date(dateTo) : null}
                        onChange={(date) => setDateTo(date ? date.toISOString().split('T')[0] : "")}
                        selectsEnd
                        startDate={dateFrom ? new Date(dateFrom) : null}
                        endDate={dateTo ? new Date(dateTo) : null}
                        minDate={dateFrom ? new Date(dateFrom) : null}
                        placeholderText="Select"
                        className="form-control"
                        dateFormat="dd MMM yyyy"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* FOOTER BUTTONS */}
              <div className="offcanvas-footer">
                <div className="row g-2">
                  <div className="col-6">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedEmployee(null);
                        setSelectedProduct(null);
                        setDateFrom("");
                        setDateTo("");
                      }}
                      className="btn btn-outline-white w-100"
                    >
                      Reset
                    </button>
                  </div>
                  <div className="col-6">
                    <button
                      type="submit"
                      className="btn btn-primary w-100"
                    >
                      Submit
                    </button>
                  </div>
                </div>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div >
  );
};

export default CustomReport;