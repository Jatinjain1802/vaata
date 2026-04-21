import React, { useEffect, useState } from "react";
import useDataTable from "../../../components/UseData";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import DataTable from "react-data-table-component";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import Select from "react-select";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { io } from "socket.io-client";
const Attendances = () => {
  const navigate = useNavigate();
  const [selectedDate, setSelectedDate] = useState(null);
  const [leaveApiData, setLeaveApiData] = useState([]);
  const [presentData, setPresentData] = useState([]);
  const [absentData, setAbsentData] = useState([]);
  const [leaveData, setLeaveData] = useState([]);
  const [employeeData, setEmployeeData] = useState([]);
  const [employeeColumns, setEmployeeColumns] = useState([]);
  const [activeTab, setActiveTab] = useState("all"); // "today" ya "all"
  const [tableData, setTableData] = useState([]);
  const [dataLoaded, setDataLoaded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedUser, setSelectedUser] = useState(null); // for delete modal
  const [editUser, setEditUser] = useState(null);
  const [dateFilter, setDateFilter] = useState("today");

  const [editForm, setEditForm] = useState({
    profile_pic: "",
    ac_holder_name: "",
    email: "",
    mobile: "",
    role: "Admin",
    status: "Active",
  });
  const parseDMY = (dateStr) => {
    if (!dateStr) return null;
    const [dd, mm, yyyy] = dateStr.split("-");
    return new Date(yyyy, mm - 1, dd);
  };


  const [filterEmployees, setFilterEmployees] = useState([]);
  const [filterRoles, setFilterRoles] = useState([]); // Changed from filterStatus to filterRoles to match ManageUsers

  // Offcanvas Temp States
  const [tempDateRange, setTempDateRange] = useState([null, null]);
  const [tempStartDate, tempEndDate] = tempDateRange;
  const [tempEmployeeIds, setTempEmployeeIds] = useState([]);
  const [tempRoles, setTempRoles] = useState([]);

  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);

  useEffect(() => {
    getAllAttendances();
    getAllEmployees();
    getAllLeaves();

    const socket = io(`http://localhost:7000`);

    socket.on("connect", () => {
      console.log("Socket connected");
    });

    socket.on("new_attendance", () => {
      getAllAttendances();
    });

    socket.on("new_leave_request", () => {
      getAllLeaves();
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  // Utility: Convert 'DD-MM-YYYY' string to JS Date object
  function parseDMYtoDate(str) {
    if (!str) return null;
    const [dd, mm, yyyy] = str.split("-");
    return new Date(`${yyyy}-${mm}-${dd}`);
  }
  const dateOptions = [
    { label: "Today", value: "today" },
    { label: "Yesterday", value: "yesterday" },
    { label: "Last Week", value: "last_week" },
    { label: "This Month", value: "this_month" },
    { label: "All Plans", value: "all" },
  ];

  const filteredLeaveData = React.useMemo(() => {
    if (!leaveApiData || leaveApiData.length === 0) return [];

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return leaveApiData.filter((item) => {
      if (!item.start_date) return true;

      const itemDate = parseDMY(item.start_date);
      if (!itemDate || isNaN(itemDate)) return false;

      itemDate.setHours(0, 0, 0, 0);

      if (dateFilter === "all") return true;

      if (dateFilter === "today") {
        return itemDate.getTime() === today.getTime();
      }

      if (dateFilter === "yesterday") {
        const yesterday = new Date(today);
        yesterday.setDate(today.getDate() - 1);
        return itemDate.getTime() === yesterday.getTime();
      }

      // ✅ LAST WEEK
      if (dateFilter === "lastWeek") {
        const lastWeek = new Date(today);
        lastWeek.setDate(today.getDate() - 7);
        return itemDate >= lastWeek && itemDate <= today;
      }

      // ✅ THIS MONTH
      if (dateFilter === "thisMonth") {
        return (
          itemDate.getMonth() === today.getMonth() &&
          itemDate.getFullYear() === today.getFullYear()
        );
      }

      return true;
    });
  }, [leaveApiData, dateFilter]);



  const getAllLeaves = async () => {
    try {
      const response = await axios.get("http://localhost:7000/api/leaves/get", { withCredentials: true });
      setLeaveApiData(response.data);
    } catch (error) {
      console.error("Error fetching leave data:", error);
    }
  };

  // Leave table columns
  const leaveColumns = [
    { name: "S.No", selector: (row, index) => index + 1, width: "80px", sortable: false },
    {
      name: "Employee Name",
      selector: (row) => row.name || row.employee_name,
      sortable: true,
      cell: (row) => (
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <img
            src={`http://localhost:7000//uploads/profile/${row.profile_pic}`}
            alt="Selfie"
            style={{ width: "40px", height: "40px", borderRadius: "50%", objectFit: "cover" }}
            onError={(e) => (e.currentTarget.src = "assets/img/profile.png")}
          />
          <span>{row.name || row.employee_name}</span>
        </div>
      ),
    },
    { name: "Type", selector: (row) => row.type, sortable: true },
    { name: "Start Date", selector: (row) => row.start_date, sortable: true },
    { name: "End Date", selector: (row) => row.end_date, sortable: true },
    { name: "Leave Reason", selector: (row) => row.reason, sortable: false },
    { name: "Approved By", selector: (row) => row.approved_by, sortable: true },
    {
      name: "Status", selector: (row) => row.status, sortable: true,
      cell: (row) => (
        <span className={`badge ${row.status === "Approved" ? "bg-success" : "bg-warning"}`}>
          {row.status}
        </span>
      )
    },
  ];

  const getAttendanceColumns = () => {
    const baseColumns = [
      {
        name: "S.No",
        selector: (row, index) => index + 1,
        width: "100px",
        sortable: true,
      },
      {
        name: "Selfie & Name",
        selector: (row) => (
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <img
              src={`http://localhost:7000//uploads/profile/${row.selfie_pic}`}
              alt="Selfie"
              style={{
                width: "40px",
                height: "40px",
                objectFit: "cover",
                borderRadius: "50%",
              }}
              onError={(e) => (e.currentTarget.src = "assets/img/profile.png")}
            />
            <span>{row.name}</span>
          </div>
        ),
        sortable: false,
      },
      {
        name: "Date",
        selector: (row) => row.date,
        sortable: true,
      },
      // {
      //   name: "Status",
      //   selector: (row) => row.status,
      //   sortable: true,
      // },

      {
        name: "Status",
        selector: (row) => row.status,
        sortable: true,
        cell: (row) => {
          let className = "badge bg-warning"; // default
          if (row.status.toLowerCase() === "present") className = "badge bg-success";
          else if (row.status.toLowerCase() === "absent") className = "badge bg-danger";
          else if (row.status.toLowerCase() === "leave") {
            if (row.work_type?.toLowerCase() === "half day") className = "badge bg-info";
            else className = "badge bg-warning";
          }
          return <span className={className}>{row.status}{row.work_type === "Half Day" ? " (Half Day)" : ""}</span>;
        }
      }

    ];

    // Add extra columns only if not Absent tab
    if (activeTab !== "absent") {
      baseColumns.splice(3, 0, // insert after Date
        {
          name: "Work Type",
          selector: (row) => row.work_type,
          sortable: true,
        },
        {
          name: "Day Remarks",
          selector: (row) => row.day_remarks,
          sortable: false,
        },
        {
          name: "Check In Time",
          selector: (row) => row.check_in_time || "-",
          sortable: true,
        },
        {
          name: "Check Out Time",
          selector: (row) => row.check_out_time || "-",
          sortable: true,
        }
      );
    }

    return baseColumns;
  };

  const getAllAttendances = async () => {
    try {
      setLoading(true);
      const response = await axios.get("http://localhost:7000/api/attendance/today", { withCredentials: true });
      const allData = response.data;
      setPresentData(allData.filter(item => item.status.toLowerCase() === "present"));
      setAbsentData(allData.filter(item => item.status.toLowerCase() === "absent"));
      setLeaveData(allData.filter(item => item.status.toLowerCase() === "leave"));
      setTableData(allData);
      setDataLoaded(true);
    } catch (error) {
      console.error("Error fetching attendance:", error);
      setDataLoaded(true);
    } finally {
      setLoading(false);
    }
  };
  const handleView = (id) => {
    navigate("/ViewAttendance", { state: { id } });
  };

  const getAllEmployees = async () => {
    try {
      const response = await axios.get("http://localhost:7000/api/employees/details/allemployees", {
        withCredentials: true,
      });
      const employees = response.data;

      setEmployeeData(employees);

      setEmployeeColumns([
        {
          name: "S.No",
          selector: (row, index) => index + 1,
          width: "80px",
          sortable: false,
        },
        {
          name: "Employee ID",

          cell: (row) => (
            <span className="badge bg-soft-primary text-primary" style={{ fontWeight: 600, pointerEvents: "none" }}>
              {row.employee_id}
            </span>
          ),
          width: "140px",
          sortable: true,
        },
        {
          name: "Name",
          width: "200px",
          cell: (row) => (
            <div className="d-flex align-items-center gap-2">
              <img
                src={`${SERVER_URL}/uploads/profile/${row.profile_pic}`}
                className="avatar-sm-cust rounded-circle flex-shrink-0"
                alt="user"
                onError={(e) => (e.currentTarget.src = "assets/img/profile.png")}
              />
              <span>{row.name}</span>
            </div>
          ),
          sortable: true,
        },
        { name: "Mobile", width: "120px", selector: (row) => row.mobile, sortable: true },
        { name: "Email", selector: (row) => row.email, sortable: true },
        {
          name: "Role",
          width: "160px",
          selector: (row) => row.role,
          sortable: true,
          cell: (row) => {
            let className = "";
            if (row.role === "Admin") className = "cust-bage-admin";
            else if (row.role === "Delivery Agent") className = "cust-bage-delivery-agent";
            else if (row.role === "Sales Agent") className = "cust-bage-sales-agent";
            else className = "cust-bage-new-role";

            return <span className={className}>{row.role}</span>;
          },
        },
        {
          name: "Action",
          width: "80px",
          cell: (row) => (
            <div className="d-flex action-item">
              <button
                onClick={() => handleView(row.employee_id)}
                className="dropdown-item d-flex align-items-center me-2"
              >
                <i className="isax isax-eye"></i>
              </button>
            </div>
          ),
        },
      ]);
    } catch (error) {
      console.error("Error fetching employees:", error);
    }
  };
  const handleSearch = (e) => {
    setSearchTerm(e.target.value);
  };

  const filteredEmployeeData = employeeData.filter((item) =>
    Object.values(item).some(
      (value) =>
        value &&
        typeof value === "string" &&
        value.toLowerCase().includes(searchTerm.toLowerCase())
    )
  );

  const filteredData = tableData.filter((item) =>
    Object.values(item).some(
      (value) =>
        value &&
        typeof value === "string" &&
        value.toLowerCase().includes(searchTerm.toLowerCase())
    )
  );

  const columns = [
    {
      name: "S.No",
      selector: (row, index) => index + 1,
      width: "100px",
      sortable: true,
    },
    {
      name: "Selfie & Name",
      selector: (row) => (
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <img
            src={`http://localhost:7000//uploads/profile/${row.selfie_pic}`}
            alt="Selfie"
            style={{
              width: "40px",
              height: "40px",
              objectFit: "cover",
              borderRadius: "50%",
            }}
            onError={(e) => (e.currentTarget.src = "assets/img/profile.png")}
          />
          <span>{row.name}</span>
        </div>
      ),
      sortable: false,
    },
    {
      name: "Date",
      selector: (row) => row.date,
      sortable: true,
    },
    {
      name: "Work Type",
      selector: (row) => row.work_type,
      sortable: true,
    },
    {
      name: "Status",
      selector: (row) => row.status,
      sortable: true,
    },
    {
      name: "Day Remarks",
      selector: (row) => row.day_remarks,
      sortable: false,
    },
    {
      name: "Check In Time",
      selector: (row) => row.check_in_time || "-",
      sortable: true,
    },
    {
      name: "Check Out Time",
      selector: (row) => row.check_out_time || "-",
      sortable: true,
    },
  ];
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

  // Export functions
  const getCurrentData = () => {
    switch (activeTab) {
      case "all":
        return filteredEmployeeData;
      case "today":
        return presentData.filter(item =>
          Object.values(item).some(
            value => value && typeof value === "string" && value.toLowerCase().includes(searchTerm.toLowerCase())
          )
        );
      case "absent":
        return absentData.filter(item =>
          Object.values(item).some(
            value => value && typeof value === "string" && value.toLowerCase().includes(searchTerm.toLowerCase())
          )
        );
      case "leave":
        return filteredLeaveData.filter(item =>
          Object.values(item).some(
            value => value && typeof value === "string" && value.toLowerCase().includes(searchTerm.toLowerCase())
          )
        );

      default:
        return [];
    }
  };

  const getCurrentColumns = () => {
    switch (activeTab) {
      case "all":
        return employeeColumns;
      case "today":
        return columns;
      case "absent":
        return getAttendanceColumns();
      case "leave":
        return leaveColumns;

      default:
        return [];
    }
  };

  const buildExportHeaders = () => {
    const cols = getCurrentColumns();
    return cols.map(col => col.name);
  };

  const buildExportRows = () => {
    const data = getCurrentData();
    const cols = getCurrentColumns();
    return data.map((row, idx) => {
      return cols.map(col => {
        if (col.selector) {
          const value = col.selector(row, idx);
          if (typeof value === "string" || typeof value === "number") return value;
          return ""; // For complex selectors like images or badges
        }
        return "";
      });
    });
  };

  const handleExportPDF = () => {
    try {
      const doc = new jsPDF();
      doc.setFontSize(20);
      doc.text(`${activeTab.charAt(0).toUpperCase() + activeTab.slice(1)} Attendance List`, 14, 22);
      doc.setFontSize(10);
      doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 30);

      const headers = buildExportHeaders();
      const rows = buildExportRows();

      autoTable(doc, {
        head: [headers],
        body: rows,
        startY: 40,
        styles: {
          fontSize: 8,
          cellPadding: 3,
        },
        headStyles: {
          fillColor: [79, 172, 254],
          textColor: 255,
          fontStyle: "bold",
        },
        alternateRowStyles: {
          fillColor: [245, 245, 245],
        },
      });

      doc.save(`${activeTab}_attendance_${new Date().toISOString().split("T")[0]}.pdf`);
      toast.success("PDF exported successfully!");
    } catch (e) {
      console.error(e);
      toast.error("Failed to export PDF!");
    }
  };

  const handleExportExcel = () => {
    try {
      const headers = buildExportHeaders();
      const rows = buildExportRows();
      const worksheetData = [headers, ...rows];
      const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, activeTab);
      XLSX.writeFile(workbook, `${activeTab}_attendance.xlsx`);
      toast.success("Excel exported successfully!");
    } catch (e) {
      console.error(e);
      toast.error("Failed to export Excel!");
    }
  };

  const handleCopyData = async () => {
    try {
      const headers = buildExportHeaders();
      const rows = buildExportRows();
      const serialize = (value) => {
        const str = String(value ?? "");
        if (str.includes("\t") || str.includes("\n") || str.includes('"')) {
          return '"' + str.replaceAll('"', '""') + '"';
        }
        return str;
      };
      const tsv = [headers, ...rows]
        .map((r) => r.map(serialize).join("\t"))
        .join("\n");

      if (navigator && navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(tsv);
        toast.success("Data copied to clipboard!");
      } else {
        const textarea = document.createElement("textarea");
        textarea.value = tsv;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
        toast.success("Data copied to clipboard!");
      }
    } catch (e) {
      console.error(e);
      toast.error("Failed to copy data!");
    }
  };

  const handleDelete = () => {
    if (selectedUser) {
      setUsers(users.filter((u) => u.id !== selectedUser.id));
      setSelectedUser(null);
    }
  };
  const openEdit = (user) => {
    setEditUser(user);
    setEditForm({
      profile_pic: user.profile_pic || "",
      ac_holder_name: user.ac_holder_name || "",
      email: user.email || "",
      mobile: user.mobile || "",
      role: user.role || "Admin",
      status: user.status || "Active",
    });
  };

  const handleEditChange = (e) => {
    const { name, value } = e.target;
    setEditForm((prev) => ({ ...prev, [name]: value }));
  };

  const formatHeader = (key) => {
    return key
      .replace(/_/g, " ") // replace underscores with space
      .replace(/\b\w/g, (c) => c.toUpperCase()); // capitalize words
  };

  const handleEditSubmit = (e) => {
    e.preventDefault();
    if (!editUser) return;
    setUsers((prev) =>
      prev.map((u) => (u.id === editUser.id ? { ...u, ...editForm } : u))
    );
    setEditUser(null);
  };

  return (
    <>
      <div className="page-wrapper">
        {/* Start Content */}
        <div className="content content-two">
          <div className="card">
            <div className="card-header d-flex align-items-center justify-content-between">
              <h5 className="mb-0"><i className="isax isax-calendar-tick5 me-2"></i>Attendances</h5>
            </div>
            <div className="card-body">
              {/* Table Search */}
              <div className="mb-3">
                <div className="d-flex align-items-center justify-content-between flex-wrap gap-3">
                  <div className="d-flex align-items-center flex-wrap gap-2">
                    <div className="position-relative">
                      <input
                        type="text"
                        id="customSearchInput"
                        className="form-control ps-5"
                        placeholder="Search users..."
                        value={searchTerm}
                        onChange={handleSearch}
                      />
                      <i className="isax isax-search-normal position-absolute top-50 start-0 translate-middle-y ms-3 text-muted"></i>
                    </div>

                    <a
                      className="btn btn-outline-white fw-normal d-inline-flex align-items-center"
                      href="#"
                      data-bs-toggle="offcanvas"
                      data-bs-target="#customcanvas"
                    >
                      <i className="isax isax-filter me-1"></i>
                      Filter
                    </a>
                  </div>





                </div>
              </div>
              <div className="table-responsive table-scroll-body rounded">
                {activeTab === "today" && (
                  <DataTable
                    columns={columns}
                    data={presentData.filter(item =>
                      Object.values(item).some(
                        value => value && typeof value === "string" && value.toLowerCase().includes(searchTerm.toLowerCase())
                      )
                    )}
                    progressPending={loading}
                    progressComponent={
                      <div className="text-center py-4">
                        <div className="spinner-border text-primary" role="status">
                          <span className="visually-hidden">Loading...</span>
                        </div>
                        <p className="mt-2 text-muted">Fetching Attendance Data...</p>
                      </div>
                    }
                    pagination
                    highlightOnHover
                    responsive
                    noDataComponent={<div className="text-center py-4"><p className="text-muted">No results found</p></div>}
                    customStyles={customStyles}
                  />
                )}

                {activeTab === "absent" && (
                  <DataTable
                    columns={getAttendanceColumns()}
                    data={absentData.filter(item =>
                      Object.values(item).some(
                        value => value && typeof value === "string" && value.toLowerCase().includes(searchTerm.toLowerCase())
                      )
                    )}
                    progressPending={loading}
                    progressComponent={
                      <div className="text-center py-4">
                        <div className="spinner-border text-primary" role="status">
                          <span className="visually-hidden">Loading...</span>
                        </div>
                        <p className="mt-2 text-muted">Fetching Attendance Data...</p>
                      </div>
                    }
                    pagination
                    highlightOnHover
                    responsive
                    noDataComponent={<div className="text-center py-4"><p className="text-muted">No results found</p></div>}
                    customStyles={customStyles}
                  />
                )}

                {activeTab === "leave" && (
                  <DataTable
                    columns={leaveColumns}
                    data={filteredLeaveData.filter(item =>
                      Object.values(item).some(
                        value => value && typeof value === "string" && value.toLowerCase().includes(searchTerm.toLowerCase())
                      )
                    )}
                    progressPending={loading}
                    progressComponent={
                      <div className="text-center py-4">
                        <div className="spinner-border text-primary" role="status">
                          <span className="visually-hidden">Loading...</span>
                        </div>
                        <p className="mt-2 text-muted">Fetching Leave Data...</p>
                      </div>
                    }
                    pagination
                    highlightOnHover
                    responsive
                    noDataComponent={<div className="text-center py-4"><p className="text-muted">No results found</p></div>}
                    customStyles={customStyles}
                  />
                )}

                {activeTab === "all" && (
                  <DataTable
                    columns={employeeColumns}
                    data={employeeData.filter(emp => {
                      // Search filter
                      if (searchTerm) {
                        const matchesSearch = Object.values(emp).some(
                          value => value && typeof value === "string" && value.toLowerCase().includes(searchTerm.toLowerCase())
                        );
                        if (!matchesSearch) return false;
                      }

                      // Employee filter
                      if (filterEmployees.length > 0 && !filterEmployees.includes(emp.employee_id)) {
                        return false;
                      }

                      // Role filter (replaces Status filter)
                      if (filterRoles.length > 0) {
                        if (!filterRoles.includes(emp.role)) return false;
                      }

                      // Date Range Filter (if applicable to employees, e.g. joined date? Or just ignore for now if not in data)
                      // If user wants to filter employees by date, we need a date field. employeeData has created_at or similar?
                      // ManageUsers filters by created_at. Attendances employeeData structure in getAllEmployees doesn't explicitly show date field but ManageUsers says "Filter by Date (Joined)".
                      // We will leave date logic out of the *list filtering* unless strictly needed, 
                      // BUT we must return true if no date filter.
                      // Use logic from ManageUsers if applicable:
                      if (startDate && endDate) {
                        const dateStr = emp.created_at || emp.createdAt || emp.date_of_birth; // Fallback
                        if (dateStr) {
                          const userDate = new Date(dateStr);
                          const sDate = new Date(startDate);
                          const eDate = new Date(endDate);
                          sDate.setHours(0, 0, 0, 0);
                          eDate.setHours(23, 59, 59, 999);
                          if (userDate < sDate || userDate > eDate) return false;
                        }
                      }

                      return true;
                    })}
                    progressPending={loading}
                    progressComponent={
                      <div className="text-center py-4">
                        <div className="spinner-border text-primary" role="status">
                          <span className="visually-hidden">Loading...</span>
                        </div>
                        <p className="mt-2 text-muted">Fetching Employees Data...</p>
                      </div>
                    }
                    pagination
                    highlightOnHover
                    responsive
                    noDataComponent={<div className="text-center py-4"><p className="text-muted">No results found</p></div>}
                    customStyles={customStyles}
                  />
                )}

                {/* {activeTab === "shop_present" && (
                  <DataTable
                    columns={shopPresentColumns}
                    data={shopVisitsData.filter(item =>
                      Object.values(item).some(
                        value => value && typeof value === "string" && value.toLowerCase().includes(searchTerm.toLowerCase())
                      )
                    )}
                    progressPending={shopVisitsLoading}
                    pagination
                    striped
                    noDataComponent="No results found"
                    customStyles={customStyles}
                  />
                )} */}

              </div>
            </div>
          </div>
        </div>
      </div>
      {/* edit model */}

      <div id="edit_modal" className="modal fade">
        <div className="modal-dialog modal-dialog-centered modal-lg">
          <div className="modal-content">
            <div className="modal-header">
              <h4 className="modal-title">Edit User</h4>
              <button
                type="button"
                className="btn-close btn-close-modal custom-btn-close"
                data-bs-dismiss="modal"
                aria-label="Close"
              >
                <i className="fa-solid fa-x" />
              </button>
            </div>{" "}
            {/* end modal-header */}
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body pb-0">
                <div className="row">
                  <div className="col-md-12">
                    <div className="mb-3">
                      <span className="text-gray-9 fw-bold mb-2 d-flex">
                        Image
                      </span>
                      <div className="d-flex align-items-center">
                        <div className="avatar avatar-xxl border border-dashed bg-light me-3 flex-shrink-0">
                          <div className="position-relative d-flex align-items-center">
                            <img
                              src={
                                editForm.profile_pic ||
                                "assets/img/users/user-26.jpg"
                              }
                              className="avatar avatar-xl"
                              alt="User Img"
                              onError={(e) =>
                              (e.currentTarget.src =
                                "assets/img/users/user-26.jpg")
                              }
                            />
                            <a
                              href="javascript:void(0);"
                              className="rounded-trash trash-top d-flex align-items-center justify-content-center"
                            >
                              <i className="isax isax-trash" />
                            </a>
                          </div>
                        </div>
                        <div className="d-inline-flex flex-column align-items-start">
                          <div className="drag-upload-btn btn btn-sm btn-primary position-relative mb-2">
                            <i className="isax isax-image me-1" />
                            Upload Image
                            <input
                              type="file"
                              className="form-control image-sign"
                              multiple=""
                            />
                          </div>
                          <span className="text-gray-9 fs-12">
                            JPG or PNG format, not exceeding 5MB.
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>{" "}
                  {/* end col */}
                  <div className="col-md-6">
                    <div className="mb-3">
                      <label className="form-label">
                        First Name<span className="text-danger ms-1">*</span>
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        defaultValue="Daniel"
                      />
                    </div>
                  </div>{" "}
                  {/* end col */}
                  <div className="col-md-6">
                    <div className="mb-3">
                      <label className="form-label">
                        Last Name<span className="text-danger ms-1">*</span>
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        defaultValue="Patrick"
                      />
                    </div>
                  </div>{" "}
                  {/* end col */}
                  <div className="col-md-12">
                    <div className="mb-3">
                      <label className="form-label">
                        User Name<span className="text-danger ms-1">*</span>
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        name="ac_holder_name"
                        value={editForm.ac_holder_name}
                        onChange={handleEditChange}
                      />
                    </div>
                  </div>{" "}
                  {/* end col */}
                  <div className="col-md-6">
                    <div className="mb-3">
                      <label className="form-label">
                        Email<span className="text-danger ms-1">*</span>
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        name="email"
                        value={editForm.email}
                        onChange={handleEditChange}
                      />
                    </div>
                  </div>{" "}
                  {/* end col */}
                  <div className="col-md-6">
                    <div className="mb-3">
                      <label className="form-label d-block">
                        Phone Number<span className="text-danger ms-1">*</span>
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        id="phone2"
                        name="mobile"
                        value={editForm.mobile}
                        onChange={handleEditChange}
                      />
                    </div>
                  </div>{" "}
                  {/* end col */}
                  <div className="col-md-6">
                    <div className="mb-3">
                      <label className="form-label">Password</label>
                      <div className="position-relative" id="passwordInput1">
                        <input
                          type="password"
                          className="pass-inputs form-control"
                          defaultValue={123456}
                        />
                        <span className="isax toggle-passwords isax-eye-slash text-gray-7 fs-14" />
                      </div>
                    </div>
                  </div>{" "}
                  {/* end col */}
                  <div className="col-md-6">
                    <div className="mb-3">
                      <label className="form-label">
                        Confirm Password
                        <span className="text-danger ms-1">*</span>
                      </label>
                      <div className="position-relative">
                        <input
                          type="password"
                          className="pass-inputa form-control"
                          defaultValue={123456}
                        />
                        <span className="isax toggle-passworda isax-eye-slash text-gray-7 fs-14" />
                      </div>
                    </div>
                  </div>{" "}
                  {/* end col */}
                  <div className="col-md-6">
                    <div className="mb-3">
                      <label className="form-label">Role</label>
                      <select
                        className="select"
                        name="role"
                        value={editForm.role}
                        onChange={handleEditChange}
                      >
                        <option>Select</option>
                        <option value="Admin">Admin</option>
                        <option value="Customer">Customer</option>
                        <option value="Shop Owner">Shop Owner</option>
                        <option value="Receptionist">Receptionist</option>
                      </select>
                    </div>
                  </div>{" "}
                  {/* end col */}
                  <div className="col-md-6">
                    <div className="mb-3">
                      <label className="form-label">Status</label>
                      <select
                        className="select"
                        name="status"
                        value={editForm.status}
                        onChange={handleEditChange}
                      >
                        <option>Select</option>
                        <option value="Active">Active</option>
                        <option value="Inactive">Inactive</option>
                      </select>
                    </div>
                  </div>{" "}
                  {/* end col */}
                </div>{" "}
                {/* end row */}
              </div>{" "}
              {/* end modal-body */}
              <div className="modal-footer d-flex align-items-center justify-content-between gap-1">
                <button
                  type="button"
                  className="btn btn-outline-white"
                  data-bs-dismiss="modal"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  data-bs-dismiss="modal"
                >
                  Save Changes
                </button>
              </div>{" "}
              {/* end modal-footer */}
            </form>
          </div>{" "}
          {/* end modal-content */}
        </div>
      </div>
      {/* End Modal */}

      {/* Delete Modal */}
      <div
        className="modal fade"
        id="delete_modal"
        tabIndex="-1"
        aria-hidden="true"
      >
        <div className="modal-dialog modal-dialog-centered modal-sm">
          <div className="modal-content">
            <div className="modal-body text-center">
              <div className="mb-3">
                <img src="assets/img/icons/delete.svg" alt="delete" />
              </div>
              <h6 className="mb-1">Delete User</h6>
              <p className="mb-3">
                Are you sure, you want to delete{" "}
                <strong>{selectedUser?.ac_holder_name}</strong>?
              </p>
              <div className="d-flex justify-content-center">
                <button
                  type="button"
                  className="btn btn-white me-3"
                  data-bs-dismiss="modal"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  data-bs-dismiss="modal"
                  onClick={handleDelete}
                >
                  Yes, Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>


      <div
        className="offcanvas offcanvas-offset offcanvas-end"
        tabIndex="-1"
        id="customcanvas"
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
            setFilterEmployees(tempEmployeeIds);
            setFilterRoles(tempRoles);
            setStartDate(tempStartDate);
            setEndDate(tempEndDate); // Assuming startDate/endDate states are updated to handle nulls/Dates

            // Close offcanvas
            const offcanvasEl = document.getElementById("customcanvas");
            if (offcanvasEl) {
              const bsOffcanvas = window.bootstrap?.Offcanvas?.getInstance(offcanvasEl) || new window.bootstrap.Offcanvas(offcanvasEl);
              bsOffcanvas?.hide();
            }
          }}>
            {/* Employee Select */}
            <div className="mb-3">
              <label className="form-label">Select Employees</label>
              <Select
                isMulti
                options={employeeData.map((u) => ({
                  value: u.employee_id,
                  label: u.name,
                  profile_pic: u.profile_pic,
                }))}
                value={
                  tempEmployeeIds && tempEmployeeIds.length > 0
                    ? employeeData
                      .filter((u) => tempEmployeeIds.includes(u.employee_id))
                      .map((u) => ({
                        value: u.employee_id,
                        label: u.name,
                        profile_pic: u.profile_pic,
                      }))
                    : []
                }
                onChange={(selected) => {
                  setTempEmployeeIds(selected ? selected.map((s) => s.value) : []);
                }}
                formatOptionLabel={(option) => (
                  <div className="d-flex align-items-center">
                    <img
                      src={`${SERVER_URL}/uploads/profile/${option.profile_pic}`}
                      alt=""
                      className="rounded-circle me-2"
                      style={{ width: "24px", height: "24px", objectFit: "cover" }}
                      onError={(e) => (e.currentTarget.src = "assets/img/profile.png")}
                    />
                    <span>{option.label}</span>
                  </div>
                )}
                placeholder="Search & Select Employees..."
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
              <div className="form-text text-muted">
                Leave empty to show all.
              </div>
            </div>

            {/* Role Select */}
            <div className="mb-3">
              <label className="form-label">Select Role</label>
              <Select
                isMulti
                options={[...new Set(employeeData.map(e => e.role))].map(r => ({ label: r, value: r }))}
                value={
                  tempRoles && tempRoles.length > 0
                    ? tempRoles.map(r => ({ label: r, value: r }))
                    : []
                }
                onChange={(selected) => {
                  setTempRoles(selected ? selected.map((s) => s.value) : []);
                }}
                placeholder="Select Role..."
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

            {/* Date Range */}
            <div className="mb-4">
              <label className="form-label" style={{ fontWeight: 500 }}>Filter by Date (Joined)</label>
              <div className="row g-2">
                <div className="col-6">
                  <label className="form-label small text-muted mb-1">From Date</label>
                  <div className="position-relative">
                    <DatePicker
                      selected={tempStartDate}
                      onChange={(date) => setTempDateRange([date, tempEndDate])}
                      selectsStart
                      startDate={tempStartDate}
                      endDate={tempEndDate}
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
                      selected={tempEndDate}
                      onChange={(date) => setTempDateRange([tempStartDate, date])}
                      selectsEnd
                      startDate={tempStartDate}
                      endDate={tempEndDate}
                      minDate={tempStartDate}
                      placeholderText="Select"
                      className="form-control"
                      dateFormat="dd MMM yyyy"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="offcanvas-footer">
              <div className="row g-2">
                <div className="col-6">
                  <button type="button" onClick={() => {
                    setTempDateRange([null, null]);
                    setTempEmployeeIds([]);
                    setTempRoles([]);

                    setFilterEmployees([]);
                    setFilterRoles([]);
                    setStartDate(null);
                    setEndDate(null);
                  }} className="btn btn-outline-white w-100">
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
      {/* End Filter */}
    </>
  );
};

export default Attendances;
