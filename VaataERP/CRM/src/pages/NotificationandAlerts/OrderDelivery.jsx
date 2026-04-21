import React, { useEffect, useState } from "react";
import DataTable from "react-data-table-component";
import axios from "axios";
import { toast } from "react-toastify";
import { io } from "socket.io-client";
import { format } from "date-fns";
import { Link } from "react-router-dom";

const OrderDelivery = () => {
  const [rows, setRows] = useState([]);
  const [selectedLog, setSelectedLog] = useState(null);
  const [deleteLog, setDeleteLog] = useState(null);
  const [activeTab, setActiveTab] = useState("all");
  const [dateFilter, setDateFilter] = useState("today");
  const [customDate, setCustomDate] = useState("");

  useEffect(() => {
    loadOrderDelivery();

    // Connect to socket.io for real-time updates
    const socket = io(`http://localhost:7000`);

    // Listen for new order notifications
    socket.on("new_order", (data) => {
      loadOrderDelivery(); // Reload notifications
    });

    socket.on("new_notification", (data) => {
      if (data.entity_type === "order") {
        loadOrderDelivery(); // Reload notifications
      }
    });

    socket.on("notification_update", () => {
      loadOrderDelivery(); // Reload when notification is marked as read
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  const loadOrderDelivery = async () => {
    try {
      const res = await axios.get("http://localhost:7000/api/notifications/order-delivery", {
        withCredentials: true,
      });
      const notifications = Array.isArray(res.data) ? res.data : [];
      // Ensure is_read is boolean
      const formattedNotifications = notifications.map(n => ({
        ...n,
        is_read: n.is_read === 1 || n.is_read === true || n.is_read === "1"
      }));
      setRows(formattedNotifications);
    } catch (err) {
      toast.info("Showing sample order-delivery notifications");
      setRows([
        { id: 1, customer_name: "ABC Stores", type: "Delivery", trigger: "Order Shipped", message: "Order #123 shipped", details: "Tracking #TRK123", created_at: "2025-12-25T10:30:00" },
        { id: 2, customer_name: "XYZ Traders", type: "Delay", trigger: "Delivery Delayed", message: "Traffic issue", details: "30 mins delay", created_at: "2025-12-24T14:20:00" },
        { id: 3, customer_name: "PQR Mart", type: "Attempt", trigger: "Delivery Attempted", message: "Left at doorstep", details: "No signature required", created_at: "2025-12-20T09:15:00" },
      ]);
    }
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
      const itemDate = new Date(r.created_at || r.time);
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
    const dateFiltered = getFilteredByDate(rows);
    let count = 0;
    // Helper to check if notification is unread
    const isUnread = (r) => {
      return r.is_read === false || r.is_read === 0 || r.is_read === "0" || !r.is_read;
    };

    switch (type) {
      case "all":
        count = dateFiltered.filter(r => isUnread(r)).length;
        break;
      case "orders":
        // Include both new orders and delivery notifications
        count = dateFiltered.filter(r => r.order_uid && (r.trigger === "Order Created" || r.type?.toLowerCase() === "delivery") && isUnread(r)).length;
        break;
      case "delay":
        count = dateFiltered.filter(r => r.type?.toLowerCase() === "delay" && isUnread(r)).length;
        break;
      case "attempt":
        count = dateFiltered.filter(r => r.type?.toLowerCase() === "attempt" && isUnread(r)).length;
        break;
      default:
        count = 0;
    }
    return count;
  };

  const handleMarkAsRead = async (id) => {
    try {
      await axios.put(`http://localhost:7000/api/notifications/${id}/read`, {}, { withCredentials: true });
      // Update local state immediately for instant UI update
      setRows(prevRows => {
        const updated = prevRows.map(row =>
          row.id === id ? { ...row, is_read: true } : row
        );
        return updated;
      });
      toast.success("Marked as read");
      // Reload after a short delay to ensure sync with server
      setTimeout(() => {
        loadOrderDelivery();
      }, 500);
    } catch (error) {
      console.error("Error marking read:", error);
      toast.error("Failed to mark as read");
    }
  };

  const getFilteredData = () => {
    let categoryData = [];
    switch (activeTab) {
      case "all":
        categoryData = rows;
        break;
      case "orders":
        // Include both new orders and delivery notifications
        categoryData = rows.filter(r => r.order_uid && (r.trigger === "Order Created" || r.type?.toLowerCase() === "delivery"));
        break;
      case "delay":
        categoryData = rows.filter(r => r.type?.toLowerCase() === "delay");
        break;
      case "attempt":
        categoryData = rows.filter(r => r.type?.toLowerCase() === "attempt");
        break;
      default:
        categoryData = [];
    }

    return getFilteredByDate(categoryData);
  };

  // Format currency helper
  const formatCurrency = (amount) => {
    const num = Number(amount) || 0;
    return `₹${num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  // Helper function to fix rupee symbol in notification messages
  const formatNotificationMessage = (message) => {
    if (!message) return message;
    // Replace question mark before numbers with rupee symbol
    // Handle various cases: ?940, ? 940, | ?940, etc.
    return message
      .replace(/\|\s*\?\s*(\d+\.?\d*)/g, '| ₹$1') // Replace | ?940 or |?940 with | ₹940
      .replace(/\?\s*(\d+\.?\d*)/g, '₹$1') // Replace ?940 or ? 940.00 with ₹940 or ₹940.00
      .replace(/\\u20B9/g, '₹') // Replace Unicode escape sequence
      .replace(/\u20B9/g, '₹'); // Ensure proper rupee symbol
  };

  // TABLE COLUMNS
  const columns = [
    {
      name: "Date",
      selector: (row) => row.created_at,
      cell: (row) => (<span>{format(new Date(row.created_at), "dd MMM yyyy, hh:mm a")}</span>),
      sortable: true,
    },
    { name: "Customer", selector: (row) => row.customer_name, sortable: true },
    {
      name: "Order ID",
      selector: (row) => row.order_uid || "-",
      cell: (row) => row.order_uid ? <span className="fw-semibold text-primary">{row.order_uid}</span> : "-",
      width: "120px",
    },
    {
      name: "Type",
      selector: (row) => row.type,
      cell: (row) => {
        let badgeClass = "badge-soft-primary";
        if (row.type === "Delivery") badgeClass = "badge-soft-success";
        else if (row.type === "Delay") badgeClass = "badge-soft-warning";
        else if (row.type === "Attempt") badgeClass = "badge-soft-info";
        else if (row.trigger === "Order Created") badgeClass = "badge-soft-success";
        return <span className={`badge badge-sm ${badgeClass}`}>{row.type || "Order"}</span>;
      },
    },
    { name: "Trigger", selector: (row) => row.trigger },
    {
      name: "Amount",
      selector: (row) => row.total,
      cell: (row) => row.total ? <span className="fw-bold text-success">{formatCurrency(row.total)}</span> : "-",
      width: "120px",
      sortable: true,
    },
    {
      name: "Message",
      selector: (row) => row.message,
      cell: (row) => <span>{formatNotificationMessage(row.message)}</span>,
      sortable: true,
      wrap: true,
      grow: 2
    },
    {
      name: "Status",
      selector: (row) => row.is_read,
      cell: (row) => {
        const isRead = row.is_read === 1 || row.is_read === true || row.is_read === "1" || row.is_read === "true";
        return (<span className={`badge badge-sm ${isRead ? "badge-soft-secondary" : "badge-soft-success"}`}>{isRead ? "Read" : "New"}</span>);
      },
      sortable: true,
      width: "100px",
    },
    {
      name: "Action",
      width: "120px",
      cell: (row) => (
        <div className="d-flex action-item gap-2">
          <button className="dropdown-item d-flex align-items-center" title="View" onClick={async () => {
            setSelectedLog(row);
            window.bootstrap.Modal.getOrCreateInstance(document.getElementById("view_order_delivery")).show();
            // Mark as read when viewed
            const isRead = row.is_read === 1 || row.is_read === true || row.is_read === "1" || row.is_read === "true";
            if (!isRead) {
              await handleMarkAsRead(row.id);
            }
          }}>
            <i className="isax isax-eye"></i>
          </button>
          {(() => {
            const isRead = row.is_read === 1 || row.is_read === true || row.is_read === "1" || row.is_read === "true";
            return !isRead && (
              <button className="dropdown-item d-flex align-items-center" title="Mark as Read" onClick={() => handleMarkAsRead(row.id)}>
                <i className="isax isax-tick-circle text-success"></i>
              </button>
            );
          })()}
          <button className="dropdown-item d-flex align-items-center" title="Delete" onClick={() => { setDeleteLog(row); window.bootstrap.Modal.getOrCreateInstance(document.getElementById("delete_order_delivery")).show(); }}>
            <i className="isax isax-trash"></i>
          </button>
        </div>
      ),
      ignoreRowClick: true,
      button: true,
    },
  ];

  const handleDelete = () => {
    if (!deleteLog) return;
    setRows(rows.filter((r) => r.id !== deleteLog.id));
    toast.success(`Deleted notification for ${deleteLog.customer_name}`);
  };

  const tabs = [
    { key: "all", label: "All", icon: "isax-note" },
    { key: "orders", label: "Orders", icon: "isax-shopping-cart" },
    { key: "delay", label: "Delay", icon: "isax-clock" },
    { key: "attempt", label: "Attempt", icon: "isax-refresh" },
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
            <h5 className="mb-0"><i className="isax isax-truck-fast me-2"></i>Order Delivery Notifications</h5>
          </div>
          <div className="card-body">
            {/* Tabs Row */}
            <div className="d-flex align-items-center justify-content-between flex-wrap gap-3 mb-3">
              {/* Left - Tab Chips */}
              <div className="d-flex align-items-center flex-wrap gap-2">
                {tabs.map((tab) => {
                  const count = getUnreadCount(tab.key);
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

            {/* Content Area */}
            <div className="table-responsive table-scroll-body rounded">
              <DataTable
                columns={columns}
                data={getFilteredData()}
                pagination
                highlightOnHover
                striped
                noDataComponent="No delivery notifications found"
                customStyles={customStyles}
              />
            </div>
          </div>
        </div>
      </div>

      {/* View Modal */}
      <div className="modal fade" id="view_order_delivery" tabIndex="-1" aria-hidden="true">
        <div className="modal-dialog modal-dialog-centered modal-md">
          <div className="modal-content border-0 shadow rounded-4">
            <div className="modal-header bg-light border-bottom">
              <h4 className="modal-title fw-bold text-dark">Delivery Details</h4>
              <button type="button" className="btn-close" data-bs-dismiss="modal"></button>
            </div>
            <div className="modal-body bg-white p-4">
              {selectedLog ? (
                <>
                  <div className="row gy-3">
                    <div className="col-md-6 d-flex align-items-center"><i className="isax isax-profile-circle fs-cust-icon text-primary me-2"></i><div><small className="text-muted d-block">Customer</small><span className="fw-semibold text-black">{selectedLog.customer_name}</span></div></div>
                    <div className="col-md-6 d-flex align-items-center"><i className="isax isax-tag fs-cust-icon text-success me-2"></i><div><small className="text-muted d-block">Type</small><span className="fw-semibold text-black">{selectedLog.type || "Order"}</span></div></div>
                  </div>
                  {selectedLog.order_uid && (
                    <div className="row gy-3 mt-1">
                      <div className="col-md-6 d-flex align-items-center"><i className="isax isax-shopping-cart fs-cust-icon text-info me-2"></i><div><small className="text-muted d-block">Order ID</small><span className="fw-semibold text-black">{selectedLog.order_uid}</span></div></div>
                      {selectedLog.total && (
                        <div className="col-md-6 d-flex align-items-center"><i className="isax isax-money-recive fs-cust-icon text-success me-2"></i><div><small className="text-muted d-block">Total Amount</small><span className="fw-semibold text-success">{formatCurrency(selectedLog.total)}</span></div></div>
                      )}
                    </div>
                  )}
                  <div className="row gy-3 mt-1">
                    <div className="col-md-12 d-flex align-items-center"><i className="isax isax-notification-status fs-cust-icon text-warning me-2"></i><div><small className="text-muted d-block">Trigger</small><span className="fw-semibold text-black">{selectedLog.trigger}</span></div></div>
                  </div>
                  {selectedLog.delivery_status && (
                    <div className="row gy-3 mt-1">
                      <div className="col-md-6 d-flex align-items-center"><i className="isax isax-truck-fast fs-cust-icon text-primary me-2"></i><div><small className="text-muted d-block">Delivery Status</small><span className="fw-semibold text-black">{selectedLog.delivery_status || "PENDING"}</span></div></div>
                      {selectedLog.processing_status && (
                        <div className="col-md-6 d-flex align-items-center"><i className="isax isax-setting-2 fs-cust-icon text-secondary me-2"></i><div><small className="text-muted d-block">Processing Status</small><span className="fw-semibold text-black">{selectedLog.processing_status}</span></div></div>
                      )}
                    </div>
                  )}
                  <div className="mt-4"><h6 className="fw-semibold mb-2"><i className="isax isax-message-text text-primary me-2"></i>Message</h6><div className="p-3 bg-light border rounded-3 text-dark">{formatNotificationMessage(selectedLog.message)}</div></div>
                  {selectedLog.details && (<div className="mt-4"><h6 className="fw-semibold mb-2"><i className="isax isax-document-text text-secondary me-2"></i>Details</h6><div className="p-3 bg-light border rounded-3 text-dark">{formatNotificationMessage(selectedLog.details)}</div></div>)}
                </>
              ) : (<p className="text-muted">No item selected</p>)}
            </div>
          </div>
        </div>
      </div>

      {/* Delete Modal */}
      <div className="modal fade" id="delete_order_delivery" tabIndex="-1" aria-hidden="true">
        <div className="modal-dialog modal-dialog-centered modal-sm">
          <div className="modal-content">
            <div className="modal-body text-center">
              <div className="mb-3"><img src="assets/img/icons/delete.svg" alt="delete" /></div>
              <h6 className="mb-1">Delete Notification</h6>
              <p className="mb-0">Are you sure you want to delete?</p>
            </div>
            <div className="modal-footer d-flex justify-content-center">
              <button type="button" className="btn btn-outline-secondary me-2" data-bs-dismiss="modal">Cancel</button>
              <button type="button" className="btn btn-danger" onClick={() => { handleDelete(); const modalEl = document.getElementById("delete_order_delivery"); if (modalEl && window.bootstrap?.Modal) { window.bootstrap.Modal.getInstance(modalEl)?.hide(); } }}>Delete</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrderDelivery;
