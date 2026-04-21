import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import DataTable from "react-data-table-component";
import { showSuccessToast, showErrorToast } from "../../../utils/customToast";



const EmployeeVisitCalendar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { employeeId, employeeName } = location.state || {};
  const [visits, setVisits] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [dayPlans, setDayPlans] = useState([]); // planned visits for this employee
  const [leads, setLeads] = useState([]); // to enrich plan rows
  const [loading, setLoading] = useState(true);
  const [employeeDetails, setEmployeeDetails] = useState({});
  const [visitCountFilter, setVisitCountFilter] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);

  // Static orders data
  useEffect(() => {
    const ordersData = [
      {
        id: 1,
        order_id: "ORD-001",
        order_date: "22 Feb 2025",
        order_by: "WOS",
        amount: 10000,
        paid: 10000,
        payment_status: "Paid",
        payment_method: "UPI",
        due_date: "22 Feb 2025"
      },
      {
        id: 2,
        order_id: "ORD-002",
        order_date: "07 Feb 2025",
        order_by: "Agent",
        amount: 25750,
        paid: 10750,
        payment_status: "Partially Paid",
        payment_method: "Bank Transfer",
        due_date: "04 Mar 2025"
      },
      {
        id: 3,
        order_id: "ORD-003",
        order_date: "30 Jan 2025",
        order_by: "Website",
        amount: 50125,
        paid: 0,
        payment_status: "Unpaid",
        payment_method: "-",
        due_date: "13 Feb 2025"
      },
      {
        id: 4,
        order_id: "ORD-004",
        order_date: "17 Jan 2025",
        order_by: "WOS",
        amount: 75900,
        paid: 50000,
        payment_status: "Partially Paid",
        payment_method: "Cash",
        due_date: "30 Jan 2025"
      },
      {
        id: 5,
        order_id: "ORD-005",
        order_date: "02 Dec 2024",
        order_by: "Agent",
        amount: 250000,
        paid: 125000,
        payment_status: "Unpaid",
        payment_method: "-",
        due_date: "15 Dec 2024"
      },
      {
        id: 6,
        order_id: "ORD-006",
        order_date: "30 Nov 2024",
        order_by: "Website",
        amount: 750300,
        paid: 250500,
        payment_status: "Partially Paid",
        payment_method: "Cheque",
        due_date: "12 Nov 2024"
      },
      {
        id: 7,
        order_id: "ORD-007",
        order_date: "12 Oct 2024",
        order_by: "Phone",
        amount: 999999,
        paid: 400000,
        payment_status: "Uncollectable",
        payment_method: "-",
        due_date: "25 Oct 2024"
      },
      {
        id: 8,
        order_id: "ORD-008",
        order_date: "09 Sep 2024",
        order_by: "WOS",
        amount: 10000,
        paid: 5000,
        payment_status: "Paid",
        payment_method: "Credit Card",
        due_date: "04 Mar 2025"
      },
      {
        id: 9,
        order_id: "ORD-009",
        order_date: "13 Sep 2025",
        order_by: "Website",
        amount: 10000,
        paid: 5000,
        payment_status: "Paid",
        payment_method: "Credit Card",
        due_date: "04 Mar 2025"
      },
      {
        id: 10,
        order_id: "ORD-010",
        order_date: "12 Sep 2025",
        order_by: "Agent",
        amount: 10000,
        paid: 5000,
        payment_status: "Paid",
        payment_method: "Credit Card",
        due_date: "04 Mar 2025"
      },
      {
        id: 11,
        order_id: "ORD-011",
        order_date: "10 Aug 2025",
        order_by: "Phone",
        amount: 10000,
        paid: 5000,
        payment_status: "Partially Paid",
        payment_method: "Wallet",
        due_date: "04 Mar 2025"
      }
    ];
    setOrders(ordersData);
  }, []);

  // Format currency
  const formatCurrency = (amount) => {
    return `₹${amount.toLocaleString('en-IN')}`;
  };

  // Get badge class for Order By
  const getOrderByBadgeClass = (orderBy) => {
    switch (orderBy) {
      case "WOS":
        return "badge-soft-info";
      case "Agent":
        return "badge-soft-primary";
      case "Website":
        return "badge-soft-success";
      case "Phone":
        return "badge-soft-warning";
      default:
        return "badge-soft-secondary";
    }
  };

  // Get badge class for Payment Status
  const getPaymentStatusBadge = (status) => {
    switch (status) {
      case "Paid":
        return { class: "badge-soft-success", icon: "isax-tick-circle" };
      case "Partially Paid":
        return { class: "badge-soft-primary", icon: "isax-timer" };
      case "Unpaid":
        return { class: "badge-soft-warning", icon: "isax-slash" };
      case "Uncollectable":
        return { class: "badge-soft-danger", icon: "isax-danger" };
      default:
        return { class: "badge-soft-secondary", icon: "" };
    }
  };

  // Table columns for Orders
  const orderColumns = [
    {
      name: "Order ID",
      selector: (row) => row.order_id,
      sortable: true,
      cell: (row) => (
        <a href="javascript:void(0);" className="link-default">
          {row.order_id}
        </a>
      ),
    },
    {
      name: "Order Date",
      selector: (row) => row.order_date,
      sortable: true,
    },
    {
      name: "Order By",
      selector: (row) => row.order_by,
      cell: (row) => (
        <span className={`badge ${getOrderByBadgeClass(row.order_by)} badge-sm`}>
          {row.order_by}
        </span>
      ),
      sortable: true,
    },
    {
      name: "Amount",
      selector: (row) => row.amount,
      cell: (row) => <span className="text-dark">{formatCurrency(row.amount)}</span>,
      sortable: true,
    },
    {
      name: "Paid",
      selector: (row) => row.paid,
      cell: (row) => formatCurrency(row.paid),
      sortable: true,
    },
    {
      name: "Payment Status",
      selector: (row) => row.payment_status,
      cell: (row) => {
        const badge = getPaymentStatusBadge(row.payment_status);
        return (
          <span className={`badge ${badge.class} badge-sm d-inline-flex align-items-center`}>
            {row.payment_status}
            {badge.icon && <i className={`isax ${badge.icon} ms-1`} />}
          </span>
        );
      },
      sortable: true,
    },
    {
      name: "Payment Method",
      selector: (row) => row.payment_method,
      sortable: true,
    },
    {
      name: "Due Date",
      selector: (row) => row.due_date,
      sortable: true,
    },
    {
      name: "Action",
      width: "120px",
      cell: (row) => (
        <div className="d-flex action-item">
          <button
            className="dropdown-item d-flex align-items-center me-2"
            title="View"
            data-bs-toggle="modal"
            data-bs-target="#order_details_modal"
            onClick={() => setSelectedOrder(row)}
          >
            <i className="isax isax-eye" />
          </button>
          <button
            className="dropdown-item d-flex align-items-center me-2"
            title="Edit"
          >
            <i className="isax isax-edit" />
          </button>
        </div>
      ),
      ignoreRowClick: true,
      allowOverflow: true,
      button: true,
    },
  ];

  useEffect(() => {
    if (!employeeId) return;
    const run = async () => {
      setLoading(true);
      try {
        const [vRes, aRes, empRes, planRes, leadRes] = await Promise.all([
          axios.get(`http://localhost:7000/api/shop_visits/employee/${employeeId}`, { withCredentials: true }),
          axios.get(`http://localhost:7000/api/attendance/employee/${employeeId}`, { withCredentials: true }),
          axios.get(`http://localhost:7000/api/employees/details/employeealldetails/${employeeId}`, { withCredentials: true }),
          axios.get("http://localhost:7000/api/dayPlan/get", { withCredentials: true }),
          axios.get("http://localhost:7000/api/leads/get", { withCredentials: true }),
        ]);
        const visitRows = Array.isArray(vRes.data) ? vRes.data.filter((v) => v.is_deleted !== 1) : [];
        setVisits(visitRows);
        setAttendance(Array.isArray(aRes.data) ? aRes.data : []);
        setEmployeeDetails(empRes.data?.details || empRes.data || {});
        const plans = Array.isArray(planRes.data) ? planRes.data : [];
        const filteredPlans = plans.filter((p) => String(p.employee_id) === String(employeeId) && p.is_delete !== 1);
        setDayPlans(filteredPlans);
        setLeads(Array.isArray(leadRes.data) ? leadRes.data : []);
      } catch (e) {
        console.error(e);
        setVisits([]);
        setAttendance([]);
        setEmployeeDetails({});
        setDayPlans([]);
        setLeads([]);
      } finally {
        setLoading(false);
      }
    };
    run();
  }, [employeeId]);

  // Filter visits by date range and min count, then group by date
  const filteredVisits = useMemo(() => {
    let result = visits;

    if (startDate) {
      result = result.filter((v) => {
        const d = v.check_in_time ? String(v.check_in_time).slice(0, 10) : "";
        return d >= startDate;
      });
    }
    if (endDate) {
      result = result.filter((v) => {
        const d = v.check_in_time ? String(v.check_in_time).slice(0, 10) : "";
        return d <= endDate;
      });
    }

    // min visits per day filter
    if (visitCountFilter !== "all") {
      const counts = new Map();
      result.forEach((v) => {
        const d = v.check_in_time ? String(v.check_in_time).slice(0, 10) : "";
        if (!d) return;
        counts.set(d, (counts.get(d) || 0) + 1);
      });
      const minCount = parseInt(visitCountFilter);
      result = result.filter((v) => {
        const d = v.check_in_time ? String(v.check_in_time).slice(0, 10) : "";
        return d && (counts.get(d) || 0) >= minCount;
      });
    }

    return result;
  }, [visits, startDate, endDate, visitCountFilter]);

  // Build maps for visits and plans by date
  const visitsByDate = useMemo(() => {
    const byDate = new Map();
    filteredVisits.forEach((v) => {
      const dateSource = v.check_in_time || v.created_at || v.updated_at;
      const date = dateSource ? String(dateSource).slice(0, 10) : "";
      if (!date) return;
      if (!byDate.has(date)) byDate.set(date, []);
      byDate.get(date).push(v);
    });
    return byDate;
  }, [filteredVisits]);

  const plansByDate = useMemo(() => {
    const byDate = new Map();
    const leadMap = new Map(leads.map((l) => [String(l.id), l]));
    dayPlans.forEach((p) => {
      const date = p.plan_date ? String(p.plan_date).slice(0, 10) : "";
      if (!date) return;
      const leadInfo = leadMap.get(String(p.lead_id));
      const enriched = {
        ...p,
        lead_name: leadInfo?.person_name || leadInfo?.name || leadInfo?.shop_name || p.lead_name || "-",
        customer_name: leadInfo?.person_name || leadInfo?.name || p.customer_name || "-",
        shop_name: leadInfo?.shop_name || p.shop_name || "-",
        shop_address: leadInfo?.address || p.address || "-",
        // Add shop_id from lead for matching with visits (leads.id = shop_id in visits context)
        shop_id: leadInfo?.id || p.lead_id || p.shop_id || null,
      };
      if (!byDate.has(date)) byDate.set(date, []);
      byDate.get(date).push(enriched);
    });
    return byDate;
  }, [dayPlans, leads]);

  // Merge visits and plans per date for table
  const tableData = useMemo(() => {
    const allDates = new Set([...Array.from(visitsByDate.keys()), ...Array.from(plansByDate.keys())]);
    return Array.from(allDates)
      .map((date) => {
        const visitList = visitsByDate.get(date) || [];
        const planList = plansByDate.get(date) || [];

        // Count completed plans by matching visits with plans properly
        let completedCount = 0;
        planList.forEach((plan) => {
          const hasMatchingVisit = visitList.some((visit) => {
            // Match by shop_name (most reliable)
            if (plan.shop_name && visit.shop_name && plan.shop_name === visit.shop_name) {
              return visit.check_in_time || visit.check_out_time;
            }
            // Match by shop_id (lead_id in plan matches shop_id in visit)
            if (plan.shop_id && visit.shop_id && String(plan.shop_id) === String(visit.shop_id)) {
              return visit.check_in_time || visit.check_out_time;
            }
            // Match by lead_id to shop_id cross-reference
            if (plan.lead_id && visit.shop_id && String(plan.lead_id) === String(visit.shop_id)) {
              return visit.check_in_time || visit.check_out_time;
            }
            return false;
          });
          if (hasMatchingVisit) completedCount++;
        });

        const remainingCount = Math.max(planList.length - completedCount, 0);
        return {
          date,
          totalPlanned: planList.length,
          completed: completedCount,
          remaining: remainingCount,
          visits: visitList,
          plans: planList,
        };
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [visitsByDate, plansByDate]);

  // Data Table Configuration (Daily Visit Log grouped by date)
  const columns = [
    { name: "Date", selector: (row) => row.date, sortable: true, width: "140px" },
    {
      name: "Total Visits",
      selector: (row) => row.totalPlanned,
      sortable: true,
      width: "140px",
      center: true,
      cell: (row) => <span className="badge badge-soft-primary text-primary">{row.totalPlanned}</span>,
    },
    {
      name: "Completed Visits",
      selector: (row) => row.completed,
      sortable: true,
      width: "160px",
      center: true,
      cell: (row) => <span className="badge badge-soft-success text-success">{row.completed}</span>,
    },
    {
      name: "Remaining Visits",
      selector: (row) => row.remaining,
      sortable: true,
      width: "160px",
      center: true,
      cell: (row) => <span className="badge badge-soft-warning text-warning">{row.remaining}</span>,
    },
    {
      name: "Planned (shop / customer)",
      selector: (row) => row.plans,
      grow: 2,
      cell: (row) => (
        <div style={{ maxWidth: "380px" }}>
          {row.plans
            .slice(0, 3)
            .map((p) => `${p.shop_name || "Shop"} (${p.customer_name || p.lead_name || "Customer"})`)
            .join(", ")}
          {row.plans.length > 3 && ` +${row.plans.length - 3} more`}
        </div>
      ),
    },
    {
      name: "Details",
      width: "140px",
      center: true,
      cell: (row) => (
        <button className="btn btn-sm btn-outline-primary" onClick={() => handleViewDetails(row)}>
          <i className="isax isax-eye me-1"></i> Details
        </button>
      ),
    },
  ];

  const customStyles = {
    table: { style: { border: "1px solid #e5e7eb", borderRadius: "4px", backgroundColor: "#fff" } },
    headCells: { style: { backgroundColor: "#f9fafb", color: "#111827", fontWeight: "600", fontSize: "14px", borderBottom: "1px solid #e5e7eb", paddingTop: "4px", paddingBottom: "4px", lineHeight: "1.2" } },
    rows: { style: { borderBottom: "1px solid #f1f1f1", fontSize: "14px", "&:hover": { backgroundColor: "#f9fafb", minHeight: "35px" } } },
    cells: { style: { paddingTop: "12px", paddingBottom: "12px" } },
    pagination: { style: { borderTop: "1px solid #e5e7eb", backgroundColor: "#fff", padding: "10px" } },
  };

  const handleViewDetails = (row) => {
    const { date, visits: visitList, plans: planList } = row;
    const att = attendance.find((a) => a.date === date);
    const selfieUrl = att?.selfi_pic ? `/uploads/attendance_selfi/${att.selfi_pic}` : "";

    navigate("/employee/visit-details", {
      state: {
        date,
        visits: visitList,
        plans: planList,
        selfie: selfieUrl,
        employeeName,
      },
    });
  };

  // Export functions
  const exportPDF = () => {
    try {
      const doc = new jsPDF();
      doc.text("Employee Visit Report", 14, 10);
      doc.text(`Employee: ${employeeName}`, 14, 20);
      doc.text(`Total Visits: ${visits.length}`, 14, 30);

      autoTable(doc, {
        head: [["Date", "Shop Name", "Check-in Time", "Check-out Time"]],
        body: visits.map((v) => [
          String(v.check_in_time).slice(0, 10),
          v.shop_name || "-",
          v.check_in_time || "-",
          v.check_out_time || "-"
        ]),
        startY: 40,
      });
      doc.save(`${employeeName}_visit_report.pdf`);

      setTimeout(() => {
        showSuccessToast("PDF exported successfully");
      }, 300);
    } catch (err) {
      console.error(err);
      showErrorToast("Failed to export PDF");
    }
  };

  const exportExcel = () => {
    try {
      const worksheet = XLSX.utils.json_to_sheet(visits);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Visits");
      XLSX.writeFile(workbook, `${employeeName}_visit_report.xlsx`);

      setTimeout(() => {
        showSuccessToast("Excel exported successfully");
      }, 300);
    } catch (err) {
      console.error(err);
      showErrorToast("Failed to export Excel");
    }
  };

  if (!employeeId) {
    return (
      <div className="page-wrapper">
        <div className="content content-two">
          <div className="card"><div className="card-body">Invalid employee. <button className="btn btn-link" onClick={() => navigate(-1)}>Go Back</button></div></div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-wrapper">
      <div className="content content-two">
        <div className="d-flex align-items-center justify-content-between mb-3">
          <h5 className="mb-0">{employeeName} — Daily Visit Log</h5>
          <div className="d-flex gap-2">
            <button className="btn btn-outline-success d-flex align-items-center" onClick={exportExcel}>
              <i className="isax isax-document-text me-2"></i> Export Excel
            </button>
            <button className="btn btn-outline-danger d-flex align-items-center" onClick={exportPDF}>
              <i className="isax isax-document me-2"></i> Export PDF
            </button>
            <button className="btn btn-outline-secondary d-flex align-items-center" onClick={() => navigate(-1)}>
              Back
            </button>
          </div>
        </div>

        <div className="row g-3 mb-3">
          {/* Employee Details */}
          <div className="col-md-7">
            <div className="card shadow-sm h-100">
              <div className="card-header bg-cust-vaata text-white fw-semibold">Employee Details</div>
              <div className="card-body">
                <div className="row gy-3">
                  <div className="col-md-6 d-flex align-items-center">
                    <i className="isax isax-security-user text-danger me-2"></i>
                    <div>
                      <small className="text-muted d-block">Employee ID</small>
                      <span className="fw-semibold text-black">{employeeDetails.employee_id || "-"}</span>
                    </div>
                  </div>
                  <div className="col-md-6 d-flex align-items-center">
                    <i className="isax isax-user text-primary me-2"></i>
                    <div>
                      <small className="text-muted d-block">Name</small>
                      <span className="fw-semibold text-black">{employeeDetails.name || employeeName || "-"}</span>
                    </div>
                  </div>
                  <div className="col-md-6 d-flex align-items-center">
                    <i className="isax isax-security-user text-info me-2"></i>
                    <div>
                      <small className="text-muted d-block">Role</small>
                      <span className="fw-semibold text-black">{employeeDetails.role || "-"}</span>
                    </div>
                  </div>
                  <div className="col-md-6 d-flex align-items-center">
                    <i className="isax isax-mobile text-green me-2"></i>
                    <div>
                      <small className="text-muted d-block">Phone No.</small>
                      <span className="fw-semibold text-black">{employeeDetails.mobile || "-"}</span>
                    </div>
                  </div>
                  <div className="col-md-12 d-flex align-items-center">
                    <i className="isax isax-sms text-danger me-2"></i>
                    <div>
                      <small className="text-muted d-block">Email</small>
                      <span className="fw-semibold text-black text-break">{employeeDetails.email || "-"}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Summary & Filters card beside details */}
          <div className="col-md-5">
            <div className="card shadow-sm h-100">

              <div className="card-header bg-cust-vaata text-white fw-semibold">Summary & Filters</div>
              <div className="card-body">
                <div className="mb-3">
                  <label className="form-label small fw-bold">Date Range</label>
                  <div className="input-group input-group-sm">
                    <input type="date" className="form-control" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
                    <span className="input-group-text">to</span>
                    <input type="date" className="form-control" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
                  </div>
                </div>
                <div className="row">
                  <div className="col-md-10">
                    <div className="mb-3">
                      <label className="form-label small fw-bold">Min. Visits per Day</label>
                      <select
                        className="form-select form-select-sm"
                        value={visitCountFilter}
                        onChange={(e) => setVisitCountFilter(e.target.value)}
                      >
                        <option value="all">Show All</option>
                        <option value="1">1+ Visits</option>
                        <option value="2">2+ Visits</option>
                        <option value="3">3+ Visits</option>
                        <option value="5">5+ Visits</option>
                      </select>
                    </div>
                  </div>
                  <div className="col-md-2 d-flex align-items-center justify-content-center">
                    <div>
                      <button
                        className="btn btn-sm  bg-dark text-white"
                        onClick={() => {
                          setStartDate("");
                          setEndDate("");
                          setVisitCountFilter("all");
                        }}
                      >
                        Reset
                      </button>
                    </div>
                  </div>
                </div>


              </div>
            </div>
          </div>
        </div>

        {/* Daily Visit Log Table */}
        <div className="card shadow-sm">
          <div className="card-header bg-white">
            <h6 className="mb-0">Daily Visit Log</h6>
          </div>
          <div className="card-body p-0">
            <DataTable
              columns={columns}
              data={tableData}
              pagination
              highlightOnHover
              responsive
              striped
              persistTableHead
              progressPending={loading}
              progressComponent={
                <div className="text-center py-4">
                  <div className="spinner-border text-primary" role="status">
                    <span className="visually-hidden">Loading...</span>
                  </div>
                  <p className="mt-2 text-muted">Loading visits...</p>
                </div>
              }
              noDataComponent={
                <div className="text-center py-4">
                  <p className="text-muted">No visits found matching criteria.</p>
                </div>
              }
              customStyles={customStyles}
            />
          </div>
        </div>

        {/* Orders & Payments Table */}
        <div className="card shadow-sm mt-3">
          <div className="card-header bg-white">
            <h6 className="mb-0">Orders & Payments</h6>
          </div>
          <div className="card-body p-0">
            <DataTable
              columns={orderColumns}
              data={orders}
              pagination
              highlightOnHover
              responsive
              striped
              persistTableHead
              customStyles={customStyles}
              noDataComponent={
                <div className="text-center py-4">
                  <p className="text-muted">No orders found</p>
                </div>
              }
            />
          </div>
        </div>

      </div>

      {/* Order Details Modal */}
      <div className="modal fade" id="order_details_modal" tabIndex="-1" aria-hidden="true">
        <div className="modal-dialog modal-dialog-centered modal-lg">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">Order Details</h5>
              <button
                type="button"
                className="btn-close"
                data-bs-dismiss="modal"
                aria-label="Close"
              ></button>
            </div>

            <div className="modal-body">
              {selectedOrder && (
                <>
                  {/* Order ID and Sub-header */}
                  <div className="d-flex justify-content-between align-items-center mb-2 pb-2 border-bottom">
                    <div>
                      <small className="text-muted d-block mb-1">Order ID</small>
                      <h4 className="mb-0 text-primary fw-bold">{selectedOrder.order_id}</h4>
                    </div>
                    <div>
                      <span className={`badge ${getOrderByBadgeClass(selectedOrder.order_by)}`} style={{ padding: "10px 20px", fontSize: "15px" }}>
                        {selectedOrder.order_by}
                      </span>
                    </div>
                  </div>

                  {/* Side by Side Tables */}
                  <div className="row">
                    {/* Order Information */}
                    <div className="col-md-6">
                      <h6 className="mb-3 fw-bold text-primary">Order Information</h6>
                      <div className="table-responsive">
                        <table className="table table-bordered table-sm">
                          <tbody>
                            <tr>
                              <td className="bg-light fw-semibold" style={{ width: '45%' }}>Order Date</td>
                              <td>{selectedOrder.order_date}</td>
                            </tr>
                            <tr>
                              <td className="bg-light fw-semibold">Due Date</td>
                              <td>{selectedOrder.due_date}</td>
                            </tr>
                            <tr>
                              <td className="bg-light fw-semibold">Order By</td>
                              <td>{selectedOrder.order_by}</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Payment Information */}
                    <div className="col-md-6">
                      <h6 className="mb-3 fw-bold text-info">Payment Information</h6>
                      <div className="table-responsive">
                        <table className="table table-bordered table-sm">
                          <tbody>
                            <tr>
                              <td className="bg-light fw-semibold" style={{ width: '45%' }}>Amount</td>
                              <td><strong className="text-dark">{formatCurrency(selectedOrder.amount)}</strong></td>
                            </tr>
                            <tr>
                              <td className="bg-light fw-semibold">Paid Amount</td>
                              <td><span className="text-success fw-semibold">{formatCurrency(selectedOrder.paid)}</span></td>
                            </tr>
                            <tr>
                              <td className="bg-light fw-semibold">Payment Method</td>
                              <td>{selectedOrder.payment_method}</td>
                            </tr>
                            <tr>
                              <td className="bg-light fw-semibold">Status</td>
                              <td>
                                {(() => {
                                  const badge = getPaymentStatusBadge(selectedOrder.payment_status);
                                  return (
                                    <span className={`badge ${badge.class} d-inline-flex align-items-center`}>
                                      {selectedOrder.payment_status}
                                    </span>
                                  );
                                })()}
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmployeeVisitCalendar;


