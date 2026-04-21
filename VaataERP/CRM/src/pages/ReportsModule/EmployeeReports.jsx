import { useNavigate } from "react-router-dom";
import React, { useState, useMemo, useEffect } from "react";
import axios from "axios";
import DataTable from "react-data-table-component";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import Select from "react-select";
import { showSuccessToast, showErrorToast } from "../../utils/customToast";

import {
  BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, Legend,
  ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, CartesianGrid,
} from "recharts";



// Pie chart colors: Present=Green, On Leave=Orange, Absent=Red
const COLORS = ["#22C55E", "#F59E0B", "#EF4444", "#2E3B48", "#0EA5E9"];

const EmployeeReport = () => {
  const [activeTab, setActiveTab] = useState("employee");
  const navigate = useNavigate();
  // --- EMPLOYEE TAB STATE & DATA ---
  const [filters, setFilters] = useState({
    search: "",
    dateFrom: "",
    dateTo: "",
    status: "",
    region: "",
    dealer: "",
    category: "",
    purpose: "",
    mode: "",
    city: "",
    route: "",
  });

  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [selectedCheckIn, setSelectedCheckIn] = useState(null); // New state for Check-in View
  const [searchText, setSearchText] = useState("");
  const [activeIndex, setActiveIndex] = useState(null);

  // ============ CHART FILTER STATES ============
  const [pieChartFilter, setPieChartFilter] = useState("Today");
  const [barChartFilter, setBarChartFilter] = useState("Today");
  const [radarChartFilter, setRadarChartFilter] = useState("Monthly");
  const [pieDropdownOpen, setPieDropdownOpen] = useState(false);
  const [barDropdownOpen, setBarDropdownOpen] = useState(false);
  const [radarDropdownOpen, setRadarDropdownOpen] = useState(false);

  // ============ DYNAMIC REPORT STATS (COMPREHENSIVE) ============
  const [reportStats, setReportStats] = useState({
    // Employee Stats
    totalEmployees: 0,
    employeesByRole: [],

    // Attendance Stats
    presentToday: 0,
    onLeaveToday: 0,
    absentToday: 0,
    lateCheckins: 0,
    pendingLeaves: 0,
    monthlyAttendance: [],

    // Target & Performance
    monthlyTargets: { totalTarget: 0, employeeCount: 0 },
    targetsByEmployee: [],

    // Order Stats
    totalOrdersThisMonth: 0,
    monthlyRevenue: 0,
    ordersByStatus: [],

    // Expense Stats
    expensesByStatus: [],
    pendingExpenses: { count: 0, amount: 0 },

    // Shop Visit Stats
    shopVisitsToday: 0,
    shopVisitsThisMonth: 0,
    topVisitors: [],
    deliveryAgentVisits: [],
    salesAgentVisits: [],

    // Leads Stats
    leadsByStatus: [],
  });
  const [statsLoading, setStatsLoading] = useState(true);

  // ============ GLOBAL DATE FILTER FOR ALL TABS ============
  const [globalDateFrom, setGlobalDateFrom] = useState("");
  const [globalDateTo, setGlobalDateTo] = useState("");

  // ============ EMPLOYEES LIST (For Performance Tab) ============
  const [allEmployees, setAllEmployees] = useState([]);
  const [employeesLoading, setEmployeesLoading] = useState(true);

  // ============ ALL ATTENDANCE DATA (For historical queries) ============
  const [allAttendanceData, setAllAttendanceData] = useState([]);
  const [attendanceDataLoading, setAttendanceDataLoading] = useState(true);

  // ============ LEAVES DATA (For Attendance Report Tab) ============
  const [allLeavesData, setAllLeavesData] = useState([]);

  // Fetch all employees on mount
  useEffect(() => {
    const fetchAllEmployees = async () => {
      try {
        setEmployeesLoading(true);
        const response = await axios.get("http://localhost:7000/api/employees/details/allemployees", { withCredentials: true });
        if (Array.isArray(response.data)) {
          setAllEmployees(response.data);
        }
      } catch (error) {
        console.error("Error fetching employees:", error);
      } finally {
        setEmployeesLoading(false);
      }
    };
    fetchAllEmployees();
  }, []);

  // Fetch all attendance data on mount
  useEffect(() => {
    const fetchAllAttendance = async () => {
      try {
        setAttendanceDataLoading(true);
        const response = await axios.get("http://localhost:7000/api/attendance/get", { withCredentials: true });
        if (Array.isArray(response.data)) {
          setAllAttendanceData(response.data);
        }
      } catch (error) {
        console.error("Error fetching all attendance:", error);
      } finally {
        setAttendanceDataLoading(false);
      }
    };
    fetchAllAttendance();
  }, []);

  // Fetch all leaves data on mount
  useEffect(() => {
    const fetchAllLeaves = async () => {
      try {
        const response = await axios.get("http://localhost:7000/api/leaves/get", { withCredentials: true });
        if (Array.isArray(response.data)) {
          setAllLeavesData(response.data);
        }
      } catch (error) {
        console.error("Error fetching leaves:", error);
      }
    };
    fetchAllLeaves();
  }, []);

  // ============ HOLIDAYS DATA (Sundays + Custom Holidays) ============
  const [holidaysData, setHolidaysData] = useState([]);

  // Fetch holidays for current year
  useEffect(() => {
    const fetchHolidays = async () => {
      try {
        const now = new Date();
        // Get holidays for selected month from global filter or current month
        const year = globalDateFrom ? new Date(globalDateFrom).getFullYear() : now.getFullYear();
        const month = globalDateFrom ? new Date(globalDateFrom).getMonth() + 1 : now.getMonth() + 1;

        const response = await axios.get(`http://localhost:7000/api/holidays/get?year=${year}&month=${month}`, { withCredentials: true });
        if (Array.isArray(response.data)) {
          setHolidaysData(response.data);
        }
      } catch (error) {
        console.error("Error fetching holidays:", error);
      }
    };
    fetchHolidays();
  }, [globalDateFrom]);

  // Fetch report stats on mount
  useEffect(() => {
    const fetchReportStats = async () => {
      try {
        setStatsLoading(true);
        const response = await axios.get("http://localhost:7000/api/dashboard/employee-report-stats", {
          withCredentials: true,
        });
        if (response.data?.success && response.data?.data) {
          setReportStats(response.data.data);
        }
      } catch (error) {
        console.error("Error fetching report stats:", error);
      } finally {
        setStatsLoading(false);
      }
    };
    fetchReportStats();
  }, []);
  // ============ END DYNAMIC REPORT STATS ============

  // ============ EMPLOYEE PERFORMANCE MODAL ============
  const [selectedPerfEmployee, setSelectedPerfEmployee] = useState(null);
  const [showEmpModal, setShowEmpModal] = useState(false);
  const [empPerformanceData, setEmpPerformanceData] = useState(null);
  const [empPerformanceLoading, setEmpPerformanceLoading] = useState(false);
  const [empFilterSearch, setEmpFilterSearch] = useState("");

  // ============ AGENT PERFORMANCE STATE (NEW) ============
  const [agentPerformance, setAgentPerformance] = useState([]);
  const [agentPerformanceLoading, setAgentPerformanceLoading] = useState(true);
  const [agentRoleFilter, setAgentRoleFilter] = useState("");
  const [agentDateFrom, setAgentDateFrom] = useState(new Date().toISOString().split('T')[0]);
  const [agentDateTo, setAgentDateTo] = useState(new Date().toISOString().split('T')[0]);
  const [agentHolidays, setAgentHolidays] = useState([]);

  // ============ PRODUCT PERFORMANCE STATE (NEW) ============
  const [productPerformance, setProductPerformance] = useState([]);
  const [topProducts, setTopProducts] = useState([]);
  const [productPerformanceLoading, setProductPerformanceLoading] = useState(true);

  // ============ SALES AGENT PERFORMANCE STATE ============
  const [salesAgentPerformance, setSalesAgentPerformance] = useState([]);
  const [salesAgentLoading, setSalesAgentLoading] = useState(true);
  const [salesAgentDateFrom, setSalesAgentDateFrom] = useState("");
  const [salesAgentDateTo, setSalesAgentDateTo] = useState("");
  const [selectedSalesAgent, setSelectedSalesAgent] = useState(null);
  const [showSalesAgentModal, setShowSalesAgentModal] = useState(false);
  const [salesAgentPerformanceData, setSalesAgentPerformanceData] = useState(null);
  const [salesAgentPerformanceLoading, setSalesAgentPerformanceLoading] = useState(false);

  // ============ DELIVERY AGENT PERFORMANCE STATE ============
  const [deliveryAgentPerformance, setDeliveryAgentPerformance] = useState([]);
  const [deliveryAgentLoading, setDeliveryAgentLoading] = useState(true);
  const [selectedDeliveryAgent, setSelectedDeliveryAgent] = useState(null);
  const [deliveryAgentDateFrom, setDeliveryAgentDateFrom] = useState("");
  const [deliveryAgentDateTo, setDeliveryAgentDateTo] = useState("");

  // Fetch individual employee performance
  const fetchEmployeePerformance = async (employeeId, employeeName) => {
    try {
      setEmpPerformanceLoading(true);
      setSelectedPerfEmployee({ id: employeeId, name: employeeName });
      setShowEmpModal(true);

      // Use new comprehensive API
      const response = await axios.get(`http://localhost:7000/api/dashboard/employee-performance/${employeeId}`, {
        withCredentials: true
      });

      if (response.data?.success && response.data?.data) {
        setEmpPerformanceData(response.data.data);
      } else {
        setEmpPerformanceData(null);
      }
    } catch (error) {
      console.error("Error fetching employee performance:", error);
      setEmpPerformanceData(null);
    } finally {
      setEmpPerformanceLoading(false);
    }
  };

  const closeEmpModal = () => {
    setShowEmpModal(false);
    setSelectedPerfEmployee(null);
    setEmpPerformanceData(null);
  };

  // Lock body scroll when modal is open
  useEffect(() => {
    if (showEmpModal) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    // Cleanup on unmount
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [showEmpModal]);
  // ============ END EMPLOYEE PERFORMANCE MODAL ============

  // ============ FETCH AGENT PERFORMANCE (NEW) ============
  const fetchAgentPerformance = async () => {
    try {
      setAgentPerformanceLoading(true);
      const params = new URLSearchParams();
      if (agentDateFrom) params.append('dateFrom', agentDateFrom);
      if (agentDateTo) params.append('dateTo', agentDateTo);
      if (agentRoleFilter) params.append('role', agentRoleFilter);

      const response = await axios.get(`http://localhost:7000/api/dashboard/agent-performance?${params.toString()}`, {
        withCredentials: true
      });

      if (response.data?.success && response.data?.data) {
        setAgentPerformance(response.data.data.agents || []);
        setAgentHolidays(response.data.data.holidays || []);
      }
    } catch (error) {
      console.error("Error fetching agent performance:", error);
      setAgentPerformance([]);
    } finally {
      setAgentPerformanceLoading(false);
    }
  };

  // ============ FETCH PRODUCT PERFORMANCE (NEW) ============
  const fetchProductPerformance = async (employeeId = null) => {
    try {
      setProductPerformanceLoading(true);
      const params = new URLSearchParams();
      if (agentDateFrom) params.append('dateFrom', agentDateFrom);
      if (agentDateTo) params.append('dateTo', agentDateTo);
      if (employeeId) params.append('employeeId', employeeId);

      const response = await axios.get(`http://localhost:7000/api/dashboard/product-performance-by-employee?${params.toString()}`, {
        withCredentials: true
      });

      if (response.data?.success && response.data?.data) {
        setProductPerformance(response.data.data.productsByEmployee || []);
        setTopProducts(response.data.data.topProducts || []);
      }
    } catch (error) {
      console.error("Error fetching product performance:", error);
      setProductPerformance([]);
      setTopProducts([]);
    } finally {
      setProductPerformanceLoading(false);
    }
  };

  // ============ FETCH SALES AGENT PERFORMANCE ============
  const fetchSalesAgentPerformance = async () => {
    try {
      setSalesAgentLoading(true);

      // Fetch all sales agents
      const employeesRes = await axios.get("http://localhost:7000/api/employees/details/allemployees", { withCredentials: true });
      const salesAgents = (employeesRes.data || []).filter(emp => emp.role === "Sales Agent");

      // Fetch all customers
      const customersRes = await axios.get("http://localhost:7000/api/customers/get", { withCredentials: true });
      const customers = customersRes.data || [];

      // Fetch all leads
      const leadsRes = await axios.get("http://localhost:7000/api/leads/get", { withCredentials: true });
      const leads = (leadsRes.data || []).filter(lead => lead.is_delete !== 1);

      // Process data for each sales agent
      const performanceData = salesAgents.map(agent => {
        // Filter customers by created_by
        const agentCustomers = customers.filter(cust =>
          cust.created_by === agent.id || cust.created_by === agent.employee_id
        );

        // Filter leads by created_by or assigned_to
        const agentLeads = leads.filter(lead =>
          lead.created_by === agent.id ||
          lead.created_by === agent.employee_id ||
          lead.assigned_to === agent.id ||
          lead.assigned_to === agent.employee_id
        );

        // Apply date filter if set
        let filteredCustomers = agentCustomers;
        let filteredLeads = agentLeads;

        if (salesAgentDateFrom || salesAgentDateTo) {
          filteredCustomers = agentCustomers.filter(cust => {
            if (!cust.created_at) return false;
            const custDate = new Date(cust.created_at).toISOString().split('T')[0];
            if (salesAgentDateFrom && custDate < salesAgentDateFrom) return false;
            if (salesAgentDateTo && custDate > salesAgentDateTo) return false;
            return true;
          });

          filteredLeads = agentLeads.filter(lead => {
            if (!lead.created_at) return false;
            const leadDate = new Date(lead.created_at).toISOString().split('T')[0];
            if (salesAgentDateFrom && leadDate < salesAgentDateFrom) return false;
            if (salesAgentDateTo && leadDate > salesAgentDateTo) return false;
            return true;
          });
        }

        return {
          ...agent,
          customersCount: filteredCustomers.length,
          leadsCount: filteredLeads.length,
          customers: filteredCustomers,
          leads: filteredLeads,
        };
      });

      setSalesAgentPerformance(performanceData);
    } catch (error) {
      console.error("Error fetching sales agent performance:", error);
      setSalesAgentPerformance([]);
    } finally {
      setSalesAgentLoading(false);
    }
  };

  // ============ FETCH DELIVERY AGENT PERFORMANCE ============
  const fetchDeliveryAgentPerformance = async () => {
    try {
      setDeliveryAgentLoading(true);

      // Use existing agent performance API filtered for delivery agents
      const params = new URLSearchParams();
      if (deliveryAgentDateFrom) params.append('dateFrom', deliveryAgentDateFrom);
      if (deliveryAgentDateTo) params.append('dateTo', deliveryAgentDateTo);
      params.append('role', 'Delivery Agent');

      const response = await axios.get(`http://localhost:7000/api/dashboard/agent-performance?${params.toString()}`, {
        withCredentials: true
      });

      if (response.data?.success && response.data?.data) {
        setDeliveryAgentPerformance(response.data.data.agents || []);
      } else {
        setDeliveryAgentPerformance([]);
      }
    } catch (error) {
      console.error("Error fetching delivery agent performance:", error);
      setDeliveryAgentPerformance([]);
    } finally {
      setDeliveryAgentLoading(false);
    }
  };

  // Fetch agent performance on mount and when filters change
  useEffect(() => {
    fetchAgentPerformance();
    fetchProductPerformance();
  }, [agentDateFrom, agentDateTo, agentRoleFilter]);

  // Fetch sales agent performance when tab is active or filters change
  useEffect(() => {
    if (activeTab === "sales-agent-performance") {
      fetchSalesAgentPerformance();
    }
  }, [activeTab, salesAgentDateFrom, salesAgentDateTo]);

  // Cleanup modal backdrop when sales agent modal is closed
  useEffect(() => {
    if (!showSalesAgentModal) {
      setTimeout(() => {
        const backdrops = document.querySelectorAll('.modal-backdrop');
        backdrops.forEach(backdrop => backdrop.remove());
        document.body.classList.remove('modal-open');
        document.body.style.overflow = '';
        document.body.style.paddingRight = '';
      }, 100);
    }
  }, [showSalesAgentModal]);

  // Fetch delivery agent performance when tab is active or filters change
  useEffect(() => {
    if (activeTab === "delivery-agent-performance") {
      fetchDeliveryAgentPerformance();
    }
  }, [activeTab, deliveryAgentDateFrom, deliveryAgentDateTo]);

  // ============ DETAILED EMPLOYEE LOGS (NEW) ============
  const [attendanceLogs, setAttendanceLogs] = useState([]);
  const [logsLoading, setLogsLoading] = useState(true);
  const [selectedLogsDate, setSelectedLogsDate] = useState(new Date().toISOString().split('T')[0]); // Today

  // Fetch attendance logs based on selected date
  const fetchAttendanceLogs = async (date) => {
    try {
      setLogsLoading(true);
      // Use today endpoint if selected date is today, otherwise use get with filter
      const today = new Date().toISOString().split('T')[0];
      let response;

      if (date === today) {
        response = await axios.get("http://localhost:7000/api/attendance/today", { withCredentials: true });
      } else {
        response = await axios.get("http://localhost:7000/api/attendance/get", { withCredentials: true });
        // Filter by date client-side for non-today dates
        if (response.data && Array.isArray(response.data)) {
          response.data = response.data.filter(item => item.date === date);
        }
      }

      if (response.data && Array.isArray(response.data)) {
        setAttendanceLogs(response.data);
      } else {
        setAttendanceLogs([]);
      }
    } catch (error) {
      console.error("Error fetching attendance logs:", error);
      setAttendanceLogs([]);
    } finally {
      setLogsLoading(false);
    }
  };

  // Fetch logs on mount and when date changes
  useEffect(() => {
    fetchAttendanceLogs(selectedLogsDate);
  }, [selectedLogsDate]);

  // Search and filter for logs
  const [logsSearch, setLogsSearch] = useState("");
  const [logsStatusFilter, setLogsStatusFilter] = useState("");

  // Filtered logs data
  const filteredLogsData = useMemo(() => {
    return attendanceLogs.filter((log) => {
      // Search filter
      const searchMatch = logsSearch === "" ||
        (log.name || log.employee_name || "").toLowerCase().includes(logsSearch.toLowerCase()) ||
        (log.employee_id || "").toLowerCase().includes(logsSearch.toLowerCase());

      // Status filter
      const statusMatch = logsStatusFilter === "" || log.status === logsStatusFilter;

      return searchMatch && statusMatch;
    });
  }, [attendanceLogs, logsSearch, logsStatusFilter]);

  // Export logs to PDF
  const exportLogsToPDF = () => {
    try {
      const doc = new jsPDF();
      doc.text(`Employee Attendance Logs - ${selectedLogsDate}`, 14, 15);

      autoTable(doc, {
        startY: 25,
        head: [["S.No", "Employee", "Status", "Check-In", "Check-Out", "Work Type"]],
        body: filteredLogsData.map((log, idx) => [
          idx + 1,
          log.name || log.employee_name || "—",
          log.status || "—",
          log.check_in_time || "—",
          log.check_out_time || "—",
          log.work_type || "—",
        ]),
      });

      doc.save(`attendance_logs_${selectedLogsDate}.pdf`);
      showSuccessToast("PDF exported successfully!");
    } catch (error) {
      console.error("Error exporting PDF:", error);
      showErrorToast("Failed to export PDF!");
    }
  };


  // Export logs to Excel
  const exportLogsToExcel = () => {
    try {
      const worksheet = XLSX.utils.json_to_sheet(
        filteredLogsData.map((log, idx) => ({
          "S.No": idx + 1,
          "Employee ID": log.employee_id || "—",
          "Employee Name": log.name || log.employee_name || "—",
          Status: log.status || "—",
          "Check-In": log.check_in_time || "—",
          "Check-Out": log.check_out_time || "—",
          "Work Type": log.work_type || "—",
          Date: log.date || selectedLogsDate,
        }))
      );

      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Attendance Logs");

      XLSX.writeFile(workbook, `attendance_logs_${selectedLogsDate}.xlsx`);
      showSuccessToast("Excel exported successfully!");
    } catch (error) {
      console.error("Error exporting Excel:", error);
      showErrorToast("Failed to export Excel!");
    }
  };

  // ============ END DETAILED EMPLOYEE LOGS ============

  // ============ CUSTOM STYLES - MATCHING ATTENDANCES.JSX ============
  const customStyles = {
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

  // ============ EMPLOYEE PERFORMANCE DATA WITH DATE FILTERS ============
  const filteredEmployeesPerformance = useMemo(() => {
    let data = allEmployees.filter(emp => emp.status === 1 || emp.status === "Active" || emp.status === true);

    // Apply date filter if set (filter by employee creation date or relevant date)
    if (globalDateFrom && globalDateTo) {
      // For employees tab, we can filter based on their attendance/visits within date range
      // This is applied via separate attendance filtering
    }

    return data;
  }, [allEmployees, globalDateFrom, globalDateTo]);

  // ============ ATTENDANCE DATA WITH DATE FILTERS (For Check-in/out Tab) ============
  const filteredAttendanceByDate = useMemo(() => {
    let data = allAttendanceData;

    if (globalDateFrom) {
      data = data.filter(item => item.date >= globalDateFrom);
    }
    if (globalDateTo) {
      data = data.filter(item => item.date <= globalDateTo);
    }

    return data;
  }, [allAttendanceData, globalDateFrom, globalDateTo]);

  // ============ LEAVE DATA WITH DATE FILTERS (For Attendance Report Tab) ============
  const filteredLeavesByDate = useMemo(() => {
    let data = allLeavesData;

    if (globalDateFrom) {
      data = data.filter(item => {
        const startDate = item.start_date?.split('-').reverse().join('-'); // DD-MM-YYYY to YYYY-MM-DD
        return startDate >= globalDateFrom;
      });
    }
    if (globalDateTo) {
      data = data.filter(item => {
        const endDate = item.end_date?.split('-').reverse().join('-');
        return endDate <= globalDateTo;
      });
    }

    return data;
  }, [allLeavesData, globalDateFrom, globalDateTo]);

  // ============ COMPUTED STATS FOR ATTENDANCE REPORT TAB ============
  const attendanceReportStats = useMemo(() => {
    const data = filteredAttendanceByDate;
    const presentCount = data.filter(d => d.status === "Present").length;
    const absentCount = data.filter(d => d.status === "Absent").length;
    const leaveCount = data.filter(d => d.status === "Leave").length;
    const halfDayCount = data.filter(d => d.work_type === "Half Day" || d.status === "Half day").length;
    const lateCount = data.filter(d => d.check_in_time && d.check_in_time > "10:00:00").length;

    // Top leave takers
    const leaveByEmployee = {};
    filteredLeavesByDate.forEach(leave => {
      const empName = leave.name || leave.employee_name || "Unknown";
      if (!leaveByEmployee[empName]) {
        leaveByEmployee[empName] = { name: empName, count: 0, totalDays: 0, employee_id: leave.employee_id };
      }
      leaveByEmployee[empName].count += 1;
      leaveByEmployee[empName].totalDays += parseInt(leave.total_days) || 1;
    });
    const topLeaveTakers = Object.values(leaveByEmployee).sort((a, b) => b.totalDays - a.totalDays).slice(0, 10);

    // Attendance by employee
    const attendanceByEmployee = {};
    data.forEach(att => {
      const empId = att.employee_id;
      if (!attendanceByEmployee[empId]) {
        attendanceByEmployee[empId] = {
          employee_id: empId,
          name: att.name || att.employee_name,
          present: 0,
          absent: 0,
          leave: 0,
          late: 0,
          role: att.role
        };
      }
      if (att.status === "Present") attendanceByEmployee[empId].present++;
      if (att.status === "Absent") attendanceByEmployee[empId].absent++;
      if (att.status === "Leave") attendanceByEmployee[empId].leave++;
      if (att.check_in_time && att.check_in_time > "10:00:00") attendanceByEmployee[empId].late++;
    });
    const attendanceLeaderboard = Object.values(attendanceByEmployee).sort((a, b) => b.present - a.present).slice(0, 10);

    return {
      presentCount,
      absentCount,
      leaveCount,
      halfDayCount,
      lateCount,
      topLeaveTakers,
      attendanceLeaderboard,
      totalRecords: data.length
    };
  }, [filteredAttendanceByDate, filteredLeavesByDate]);

  // ============ HELPER: Get Holiday/Sunday Name for a Date ============
  const getHolidayInfo = (dateStr) => {
    if (!dateStr || !holidaysData.length) return null;

    // Normalize the date format to YYYY-MM-DD
    let normalizedDate = dateStr;
    if (dateStr.includes('-') && dateStr.split('-')[0].length <= 2) {
      // Format: DD-MM-YYYY -> YYYY-MM-DD
      const parts = dateStr.split('-');
      normalizedDate = `${parts[2]}-${parts[1]}-${parts[0]}`;
    }

    const holiday = holidaysData.find(h => h.date === normalizedDate);
    if (holiday) {
      return {
        isHoliday: true,
        isSunday: holiday.isSunday,
        reason: holiday.reason || (holiday.isSunday ? "Sunday" : "Holiday")
      };
    }

    // Also check if the date is a Sunday directly
    const date = new Date(normalizedDate);
    if (date.getDay() === 0) {
      return { isHoliday: true, isSunday: true, reason: "Sunday" };
    }

    return null;
  };



  const handleMouseMove = (state) => {
    if (state && state.activeTooltipIndex !== undefined) {
      setActiveIndex(state.activeTooltipIndex);
    }
  };

  const handleMouseLeave = () => {
    setActiveIndex(null);
  };

  const employees = [
    {
      employee_name: "Amit Sharma",
      status: "Active",
      dealer: "Jain Motors",
      region: "North",
      visit_logs: 12,
      category: "Senior Sales",
      purpose: "Client Meeting",
      mode: "Car",
      date_time: "2025-11-18 14:30",
      city: "Delhi",
      route: "Delhi-Gurgaon",
    },
    {
      employee_name: "Priya Singh",
      status: "Inactive",
      dealer: "Khandelwal Dealers",
      region: "South",
      visit_logs: 9,
      category: "Junior Sales",
      purpose: "Product Demo",
      mode: "Bike",
      date_time: "2025-11-17 10:00",
      city: "Hyderabad",
      route: "Secunderabad-Begumpet",
    },
    {
      employee_name: "Rahul Verma",
      status: "Active",
      dealer: "Auto World",
      region: "West",
      visit_logs: 15,
      category: "Manager",
      purpose: "Audit",
      mode: "Car",
      date_time: "2025-11-19 09:15",
      city: "Mumbai",
      route: "Bandra-Andheri",
    },
    {
      employee_name: "Sneha Gupta",
      status: "Active",
      dealer: "City Motors",
      region: "East",
      visit_logs: 8,
      category: "Sales Executive",
      purpose: "Follow up",
      mode: "Public Transport",
      date_time: "2025-11-20 11:45",
      city: "Kolkata",
      route: "Salt Lake-New Town",
    },
  ];

  const getOptions = (key) => [...new Set(employees.map((e) => e[key]))];
  const handleChange = (field, value) =>
    setFilters((prev) => ({ ...prev, [field]: value }));

  const filteredData = useMemo(() => {
    return employees.filter((e) => {
      if (filters.region && e.region !== filters.region) return false;
      if (filters.status && e.status !== filters.status) return false;
      if (filters.dealer && e.dealer !== filters.dealer) return false;
      if (filters.category && e.category !== filters.category) return false;
      if (filters.purpose && e.purpose !== filters.purpose) return false;
      if (filters.mode && e.mode !== filters.mode) return false;
      if (filters.city && e.city !== filters.city) return false;
      if (filters.route && e.route !== filters.route) return false;
      if (
        filters.search &&
        !Object.values(e)
          .join(" ")
          .toLowerCase()
          .includes(filters.search.toLowerCase())
      )
        return false;
      if (
        filters.dateFrom &&
        new Date(e.date_time) < new Date(filters.dateFrom)
      )
        return false;
      if (filters.dateTo && new Date(e.date_time) > new Date(filters.dateTo))
        return false;
      return true;
    });
  }, [employees, filters]);

  // Dynamic pieData from reportStats (Today's Attendance)
  // Check if today is a Sunday or Holiday
  const isTodayHoliday = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    return getHolidayInfo(today);
  }, [holidaysData]);

  // Updated COLORS for 4 categories: Present (green), On Leave (orange), Absent (red), Holiday (purple)
  const PIE_COLORS = ["#22C55E", "#F59E0B", "#EF4444", "#8B5CF6"];

  // Helper function to get date range based on filter
  const getFilterDateRange = (filter) => {
    const today = new Date();
    let startDate, endDate;

    switch (filter) {
      case "Today":
        startDate = new Date(today);
        endDate = new Date(today);
        break;
      case "Weekly":
        startDate = new Date(today);
        startDate.setDate(today.getDate() - 7);
        endDate = new Date(today);
        break;
      case "Monthly":
        startDate = new Date(today.getFullYear(), today.getMonth(), 1);
        endDate = new Date(today);
        break;
      case "Yearly":
        startDate = new Date(today.getFullYear(), 0, 1);
        endDate = new Date(today);
        break;
      default:
        startDate = new Date(today);
        endDate = new Date(today);
    }

    startDate.setHours(0, 0, 0, 0);
    endDate.setHours(23, 59, 59, 999);

    return { startDate, endDate };
  };

  // Filter attendance data based on pieChartFilter
  const pieData = useMemo(() => {
    const { startDate, endDate } = getFilterDateRange(pieChartFilter);

    // For "Today" filter, use reportStats (original behavior)
    if (pieChartFilter === "Today") {
      const presentCount = reportStats.presentToday || 0;
      const leaveCount = reportStats.onLeaveToday || 0;
      const absentCount = reportStats.absentToday || 0;

      // If today is a Sunday or Holiday, add Holiday category
      if (isTodayHoliday) {
        const holidayLabel = isTodayHoliday.isSunday ? "Weekly Off" : isTodayHoliday.reason || "Holiday";
        const totalEmployees = reportStats.totalEmployees || 0;
        const holidayCount = Math.max(0, totalEmployees - presentCount - leaveCount);

        return [
          { name: "Present", value: presentCount, color: "#22C55E" },
          { name: "On Leave", value: leaveCount, color: "#F59E0B" },
          { name: "Absent", value: 0, color: "#EF4444" },
          { name: holidayLabel, value: holidayCount, color: "#8B5CF6" },
        ].filter(item => item.value > 0 || item.name === holidayLabel);
      }

      return [
        { name: "Present", value: presentCount, color: "#22C55E" },
        { name: "On Leave", value: leaveCount, color: "#F59E0B" },
        { name: "Absent", value: absentCount, color: "#EF4444" },
      ];
    }

    // For Weekly/Monthly/Yearly, aggregate from allAttendanceData
    const filteredAttendance = allAttendanceData.filter(record => {
      const recordDate = new Date(record.date || record.check_in_time);
      return recordDate >= startDate && recordDate <= endDate;
    });

    // Count status from filtered data
    let presentCount = filteredAttendance.filter(r => r.check_in_time || r.status?.toLowerCase() === 'present').length;
    let leaveCount = filteredAttendance.filter(r => r.status?.toLowerCase().includes('leave')).length;
    let absentCount = filteredAttendance.filter(r => r.status?.toLowerCase() === 'absent').length;

    // If no data, fallback to today's stats
    if (filteredAttendance.length === 0) {
      return [
        { name: "Present", value: reportStats.presentToday || 0, color: "#22C55E" },
        { name: "On Leave", value: reportStats.onLeaveToday || 0, color: "#F59E0B" },
        { name: "Absent", value: reportStats.absentToday || 0, color: "#EF4444" },
      ];
    }

    return [
      { name: "Present", value: presentCount, color: "#22C55E" },
      { name: "On Leave", value: leaveCount, color: "#F59E0B" },
      { name: "Absent", value: absentCount, color: "#EF4444" },
    ].filter(item => item.value > 0);
  }, [reportStats, isTodayHoliday, pieChartFilter, allAttendanceData]);

  // Dynamic barData - Check-in/Check-out time distribution (with filter)
  const barData = useMemo(() => {
    const { startDate, endDate } = getFilterDateRange(barChartFilter);

    // Use allAttendanceData for filtering (more comprehensive data)
    const dataToFilter = allAttendanceData.length > 0 ? allAttendanceData : attendanceLogs;

    // Filter based on selected period
    const filteredLogs = dataToFilter.filter(log => {
      const logDate = new Date(log.date || log.check_in_time || log.created_at);
      return logDate >= startDate && logDate <= endDate;
    });

    const checkInCount = filteredLogs.filter(log => log.check_in_time).length;
    const checkOutCount = filteredLogs.filter(log => log.check_out_time).length;
    const totalRecords = filteredLogs.length;
    const noCheckIn = Math.max(0, totalRecords - checkInCount);
    const noCheckOut = Math.max(0, totalRecords - checkOutCount);

    return [
      { label: "Checked In", count: checkInCount },
      { label: "Checked Out", count: checkOutCount },
      { label: "No Check-In", count: noCheckIn },
      { label: "No Check-Out", count: noCheckOut },
    ];
  }, [attendanceLogs, barChartFilter, allAttendanceData]);
  const CustomLabelLine = ({ points, index }) => {
    const [start, end] = points;
    return (
      <line
        x1={start.x}
        y1={start.y}
        x2={end.x}
        y2={end.y}
        stroke={COLORS[index % COLORS.length]}
        strokeWidth={1.8}
      />
    );
  };


  // Radar data - Employees by Role (from API)
  const radarData = useMemo(() => {
    if (reportStats.employeesByRole && reportStats.employeesByRole.length > 0) {
      return reportStats.employeesByRole.map(item => ({
        role: item.role || "Unknown",
        count: item.count || 0,
      }));
    }
    return [];
  }, [reportStats.employeesByRole]);
  const renderActiveShape = (props) => {
    const {
      cx, cy,
      innerRadius, outerRadius,
      startAngle, endAngle,
      fill, payload
    } = props;

    return (
      <g>
        <text
          x={cx}
          y={cy - 6}
          textAnchor="middle"
          fontSize={14}
          fontWeight={700}
          fill="#111"
        >
          {payload.name}
        </text>

        <text
          x={cx}
          y={cy + 14}
          textAnchor="middle"
          fontSize={12}
          fontWeight={500}
          fill="#6b7280"
        >
          {payload.value}
        </text>

        <Sector
          cx={cx}
          cy={cy}
          innerRadius={innerRadius}
          outerRadius={outerRadius + 10} // ← slice expand
          startAngle={startAngle}
          endAngle={endAngle}
          fill={fill}
        />
      </g>
    );
  };
  const data = [
    { name: "On-site Visit", value: 45, color: "#2b78ff" },
    { name: "Remote Support", value: 25, color: "#21b66f" },
    { name: "Delivery", value: 20, color: "#e3b341" },
    { name: "Follow-up", value: 10, color: "#af52de" }
  ];





  const checkInLogs = [
    { employee: "Amit Sharma", check_in: "09:00 AM", check_out: "06:15 PM", status: "On Time", time_spent: "9h 15m", orders: 8, payments: "₹85,000", revisit: "2025-11-30" },
    { employee: "Priya Singh", check_in: "09:45 AM", check_out: "05:30 PM", status: "Late", time_spent: "7h 45m", orders: 4, payments: "₹42,000", revisit: "2025-12-02" },
    { employee: "Rahul Verma", check_in: "08:30 AM", check_out: "07:00 PM", status: "On Time", time_spent: "10h 30m", orders: 12, payments: "₹1,35,000", revisit: "2025-11-28" },
    { employee: "Sneha Gupta", check_in: "10:15 AM", check_out: "04:45 PM", status: "Early Out", time_spent: "6h 30m", orders: 3, payments: "₹28,000", revisit: "2025-12-05" },
    { employee: "Vikram Singh", check_in: "09:10 AM", check_out: "06:00 PM", status: "On Time", time_spent: "8h 50m", orders: 7, payments: "₹68,000", revisit: "2025-12-01" },
  ];

  const employeeColumns = [
    {
      name: "Status",
      cell: (row) => (
        <span className={`badge py-1 fw-bold  
      ${row.status === "Active"
            ? "bg-success-subtle text-success "
            : "bg-danger-subtle text-danger "
          }`}
          style={{ minWidth: "90px" }}
        >
          {row.status}
        </span>
      ),
      sortable: true,
      center: true
    },
    { name: "Dealer", selector: (row) => row.dealer, sortable: true },
    { name: "Region", selector: (row) => row.region, sortable: true },
    {
      name: "Logs",
      selector: (row) => row.visit_logs,
      sortable: true,
      center: true,
    },
    { name: "Category", selector: (row) => row.category, sortable: true },
    {
      name: "Date / Time",
      selector: (row) => row.date_time,
      sortable: true,
      minWidth: "160px",
    },
    {
      name: "Action", cell: (row) => (<div className="d-flex action-item">
        <button className="btn btn-sm btn-icon btn-light dropdown-item d-flex align-items-center me-1"
          onClick={() => setSelectedEmployee(row)} title="View Details">
          <i className="isax isax-eye"></i>
        </button>
      </div>
      ), button: true
    },
  ];


  const downloadCSV = (data, filename = "report.csv") => {
    if (!data.length) return;
    const headers = Object.keys(data[0]).join(",");
    const rows = data.map((row) =>
      Object.values(row)
        .map((v) => `"${v}"`)
        .join(",")
    );
    const csv = [headers, ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    link.click();
  };



  const resetFilters = () =>
    setFilters({
      search: "",
      dateFrom: "",
      dateTo: "",
      status: "",
      region: "",
      dealer: "",
      category: "",
      purpose: "",
      mode: "",
      city: "",
      route: "",
    });

  // ====== ATTENDANCE REPORT DATA (Recent Activity) ======
  const recentActivities = [
    {
      status: "Completed",
      dealer: "Auto Parts Inc.",
      region: "North",
      category: "Sales",
      purpose: "Order Placement",
      mode: "On-site",
      date_time: "2023-10-27 14:30",
      city: "Metropolis",
      route: "Route 5",
    },
    {
      status: "Pending",
      dealer: "Global Motors",
      region: "South",
      category: "Support",
      purpose: "Maintenance Check",
      mode: "Remote",
      date_time: "2023-10-27 11:00",
      city: "Gotham",
      route: "Route 2",
    },
    {
      status: "Cancelled",
      dealer: "City Mechanics",
      region: "West",
      category: "Delivery",
      purpose: "Parts Drop-off",
      mode: "On-site",
      date_time: "2023-10-26 16:00",
      city: "Star City",
      route: "Route 11",
    },
    {
      status: "Completed",
      dealer: "Speedy Spares",
      region: "East",
      category: "Sales",
      purpose: "New Prospect",
      mode: "On-site",
      date_time: "2023-10-26 10:15",
      city: "Central City",
      route: "Route 8",
    },
    {
      status: "In Progress",
      dealer: "Tire World",
      region: "North",
      category: "Support",
      purpose: "System Update",
      mode: "Remote",
      date_time: "2023-10-27 15:00",
      city: "Metropolis",
      route: "Route 5",
    },
    {
      status: "Completed",
      dealer: "FastFit Garage",
      region: "South",
      category: "Sales",
      purpose: "Follow-up Visit",
      mode: "On-site",
      date_time: "2023-10-25 09:45",
      city: "Gotham",
      route: "Route 3",
    },
    {
      status: "Pending",
      dealer: "Prime Auto",
      region: "West",
      category: "Support",
      purpose: "Warranty Claim",
      mode: "Remote",
      date_time: "2023-10-28 13:20",
      city: "Star City",
      route: "Route 9",
    },
  ];

  const attendanceColumns = [
    {
      name: "STATUS",
      selector: (row) => row.status,
      sortable: true,
      width: "140px",
      cell: (row) => {
        const badgeClass =
          {
            Completed: "bg-success",
            Pending: "bg-warning text-dark",
            Cancelled: "bg-danger",
            "In Progress": "bg-primary",
          }[row.status] || "bg-secondary";

        return (
          <span
            className={`badge ${badgeClass} px-3 py-2 rounded-pill text-white`}
          >
            {row.status === "In Progress" ? "In Progress" : row.status}
          </span>
        );
      },
    },
    { name: "DEALER", selector: (row) => row.dealer, sortable: true },
    {
      name: "REGION",
      selector: (row) => row.region,
      sortable: true,
      width: "100px",
    },
    { name: "CATEGORY", selector: (row) => row.category, sortable: true },
    { name: "PURPOSE", selector: (row) => row.purpose, sortable: true },
    {
      name: "MODE",
      selector: (row) => row.mode,
      sortable: true,
      width: "110px",
    },
    {
      name: "DATE/TIME",
      selector: (row) => row.date_time,
      sortable: true,
      width: "140px",
    },
    { name: "CITY", selector: (row) => row.city, sortable: true },
    {
      name: "ROUTE",
      selector: (row) => row.route,
      sortable: true,
      width: "100px",
    },
  ];

  return (
    <div className="page-wrapper ">
      <div className="content content-two ">
        <div className="card mb-0">
          <div className="card-body">
            {/* HEADER WITH GLOBAL DATE FILTER */}
            <div className="d-flex align-items-center justify-content-between flex-wrap gap-3 mb-4">
              <div>
                <h5 className="fw-bold mb-1"><i className="isax isax-chart-21 me-2"></i>Employee Reports</h5>
                <p className="text-muted mb-0 small">Comprehensive view of Performance, Check-ins, and Attendance</p>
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

            {/* TABS */}
            {/* PREMIUM ANIMATED UNDERLINE TABS - 2025 STYLE */}
            <div className="mb-3">
              <div className="nav nav-tabs border-0 gap-4 pb-3 position-relative" role="tablist">
                {[
                  { id: "employee", label: "Employees", icon: "isax-profile-2user" },
                  { id: "attendance", label: "Attendance", icon: "isax-calendar-tick" },
                  { id: "sales-agent-performance", label: "Sales Agent Performance", icon: "isax-profile-2user" },
                  { id: "delivery-agent-performance", label: "Delivery Agent Performance", icon: "isax-truck" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`d-flex align-items-center gap-2 pb-3 border-0 bg-transparent position-relative fw-semibold transition-all
          ${activeTab === tab.id
                        ? "text-primary"
                        : "text-muted hover-text-primary"
                      }`}
                    style={{ fontSize: "15.5px", outline: "none" }}
                  >
                    <i
                      className={`isax ${tab.icon}`}
                      style={{ fontSize: "15px" }}   // ★ icon size increased
                    ></i>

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

              {/* Floating Active Indicator (Extra Premium Touch) */}
              <div
                className="position-absolute bg-primary rounded-pill transition-all duration-500 ease-out"
              // style={{
              //   height: "4px",
              //   width: "100px",
              //   bottom: "-2px",
              //   left: activeTab === "employee" ? "10px" : 
              //         activeTab === "checkin" ? "calc(33.33% + 10px)" : 
              //         "calc(66.66% + 10px)",
              //   transition: "left 0.5s cubic-bezier(0.4, 0, 0.2, 1), width 0.3s ease",
              // }}
              />
            </div>

            {/* Animation Keyframe - Add this anywhere inside return() or in global CSS */}
            <style jsx>{`
  @keyframes growLine {
    from { 
      transform: scaleX(0); 
      transform-origin: left;
    }
    to { 
      transform: scaleX(1); 
      transform-origin: left;
    }
  }
  button:hover {
    transform: translateY(-1px);
  }
`}</style>


            {/* TAB CONTENT */}
            <div className="tab-content ">


              {/* EMPLOYEE TAB */}
              {activeTab === "employee" && (
                <div className="fade show active">

                  {/* 4 Metric Cards */}
                  {/* PREMIUM METRIC CARDS - Modern Design */}
                  <div className="row g-3 mb-4">
                    {[
                      {
                        icon: "isax-profile-2user",
                        gradient: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                        lightBg: "rgba(102, 126, 234, 0.08)",
                        color: "#667eea",
                        label: "Total Employees",
                        value: statsLoading ? "..." : reportStats.totalEmployees,
                        subLabel: "Active employees",
                      },
                      {
                        icon: "isax-tick-circle",
                        gradient: "linear-gradient(135deg, #11998e 0%, #38ef7d 100%)",
                        lightBg: "rgba(17, 153, 142, 0.08)",
                        color: "#11998e",
                        label: "Present Today",
                        value: statsLoading ? "..." : reportStats.presentToday,
                        subLabel: "Checked in today",
                      },
                      {
                        icon: "isax-calendar-remove",
                        gradient: "linear-gradient(135deg, #f093fb 0%, #f5576c 100%)",
                        lightBg: "rgba(240, 147, 251, 0.08)",
                        color: "#f093fb",
                        label: "On Leave Today",
                        value: statsLoading ? "..." : reportStats.onLeaveToday,
                        subLabel: "Approved leaves",
                      },
                      {
                        icon: "isax-clock",
                        gradient: "linear-gradient(135deg, #eb3349 0%, #f45c43 100%)",
                        lightBg: "rgba(235, 51, 73, 0.08)",
                        color: "#eb3349",
                        label: "Late Check-ins",
                        value: statsLoading ? "..." : reportStats.lateCheckins,
                        subLabel: "After 10:00 AM",
                      },
                      {
                        icon: "isax-shopping-cart",
                        gradient: "linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)",
                        lightBg: "rgba(79, 172, 254, 0.08)",
                        color: "#4facfe",
                        label: "Total Orders",
                        value: statsLoading ? "..." : reportStats.totalOrdersThisMonth,
                        subLabel: "This month",
                      },
                      {
                        icon: "isax-money-recive",
                        gradient: "linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)",
                        lightBg: "rgba(67, 233, 123, 0.08)",
                        color: "#43e97b",
                        label: "Monthly Revenue",
                        value: statsLoading ? "..." : `₹${(reportStats.monthlyRevenue || 0).toLocaleString('en-IN')}`,
                        subLabel: "Total revenue",
                      },
                      {
                        icon: "isax-shop",
                        gradient: "linear-gradient(135deg, #fa709a 0%, #fee140 100%)",
                        lightBg: "rgba(250, 112, 154, 0.08)",
                        color: "#fa709a",
                        label: "Shop Visits",
                        value: statsLoading ? "..." : reportStats.shopVisitsToday,
                        subLabel: "Today's visits",
                      },
                      {
                        icon: "isax-wallet-money",
                        gradient: "linear-gradient(135deg, #a18cd1 0%, #fbc2eb 100%)",
                        lightBg: "rgba(161, 140, 209, 0.08)",
                        color: "#a18cd1",
                        label: "Pending Expenses",
                        value: statsLoading ? "..." : reportStats.pendingExpenses?.count || 0,
                        subLabel: `₹${(reportStats.pendingExpenses?.amount || 0).toLocaleString('en-IN')}`,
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
                  {/* Charts - Premium Design */}
                  <div className="row g-3 mb-4">
                    {/* Charts --Pie chart */}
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
                            <h6 className="card-title fw-bold mb-0">Employees by Status</h6>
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
                                <i
                                  className={`isax isax-arrow-${pieDropdownOpen ? 'up' : 'down'}-1`}
                                  style={{ fontSize: 12, color: "#9ca3af" }}
                                ></i>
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

                                  // label styling referral-style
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
                                        style={{
                                          filter: "drop-shadow(0 0 1px rgba(0,0,0,0.2))",
                                          fontWeight: 600,
                                        }}
                                      >
                                        {(percent * 100).toFixed(0)}%
                                      </text>
                                    );
                                  }}

                                  // dashed referral-style connecting lines
                                  labelLine={<CustomLabelLine />}
                                >
                                  {pieData.map((entry, index) => (
                                    <Cell
                                      key={index}
                                      fill={entry.color || PIE_COLORS[index % PIE_COLORS.length]}
                                      style={{ outline: "none" }}
                                    />
                                  ))}
                                </Pie>

                                {/* Tooltip clean */}
                                <Tooltip
                                  contentStyle={{
                                    borderRadius: "12px",
                                    padding: "8px 12px",
                                    border: "none",
                                    boxShadow: "0 2px 10px rgba(0,0,0,0.12)",
                                  }}
                                />

                                {/* LEGEND — styled with correct colors */}
                                <Legend
                                  verticalAlign="bottom"
                                  layout="horizontal"
                                  iconType="circle"
                                  iconSize={12}
                                  payload={pieData.map(item => ({
                                    value: item.name,
                                    type: "circle",
                                    color: item.color,
                                  }))}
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
                          </div>

                        </div>
                      </div>
                    </div>


                    {/* Charts--BarGraph chart */}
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

                          {/* ---- INLINE CSS: remove focus ---- */}
                          <style>
                            {`
        .recharts-wrapper *:focus {
          outline: none !important;
        }
      `}
                          </style>

                          {/* ---- HEADER WITH FILTER ---- */}
                          <div className="d-flex justify-content-between align-items-center mb-3">
                            <h6 className="card-title fw-bold mb-0">Attendance Status</h6>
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
                                <i
                                  className={`isax isax-arrow-${barDropdownOpen ? 'up' : 'down'}-1`}
                                  style={{ fontSize: 12, color: "#9ca3af" }}
                                ></i>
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

                          {/* ---- CHART ---- */}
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

                                <Bar
                                  dataKey="count"
                                  fill="url(#barGradient)"
                                  radius={[4, 4, 0, 0]}
                                  barSize={40}
                                  activeBar={{ fill: "#b48cff" }}
                                />
                              </BarChart>
                            </ResponsiveContainer>
                          </div>

                        </div>
                      </div>
                    </div>

                    {/* Charts--Radar chart */}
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
                          {/* ---- SIMPLE HEADER (No Filter) ---- */}
                          <h6 className="card-title fw-bold mb-3">Employees by Role</h6>
                          <div style={{ height: 250 }}>
                            <ResponsiveContainer width="100%" height="100%">
                              <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                                <PolarGrid />
                                <PolarAngleAxis dataKey="role" tick={{ fontSize: 11 }} />
                                <PolarRadiusAxis angle={30} domain={[0, 'auto']} />
                                <Radar name="Employees" dataKey="count" stroke="#2E3B48" fill="#e06c0e" fillOpacity={0.5} />
                                <Tooltip />
                              </RadarChart>
                            </ResponsiveContainer>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* ============ DELIVERY AGENT & SALES AGENT PERFORMANCE ============ */}
                  <div className="row g-4 mb-4">
                    {/* Delivery Agents */}
                    <div className="col-md-6">
                      <div className="card h-100">
                        <div className="card-header bg-white d-flex align-items-center justify-content-between">
                          <h6 className="mb-0 fw-bold">
                            <i className="isax isax-truck me-2 text-danger"></i>
                            Delivery Agent Performance
                          </h6>
                          <span className="badge bg-danger-light text-danger">
                            {(reportStats.deliveryAgentVisits || []).length} Agents
                          </span>
                        </div>
                        <div className="card-body p-0">
                          <DataTable
                            columns={[
                              {
                                name: "Agent",
                                selector: row => row.employee_name,
                                sortable: true,
                                cell: row => (
                                  <div className="d-flex align-items-center gap-2">
                                    <img
                                      src={row.profile_pic ? `http://localhost:7000//uploads/profile/${row.profile_pic}` : "assets/img/profile.png"}
                                      alt=""
                                      className="rounded-circle"
                                      style={{ width: "36px", height: "36px", objectFit: "cover" }}
                                      onError={(e) => e.currentTarget.src = "assets/img/profile.png"}
                                    />
                                    <span className="fw-medium">{row.employee_name || row.employee_id}</span>
                                  </div>
                                ),
                              },
                              {
                                name: "Mobile",
                                selector: row => row.mobile || "—",
                                sortable: true,
                              },
                              {
                                name: "Visits",
                                selector: row => row.visit_count,
                                sortable: true,
                                center: true,
                                cell: row => (
                                  <span className={`badge ${row.visit_count > 0 ? 'bg-danger' : 'bg-secondary'}`}>
                                    {row.visit_count}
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
                                        setActiveTab("delivery-agent-performance");
                                        setSelectedDeliveryAgent({ id: row.employee_id, name: row.employee_name });
                                      }}
                                      title="View Performance"
                                    >
                                      <i className="isax isax-eye"></i>
                                    </button>
                                  </div>
                                ),
                              },
                            ]}
                            data={reportStats.deliveryAgentVisits || []}
                            pagination
                            paginationPerPage={5}
                            paginationRowsPerPageOptions={[5, 10, 15]}
                            highlightOnHover
                            pointerOnHover
                            customStyles={customStyles}
                            noDataComponent={
                              <div className="text-center py-4 text-muted">
                                <i className="isax isax-truck fs-1 d-block mb-2 opacity-50"></i>
                                No delivery agents found
                              </div>
                            }
                          />
                        </div>
                      </div>
                    </div>

                    {/* Sales Agents */}
                    <div className="col-md-6">
                      <div className="card h-100">
                        <div className="card-header bg-white d-flex align-items-center justify-content-between">
                          <h6 className="mb-0 fw-bold">
                            <i className="isax isax-profile-2user me-2 text-success"></i>
                            Sales Agent Performance
                          </h6>
                          <span className="badge bg-success-light text-success">
                            {(reportStats.salesAgentVisits || []).length} Agents
                          </span>
                        </div>
                        <div className="card-body p-0">
                          <DataTable
                            columns={[
                              {
                                name: "Agent",
                                selector: row => row.employee_name,
                                sortable: true,
                                cell: row => (
                                  <div className="d-flex align-items-center gap-2">
                                    <img
                                      src={row.profile_pic ? `http://localhost:7000//uploads/profile/${row.profile_pic}` : "assets/img/profile.png"}
                                      alt=""
                                      className="rounded-circle"
                                      style={{ width: "36px", height: "36px", objectFit: "cover" }}
                                      onError={(e) => e.currentTarget.src = "assets/img/profile.png"}
                                    />
                                    <span className="fw-medium">{row.employee_name || row.employee_id}</span>
                                  </div>
                                ),
                              },
                              {
                                name: "Mobile",
                                selector: row => row.mobile || "—",
                                sortable: true,
                              },
                              {
                                name: "Visits",
                                selector: row => row.visit_count,
                                sortable: true,
                                center: true,
                                cell: row => (
                                  <span className={`badge ${row.visit_count > 0 ? 'bg-success' : 'bg-secondary'}`}>
                                    {row.visit_count}
                                  </span>
                                ),
                              },
                              {
                                name: "Action",
                                center: true,
                                cell: row => (
                                  <div className="d-flex action-item">
                                    <button
                                      className="dropdown-item d-flex align-items-center"
                                      onClick={() => {
                                        setActiveTab("sales-agent-performance");
                                      }}
                                      title="View Performance"
                                    >
                                      <i className="isax isax-eye" />
                                    </button>
                                  </div>
                                ),
                              },
                            ]}
                            data={reportStats.salesAgentVisits || []}
                            pagination
                            paginationPerPage={5}
                            paginationRowsPerPageOptions={[5, 10, 15]}
                            highlightOnHover
                            pointerOnHover
                            customStyles={customStyles}
                            noDataComponent={
                              <div className="text-center py-4 text-muted">
                                <i className="isax isax-profile-2user fs-1 d-block mb-2 opacity-50"></i>
                                No sales agents found
                              </div>
                            }
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* ============ ALL EMPLOYEES PERFORMANCE TABLE ============ */}
                  <div className="card mt-4">
                    <div className="card-header d-flex align-items-center justify-content-between flex-wrap gap-3">
                      <h6 className="mb-0 fw-bold">
                        <i className="isax isax-profile-2user me-2"></i>
                        All Employees Performance
                      </h6>
                      <div className="d-flex align-items-center gap-2 flex-wrap">
                        {/* Search */}
                        <div className="position-relative">
                          <input
                            type="text"
                            className="form-control form-control-sm ps-5"
                            placeholder="Search employees..."
                            style={{ width: "200px" }}
                            value={empFilterSearch}
                            onChange={(e) => setEmpFilterSearch(e.target.value)}
                          />
                          <i className="isax isax-search-normal position-absolute top-50 start-0 translate-middle-y ms-3 text-muted"></i>
                        </div>
                        {/* Role Filter */}
                        <select
                          className="form-select form-select-sm"
                          style={{ width: "150px" }}
                          onChange={(e) => {
                            const val = e.target.value;
                            // Filter will be applied in the DataTable data prop
                            setFilters(prev => ({ ...prev, role: val }));
                          }}
                          value={filters.role || ""}
                        >
                          <option value="">All Roles</option>
                          <option value="Admin">Admin</option>
                          <option value="Sales Agent">Sales Agent</option>
                          <option value="Delivery Agent">Delivery Agent</option>
                        </select>
                      </div>
                    </div>
                    <div className="card-body p-0">
                      <DataTable
                        columns={[
                          { name: "S.No", selector: (row, index) => index + 1, width: "70px", center: true },
                          {
                            name: "Employee",
                            selector: row => row.name,
                            sortable: true,
                            cell: row => (
                              <div className="d-flex align-items-center gap-2">
                                <img
                                  src={`http://localhost:7000//uploads/profile/${row.profile_pic}`}
                                  alt=""
                                  className="rounded-circle"
                                  style={{ width: "36px", height: "36px", objectFit: "cover" }}
                                  onError={(e) => e.currentTarget.src = "assets/img/profile.png"}
                                />
                                <div>
                                  <span className="fw-medium">{row.name || "—"}</span>
                                  <br />
                                  <small className="text-muted">{row.employee_id}</small>
                                </div>
                              </div>
                            ),
                          },
                          {
                            name: "Role",
                            selector: row => row.role,
                            sortable: true,
                            cell: row => {
                              let className = "badge bg-soft-secondary text-black fw-medium";
                              if (row.role === "Admin") className = "cust-bage-admin";
                              else if (row.role === "Delivery Agent") className = "cust-bage-delivery-agent";
                              else if (row.role === "Sales Agent") className = "cust-bage-sales-agent";
                              return <span className={className}>{row.role || "—"}</span>;
                            },
                          },
                          { name: "Mobile", selector: row => row.mobile || "—", sortable: true, width: "130px" },
                          { name: "Email", selector: row => row.email || "—", sortable: true },
                          {
                            name: "Action",
                            width: "100px",
                            center: true,
                            cell: row => (
                              <div className="d-flex action-item">
                                <button
                                  className="dropdown-item d-flex align-items-center"
                                  onClick={() => fetchEmployeePerformance(row.id || row.employee_id, row.name)}
                                  title="View Performance"
                                >
                                  <i className="isax isax-eye"></i>
                                </button>
                              </div>
                            ),
                          },
                        ]}
                        data={filteredEmployeesPerformance.filter(emp => {
                          // Search filter
                          if (empFilterSearch) {
                            const search = empFilterSearch.toLowerCase();
                            const match = (emp.name || "").toLowerCase().includes(search) ||
                              (emp.employee_id || "").toLowerCase().includes(search) ||
                              (emp.email || "").toLowerCase().includes(search);
                            if (!match) return false;
                          }
                          // Role filter
                          if (filters.role && emp.role !== filters.role) return false;
                          return true;
                        })}
                        pagination
                        paginationPerPage={10}
                        highlightOnHover
                        progressPending={employeesLoading}
                        customStyles={customStyles}
                        noDataComponent={
                          <div className="p-5 text-center text-muted">
                            <i className="isax isax-profile-2user fs-1 d-block mb-2 opacity-50"></i>
                            No employees found
                          </div>
                        }
                      />
                    </div>
                  </div>
                  {/* Employee Logs moved to Attendance tab */}

                </div>
              )}



              {/* ATTENDANCE TAB - MERGED FROM CHECK-IN/OUT AND ATTENDANCE REPORT */}
              {activeTab === "attendance" && (
                <div className="fade show active">

                  {/* ============ ATTENDANCE OVERVIEW STAT CARDS ============ */}
                  <div className="row g-3 mb-4">
                    {[
                      { label: "Total Present", value: attendanceReportStats.presentCount, color: "#22C55E", icon: "tick-circle" },
                      { label: "Total Absent", value: attendanceReportStats.absentCount, color: "#EF4444", icon: "close-circle" },
                      { label: "Total Leave", value: attendanceReportStats.leaveCount, color: "#F59E0B", icon: "calendar-remove" },
                      { label: "Half Days", value: attendanceReportStats.halfDayCount, color: "#8B5CF6", icon: "calendar-1" },
                      { label: "Late Check-ins", value: attendanceReportStats.lateCount, color: "#DC2626", icon: "clock" },
                      { label: "Total Records", value: attendanceReportStats.totalRecords, color: "#0EA5E9", icon: "document-text" },
                    ].map((stat, i) => (
                      <div key={i} className="col-6 col-md-2">
                        <div className="border rounded p-3 text-center" style={{ borderLeft: `4px solid ${stat.color}` }}>
                          <i className={`isax isax-${stat.icon} d-block mb-1`} style={{ fontSize: "22px", color: stat.color }}></i>
                          <div className="fw-bold fs-3  " style={{ color: stat.color }}>{stat.value}</div>
                          <small className="text-muted" style={{ fontSize: "11px" }}>{stat.label}</small>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* ============ TOP LEAVE TAKERS & ATTENDANCE LEADERBOARD ============ */}
                  <div className="row g-4 mb-4">
                    {/* Top Leave Takers */}
                    <div className="col-md-6">
                      <div className="card h-100">
                        <div className="card-header bg-white d-flex align-items-center justify-content-between flex-wrap gap-2">
                          <h6 className="mb-0 fw-bold">
                            <i className="isax isax-calendar-remove me-2 text-warning"></i>
                            Top Leave Takers
                          </h6>
                          <span className="badge bg-warning-light text-warning">
                            {attendanceReportStats.topLeaveTakers.length} Employees
                          </span>
                        </div>
                        <div className="card-body p-0">
                          <DataTable
                            columns={[
                              {
                                name: "Rank",
                                width: "80px",
                                center: true,
                                cell: (row, index) => (
                                  <span className={`badge ${index < 3 ? 'bg-danger text-white' : 'bg-secondary'}`}>
                                    #{index + 1}
                                  </span>
                                ),
                              },
                              {
                                name: "Employee",
                                selector: row => row.name,
                                sortable: true,
                                cell: row => <span className="fw-medium">{row.name}</span>,
                              },
                              {
                                name: "Leave Days",
                                selector: row => row.totalDays,
                                sortable: true,
                                center: true,
                                cell: row => (
                                  <span className="badge bg-soft-warning text-warning">{row.totalDays} days</span>
                                ),
                              },
                              {
                                name: "Leave Count",
                                selector: row => row.count,
                                sortable: true,
                                center: true,
                                cell: row => (
                                  <span className="text-muted">{row.count} times</span>
                                ),
                              },
                            ]}
                            data={attendanceReportStats.topLeaveTakers}
                            pagination
                            paginationPerPage={5}
                            paginationRowsPerPageOptions={[5, 10, 15]}
                            highlightOnHover
                            pointerOnHover
                            onRowClicked={(row) => fetchEmployeePerformance(row.employee_id, row.name)}
                            customStyles={customStyles}
                            noDataComponent={
                              <div className="text-center py-4 text-muted">
                                <i className="isax isax-calendar-remove fs-1 d-block mb-2 opacity-50"></i>
                                No leave data found
                              </div>
                            }
                          />
                        </div>
                      </div>
                    </div>

                    {/* Attendance Leaderboard */}
                    <div className="col-md-6">
                      <div className="card h-100">
                        <div className="card-header bg-white d-flex align-items-center justify-content-between flex-wrap gap-2">
                          <h6 className="mb-0 fw-bold">
                            <i className="isax isax-medal-star me-2 text-success"></i>
                            Attendance Leaderboard
                          </h6>
                          <span className="badge bg-success-light text-success">
                            Top Performers
                          </span>
                        </div>
                        <div className="card-body p-0">
                          <DataTable
                            columns={[
                              {
                                name: "Rank",
                                width: "80px",
                                center: true,
                                cell: (row, index) => (
                                  <span className={`badge ${index < 3 ? 'bg-success text-white' : 'bg-secondary'}`}>
                                    #{index + 1}
                                  </span>
                                ),
                              },
                              {
                                name: "Employee",
                                selector: row => row.name,
                                sortable: true,
                                cell: row => (
                                  <div>
                                    <span className="fw-medium">{row.name || "—"}</span>
                                    <br />
                                    <small className="text-muted">{row.role}</small>
                                  </div>
                                ),
                              },
                              {
                                name: "Present",
                                selector: row => row.present,
                                sortable: true,
                                center: true,
                                width: "110px",
                                cell: row => (
                                  <span className="badge bg-success">{row.present}</span>
                                ),
                              },
                              {
                                name: "Late",
                                selector: row => row.late,
                                sortable: true,
                                center: true,
                                width: "100px",
                                cell: row => (
                                  <span className={`badge ${row.late > 0 ? 'bg-danger' : 'bg-secondary'}`}>{row.late}</span>
                                ),
                              },
                              {
                                name: "Absent",
                                selector: row => row.absent,
                                sortable: true,
                                center: true,
                                width: "100px",
                                cell: row => (
                                  <span className={`badge ${row.absent > 0 ? 'bg-warning text-dark' : 'bg-secondary'}`}>{row.absent}</span>
                                ),
                              },
                            ]}
                            data={attendanceReportStats.attendanceLeaderboard}
                            pagination
                            paginationPerPage={5}
                            paginationRowsPerPageOptions={[5, 10, 15]}
                            highlightOnHover
                            pointerOnHover
                            onRowClicked={(row) => fetchEmployeePerformance(row.employee_id, row.name)}
                            customStyles={customStyles}
                            noDataComponent={
                              <div className="text-center py-4 text-muted">
                                <i className="isax isax-medal-star fs-1 d-block mb-2 opacity-50"></i>
                                No attendance data found
                              </div>
                            }
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* ============ HOLIDAYS & WEEKLY OFFS SECTION ============ */}
                  <div className="card mb-4">
                    <div className="card-header bg-white d-flex align-items-center justify-content-between">
                      <h6 className="mb-0 fw-bold">
                        <i className="isax isax-calendar me-2 text-danger"></i>
                        Holidays & Weekly Offs
                      </h6>
                      <span className="badge bg-soft-danger-light text-danger">
                        {holidaysData.length} Days
                      </span>
                    </div>
                    <div className="card-body">
                      {holidaysData.length === 0 ? (
                        <div className="text-center py-4 text-muted">
                          <i className="isax isax-calendar fs-1 d-block mb-2 opacity-50"></i>
                          No holidays found for the selected period
                        </div>
                      ) : (
                        <div className="row g-3">
                          {/* Sundays */}
                          <div className="col-md-6">
                            <div className="border rounded p-3 h-100" style={{ borderLeft: "4px solid #EF4444" }}>
                              <div className="d-flex align-items-center gap-2 mb-3">
                                <i className="isax isax-calendar-edit text-danger" style={{ fontSize: "20px" }}></i>
                                <h6 className="fw-bold mb-0">Sundays (Weekly Off)</h6>
                                <span className="badge bg-soft-danger text-danger ms-auto">
                                  {holidaysData.filter(h => h.isSunday).length}
                                </span>
                              </div>
                              <div className="d-flex flex-wrap gap-2">
                                {holidaysData.filter(h => h.isSunday).length === 0 ? (
                                  <span className="text-muted small">No Sundays found</span>
                                ) : (
                                  holidaysData.filter(h => h.isSunday).map((holiday, idx) => {
                                    const date = new Date(holiday.date);
                                    const day = date.getDate();
                                    const month = date.toLocaleDateString('en-IN', { month: 'short' });
                                    return (
                                      <div
                                        key={idx}
                                        className="text-center p-2 rounded"
                                        style={{
                                          backgroundColor: "#fef2f2",
                                          minWidth: "60px",
                                          border: "1px solid #fecaca"
                                        }}
                                      >
                                        <div className="fw-bold text-danger" style={{ fontSize: "18px" }}>{day}</div>
                                        <small className="text-muted">{month}</small>
                                      </div>
                                    );
                                  })
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Custom Holidays */}
                          <div className="col-md-6">
                            <div className="border rounded p-3 h-100" style={{ borderLeft: "4px solid #8B5CF6" }}>
                              <div className="d-flex align-items-center gap-2 mb-3">
                                <i className="isax isax-gift text-purple" style={{ fontSize: "20px", color: "#8B5CF6" }}></i>
                                <h6 className="fw-bold mb-0">Holidays</h6>
                                <span className="badge ms-auto" style={{ backgroundColor: "#8B5CF6", color: "#fff" }}>
                                  {holidaysData.filter(h => !h.isSunday).length}
                                </span>
                              </div>
                              {holidaysData.filter(h => !h.isSunday).length === 0 ? (
                                <span className="text-muted small">No holidays this month</span>
                              ) : (
                                <div className="d-flex flex-column gap-2">
                                  {holidaysData.filter(h => !h.isSunday).map((holiday, idx) => {
                                    const date = new Date(holiday.date);
                                    const formattedDate = date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', weekday: 'short' });
                                    return (
                                      <div
                                        key={idx}
                                        className="d-flex align-items-center gap-3 p-2 rounded"
                                        style={{ backgroundColor: "#f5f3ff" }}
                                      >
                                        <div
                                          className="text-center rounded p-2"
                                          style={{ backgroundColor: "#8B5CF6", color: "#fff", minWidth: "50px" }}
                                        >
                                          <div className="fw-bold" style={{ fontSize: "16px" }}>{date.getDate()}</div>
                                          <small style={{ fontSize: "10px" }}>{date.toLocaleDateString('en-IN', { month: 'short' })}</small>
                                        </div>
                                        <div>
                                          <div className="fw-medium">{holiday.reason || "Holiday"}</div>
                                          <small className="text-muted">{formattedDate}</small>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* ============ DETAILED EMPLOYEE LOGS TABLE ============ */}
                  <div className="card">
                    <div className="card-header bg-white">
                      {/* Row 1: Heading and Export Buttons */}
                      <div className="d-flex align-items-center justify-content-between mb-3">
                        <h6 className="mb-0 fw-bold">
                          <i className="isax isax-document-text me-2 text-primary"></i>
                          Detailed Employee Logs
                        </h6>
                        <div className="d-flex align-items-center gap-2">
                          {/* Export Buttons */}
                          <button
                            className="btn btn-sm btn-outline-danger d-flex align-items-center gap-2"
                            onClick={exportLogsToPDF}
                            title="Export to PDF"
                          >
                            <i className="isax isax-document"></i>
                            Export PDF
                          </button>
                          <button
                            className="btn btn-sm btn-outline-success d-flex align-items-center gap-2"
                            onClick={exportLogsToExcel}
                            title="Export to Excel"
                          >
                            <i className="isax isax-document-text"></i>
                            Export Excel
                          </button>
                        </div>
                      </div>
                      {/* Row 2: Search + Date on Left, Status Chips on Right */}
                      <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
                        {/* Left Side: Search and Date */}
                        <div className="d-flex align-items-center gap-2">
                          {/* Search */}
                          <div className="position-relative">
                            <input
                              type="text"
                              className="form-control form-control-sm ps-5"
                              placeholder="Search employee..."
                              style={{ width: "200px" }}
                              value={logsSearch}
                              onChange={(e) => setLogsSearch(e.target.value)}
                            />
                            <i className="isax isax-search-normal position-absolute top-50 start-0 translate-middle-y ms-3 text-muted"></i>
                          </div>
                          {/* Date Picker */}
                          <input
                            type="date"
                            className="form-control form-control-sm"
                            style={{ width: "150px" }}
                            value={selectedLogsDate}
                            onChange={(e) => setSelectedLogsDate(e.target.value)}
                          />
                        </div>
                        {/* Right Side: Status Filter Chips */}
                        <div className="btn-group" role="group">
                          <button
                            type="button"
                            className={`btn btn-sm ${logsStatusFilter === "" ? "btn-primary" : "btn-outline-primary"}`}
                            onClick={() => setLogsStatusFilter("")}
                          >
                            All
                          </button>
                          <button
                            type="button"
                            className={`btn btn-sm ${logsStatusFilter === "Present" ? "btn-success" : "btn-outline-success"}`}
                            onClick={() => setLogsStatusFilter("Present")}
                          >
                            Present
                          </button>
                          <button
                            type="button"
                            className={`btn btn-sm ${logsStatusFilter === "Absent" ? "btn-danger" : "btn-outline-danger"}`}
                            onClick={() => setLogsStatusFilter("Absent")}
                          >
                            Absent
                          </button>
                          <button
                            type="button"
                            className={`btn btn-sm ${logsStatusFilter === "Leave" ? "btn-warning" : "btn-outline-warning"}`}
                            onClick={() => setLogsStatusFilter("Leave")}
                          >
                            Leave
                          </button>
                        </div>
                      </div>
                    </div>
                    <div className="card-body p-0">
                      <DataTable
                        columns={[
                          { name: "S.No", selector: (row, index) => index + 1, width: "70px", center: true },
                          {
                            name: "Employee",
                            selector: row => row.name || row.employee_name,
                            sortable: true,
                            cell: row => (
                              <div className="d-flex align-items-center gap-2">
                                <img
                                  src={`http://localhost:7000//uploads/profile/${row.selfie_pic || row.profile_pic}`}
                                  alt=""
                                  className="rounded-circle"
                                  style={{ width: "36px", height: "36px", objectFit: "cover" }}
                                  onError={(e) => e.currentTarget.src = "assets/img/profile.png"}
                                />
                                <div>
                                  <span className="fw-medium">{row.name || row.employee_name || "—"}</span>
                                  <br />
                                  <small className="text-muted">{row.employee_id}</small>
                                </div>
                              </div>
                            ),
                          },
                          { name: "Date", selector: row => row.date || selectedLogsDate, sortable: true, width: "130px" },
                          { name: "Work Type", selector: row => row.work_type || "—", sortable: true, width: "140px" },
                          {
                            name: "Status",
                            selector: row => row.status,
                            sortable: true,
                            width: "120px",
                            cell: row => {
                              let className = "badge bg-warning"; // default
                              if (row.status?.toLowerCase() === "present") className = "badge bg-soft-success text-success";
                              else if (row.status?.toLowerCase() === "absent") className = "badge bg-soft-danger text-danger";
                              else if (row.status?.toLowerCase() === "leave") {
                                if (row.work_type?.toLowerCase() === "half day") className = "badge bg-soft-info text-info";
                                else className = "badge bg-soft-warning text-warning";
                              }
                              return <span className={className}>{row.status}{row.work_type === "Half Day" ? " (Half Day)" : ""}</span>;
                            }
                          },
                          { name: "Check-In", selector: row => row.check_in_time || "—", sortable: true },
                          { name: "Check-Out", selector: row => row.check_out_time || "—", sortable: true },
                          { name: "Day Remarks", selector: row => row.day_remarks || "—", sortable: false },
                        ]}
                        data={filteredLogsData}
                        pagination
                        paginationPerPage={10}
                        paginationRowsPerPageOptions={[10, 20, 30, 50]}
                        highlightOnHover
                        striped
                        progressPending={logsLoading}
                        customStyles={customStyles}
                        noDataComponent={
                          <div className="p-5 text-center text-muted">
                            <i className="isax isax-document-text fs-1 d-block mb-2 opacity-50"></i>
                            No attendance logs found for {selectedLogsDate}
                          </div>
                        }
                      />
                    </div>
                  </div>
                </div>
              )
              }


              {/* ============ SALES AGENT PERFORMANCE TAB ============ */}
              {activeTab === "sales-agent-performance" && (
                <div className="fade show active">
                  {salesAgentLoading ? (
                    <div className="text-center py-5">
                      <div className="spinner-border text-primary" role="status">
                        <span className="visually-hidden">Loading...</span>
                      </div>
                      <p className="mt-2 text-muted">Loading sales agent performance data...</p>
                    </div>
                  ) : (
                    <>
                      {/* Summary Cards - Premium Design */}
                      <div className="row g-3 mb-4">
                        {[
                          {
                            icon: "isax-profile-2user",
                            gradient: "linear-gradient(135deg, #11998e 0%, #38ef7d 100%)",
                            lightBg: "rgba(17, 153, 142, 0.08)",
                            color: "#11998e",
                            label: "Total Sales Agents",
                            value: salesAgentPerformance.length,
                            subLabel: "Active agents",
                          },
                          {
                            icon: "isax-people5",
                            gradient: "linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)",
                            lightBg: "rgba(79, 172, 254, 0.08)",
                            color: "#4facfe",
                            label: "Total Customers",
                            value: salesAgentPerformance.reduce((sum, agent) => sum + (agent.customersCount || 0), 0),
                            subLabel: "Added by agents",
                          },
                          {
                            icon: "isax-chart-21",
                            gradient: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                            lightBg: "rgba(102, 126, 234, 0.08)",
                            color: "#667eea",
                            label: "Total Leads",
                            value: salesAgentPerformance.reduce((sum, agent) => sum + (agent.leadsCount || 0), 0),
                            subLabel: "Generated leads",
                          },
                          {
                            icon: "isax-chart-2",
                            gradient: "linear-gradient(135deg, #fa709a 0%, #fee140 100%)",
                            lightBg: "rgba(250, 112, 154, 0.08)",
                            color: "#fa709a",
                            label: "Avg Customers/Agent",
                            value: salesAgentPerformance.length > 0
                              ? Math.round(
                                salesAgentPerformance.reduce((sum, agent) => sum + (agent.customersCount || 0), 0) /
                                salesAgentPerformance.length
                              )
                              : 0,
                            subLabel: "Average per agent",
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

                      {/* Sales Agent Performance Table */}
                      <div className="card border-0 shadow-sm">
                        <div
                          className="card-header d-flex align-items-center justify-content-between"
                          style={{ backgroundColor: "#f0f9ff", borderBottom: "1px solid #e5e7eb" }}
                        >
                          <h6 className="mb-0 fw-bold">
                            <i className="isax isax-profile-2user me-2 text-success"></i>
                            Sales Agent Performance Details
                          </h6>
                        </div>
                        <div className="card-body p-0">
                          <DataTable
                            columns={[
                              {
                                name: "Agent",
                                selector: row => row.name || row.employee_name,
                                sortable: true,
                                cell: row => (
                                  <div className="d-flex align-items-center gap-2">
                                    <img
                                      src={row.profile_pic ? `http://localhost:7000//uploads/profile/${row.profile_pic}` : "assets/img/profile.png"}
                                      alt=""
                                      className="rounded-circle"
                                      style={{ width: "40px", height: "40px", objectFit: "cover" }}
                                      onError={(e) => e.currentTarget.src = "assets/img/profile.png"}
                                    />
                                    <div>
                                      <div className="fw-medium">{row.name || row.employee_name}</div>
                                      <small className="text-muted">{row.mobile || row.phone || "—"}</small>
                                    </div>
                                  </div>
                                ),
                              },
                              {
                                name: "Customers Added",
                                selector: row => row.customersCount || 0,
                                sortable: true,
                                center: true,
                                cell: row => (
                                  <span
                                    className="badge bg-primary bg-opacity-10 text-primary"
                                    style={{
                                      fontSize: "13px",
                                      padding: "6px 10px",
                                      borderRadius: "6px",
                                      fontWeight: "600"
                                    }}
                                  >
                                    {row.customersCount || 0}
                                  </span>
                                ),
                              },
                              {
                                name: "Leads Generated",
                                selector: row => row.leadsCount || 0,
                                sortable: true,
                                center: true,
                                cell: row => (
                                  <span
                                    className="badge bg-success bg-opacity-10 text-success"
                                    style={{
                                      fontSize: "13px",
                                      padding: "6px 10px",
                                      borderRadius: "6px",
                                      fontWeight: "600"
                                    }}
                                  >
                                    {row.leadsCount || 0}
                                  </span>
                                ),
                              },
                              {
                                name: "Total Activity",
                                selector: row => (row.customersCount || 0) + (row.leadsCount || 0),
                                sortable: true,
                                center: true,
                                cell: row => {
                                  const total = (row.customersCount || 0) + (row.leadsCount || 0);
                                  return (
                                    <span
                                      className="badge bg-info bg-opacity-10 text-info"
                                      style={{
                                        fontSize: "13px",
                                        padding: "6px 10px",
                                        borderRadius: "6px",
                                        fontWeight: "600"
                                      }}
                                    >
                                      {total}
                                    </span>
                                  );
                                },
                              },
                              {
                                name: "Action",
                                center: true,
                                width: "100px",
                                cell: row => (
                                  <div className="d-flex action-item">
                                    <button
                                      className="dropdown-item d-flex align-items-center"
                                      onClick={async (e) => {
                                        e.stopPropagation();
                                        setSelectedSalesAgent(row);
                                        setShowSalesAgentModal(true);

                                        // Fetch detailed performance data
                                        try {
                                          setSalesAgentPerformanceLoading(true);
                                          const employeeId = row.id || row.employee_id;
                                          const response = await axios.get(`http://localhost:7000/api/dashboard/employee-performance/${employeeId}`, {
                                            withCredentials: true
                                          });
                                          if (response.data?.success && response.data?.data) {
                                            setSalesAgentPerformanceData(response.data.data);
                                          } else {
                                            setSalesAgentPerformanceData(null);
                                          }
                                        } catch (error) {
                                          console.error("Error fetching sales agent performance:", error);
                                          setSalesAgentPerformanceData(null);
                                        } finally {
                                          setSalesAgentPerformanceLoading(false);
                                        }
                                      }}
                                      title="View"
                                    >
                                      <i className="isax isax-eye" />
                                    </button>
                                  </div>
                                ),
                              },
                            ]}
                            data={salesAgentPerformance}
                            pagination
                            paginationPerPage={10}
                            highlightOnHover
                            pointerOnHover
                            onRowClicked={async (row) => {
                              setSelectedSalesAgent(row);
                              setShowSalesAgentModal(true);

                              // Fetch detailed performance data
                              try {
                                setSalesAgentPerformanceLoading(true);
                                const employeeId = row.id || row.employee_id;
                                const response = await axios.get(`http://localhost:7000/api/dashboard/employee-performance/${employeeId}`, {
                                  withCredentials: true
                                });
                                if (response.data?.success && response.data?.data) {
                                  setSalesAgentPerformanceData(response.data.data);
                                } else {
                                  setSalesAgentPerformanceData(null);
                                }
                              } catch (error) {
                                console.error("Error fetching sales agent performance:", error);
                                setSalesAgentPerformanceData(null);
                              } finally {
                                setSalesAgentPerformanceLoading(false);
                              }
                            }}
                            customStyles={{
                              ...customStyles,
                              rows: {
                                ...customStyles.rows,
                                style: {
                                  ...customStyles.rows.style,
                                  cursor: "pointer",
                                },
                              },
                            }}
                            noDataComponent={
                              <div className="text-center py-4 text-muted">
                                <i className="isax isax-profile-2user fs-1 d-block mb-2 opacity-50"></i>
                                No sales agents found
                              </div>
                            }
                          />
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}




              {/* ============ DELIVERY AGENT PERFORMANCE TAB ============ */}
              {activeTab === "delivery-agent-performance" && (
                <div className="fade show active">


                  {deliveryAgentLoading ? (
                    <div className="text-center py-5">
                      <div className="spinner-border text-danger" role="status">
                        <span className="visually-hidden">Loading...</span>
                      </div>
                      <p className="mt-2 text-muted">Loading delivery agent performance data...</p>
                    </div>
                  ) : selectedDeliveryAgent && empPerformanceData ? (
                    // Show detailed view for selected agent
                    <div>
                      <button
                        className="btn btn-outline-secondary btn-sm mb-3"
                        onClick={() => {
                          setSelectedDeliveryAgent(null);
                          setEmpPerformanceData(null);
                        }}
                      >
                        <i className="isax isax-arrow-left me-1"></i>Back to List
                      </button>

                      {/* Agent Header */}
                      <div className="card border-0 shadow-sm mb-4">
                        <div className="card-body">
                          <div className="d-flex align-items-center gap-3">
                            <img
                              src={empPerformanceData.profile_pic ? `http://localhost:7000//uploads/profile/${empPerformanceData.profile_pic}` : "assets/img/profile.png"}
                              alt=""
                              className="rounded-circle"
                              style={{ width: "60px", height: "60px", objectFit: "cover" }}
                              onError={(e) => e.currentTarget.src = "assets/img/profile.png"}
                            />
                            <div>
                              <h5 className="fw-bold mb-0">{selectedDeliveryAgent.name}</h5>
                              <p className="text-muted small mb-0">Delivery Agent</p>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Performance Summary Cards */}
                      <div className="row g-3 mb-4">
                        <div className="col-md-3">
                          <div className="card border-0 shadow-sm">
                            <div className="card-body">
                              <p className="text-muted small mb-1">Total Visits</p>
                              <h4 className="fw-bold mb-0">{empPerformanceData.shopVisits?.total_visits || 0}</h4>
                            </div>
                          </div>
                        </div>
                        <div className="col-md-3">
                          <div className="card border-0 shadow-sm">
                            <div className="card-body">
                              <p className="text-muted small mb-1">Target Visits</p>
                              <h4 className="fw-bold mb-0">{empPerformanceData.target?.target_visits || 0}</h4>
                            </div>
                          </div>
                        </div>
                        <div className="col-md-3">
                          <div className="card border-0 shadow-sm">
                            <div className="card-body">
                              <p className="text-muted small mb-1">Shop Visit %</p>
                              <h4 className="fw-bold mb-0">
                                {empPerformanceData.target?.target_visits
                                  ? Math.round(((empPerformanceData.shopVisits?.total_visits || 0) / empPerformanceData.target.target_visits) * 100)
                                  : 0}%
                              </h4>
                            </div>
                          </div>
                        </div>
                        <div className="col-md-3">
                          <div className="card border-0 shadow-sm">
                            <div className="card-body">
                              <p className="text-muted small mb-1">Orders Delivered</p>
                              <h4 className="fw-bold mb-0">{empPerformanceData.orders?.total_orders || 0}</h4>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Additional performance details can be added here */}
                      <div className="card border-0 shadow-sm">
                        <div className="card-header bg-white">
                          <h6 className="mb-0 fw-bold">Performance Details</h6>
                        </div>
                        <div className="card-body">
                          <p className="text-muted">Detailed performance metrics and charts will be displayed here.</p>
                        </div>
                      </div>
                    </div>
                  ) : selectedDeliveryAgent && empPerformanceLoading ? (
                    <div className="text-center py-5">
                      <div className="spinner-border text-danger" role="status">
                        <span className="visually-hidden">Loading...</span>
                      </div>
                      <p className="mt-2 text-muted">Loading agent details...</p>
                    </div>
                  ) : (
                    <>
                      {/* Summary Cards - Premium Design */}
                      <div className="row g-3 mb-4">
                        {[
                          {
                            icon: "isax-truck",
                            gradient: "linear-gradient(135deg, #eb3349 0%, #f45c43 100%)",
                            lightBg: "rgba(235, 51, 73, 0.08)",
                            color: "#eb3349",
                            label: "Total Delivery Agents",
                            value: deliveryAgentPerformance.length,
                            subLabel: "Active agents",
                          },
                          {
                            icon: "isax-location",
                            gradient: "linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)",
                            lightBg: "rgba(79, 172, 254, 0.08)",
                            color: "#4facfe",
                            label: "Total Visits",
                            value: deliveryAgentPerformance.reduce((sum, agent) => sum + (agent.visit_count || 0), 0),
                            subLabel: "All visits",
                          },
                          {
                            icon: "isax-chart-2",
                            gradient: "linear-gradient(135deg, #a18cd1 0%, #fbc2eb 100%)",
                            lightBg: "rgba(161, 140, 209, 0.08)",
                            color: "#a18cd1",
                            label: "Avg Visits/Agent",
                            value: deliveryAgentPerformance.length > 0
                              ? Math.round(
                                deliveryAgentPerformance.reduce((sum, agent) => sum + (agent.visit_count || 0), 0) /
                                deliveryAgentPerformance.length
                              )
                              : 0,
                            subLabel: "Average per agent",
                          },
                        ].map((item, index) => (
                          <div key={index} className="col-6 col-lg-4">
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

                      {/* Delivery Agent Performance Table */}
                      <div className="card border-0 shadow-sm">
                        <div className="card-header bg-white d-flex align-items-center justify-content-between">
                          <h6 className="mb-0 fw-bold">
                            <i className="isax isax-truck me-2 text-danger"></i>
                            Delivery Agent Performance Details
                          </h6>
                        </div>
                        <div className="card-body p-0">
                          <DataTable
                            columns={[
                              {
                                name: "Agent",
                                selector: row => row.employee_name,
                                sortable: true,
                                cell: row => (
                                  <div className="d-flex align-items-center gap-2">
                                    <img
                                      src={row.profile_pic ? `http://localhost:7000//uploads/profile/${row.profile_pic}` : "assets/img/profile.png"}
                                      alt=""
                                      className="rounded-circle"
                                      style={{ width: "40px", height: "40px", objectFit: "cover" }}
                                      onError={(e) => e.currentTarget.src = "assets/img/profile.png"}
                                    />
                                    <div>
                                      <div className="fw-medium">{row.employee_name || row.name || row.employeeName || "—"}</div>
                                      <small className="text-muted">{row.mobile || row.phone || "—"}</small>
                                    </div>
                                  </div>
                                ),
                              },
                              {
                                name: "Visits",
                                selector: row => row.visit_count || 0,
                                sortable: true,
                                center: true,
                                cell: row => (
                                  <span className="badge bg-danger bg-opacity-10 text-danger fs-6">
                                    {row.visit_count || 0}
                                  </span>
                                ),
                              },
                              {
                                name: "Action",
                                center: true,
                                width: "100px",
                                cell: row => (
                                  <button
                                    className="btn btn-sm btn-outline-primary"
                                    onClick={() => {
                                      setSelectedDeliveryAgent({ id: row.employee_id, name: row.employee_name });
                                      // Fetch detailed performance data
                                      fetchEmployeePerformance(row.employee_id, row.employee_name);
                                    }}
                                  >
                                    <i className="isax isax-eye me-1"></i>View
                                  </button>
                                ),
                              },
                            ]}
                            data={deliveryAgentPerformance}
                            pagination
                            paginationPerPage={10}
                            highlightOnHover
                            customStyles={customStyles}
                            noDataComponent={
                              <div className="text-center py-4 text-muted">
                                <i className="isax isax-truck fs-1 d-block mb-2 opacity-50"></i>
                                No delivery agents found
                              </div>
                            }
                          />
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}



            </div>
          </div>
          {/* TAB CONTENT END */}


          {/* CHECK-IN/OUT FILTER OFFCANVAS - SAME AS EMPLOYEE TAB */}
          <div className="offcanvas offcanvas-end" tabIndex="-1" id="checkin_filter_offcanvas">
            <div className="offcanvas-header">
              <h6 className="offcanvas-title">Filter Check-in/out Records</h6>
              <button type="button" className="btn-close" data-bs-dismiss="offcanvas"></button>
            </div>
            <div className="offcanvas-body">
              <form onSubmit={(e) => e.preventDefault()}>
                <div className="mb-3">
                  <label className="form-label small fw-semibold text-muted">Date Range</label>
                  <div className="d-flex gap-2">
                    <input type="date" className="form-control bg-light" />
                    <input type="date" className="form-control bg-light" />
                  </div>
                </div>
                <div className="mb-3">
                  <label className="form-label small fw-semibold text-muted">Employee</label>
                  <select className="form-select bg-light">
                    <option>All Employees</option>
                    <option>Amit Sharma</option>
                    <option>Priya Singh</option>
                    <option>Rahul Verma</option>
                    <option>Sneha Gupta</option>
                  </select>
                </div>
                <div className="mb-3">
                  <label className="form-label small fw-semibold text-muted">Status</label>
                  <select className="form-select bg-light">
                    <option>All Status</option>
                    <option>On Time</option>
                    <option>Late</option>
                    <option>Early Out</option>
                  </select>
                </div>
                <div className="d-flex justify-content-center mt-4 gap-2">
                  <button type="button" className="btn btn-outline-secondary w-50" onClick={() => alert("Filters Reset!")}>
                    Reset
                  </button>
                  <button type="button" className="btn btn-primary w-50" data-bs-dismiss="offcanvas">
                    Apply Filter
                  </button>
                </div>
              </form>
            </div>
          </div>


          {/* Sales Agent Details Modal */}
          {showSalesAgentModal && selectedSalesAgent && (
            <div
              className="modal fade show"
              style={{
                display: "block",
                background: "rgba(0,0,0,0.5)",
                zIndex: 9999,
              }}
            >
              <div className="modal-dialog modal-dialog-centered modal-xl">
                <div
                  className="modal-content border-0 shadow-lg"
                  style={{
                    borderRadius: "14px",
                    overflow: "hidden",
                  }}
                >
                  {/* HEADER */}
                  <div className="modal-header border-bottom-0 pb-0">
                    <div className="d-flex align-items-center gap-3">
                      <img
                        src={selectedSalesAgent.profile_pic ? `http://localhost:7000//uploads/profile/${selectedSalesAgent.profile_pic}` : "assets/img/profile.png"}
                        alt=""
                        className="rounded-circle"
                        style={{ width: "50px", height: "50px", objectFit: "cover" }}
                        onError={(e) => e.currentTarget.src = "assets/img/profile.png"}
                      />
                      <div>
                        <h5 className="fw-bold mb-0">
                          {selectedSalesAgent.name || selectedSalesAgent.employee_name}
                        </h5>
                        <p className="text-muted small mb-0">Sales Agent Performance Details</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn-close"
                      onClick={() => {
                        setShowSalesAgentModal(false);
                        setSelectedSalesAgent(null);
                        setSalesAgentPerformanceData(null);
                        // Cleanup backdrop
                        setTimeout(() => {
                          const backdrops = document.querySelectorAll('.modal-backdrop');
                          backdrops.forEach(backdrop => backdrop.remove());
                          document.body.classList.remove('modal-open');
                          document.body.style.overflow = '';
                          document.body.style.paddingRight = '';
                        }, 100);
                      }}
                      aria-label="Close"
                    ></button>
                  </div>

                  {/* BODY */}
                  <div className="modal-body p-4" style={{ maxHeight: "75vh", overflowY: "auto", background: "#f8fafc" }}>
                    {salesAgentPerformanceLoading ? (
                      <div className="text-center py-5">
                        <div className="spinner-border text-primary" role="status" style={{ width: "3rem", height: "3rem" }}></div>
                        <p className="mt-3 text-muted">Loading performance data...</p>
                      </div>
                    ) : salesAgentPerformanceData ? (
                      <>
                        {/* Premium Stats Cards Row */}
                        <div className="row g-3 mb-4">
                          {/* Customers Added Card */}
                          <div className="col-6 col-lg-3">
                            <div className="card h-100" style={{ borderRadius: "16px", border: "none", boxShadow: "rgba(0, 0, 0, 0.04) 0px 4px 12px", overflow: "hidden" }}>
                              <div className="card-body d-flex align-items-center gap-3 p-3">
                                <div className="d-flex align-items-center justify-content-center" style={{ width: "48px", height: "48px", borderRadius: "12px", background: "#dbeafe" }}>
                                  <i className="isax isax-people5" style={{ fontSize: "22px", color: "#3b82f6" }}></i>
                                </div>
                                <div>
                                  <h3 className="mb-0 fw-bold" style={{ color: "#3b82f6", fontSize: "22px" }}>{selectedSalesAgent.customersCount || 0}</h3>
                                  <span className="text-muted" style={{ fontSize: "13px" }}>Customers Added</span>
                                </div>
                              </div>
                            </div>
                          </div>
                          {/* Leads Generated Card */}
                          <div className="col-6 col-lg-3">
                            <div className="card h-100" style={{ borderRadius: "16px", border: "none", boxShadow: "rgba(0, 0, 0, 0.04) 0px 4px 12px" }}>
                              <div className="card-body d-flex align-items-center gap-3 p-3">
                                <div className="d-flex align-items-center justify-content-center" style={{ width: "48px", height: "48px", borderRadius: "12px", background: "#dcfce7" }}>
                                  <i className="isax isax-chart-21" style={{ fontSize: "22px", color: "#22C55E" }}></i>
                                </div>
                                <div>
                                  <h3 className="mb-0 fw-bold" style={{ color: "#22C55E", fontSize: "22px" }}>{selectedSalesAgent.leadsCount || 0}</h3>
                                  <span className="text-muted" style={{ fontSize: "13px" }}>Leads Generated</span>
                                </div>
                              </div>
                            </div>
                          </div>
                          {/* Shop Visits Card */}
                          <div className="col-6 col-lg-3">
                            <div className="card h-100" style={{ borderRadius: "16px", border: "none", boxShadow: "rgba(0, 0, 0, 0.04) 0px 4px 12px" }}>
                              <div className="card-body d-flex align-items-center gap-3 p-3">
                                <div className="d-flex align-items-center justify-content-center" style={{ width: "48px", height: "48px", borderRadius: "12px", background: "#fef3c7" }}>
                                  <i className="isax isax-shop" style={{ fontSize: "22px", color: "#F59E0B" }}></i>
                                </div>
                                <div>
                                  <h3 className="mb-0 fw-bold" style={{ color: "#F59E0B", fontSize: "22px" }}>{salesAgentPerformanceData?.shopVisits?.total_visits || 0}</h3>
                                  <span className="text-muted" style={{ fontSize: "13px" }}>Shop Visits</span>
                                </div>
                              </div>
                            </div>
                          </div>
                          {/* Target Card */}
                          <div className="col-6 col-lg-3">
                            <div className="card h-100" style={{ borderRadius: "16px", border: "none", boxShadow: "rgba(0, 0, 0, 0.04) 0px 4px 12px" }}>
                              <div className="card-body d-flex align-items-center gap-3 p-3">
                                <div className="d-flex align-items-center justify-content-center" style={{ width: "48px", height: "48px", borderRadius: "12px", background: "#e0e7ff" }}>
                                  <i className="isax isax-flag" style={{ fontSize: "22px", color: "#6366F1" }}></i>
                                </div>
                                <div>
                                  <h3 className="mb-0 fw-bold" style={{ color: "#6366F1", fontSize: "22px" }}>{salesAgentPerformanceData?.target?.target_visits || 0}</h3>
                                  <span className="text-muted" style={{ fontSize: "13px" }}>Monthly Target</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Achievement & Orders Row */}
                        <div className="row g-3 mb-4">
                          {/* Achievement Card */}
                          <div className="col-6 col-lg-3">
                            <div className="card h-100" style={{ borderRadius: "16px", border: "none", boxShadow: "rgba(0, 0, 0, 0.04) 0px 4px 12px" }}>
                              <div className="card-body d-flex align-items-center gap-3 p-3">
                                <div className="d-flex align-items-center justify-content-center" style={{ width: "48px", height: "48px", borderRadius: "12px", background: ((salesAgentPerformanceData?.shopVisits?.total_visits || 0) / (salesAgentPerformanceData?.target?.target_visits || 1)) * 100 >= 100 ? "#dcfce7" : "#fef3c7" }}>
                                  <i className="isax isax-medal-star" style={{ fontSize: "22px", color: ((salesAgentPerformanceData?.shopVisits?.total_visits || 0) / (salesAgentPerformanceData?.target?.target_visits || 1)) * 100 >= 100 ? "#22C55E" : "#F59E0B" }}></i>
                                </div>
                                <div>
                                  <h3 className="mb-0 fw-bold" style={{ color: ((salesAgentPerformanceData?.shopVisits?.total_visits || 0) / (salesAgentPerformanceData?.target?.target_visits || 1)) * 100 >= 100 ? "#22C55E" : "#F59E0B", fontSize: "22px" }}>
                                    {salesAgentPerformanceData?.target?.target_visits ? Math.round(((salesAgentPerformanceData?.shopVisits?.total_visits || 0) / salesAgentPerformanceData.target.target_visits) * 100) : 0}%
                                  </h3>
                                  <span className="text-muted" style={{ fontSize: "13px" }}>Achievement</span>
                                </div>
                              </div>
                            </div>
                          </div>
                          {/* Orders Card */}
                          <div className="col-6 col-lg-3">
                            <div className="card h-100" style={{ borderRadius: "16px", border: "none", boxShadow: "rgba(0, 0, 0, 0.04) 0px 4px 12px" }}>
                              <div className="card-body d-flex align-items-center gap-3 p-3">
                                <div className="d-flex align-items-center justify-content-center" style={{ width: "48px", height: "48px", borderRadius: "12px", background: "#fee2e2" }}>
                                  <i className="isax isax-shopping-cart" style={{ fontSize: "22px", color: "#EF4444" }}></i>
                                </div>
                                <div>
                                  <h3 className="mb-0 fw-bold" style={{ color: "#EF4444", fontSize: "22px" }}>{salesAgentPerformanceData?.orders?.total_orders || 0}</h3>
                                  <span className="text-muted" style={{ fontSize: "13px" }}>Orders</span>
                                </div>
                              </div>
                            </div>
                          </div>
                          {/* Total Activity Card */}
                          <div className="col-6 col-lg-3">
                            <div className="card h-100" style={{ borderRadius: "16px", border: "none", boxShadow: "rgba(0, 0, 0, 0.04) 0px 4px 12px" }}>
                              <div className="card-body d-flex align-items-center gap-3 p-3">
                                <div className="d-flex align-items-center justify-content-center" style={{ width: "48px", height: "48px", borderRadius: "12px", background: "#e0f2fe" }}>
                                  <i className="isax isax-chart-2" style={{ fontSize: "22px", color: "#0EA5E9" }}></i>
                                </div>
                                <div>
                                  <h3 className="mb-0 fw-bold" style={{ color: "#0EA5E9", fontSize: "22px" }}>
                                    {(selectedSalesAgent.customersCount || 0) + (selectedSalesAgent.leadsCount || 0)}
                                  </h3>
                                  <span className="text-muted" style={{ fontSize: "13px" }}>Total Activity</span>
                                </div>
                              </div>
                            </div>
                          </div>
                          {/* Expense Card */}
                          <div className="col-6 col-lg-3">
                            <div className="card h-100" style={{ borderRadius: "16px", border: "none", boxShadow: "rgba(0, 0, 0, 0.04) 0px 4px 12px" }}>
                              <div className="card-body d-flex align-items-center gap-3 p-3">
                                <div className="d-flex align-items-center justify-content-center" style={{ width: "48px", height: "48px", borderRadius: "12px", background: "#fef3c7" }}>
                                  <i className="isax isax-receipt-2" style={{ fontSize: "22px", color: "#F59E0B" }}></i>
                                </div>
                                <div>
                                  <h3 className="mb-0 fw-bold" style={{ color: "#F59E0B", fontSize: "18px" }}>
                                    ₹{Number(salesAgentPerformanceData?.expenseSummary?.total_amount || 0).toLocaleString('en-IN')}
                                  </h3>
                                  <span className="text-muted" style={{ fontSize: "13px" }}>Expenses</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Target Progress Card with Chart */}
                        {salesAgentPerformanceData?.target && (
                          <div className="card mb-4" style={{ borderRadius: "16px", border: "none", boxShadow: "rgba(0, 0, 0, 0.04) 0px 4px 12px" }}>
                            <div className="card-header bg-white" style={{ borderBottom: "1px solid #e5e7eb", borderRadius: "16px 16px 0 0" }}>
                              <h6 className="mb-0 fw-bold">
                                <i className="isax isax-flag me-2 text-primary"></i>
                                Target Progress
                              </h6>
                            </div>
                            <div className="card-body">
                              <div className="row align-items-center">
                                <div className="col-md-8">
                                  {/* Large Progress Bar */}
                                  <div className="mb-3">
                                    <div className="d-flex justify-content-between mb-2">
                                      <span className="text-muted small">Progress</span>
                                      <span className="fw-bold" style={{ color: "#6366F1" }}>
                                        {salesAgentPerformanceData.shopVisits?.total_visits || 0} / {salesAgentPerformanceData.target?.target_visits || 0} Visits
                                      </span>
                                    </div>
                                    <div className="progress" style={{ height: "12px", borderRadius: "6px", backgroundColor: "#e5e7eb" }}>
                                      <div
                                        className="progress-bar"
                                        role="progressbar"
                                        style={{
                                          width: `${Math.min(((salesAgentPerformanceData.shopVisits?.total_visits || 0) / (salesAgentPerformanceData.target?.target_visits || 1)) * 100, 100)}%`,
                                          borderRadius: "6px",
                                          background: ((salesAgentPerformanceData.shopVisits?.total_visits || 0) / (salesAgentPerformanceData.target?.target_visits || 1)) * 100 >= 100 ? "#22C55E" : "#6366F1"
                                        }}
                                      ></div>
                                    </div>
                                  </div>
                                  {/* Remaining */}
                                  <div className="d-flex gap-4">
                                    <div className="text-center">
                                      <div className="fw-bold fs-3 text-success">{salesAgentPerformanceData.shopVisits?.total_visits || 0}</div>
                                      <small className="text-muted">Completed</small>
                                    </div>
                                    <div className="text-center">
                                      <div className="fw-bold fs-3 text-warning">{Math.max(0, (salesAgentPerformanceData.target?.target_visits || 0) - (salesAgentPerformanceData.shopVisits?.total_visits || 0))}</div>
                                      <small className="text-muted">Remaining</small>
                                    </div>
                                    <div className="text-center">
                                      <div className="fw-bold fs-3 text-primary">{salesAgentPerformanceData.target?.target_visits || 0}</div>
                                      <small className="text-muted">Target</small>
                                    </div>
                                  </div>
                                </div>
                                <div className="col-md-4 text-center">
                                  {/* Circular Progress Indicator */}
                                  <div className="position-relative d-inline-flex align-items-center justify-content-center" style={{ width: "120px", height: "120px" }}>
                                    <ResponsiveContainer width="100%" height="100%">
                                      <PieChart>
                                        <Pie
                                          data={[
                                            { value: salesAgentPerformanceData.shopVisits?.total_visits || 0 },
                                            { value: Math.max(0, (salesAgentPerformanceData.target?.target_visits || 0) - (salesAgentPerformanceData.shopVisits?.total_visits || 0)) }
                                          ]}
                                          cx="50%"
                                          cy="50%"
                                          innerRadius={35}
                                          outerRadius={50}
                                          startAngle={90}
                                          endAngle={-270}
                                          dataKey="value"
                                        >
                                          <Cell fill="#6366F1" />
                                          <Cell fill="#e5e7eb" />
                                        </Pie>
                                      </PieChart>
                                    </ResponsiveContainer>
                                    <div className="position-absolute" style={{ fontSize: "18px", fontWeight: "bold", color: "#6366F1" }}>
                                      {salesAgentPerformanceData.target?.target_visits ? Math.round(((salesAgentPerformanceData.shopVisits?.total_visits || 0) / salesAgentPerformanceData.target.target_visits) * 100) : 0}%
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Recent Shop Visits Table */}
                        {(salesAgentPerformanceData?.recentShopVisits || []).length > 0 && (
                          <div className="card mb-4" style={{ borderRadius: "16px", border: "none", boxShadow: "rgba(0, 0, 0, 0.04) 0px 4px 12px" }}>
                            <div className="card-header bg-white d-flex align-items-center justify-content-between" style={{ borderBottom: "1px solid #e5e7eb", borderRadius: "16px 16px 0 0" }}>
                              <h6 className="mb-0 fw-bold">
                                <i className="isax isax-location me-2 text-success"></i>
                                Recent Shop Visits
                              </h6>
                              <span className="badge bg-success-light text-success">
                                {salesAgentPerformanceData.shopVisits?.total_visits || 0} Total
                              </span>
                            </div>
                            <div className="card-body p-0">
                              <div className="table-responsive" style={{ maxHeight: "250px" }}>
                                <table className="table table-hover mb-0" style={{ fontSize: "14px" }}>
                                  <thead className="table-light sticky-top">
                                    <tr>
                                      <th style={{ fontWeight: 600, padding: "12px 16px", textTransform: "capitalize" }}>Shop/Lead</th>
                                      <th style={{ fontWeight: 600, textTransform: "capitalize" }}>Date</th>
                                      <th style={{ fontWeight: 600, textTransform: "capitalize" }}>Check In</th>
                                      <th style={{ fontWeight: 600, textTransform: "capitalize" }}>Check Out</th>
                                      <th style={{ fontWeight: 600, textTransform: "capitalize" }}>Purpose</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {(salesAgentPerformanceData.recentShopVisits || []).slice(0, 10).map((visit, idx) => (
                                      <tr key={idx}>
                                        <td style={{ padding: "10px 16px" }}>
                                          <div className="d-flex align-items-center gap-2">
                                            <div className="d-flex align-items-center justify-content-center" style={{ width: "32px", height: "32px", borderRadius: "8px", background: "#dcfce7" }}>
                                              <i className="isax isax-shop text-success" style={{ fontSize: "14px" }}></i>
                                            </div>
                                            <span className="fw-medium">{visit.shop_name || visit.lead_name || "—"}</span>
                                          </div>
                                        </td>
                                        <td>{visit.visit_date || visit.check_in_time?.split(' ')[0] || "—"}</td>
                                        <td><span className="badge bg-success-light text-success">{visit.check_in_time?.split(' ')[1] || visit.check_in_time || "—"}</span></td>
                                        <td><span className="badge bg-danger-light text-danger">{visit.check_out_time?.split(' ')[1] || visit.check_out_time || "Pending"}</span></td>
                                        <td><span className="text-muted">{visit.purpose || "Visit"}</span></td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Expense Claims */}
                        {(salesAgentPerformanceData?.expenses || []).length > 0 && (
                          <div className="card mb-4" style={{ borderRadius: "16px", border: "none", boxShadow: "rgba(0, 0, 0, 0.04) 0px 4px 12px" }}>
                            <div className="card-header bg-white d-flex align-items-center justify-content-between" style={{ borderBottom: "1px solid #e5e7eb", borderRadius: "16px 16px 0 0" }}>
                              <h6 className="mb-0 fw-bold">
                                <i className="isax isax-receipt-2 me-2 text-warning"></i>
                                Recent Expense Claims
                              </h6>
                              <span className="badge bg-warning-light text-warning">
                                ₹{Number(salesAgentPerformanceData.expenseSummary?.total_amount || 0).toLocaleString('en-IN')} Total
                              </span>
                            </div>
                            <div className="card-body p-0">
                              <div className="table-responsive" style={{ maxHeight: "200px" }}>
                                <table className="table table-hover mb-0" style={{ fontSize: "14px" }}>
                                  <thead className="table-light sticky-top">
                                    <tr>
                                      <th style={{ fontWeight: 600, padding: "12px 16px", textTransform: "capitalize" }}>Date</th>
                                      <th style={{ fontWeight: 600, textTransform: "capitalize" }}>Category</th>
                                      <th style={{ fontWeight: 600, textTransform: "capitalize" }}>Amount</th>
                                      <th style={{ fontWeight: 600, textTransform: "capitalize" }}>Status</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {(salesAgentPerformanceData.expenses || []).slice(0, 5).map((exp, idx) => (
                                      <tr key={idx}>
                                        <td style={{ padding: "10px 16px" }}>{exp.expense_date || "—"}</td>
                                        <td>{exp.category || "—"}</td>
                                        <td className="fw-bold text-success">₹{(exp.amount || 0).toLocaleString('en-IN')}</td>
                                        <td>
                                          <span className={`badge ${exp.status === 'approved' ? 'bg-success' : exp.status === 'pending' ? 'bg-warning text-dark' : 'bg-danger'}`}>
                                            {exp.status}
                                          </span>
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Tabs for Customers and Leads */}
                        <ul className="nav nav-tabs mb-3" role="tablist">
                          <li className="nav-item" role="presentation">
                            <button
                              className="nav-link active"
                              id="customers-tab"
                              data-bs-toggle="tab"
                              data-bs-target="#customers"
                              type="button"
                              role="tab"
                            >
                              <i className="isax isax-people5 me-2"></i>
                              Customers ({selectedSalesAgent.customersCount || 0})
                            </button>
                          </li>
                          <li className="nav-item" role="presentation">
                            <button
                              className="nav-link"
                              id="leads-tab"
                              data-bs-toggle="tab"
                              data-bs-target="#leads"
                              type="button"
                              role="tab"
                            >
                              <i className="isax isax-chart-21 me-2"></i>
                              Leads ({selectedSalesAgent.leadsCount || 0})
                            </button>
                          </li>
                        </ul>

                        <div className="tab-content">
                          {/* Customers Tab */}
                          <div className="tab-pane fade show active" id="customers" role="tabpanel">
                            <div className="card border-0 shadow-sm">
                              <div className="card-body p-0">
                                <DataTable
                                  columns={[
                                    {
                                      name: "Customer Name",
                                      selector: row => row.name || "—",
                                      sortable: true,
                                    },
                                    {
                                      name: "Mobile",
                                      selector: row => row.phone || row.mobile || "—",
                                      sortable: true,
                                    },
                                    {
                                      name: "Email",
                                      selector: row => row.email || "—",
                                      sortable: true,
                                    },
                                    {
                                      name: "Address",
                                      selector: row => row.address || "—",
                                      sortable: true,
                                    },
                                    {
                                      name: "City",
                                      selector: row => row.city || "—",
                                      sortable: true,
                                    },
                                    {
                                      name: "Created Date",
                                      selector: row => row.created_at ? new Date(row.created_at).toLocaleDateString("en-IN") : "—",
                                      sortable: true,
                                    },
                                  ]}
                                  data={salesAgentPerformanceData.customers || []}
                                  pagination
                                  paginationPerPage={10}
                                  highlightOnHover
                                  customStyles={customStyles}
                                  noDataComponent={
                                    <div className="text-center py-4 text-muted">
                                      <i className="isax isax-people5 fs-1 d-block mb-2 opacity-50"></i>
                                      No customers found
                                    </div>
                                  }
                                />
                              </div>
                            </div>
                          </div>

                          {/* Leads Tab */}
                          <div className="tab-pane fade" id="leads" role="tabpanel">
                            <div className="card border-0 shadow-sm">
                              <div className="card-body p-0">
                                <DataTable
                                  columns={[
                                    {
                                      name: "Shop Name",
                                      selector: row => row.shop_name || "—",
                                      sortable: true,
                                    },
                                    {
                                      name: "Person Name",
                                      selector: row => row.person_name || "—",
                                      sortable: true,
                                    },
                                    {
                                      name: "Phone",
                                      selector: row => row.phone || "—",
                                      sortable: true,
                                    },
                                    {
                                      name: "Email",
                                      selector: row => row.email || "—",
                                      sortable: true,
                                    },
                                    {
                                      name: "Status",
                                      selector: row => row.status || "—",
                                      sortable: true,
                                      cell: row => (
                                        <span className={`badge ${row.status === "Converted" ? "bg-success" :
                                          row.status === "New" ? "bg-primary" :
                                            row.status === "Follow Up" ? "bg-warning" :
                                              "bg-secondary"
                                          }`}>
                                          {row.status || "—"}
                                        </span>
                                      ),
                                    },
                                    {
                                      name: "Created Date",
                                      selector: row => row.created_at ? new Date(row.created_at).toLocaleDateString("en-IN") : "—",
                                      sortable: true,
                                    },
                                  ]}
                                  data={salesAgentPerformanceData.leads || []}
                                  pagination
                                  paginationPerPage={10}
                                  highlightOnHover
                                  customStyles={customStyles}
                                  noDataComponent={
                                    <div className="text-center py-4 text-muted">
                                      <i className="isax isax-chart-21 fs-1 d-block mb-2 opacity-50"></i>
                                      No leads found
                                    </div>
                                  }
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="text-center py-5 text-muted">
                        <i className="isax isax-warning-2 fs-1 d-block mb-2 opacity-50"></i>
                        Performance data not available for this agent
                      </div>
                    )}
                  </div>

                  {/* FOOTER */}
                  <div className="modal-footer bg-white border-top-0" style={{ borderRadius: "0 0 14px 14px" }}>
                    <button
                      type="button"
                      className="btn btn-outline-white px-4"
                      onClick={() => {
                        setShowSalesAgentModal(false);
                        setSelectedSalesAgent(null);
                        setSalesAgentPerformanceData(null);
                        // Cleanup backdrop
                        setTimeout(() => {
                          const backdrops = document.querySelectorAll('.modal-backdrop');
                          backdrops.forEach(backdrop => backdrop.remove());
                          document.body.classList.remove('modal-open');
                          document.body.style.overflow = '';
                          document.body.style.paddingRight = '';
                        }, 100);
                      }}
                    >
                      Close
                    </button>
                    {salesAgentPerformanceData && (
                      <button
                        type="button"
                        className="btn btn-primary px-4"
                        onClick={() => navigate(`/viewAttendance?employeeId=${selectedSalesAgent.id || selectedSalesAgent.employee_id}`)}
                      >
                        <i className="isax isax-calendar-1 me-2"></i>
                        View Full Calendar
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Detailed Employee Logs view modal */}
          {
            selectedEmployee && (
              <div
                className="modal fade show"
                style={{
                  display: "block",
                  background: "rgba(0,0,0,0.5)",
                  zIndex: 9999,
                }}
              >
                <div className="modal-dialog modal-dialog-centered modal-lg">
                  <div
                    className="modal-content border-0 shadow-lg"
                    style={{
                      borderRadius: "14px",
                      overflow: "hidden",
                    }}
                  >
                    {/* BODY */}
                    <div className="modal-body p-4" style={{ paddingBottom: "20px" }}>

                      {/* EMPLOYEE HEADER */}
                      <div className="d-flex justify-content-between align-items-center mb-3">

                        <div className="d-flex align-items-center gap-3">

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
                            <i className="fa-solid fa-user-tie"></i>
                          </div>

                          <div>
                            <h6 className="fw-semibold mb-0" >
                              {selectedEmployee.employee_name}
                            </h6>
                          </div>
                        </div>
                        <button
                          className="btn p-0"
                          onClick={() => setSelectedEmployee(null)}
                          style={{ width: "36px", height: "36px" }}
                        >
                          <i className="fa-solid fa-xmark" style={{ fontSize: "25px" }}></i>
                        </button>

                      </div>

                      <hr style={{ marginTop: "6px", marginBottom: "14px" }} />

                      {/* ---------------------------------------------------------------- */}
                      {/*                     PREMIUM SUMMARY CARDS                        */}
                      {/* ---------------------------------------------------------------- */}

                      <div className="row g-6 mb-6">

                        {/* CARD 1 - LAST VISIT */}
                        <div className="col-sm-6 d-flex">
                          <div
                            className="card overflow-hidden z-1 flex-fill"
                            style={{
                              border: "1px solid #e5e7eb",
                              boxShadow: "0 2px 6px rgba(0,0,0,0.06)",
                            }}
                          >
                            <div className="card-body position-relative">

                              {/* HEADER */}
                              <div className="d-flex align-items-start justify-content-between">
                                <div>
                                  <p className="mb-1 text-muted">Last Visit</p>
                                  <h6 className="fs-16 fw-semibold">
                                    {new Date(selectedEmployee.date_time).toLocaleDateString("en-IN", {
                                      day: "numeric",
                                      month: "short",
                                    })}
                                  </h6>
                                </div>

                                {/* ICON */}
                                <div
                                  className="d-flex align-items-center justify-content-center"
                                  style={{
                                    width: "46px",
                                    height: "46px",
                                    borderRadius: "50%",
                                    background: "#6366F1",
                                  }}
                                >
                                  <i className="isax isax-calendar-2 text-white fs-16"></i>
                                </div>
                              </div>

                            </div>

                            {/* BG WAVE */}
                            <img
                              src="/assets/img/bg/card-bg-04.svg"
                              alt="bg"
                              className="position-absolute bottom-0 end-0"
                              style={{
                                width: "110px",
                                opacity: 0.55,
                                zIndex: 2,
                                pointerEvents: "none",
                              }}
                            />
                          </div>
                        </div>

                        {/* CARD 2 - TOTAL LOGS */}
                        <div className="col-sm-6 d-flex">
                          <div
                            className="card overflow-hidden z-1 flex-fill"
                            style={{
                              border: "1px solid #e5e7eb",
                              boxShadow: "0 2px 6px rgba(0,0,0,0.06)",
                            }}
                          >
                            <div className="card-body position-relative">

                              {/* HEADER */}
                              <div className="d-flex align-items-start justify-content-between">
                                <div>
                                  <p className="mb-1 text-muted">Total Logs</p>
                                  <h6 className="fs-16 fw-semibold">{selectedEmployee.visit_logs}</h6>
                                </div>

                                {/* ICON */}
                                <div
                                  className="d-flex align-items-center justify-content-center"
                                  style={{
                                    width: "46px",
                                    height: "46px",
                                    borderRadius: "50%",
                                    background: "#16A34A",
                                  }}
                                >
                                  <i className="isax isax-document-text text-white fs-16"></i>
                                </div>
                              </div>

                            </div>

                            {/* BG WAVE */}
                            <img
                              src="/assets/img/bg/card-bg-05.svg"
                              alt="bg"
                              className="position-absolute bottom-0 end-0"
                              style={{
                                width: "110px",
                                opacity: 0.55,
                                zIndex: 2,
                                pointerEvents: "none",
                              }}
                            />
                          </div>
                        </div>

                      </div>

                      {/* ---------------------------------------------------------------- */}
                      {/*                   3 COLUMN GRID (DETAIL CARDS)                  */}
                      {/* ---------------------------------------------------------------- */}

                      <div className="row g-3 mb-2">

                        {[
                          { label: "Status", value: selectedEmployee.status, type: "status", icon: "isax isax-tick-circle isax-outline" },
                          { label: "Dealer", value: selectedEmployee.dealer, icon: "isax-building-3" },
                          { label: "Region", value: selectedEmployee.region, icon: "isax-map" },
                          { label: "City", value: selectedEmployee.city, icon: "isax-location" },
                          { label: "Route", value: selectedEmployee.route, icon: "isax-routing-2" },
                          { label: "Purpose", value: selectedEmployee.purpose, icon: "isax-task-square" },
                          { label: "Mode", value: selectedEmployee.mode, icon: "isax-car" },
                        ].map((item, i) => (
                          <div className="col-4" key={i}>
                            <div
                              style={{
                                background: "#f8f9ff",
                                borderLeft: `4px solid #34495e`,
                                padding: "8px",
                                borderRadius: "8px",
                                height: "100%"
                              }}
                            >
                              <small className="text-muted small fw-semibold">{item.label}</small>

                              {item.type === "status" ? (
                                <div className="d-flex align-items-center mt-1">
                                  <i
                                    className={`isax ${item.icon}`}
                                    style={{ color: "#34495e", marginRight: "6px", fontSize: "16px" }}
                                  ></i>
                                  <span
                                    className={`badge fw-bold px-2 py-1 ${selectedEmployee.status === "Active"
                                      ? "bg-success-subtle text-success"
                                      : "bg-danger-subtle text-danger"
                                      }`}
                                    style={{ fontSize: "11px", borderRadius: "4px" }}
                                  >
                                    {selectedEmployee.status}
                                  </span>
                                </div>
                              ) : (
                                <div className="d-flex align-items-center mt-1">
                                  <i
                                    className={`isax ${item.icon}`}
                                    style={{ color: "#34495e", marginRight: "6px", fontSize: "16px" }}
                                  ></i>
                                  <span className="fw-semibold" style={{ fontSize: "13px" }}>
                                    {item.value || "--"}
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                        ))}

                      </div>

                    </div>
                  </div>
                </div>
              </div>
            )
          }

          {/* EMPLOYEE FILTER OFFCANVAS */}
          <div className="offcanvas offcanvas-end" tabIndex="-1" id="employee_filter_offcanvas">
            <div className="offcanvas-header">
              <h6 className="offcanvas-title">Filter Records</h6>
              <button type="button" className="btn-close" data-bs-dismiss="offcanvas"></button>
            </div>
            <div className="offcanvas-body">
              <form onSubmit={(e) => e.preventDefault()}>
                <div className="mb-3">
                  <label className="form-label small fw-semibold text-muted">Date Range</label>
                  <div className="d-flex gap-2">
                    <input type="date" className="form-control bg-light" value={filters.dateFrom} onChange={(e) => handleChange("dateFrom", e.target.value)} />
                    <input type="date" className="form-control bg-light" value={filters.dateTo} onChange={(e) => handleChange("dateTo", e.target.value)} />
                  </div>
                </div>
                {[
                  ["Region", "region"], ["Status", "status"], ["Dealer", "dealer"], ["Category", "category"],
                  ["Purpose", "purpose"], ["Mode", "mode"], ["City", "city"], ["Route", "route"]
                ].map(([label, key], i) => (
                  <div className="mb-3" key={i}>
                    <label className="form-label small fw-semibold text-muted">{label}</label>
                    <select className="form-select bg-light" value={filters[key]} onChange={(e) => handleChange(key, e.target.value)}>
                      <option value="">All {label}s</option>
                      {getOptions(key).map((v) => (<option key={v}>{v}</option>))}
                    </select>
                  </div>
                ))}
                <div className="d-flex justify-content-center mt-4">
                  <button type="button" className="btn btn-outline-secondary me-2 w-50" onClick={resetFilters}>Reset</button>
                  <button type="button" className="btn btn-primary w-50" data-bs-dismiss="offcanvas">Apply</button>
                </div>
              </form>
            </div>
          </div>
        </div>
        {/* Modal & Offcanvas */}
        {/* SUPER PREMIUM MODAL – COMPACT SIZE + BIG VISIBLE ICONS */}
        {/* ULTRA COMPACT SQUARE MODAL – 2025 PREMIUM STYLE */}

        {/* ============ EMPLOYEE PERFORMANCE XL MODAL (PREMIUM REDESIGNED) ============ */}
        {
          showEmpModal && (
            <div className="modal fade show d-block" style={{ background: "rgba(0,0,0,0.5)", backdropFilter: "blur(4px)" }} onClick={closeEmpModal}>
              <div className="modal-dialog modal-xl modal-dialog-centered modal-dialog-scrollable" onClick={(e) => e.stopPropagation()}>
                <div className="modal-content" style={{ borderRadius: "20px", border: "none", boxShadow: "rgba(0, 0, 0, 0.15) 0px 25px 50px -12px" }}>
                  {/* Clean Simple Header */}
                  <div className="modal-header border-bottom" style={{ background: "#fff", borderRadius: "20px 20px 0 0", padding: "20px 24px" }}>
                    <div className="d-flex align-items-center gap-3">
                      <div className="d-flex align-items-center justify-content-center" style={{ width: "50px", height: "50px", borderRadius: "14px", background: "#f0f5ff" }}>
                        <i className="isax isax-chart-21" style={{ fontSize: "24px", color: "#667eea" }}></i>
                      </div>
                      <div>
                        <h5 className="mb-0 fw-bold" style={{ fontSize: "18px" }}>{selectedPerfEmployee?.name || "Employee"}</h5>
                        <small className="text-muted">Performance Dashboard</small>
                      </div>
                    </div>
                    <button type="button" className="btn-close" onClick={closeEmpModal}></button>
                  </div>

                  <div className="modal-body" style={{ maxHeight: "75vh", overflowY: "auto", padding: "24px", background: "#f8fafc" }}>
                    {empPerformanceLoading ? (
                      <div className="text-center py-5">
                        <div className="spinner-border text-primary" role="status" style={{ width: "3rem", height: "3rem" }}></div>
                        <p className="mt-3 text-muted">Loading performance data...</p>
                      </div>
                    ) : empPerformanceData ? (
                      <>
                        {/* Premium Stats Cards Row */}
                        <div className="row g-3 mb-4">
                          {/* Shop Visits Card */}
                          <div className="col-6 col-lg-3">
                            <div className="card h-100" style={{ borderRadius: "16px", border: "none", boxShadow: "rgba(0, 0, 0, 0.04) 0px 4px 12px", overflow: "hidden" }}>
                              <div className="card-body d-flex align-items-center gap-3 p-3">
                                <div className="d-flex align-items-center justify-content-center" style={{ width: "48px", height: "48px", borderRadius: "12px", background: "#dcfce7" }}>
                                  <i className="isax isax-shop" style={{ fontSize: "22px", color: "#22C55E" }}></i>
                                </div>
                                <div>
                                  <h3 className="mb-0 fw-bold" style={{ color: "#22C55E", fontSize: "22px" }}>{empPerformanceData.shopVisits?.total_visits || 0}</h3>
                                  <span className="text-muted" style={{ fontSize: "13px" }}>Shop Visits</span>
                                </div>
                              </div>
                            </div>
                          </div>
                          {/* Target Card */}
                          <div className="col-6 col-lg-3">
                            <div className="card h-100" style={{ borderRadius: "16px", border: "none", boxShadow: "rgba(0, 0, 0, 0.04) 0px 4px 12px" }}>
                              <div className="card-body d-flex align-items-center gap-3 p-3">
                                <div className="d-flex align-items-center justify-content-center" style={{ width: "48px", height: "48px", borderRadius: "12px", background: "#e0e7ff" }}>
                                  <i className="isax isax-flag" style={{ fontSize: "22px", color: "#6366F1" }}></i>
                                </div>
                                <div>
                                  <h3 className="mb-0 fw-bold" style={{ color: "#6366F1", fontSize: "22px" }}>{empPerformanceData.target?.target_visits || 0}</h3>
                                  <span className="text-muted" style={{ fontSize: "13px" }}>Monthly Target</span>
                                </div>
                              </div>
                            </div>
                          </div>
                          {/* Achievement Card */}
                          <div className="col-6 col-lg-3">
                            <div className="card h-100" style={{ borderRadius: "16px", border: "none", boxShadow: "rgba(0, 0, 0, 0.04) 0px 4px 12px" }}>
                              <div className="card-body d-flex align-items-center gap-3 p-3">
                                <div className="d-flex align-items-center justify-content-center" style={{ width: "48px", height: "48px", borderRadius: "12px", background: ((empPerformanceData.shopVisits?.total_visits || 0) / (empPerformanceData.target?.target_visits || 1)) * 100 >= 100 ? "#dcfce7" : "#fef3c7" }}>
                                  <i className="isax isax-medal-star" style={{ fontSize: "22px", color: ((empPerformanceData.shopVisits?.total_visits || 0) / (empPerformanceData.target?.target_visits || 1)) * 100 >= 100 ? "#22C55E" : "#F59E0B" }}></i>
                                </div>
                                <div>
                                  <h3 className="mb-0 fw-bold" style={{ color: ((empPerformanceData.shopVisits?.total_visits || 0) / (empPerformanceData.target?.target_visits || 1)) * 100 >= 100 ? "#22C55E" : "#F59E0B", fontSize: "22px" }}>
                                    {empPerformanceData.target?.target_visits ? Math.round(((empPerformanceData.shopVisits?.total_visits || 0) / empPerformanceData.target.target_visits) * 100) : 0}%
                                  </h3>
                                  <span className="text-muted" style={{ fontSize: "13px" }}>Achievement</span>
                                </div>
                              </div>
                            </div>
                          </div>
                          {/* Expenses Card */}
                          <div className="col-6 col-lg-3">
                            <div className="card h-100" style={{ borderRadius: "16px", border: "none", boxShadow: "rgba(0, 0, 0, 0.04) 0px 4px 12px" }}>
                              <div className="card-body d-flex align-items-center gap-3 p-3">
                                <div className="d-flex align-items-center justify-content-center" style={{ width: "48px", height: "48px", borderRadius: "12px", background: "#fee2e2" }}>
                                  <i className="isax isax-wallet" style={{ fontSize: "22px", color: "#EF4444" }}></i>
                                </div>
                                <div>
                                  <h3 className="mb-0 fw-bold" style={{ color: "#EF4444", fontSize: "22px" }}>₹{Number(empPerformanceData.expenseSummary?.total_amount || 0).toLocaleString('en-IN')}</h3>
                                  <span className="text-muted" style={{ fontSize: "13px" }}>Expenses</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Sales Target Progress Section */}
                        <div className="card mb-4" style={{ borderRadius: "16px", border: "none", boxShadow: "rgba(0, 0, 0, 0.04) 0px 4px 12px" }}>
                          <div className="card-header bg-white d-flex align-items-center justify-content-between" style={{ borderBottom: "1px solid #e5e7eb", borderRadius: "16px 16px 0 0" }}>
                            <h6 className="mb-0 fw-bold">
                              <i className="isax isax-chart me-2 text-primary"></i>
                              Sales Target Performance
                            </h6>
                            <span className="badge bg-primary-light text-primary">This Month</span>
                          </div>
                          <div className="card-body">
                            <div className="row align-items-center">
                              <div className="col-md-8">
                                {/* Large Progress Bar */}
                                <div className="mb-3">
                                  <div className="d-flex justify-content-between mb-2">
                                    <span className="text-muted small">Progress</span>
                                    <span className="fw-bold" style={{ color: "#6366F1" }}>
                                      {empPerformanceData.shopVisits?.total_visits || 0} / {empPerformanceData.target?.target_visits || 0} Visits
                                    </span>
                                  </div>
                                  <div className="progress" style={{ height: "12px", borderRadius: "6px", backgroundColor: "#e5e7eb" }}>
                                    <div
                                      className="progress-bar"
                                      role="progressbar"
                                      style={{
                                        width: `${Math.min(((empPerformanceData.shopVisits?.total_visits || 0) / (empPerformanceData.target?.target_visits || 1)) * 100, 100)}%`,
                                        borderRadius: "6px",
                                        background: ((empPerformanceData.shopVisits?.total_visits || 0) / (empPerformanceData.target?.target_visits || 1)) * 100 >= 100 ? "#22C55E" : "#6366F1"
                                      }}
                                    ></div>
                                  </div>
                                </div>
                                {/* Remaining */}
                                <div className="d-flex gap-4">
                                  <div className="text-center">
                                    <div className="fw-bold fs-3 text-success">{empPerformanceData.shopVisits?.total_visits || 0}</div>
                                    <small className="text-muted">Completed</small>
                                  </div>
                                  <div className="text-center">
                                    <div className="fw-bold fs-3 text-warning">{Math.max(0, (empPerformanceData.target?.target_visits || 0) - (empPerformanceData.shopVisits?.total_visits || 0))}</div>
                                    <small className="text-muted">Remaining</small>
                                  </div>
                                  <div className="text-center">
                                    <div className="fw-bold fs-3 text-primary">{empPerformanceData.target?.target_visits || 0}</div>
                                    <small className="text-muted">Target</small>
                                  </div>
                                </div>
                              </div>
                              <div className="col-md-4 text-center">
                                {/* Circular Progress Indicator */}
                                <div className="position-relative d-inline-flex align-items-center justify-content-center" style={{ width: "120px", height: "120px" }}>
                                  <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                      <Pie
                                        data={[
                                          { value: empPerformanceData.shopVisits?.total_visits || 0 },
                                          { value: Math.max(0, (empPerformanceData.target?.target_visits || 0) - (empPerformanceData.shopVisits?.total_visits || 0)) }
                                        ]}
                                        cx="50%"
                                        cy="50%"
                                        innerRadius={35}
                                        outerRadius={50}
                                        startAngle={90}
                                        endAngle={-270}
                                        dataKey="value"
                                      >
                                        <Cell fill="#6366F1" />
                                        <Cell fill="#e5e7eb" />
                                      </Pie>
                                    </PieChart>
                                  </ResponsiveContainer>
                                  <div className="position-absolute" style={{ fontSize: "18px", fontWeight: "bold", color: "#6366F1" }}>
                                    {empPerformanceData.target?.target_visits ? Math.round(((empPerformanceData.shopVisits?.total_visits || 0) / empPerformanceData.target.target_visits) * 100) : 0}%
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Recent Shop Visits Table */}
                        <div className="card mb-4" style={{ borderRadius: "16px", border: "none", boxShadow: "rgba(0, 0, 0, 0.04) 0px 4px 12px" }}>
                          <div className="card-header bg-white d-flex align-items-center justify-content-between" style={{ borderBottom: "1px solid #e5e7eb", borderRadius: "16px 16px 0 0" }}>
                            <h6 className="mb-0 fw-bold">
                              <i className="isax isax-location me-2 text-success"></i>
                              Recent Shop Visits
                            </h6>
                            <span className="badge bg-success-light text-success">
                              {empPerformanceData.shopVisits?.total_visits || 0} Total
                            </span>
                          </div>
                          <div className="card-body p-0">
                            <div className="table-responsive" style={{ maxHeight: "250px" }}>
                              <table className="table table-hover mb-0" style={{ fontSize: "14px" }}>
                                <thead className="table-light sticky-top">
                                  <tr>
                                    <th style={{ fontWeight: 600, padding: "12px 16px", textTransform: "capitalize" }}>Shop/Lead</th>
                                    <th style={{ fontWeight: 600, textTransform: "capitalize" }}>Date</th>
                                    <th style={{ fontWeight: 600, textTransform: "capitalize" }}>Check In</th>
                                    <th style={{ fontWeight: 600, textTransform: "capitalize" }}>Check Out</th>
                                    <th style={{ fontWeight: 600, textTransform: "capitalize" }}>Purpose</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {(empPerformanceData.recentShopVisits || []).length === 0 ? (
                                    <tr>
                                      <td colSpan="5" className="text-center py-4 text-muted">
                                        <i className="isax isax-location fs-1 d-block mb-2 opacity-50"></i>
                                        No recent shop visits recorded
                                      </td>
                                    </tr>
                                  ) : (
                                    (empPerformanceData.recentShopVisits || []).slice(0, 10).map((visit, idx) => (
                                      <tr key={idx}>
                                        <td style={{ padding: "10px 16px" }}>
                                          <div className="d-flex align-items-center gap-2">
                                            <div className="d-flex align-items-center justify-content-center" style={{ width: "32px", height: "32px", borderRadius: "8px", background: "#dcfce7" }}>
                                              <i className="isax isax-shop text-success" style={{ fontSize: "14px" }}></i>
                                            </div>
                                            <span className="fw-medium">{visit.shop_name || visit.lead_name || "—"}</span>
                                          </div>
                                        </td>
                                        <td>{visit.visit_date || visit.check_in_time?.split(' ')[0] || "—"}</td>
                                        <td><span className="badge bg-success-light text-success">{visit.check_in_time?.split(' ')[1] || visit.check_in_time || "—"}</span></td>
                                        <td><span className="badge bg-danger-light text-danger">{visit.check_out_time?.split(' ')[1] || visit.check_out_time || "Pending"}</span></td>
                                        <td><span className="text-muted">{visit.purpose || "Visit"}</span></td>
                                      </tr>
                                    ))
                                  )}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        </div>

                        {/* Expense Claims (Compact) */}
                        <div className="card" style={{ borderRadius: "16px", border: "none", boxShadow: "rgba(0, 0, 0, 0.04) 0px 4px 12px" }}>
                          <div className="card-header bg-white d-flex align-items-center justify-content-between" style={{ borderBottom: "1px solid #e5e7eb", borderRadius: "16px 16px 0 0" }}>
                            <h6 className="mb-0 fw-bold">
                              <i className="isax isax-receipt-2 me-2 text-warning"></i>
                              Recent Expense Claims
                            </h6>
                            <span className="badge bg-warning-light text-warning">
                              ₹{Number(empPerformanceData.expenseSummary?.total_amount || 0).toLocaleString('en-IN')} Total
                            </span>
                          </div>
                          <div className="card-body p-0">
                            <div className="table-responsive" style={{ maxHeight: "200px" }}>
                              <table className="table table-hover mb-0" style={{ fontSize: "14px" }}>
                                <thead className="table-light sticky-top">
                                  <tr>
                                    <th style={{ fontWeight: 600, padding: "12px 16px", textTransform: "capitalize" }}>Date</th>
                                    <th style={{ fontWeight: 600, textTransform: "capitalize" }}>Category</th>
                                    <th style={{ fontWeight: 600, textTransform: "capitalize" }}>Amount</th>
                                    <th style={{ fontWeight: 600, textTransform: "capitalize" }}>Status</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {(empPerformanceData.expenses || []).length === 0 ? (
                                    <tr><td colSpan="4" className="text-center text-muted py-3">No expense claims</td></tr>
                                  ) : (
                                    (empPerformanceData.expenses || []).slice(0, 5).map((exp, idx) => (
                                      <tr key={idx}>
                                        <td style={{ padding: "10px 16px" }}>{exp.expense_date || "—"}</td>
                                        <td>{exp.category || "—"}</td>
                                        <td className="fw-bold text-success">₹{(exp.amount || 0).toLocaleString('en-IN')}</td>
                                        <td>
                                          <span className={`badge ${exp.status === 'approved' ? 'bg-success' : exp.status === 'pending' ? 'bg-warning text-dark' : 'bg-danger'}`}>
                                            {exp.status}
                                          </span>
                                        </td>
                                      </tr>
                                    ))
                                  )}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="text-center py-5 text-muted">
                        <i className="isax isax-warning-2 fs-1 d-block mb-2 opacity-50"></i>
                        Failed to load performance data
                      </div>
                    )}
                  </div>

                  <div className="modal-footer bg-white" style={{ borderTop: "1px solid #e5e7eb", borderRadius: "0 0 20px 20px", padding: "16px 24px" }}>
                    <button type="button" className="btn btn-outline-white px-4" onClick={closeEmpModal}>Close</button>
                    <button
                      type="button"
                      className="btn btn-primary px-4"
                      onClick={() => navigate(`/viewAttendance?employeeId=${selectedPerfEmployee?.id}`)}
                    >
                      <i className="isax isax-calendar-1 me-2"></i>
                      View Full Calendar
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )
        }
        {/* ============ END EMPLOYEE PERFORMANCE MODAL ============ */}
      </div>
    </div>
  );
};

export default EmployeeReport;
