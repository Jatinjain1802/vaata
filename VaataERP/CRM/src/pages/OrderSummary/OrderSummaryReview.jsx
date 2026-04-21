import React, { useState, useEffect, useMemo } from "react";
import axios from "axios";
import { showSuccessToast, showErrorToast } from "../../utils/customToast";
import DataTable from "react-data-table-component";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import Select from "react-select";
import usePermission from "../../hooks/usePermission";

const OrderSummaryReview = () => {
  const { canCreate, canUpdate, canDelete } = usePermission("orders");
  const [orders, setOrders] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [dataLoaded, setDataLoaded] = useState(false);

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const [loadingSave, setLoadingSave] = useState(false);
  const [loadingDelete, setLoadingDelete] = useState(false);

  // Filter States
  const [filterAgent, setFilterAgent] = useState([]);
  const [filterStatus, setFilterStatus] = useState([]);
  const [filterDateRange, setFilterDateRange] = useState([null, null]);
  const [filterStartDate, filterEndDate] = filterDateRange;
  const [filterPaymentStatus, setFilterPaymentStatus] = useState([]);
  const [tempPaymentStatus, setTempPaymentStatus] = useState([]);


  // Temp Filter States (for Offcanvas)
  const [tempAgent, setTempAgent] = useState([]);
  const [tempStatus, setTempStatus] = useState([]);
  const [tempDateRange, setTempDateRange] = useState([null, null]);
  const [tempStartDate, tempEndDate] = tempDateRange;
  const [selectedCustomer, setSelectedCustomer] = useState([]);


  const applyFilters = () => {
    setFilterAgent(tempAgent);
    setFilterPaymentStatus(tempPaymentStatus); // ✅  
    setFilterDateRange(tempDateRange);
  };

  const resetFilters = () => {
    setTempAgent([]);
    setTempPaymentStatus([]); // ✅
    setTempDateRange([null, null]);

    setFilterAgent([]);
    setFilterPaymentStatus([]); // ✅
    setFilterDateRange([null, null]);
    setSelectedCustomer([]);
  };

  const customerOptions = useMemo(() => {
    const uniqueCustomers = {};

    orders.forEach((order) => {
      if (order.customer_id && order.customer_name) {
        uniqueCustomers[order.customer_id] = order.customer_name;
      }
    });

    return Object.entries(uniqueCustomers).map(([id, name]) => ({
      value: id,
      label: name,
    }));
  }, [orders]);



  // ---------- Fetch functions ----------
  const fetchOrders = async () => {
    setDataLoaded(false);
    try {
      const res = await axios.get("http://localhost:7000/api/orders", { withCredentials: true });
      setOrders(res.data.data || []);
    } catch (err) {
      console.error("Fetch orders error:", err);
      showErrorToast("Error fetching orders");
    } finally {
      setDataLoaded(true);
    }
  };

  const fetchEmployees = async () => {
    try {
      const res = await axios.get("http://localhost:7000/api/employees/get", { withCredentials: true });
      setEmployees(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Fetch employees error:", err);
      showErrorToast("Error fetching agents");
      setEmployees([]);
    }
  };

  useEffect(() => {
    fetchOrders();
    fetchEmployees();
    // eslint-disable-next-line
  }, []);

  // ---------- Helpers ----------
  const filteredData = orders.filter((item) => {
    // 1. Search
    const searchMatch = ["id", "order_uid", "customer_name", "wa_phone"].some((key) =>
      ((item[key] || "") + "").toString().toLowerCase().includes(searchTerm.toLowerCase())
    );

    // 2. Agent (check agent_name or delivery_agent_id if you knew the name)
    // Assuming 'agent_name' is populated on the order object from backend or edit
    // 2. Agent
    const agentMatch =
      filterAgent.length > 0
        ? filterAgent.some((agent) =>
          (item.agent_name || "").toLowerCase().includes(agent.toLowerCase())
        )
        : true;

    // 3. Status
    const paymentStatusMatch =
      filterPaymentStatus.length > 0
        ? filterPaymentStatus.includes(item.payment_status)
        : true;

    // 4. Date Range
    let dateMatch = true;
    if (filterStartDate || filterEndDate) {
      const itemDate = new Date(item.created_at);
      if (filterStartDate) {
        const sDate = new Date(filterStartDate);
        sDate.setHours(0, 0, 0, 0);
        dateMatch = dateMatch && itemDate >= sDate;
      }
      if (filterEndDate) {
        const eDate = new Date(filterEndDate);
        eDate.setHours(23, 59, 59, 999);
        dateMatch = dateMatch && itemDate <= eDate;
      }
    }

    // 5. Customer filter
    const customerMatch =
      selectedCustomer.length > 0
        ? selectedCustomer.some(
          (cust) => cust.value === item.customer_id
        )
        : true;


    return (
      searchMatch &&
      agentMatch &&
      paymentStatusMatch && // ✅
      dateMatch &&
      customerMatch
    );



  });

  // When user opens edit modal, ensure we copy the object (so we edit a local clone)
  const openEditModal = (row) => {
    // clone to avoid accidental mutation of table state
    setSelectedOrder({ ...row });
    setShowEditModal(true);
  };

  const openViewModal = async (row) => {
    setSelectedOrder({ ...row });
    setShowViewModal(true);
    try {
      const res = await axios.get(`http://localhost:7000/api/orders/${row.id}`, { withCredentials: true });
      if (res.data.success) {
        let orderData = res.data.data;
        // Fetch return details
        try {
          const returnRes = await axios.get(`http://localhost:7000/api/order-returns/order/${row.id}`, { withCredentials: true });
          if (returnRes.data.success && returnRes.data.data.length > 0) {
            orderData.returns = returnRes.data.data;
          }
        } catch (retErr) {
          console.log("No returns found for this order");
        }
        setSelectedOrder(orderData);
      }
    } catch (err) {
      console.error("Error fetching order details:", err);
    }
  };

  const openDeleteModal = (row) => {
    setSelectedOrder({ ...row });
    setShowDeleteModal(true);
  };

  // ---------- Save (UPDATE) ----------
  const handleEditSave = async () => {
    if (!selectedOrder) return;
    if (!canUpdate) return;
    setLoadingSave(true);

    try {
      // Update Order Status
      if (selectedOrder.status) {
        await axios.patch(`http://localhost:7000/api/orders/${selectedOrder.id}/status`, {
          status: selectedOrder.status,
        }, { withCredentials: true });
      }

      // Update Delivery Status
      if (selectedOrder.delivery_status) {
        await axios.patch(`http://localhost:7000/api/orders/${selectedOrder.id}/delivery`, {
          delivery_status: selectedOrder.delivery_status,
          delivery_agent_id: selectedOrder.delivery_agent_id || null,
        }, { withCredentials: true });
      }

      showSuccessToast("Order updated successfully");
      setShowEditModal(false);

      const modal = document.getElementById("edit_order_modal");
      if (modal) {
        const bsModal = window.bootstrap.Modal.getInstance(modal);
        bsModal?.hide();
      }

      // refresh list
      await fetchOrders();
    } catch (err) {
      console.error("Update error:", err);
      showErrorToast("Update failed");
    } finally {
      setLoadingSave(false);
    }
  };

  // ---------- Delete (soft) ----------
  const handleDelete = async () => {
    if (!selectedOrder) return;
    if (!canDelete) return;
    setLoadingDelete(true);
    try {
      await axios.delete(`http://localhost:7000/api/orders/${selectedOrder.id}`, { withCredentials: true });
      showSuccessToast("Order deleted (soft) ✅");
      setShowDeleteModal(false);
      await fetchOrders();
    } catch (err) {
      console.error("Delete error:", err);
      showErrorToast("Delete failed");
    } finally {
      setLoadingDelete(false);
    }
  };

  const onAgentChange = (value) => {
    const emp = employees.find((e) => String(e.id) === String(value));
    setSelectedOrder((prev) => ({
      ...prev,
      employee_id: emp ? emp.id : null,
      agent_name: emp ? emp.name : "",
    }));
  };

  // Handle inline status update from table
  const handleInlineStatusUpdate = async (orderId, newStatus) => {
    if (!canUpdate) return;
    try {
      // Calculate delivery status based on processing status
      let newDeliveryStatus = "NOT_READY";
      if (["UNDER_DEVELOPMENT", "OUT_OF_STOCK", "ON_HOLD"].includes(newStatus)) {
        newDeliveryStatus = "NOT_READY";
      } else if (newStatus === "READY_TO_SHIP") {
        newDeliveryStatus = "READY_FOR_DELIVERY";
      } else if (newStatus === "CANCELLED") {
        newDeliveryStatus = "CANCELLED";
      }

      // Update status
      await axios.patch(`http://localhost:7000/api/orders/${orderId}/status`, { status: newStatus }, { withCredentials: true });

      // Update delivery status
      await axios.patch(`http://localhost:7000/api/orders/${orderId}/delivery`, {
        delivery_status: newDeliveryStatus,
        delivery_agent_id: null,
      }, { withCredentials: true });

      showSuccessToast("Status updated!");
      await fetchOrders();
    } catch (err) {
      console.error("Inline update error:", err);
      showErrorToast("Failed to update status");
    }
  };

  // Handle assign delivery agent from table
  const handleAssignDeliveryAgent = async (orderId, agentId, agentName) => {
    if (!canUpdate) return;
    try {
      await axios.patch(`http://localhost:7000/api/orders/${orderId}/delivery`, {
        delivery_status: agentId ? "ASSIGNED_TO_AGENT" : "READY_FOR_DELIVERY",
        delivery_agent_id: agentId || null,
      }, { withCredentials: true });

      showSuccessToast(agentId ? `Assigned to ${agentName}` : "Agent removed");
      await fetchOrders();
    } catch (err) {
      console.error("Assign agent error:", err);
      showErrorToast("Failed to assign agent");
    }
  };

  // Helper function to format status text (removes underscores and converts to title case)
  const formatStatusText = (text) => {
    if (!text || text === null || text === undefined) return "-";
    return String(text)
      .trim()
      .replace(/_/g, " ")
      .replace(/-/g, " ")
      .toLowerCase()
      .split(" ")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  };

  const columns = [
    {
      name: "S.No",
      selector: (row, index) => index + 1,
      width: "80px",
      sortable: false,
    },
    {
      name: "Order ID",
      selector: (row) => row.order_uid,
      sortable: true,
      width: "155px",
      cell: (row) => (
        <span className="chip-dark-primary">
          {row.order_uid}
        </span>
      ),
    },
    {
      name: "Order Date",
      selector: (row) => new Date(row.created_at).toLocaleDateString(),
      sortable: true,

    },
    {
      name: "Customer Name",
      selector: (row) => row.customer_name || "N/A",
      sortable: true,

    },
    {
      name: "Product",
      selector: (row) => row.product_names || "N/A",
      sortable: true,
      grow: 2,
      wrap: true,
    },
    {
      name: "Total Items",
      selector: (row) => row.total_quantity || 0,
      sortable: true,
    },
    { name: "Phone", selector: (row) => row.wa_phone, sortable: true },
    { name: "Total", selector: (row) => row.total, sortable: true },
    {
      name: "Payment Status",
      selector: (row) => row.payment_status,
      sortable: true,
      cell: (row) => {
        let className = "";
        const status = row.payment_status?.toUpperCase();
        if (status === "PAID") className = "chip-dark-success";
        else if (status === "UNPAID") className = "chip-dark-danger";
        else if (status === "COD") className = "chip-dark-warning";
        else if (status === "PARTIAL") className = "chip-dark-purple";
        else className = "chip-dark-secondary";
        return <span className={className}>{formatStatusText(row.payment_status)}</span>;
      },
    },
    {
      name: "Processing Status",
      selector: (row) => row.status,
      sortable: true,
      cell: (row) => {
        let className = "";
        const status = row.status?.toUpperCase();
        if (status === "RECEIVED") className = "chip-dark-secondary";
        else if (status === "IN_PROCESS") className = "chip-dark-info";
        else if (status === "UNDER_DEVELOPMENT") className = "chip-dark-warning";
        else if (status === "OUT_OF_STOCK") className = "chip-dark-danger";
        else if (status === "READY_TO_SHIP") className = "chip-dark-success";
        else if (status === "ON_HOLD") className = "chip-dark-warning";
        else if (status === "CANCELLED") className = "chip-dark-danger";
        else className = "chip-dark-secondary";
        return <span className={className}>{formatStatusText(row.status)}</span>;
      },
    },
    {
      name: "Delivery Status",
      selector: (row) => row.delivery_status,
      sortable: true,
      cell: (row) => {
        // Auto-calculate delivery status based on processing status
        const status = row.status?.toUpperCase();
        const deliveryStatus = row.delivery_status?.toUpperCase();

        // If processing status is dev/stock/hold, show Not Ready
        if (["UNDER_DEVELOPMENT", "OUT_OF_STOCK", "ON_HOLD"].includes(status)) {
          return <span className="chip-dark-warning">Not Ready</span>;
        }
        // If Ready to Ship and agent assigned
        if (status === "READY_TO_SHIP" && deliveryStatus === "ASSIGNED_TO_AGENT") {
          return <span className="chip-dark-info">Assigned</span>;
        }
        // If Ready to Ship but no agent
        if (status === "READY_TO_SHIP") {
          return <span className="chip-dark-success">Ready to Deliver</span>;
        }
        // Cancelled
        if (status === "CANCELLED" || deliveryStatus === "CANCELLED") {
          return <span className="chip-dark-danger">Cancelled</span>;
        }
        // Delivered
        if (deliveryStatus === "DELIVERED") {
          return <span className="chip-dark-success">Delivered</span>;
        }
        // Out for delivery
        if (deliveryStatus === "OUT_FOR_DELIVERY") {
          return <span className="chip-dark-purple">Out for Delivery</span>;
        }
        // Default - Not Ready (instead of Pending)
        return <span className="chip-dark-warning">Not Ready</span>;
      },
    },

    {
      name: "Action",
      cell: (row) => (
        <div className="d-flex action-item">
          <button
            type="button"
            className="dropdown-item d-flex align-items-center me-2"
            onClick={() => openEditModal(row)}
            data-bs-toggle={canUpdate ? "modal" : ""}
            data-bs-target="#edit_order_modal"
            disabled={!canUpdate}
            style={{ opacity: !canUpdate ? 0.5 : 1, cursor: !canUpdate ? "not-allowed" : "pointer" }}
          >
            <i className="isax isax-edit" style={{ fontSize: 14 }} />
          </button>
          <button
            type="button"
            className="dropdown-item d-flex align-items-center me-2"
            onClick={() => openViewModal(row)}
            data-bs-toggle="modal"
            data-bs-target="#view_order_modal"
          >
            <i className="isax isax-eye" style={{ fontSize: 14 }} />
          </button>



        </div>
      ),
      width: "150px",
    },
  ];
  const customStyles = {
    table: {
      style: {
        border: "1px solid #e5e7eb",
        borderRadius: "8px",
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
    rows: {
      style: {
        borderBottom: "1px solid #f1f1f1",
        fontSize: "14px",
        "&:hover": { backgroundColor: "#f9fafb", minHeight: "35px" },
      },
    },
    cells: { style: { paddingTop: "12px", paddingBottom: "12px" } },
    pagination: {
      style: {
        borderTop: "1px solid #e5e7eb",
        backgroundColor: "#fff",
        padding: "10px",
      },
    },
  };

  // Export helpers (operates on filteredData)
  const exportToPDF = () => {
    try {
      const doc = new jsPDF();
      doc.setFontSize(16);
      doc.text("Order Summary", 14, 20);
      doc.setFontSize(10);
      doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 28);

      const tableColumns = [
        "S.No",
        "Order ID",
        "Customer Name",
        "Phone",
        "Total Amount",
        "Total Items",
        "Payment Status",
        "Delivery Status",
        "Created At",
        "Status",
      ];

      const tableData = filteredData.map((row, i) => [
        i + 1,
        row.order_uid || row.id || "",
        row.customer_name || "N/A",
        row.wa_phone || "",
        row.total || "",
        row.total_quantity || 0,
        row.payment_status || "",
        row.delivery_status || "",
        row.created_at ? new Date(row.created_at).toLocaleDateString() : "",
        row.status || "",
      ]);

      autoTable(doc, {
        head: [tableColumns],
        body: tableData,
        startY: 36,
        styles: { fontSize: 8, cellPadding: 3 },
        headStyles: { fillColor: [79, 172, 254], textColor: 255 },
      });

      doc.save(`orders_${new Date().toISOString().split("T")[0]}.pdf`);
      showSuccessToast("PDF exported successfully!");
    } catch (err) {
      console.error(err);
      showErrorToast("Failed to export PDF!");
    }
  };

  const exportToExcel = () => {
    try {
      const excelData = filteredData.map((row, i) => ({
        "S.No": i + 1,
        "Order ID": row.order_uid || row.id || "",
        "Customer Name": row.customer_name || "N/A",
        Phone: row.wa_phone || "",
        "Total Amount": row.total || "",
        "Total Items": row.total_quantity || 0,
        "Payment Status": row.payment_status || "",
        "Delivery Status": row.delivery_status || "",
        "Created At": row.created_at ? new Date(row.created_at).toLocaleDateString() : "",
        Status: row.status || "",
      }));

      const ws = XLSX.utils.json_to_sheet(excelData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Orders");
      const colWidths = Object.keys(excelData[0] || {}).map((k) => ({ wch: k.length + 5 }));
      ws["!cols"] = colWidths;
      XLSX.writeFile(wb, `orders_${new Date().toISOString().split("T")[0]}.xlsx`);
      showSuccessToast("Excel file exported successfully!");
    } catch (err) {
      console.error(err);
      showErrorToast("Failed to export Excel file!");
    }
  };

  const copyToClipboard = async () => {
    try {
      const headers = ["S.No", "Order ID", "Customer Name", "Phone", "Total Amount", "Total Items", "Payment Status", "Delivery Status", "Created At", "Status"];
      const rows = filteredData.map((row, i) => [
        i + 1,
        row.order_uid || row.id || "",
        row.customer_name || "N/A",
        row.wa_phone || "",
        row.total || "",
        row.total_quantity || 0,
        row.payment_status || "",
        row.delivery_status || "",
        row.created_at ? new Date(row.created_at).toLocaleDateString() : "",
        row.status || "",
      ]);
      const tsv = [headers.join("\t"), ...rows.map((r) => r.join("\t"))].join("\n");
      await navigator.clipboard.writeText(tsv);
      showSuccessToast("Data copied to clipboard!");
    } catch (err) {
      console.error(err);
      showErrorToast("Failed to copy data to clipboard!");
    }
  };
  // ---------- Render ----------
  return (
    <div className="page-wrapper">
      <div className="content content-two">
        <div className="card">
          <div className="card-header d-flex align-items-center justify-content-between">
            <h5 className="mb-0"><i className="isax isax-document-text5 me-2"></i>Order Summary Review</h5>
          </div>
          <div className="card-body">
            {/* Header */}


            {/* Search & Filter */}
            <div className="mb-2">
              <div className="d-flex align-items-center justify-content-between mb-3 flex-wrap gap-3">
                <div className="d-flex gap-2">
                  <div className="position-relative">
                    <input
                      type="text"
                      className="form-control ps-5"
                      placeholder="Search by Order No or Customer..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                    <i className="isax isax-search-normal position-absolute top-50 start-0 translate-middle-y ms-3 text-muted"></i>
                  </div>
                  <button className="btn btn-outline-white fw-normal d-inline-flex align-items-center"
                    data-bs-toggle="offcanvas" data-bs-target="#order_offcanvas">
                    <i className="isax isax-filter me-1"></i>
                    Filter
                  </button>
                </div>
                <div className="d-flex align-items-center gap-2">
                  <div className="d-flex gap-2 ms-2">
                    <button onClick={exportToPDF} className="btn btn-outline-danger d-flex align-items-center">
                      <i className="isax isax-document me-2"></i> Export PDF
                    </button>
                    <button onClick={exportToExcel} className="btn btn-outline-success d-flex align-items-center">
                      <i className="isax isax-document-text me-2"></i> Export Excel
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* DataTable */}
            <DataTable
              columns={columns}
              data={dataLoaded ? filteredData : []}
              keyField="id"
              noDataComponent={dataLoaded ? "No orders found" : "Loading..."}
              responsive
              striped
              pagination
              persistTableHead
              customStyles={customStyles}
            // keep your custom styles if you used them elsewhere
            />
            {/* View Modal */}
            <div
              className="modal fade"
              id="view_order_modal"
              tabIndex="-1"
              aria-hidden="true"
            >
              <div className="modal-dialog modal-dialog-centered modal-lg">
                <div className="modal-content">
                  <div className="modal-header">
                    <h5>Order Details</h5>
                    <button
                      type="button"
                      className="btn-close"
                      data-bs-dismiss="modal"
                    ></button>
                  </div>

                  {selectedOrder ? (
                    <div className="modal-body">
                      {/* Order ID and Status */}
                      <div className="d-flex justify-content-between align-items-center mb-2 pb-2 border-bottom">
                        <div>
                          <small className="text-muted d-block mb-1">Order ID</small>
                          <h4 className="mb-0 text-primary fw-bold">{selectedOrder.id || 'N/A'}</h4>
                        </div>
                        {selectedOrder.status && (
                          <span
                            className={`badge ${selectedOrder.status === 'COMPLETED'
                              ? 'bg-success'
                              : selectedOrder.status === 'IN_PROGRESS'
                                ? 'bg-primary'
                                : selectedOrder.status === 'PENDING'
                                  ? 'bg-warning'
                                  : 'bg-secondary'
                              }`}
                            style={{ padding: "10px 20px", fontSize: "15px" }}
                          >
                            {selectedOrder.status}
                          </span>
                        )}
                      </div>

                      {/* Side by Side Tables */}
                      <div className="row">
                        {/* Customer & Order Details */}
                        <div className="col-md-6">
                          <h6 className="mb-3 fw-bold text-primary">Customer & Order Info</h6>
                          <div className="table-responsive">
                            <table className="table table-bordered table-sm">
                              <tbody>
                                <tr>
                                  <td className="bg-light fw-semibold" style={{ width: '45%' }}>Date</td>
                                  <td>{selectedOrder.created_at ? new Date(selectedOrder.created_at).toLocaleDateString() : '—'}</td>
                                </tr>
                                <tr>
                                  <td className="bg-light fw-semibold">Customer ID</td>
                                  <td>{selectedOrder.customer_id || "N/A"}</td>
                                </tr>
                                <tr>
                                  <td className="bg-light fw-semibold">Phone</td>
                                  <td>{selectedOrder.wa_phone || '—'}</td>
                                </tr>
                                <tr>
                                  <td className="bg-light fw-semibold">Agent Name</td>
                                  <td>{selectedOrder.agent_name || '—'}</td>
                                </tr>
                                <tr>
                                  <td className="bg-light fw-semibold">Total Amount</td>
                                  <td><strong className="text-success fw-bold">{selectedOrder.total}</strong></td>
                                </tr>
                              </tbody>
                            </table>
                          </div>
                        </div>

                        {/* Payment & Delivery Details */}
                        <div className="col-md-6">
                          <h6 className="mb-3 fw-bold text-info">Payment & Delivery Info</h6>
                          <div className="table-responsive">
                            <table className="table table-bordered table-sm">
                              <tbody>
                                <tr>
                                  <td className="bg-light fw-semibold" style={{ width: '45%' }}>Payment Status</td>
                                  <td>
                                    <span className={`badge ${selectedOrder.payment_status === 'PAID' ? 'bg-success' : 'bg-danger'}`}>
                                      {selectedOrder.payment_status || '—'}
                                    </span>
                                  </td>
                                </tr>
                                <tr>
                                  <td className="bg-light fw-semibold">Delivery Status</td>
                                  <td>
                                    <span className={`badge ${selectedOrder.delivery_status === 'DELIVERED' ? 'bg-success' : 'bg-info'}`}>
                                      {selectedOrder.delivery_status || '—'}
                                    </span>
                                  </td>
                                </tr>
                                <tr>
                                  <td className="bg-light fw-semibold">Shipping Addr.</td>
                                  <td style={{ whiteSpace: 'normal', wordBreak: 'break-word' }}>
                                    {selectedOrder.shipping_address || 'N/A'}
                                  </td>
                                </tr>
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </div>

                      {/* Items Table */}
                      <div className="mt-4">
                        <h6 className="mb-3 fw-bold text-primary">Order Items</h6>
                        <div className="table-responsive">
                          <table className="table table-hover table-bordered">
                            <thead className="bg-light">
                              <tr>
                                <th>#</th>
                                <th>Product Code</th>
                                <th>Product Name</th>
                                <th className="text-center">Qty</th>
                                <th className="text-end">Unit Price</th>
                                <th className="text-end">Total</th>
                              </tr>
                            </thead>
                            <tbody>
                              {selectedOrder.items && selectedOrder.items.length > 0 ? (
                                selectedOrder.items.map((item, index) => (
                                  <tr key={index}>
                                    <td>{index + 1}</td>
                                    <td>{item.product_code}</td>
                                    <td>{item.product_name}</td>
                                    <td className="text-center">{item.quantity}</td>
                                    <td className="text-end">₹{item.unit_price}</td>
                                    <td className="text-end">₹{item.line_total}</td>
                                  </tr>
                                ))
                              ) : (
                                <tr>
                                  <td colSpan="6" className="text-center text-muted">No items found</td>
                                </tr>
                              )}
                            </tbody>
                            {selectedOrder.items && selectedOrder.items.length > 0 && (
                              <tfoot className="fw-bold">
                                <tr>
                                  <td colSpan="5" className="text-end">Subtotal</td>
                                  <td className="text-end">₹{selectedOrder.subtotal}</td>
                                </tr>
                                {selectedOrder.discount > 0 && (
                                  <tr>
                                    <td colSpan="5" className="text-end text-danger">Discount</td>
                                    <td className="text-end text-danger">-₹{selectedOrder.discount}</td>
                                  </tr>
                                )}
                                <tr>
                                  <td colSpan="5" className="text-end bg-light">Grand Total</td>
                                  <td className="text-end bg-light text-primary">₹{selectedOrder.total}</td>
                                </tr>
                              </tfoot>
                            )}
                          </table>
                        </div>
                      </div>

                      {selectedOrder.returns && selectedOrder.returns.length > 0 && (
                        <div className="mt-4 pt-3 border-top">
                          <h6 className="fw-bold mb-3 text-danger"><i className="isax isax-undo me-2"></i>Returns & Refusals</h6>
                          {selectedOrder.returns.map((ret, rIdx) => (
                            <div key={rIdx} className="card border-danger mb-3 shadow-none bg-light">
                              <div className="card-body p-3">
                                <div className="d-flex justify-content-between align-items-center mb-2">
                                  <span className={`badge ${ret.return_type === 'FULL' ? 'bg-danger' : 'bg-warning'}`}>
                                    {ret.return_type === 'FULL' ? 'FULL REFUSAL' : 'PARTIAL RETURN'}
                                  </span>
                                  <small className="text-muted">{new Date(ret.created_at).toLocaleString()}</small>
                                </div>
                                <p className="mb-2"><strong>Reason:</strong> {ret.reason}</p>
                                <div className="table-responsive">
                                  <table className="table table-sm table-bordered bg-white mb-0" style={{ fontSize: '13px' }}>
                                    <thead>
                                      <tr className="bg-light">
                                        <th>Item Name</th>
                                        <th className="text-center">Returned Qty</th>
                                        <th>Issue Details</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {ret.items?.map((ri, riIdx) => (
                                        <tr key={riIdx}>
                                          <td>{ri.product_name}</td>
                                          <td className="text-center font-weight-bold">{ri.quantity_returned}</td>
                                          <td>{ri.reason}</td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="modal-body text-center text-muted">No details available</div>
                  )}
                  <div className="modal-footer">
                    <button className="btn btn-outline-secondary" data-bs-dismiss="modal">Close</button>
                  </div>
                </div>
              </div>
            </div>

            {/* Edit Modal */}
            {/* Edit Modal */}
            <div
              className="modal fade"
              id="edit_order_modal"
              tabIndex="-1"
              aria-hidden="true"
            >
              <div className="modal-dialog modal-md modal-dialog-centered">
                <div className="modal-content">
                  <div className="modal-header">
                    <h6>Edit Order - {selectedOrder?.id}</h6>
                    <button
                      type="button"
                      className="btn-close"
                      data-bs-dismiss="modal"
                    ></button>
                  </div>
                  <div className="modal-body">
                    {selectedOrder ? (
                      <>
                        <label className="form-label">Processing Status</label>
                        <select
                          className="form-select"
                          value={selectedOrder.status || "RECEIVED"}
                          onChange={(e) =>
                            setSelectedOrder({
                              ...selectedOrder,
                              status: e.target.value,
                            })
                          }
                        >
                          <option value="RECEIVED">Received</option>
                          <option value="IN_PROCESS">In Process</option>
                          <option value="UNDER_DEVELOPMENT">Under Development</option>
                          <option value="OUT_OF_STOCK">Out of Stock</option>
                          <option value="READY_TO_SHIP">Ready to Ship</option>
                          <option value="ON_HOLD">On Hold</option>
                          <option value="CANCELLED">Cancelled</option>
                        </select>
                      </>
                    ) : (
                      <div>No data</div>
                    )}
                  </div>
                  <div className="modal-footer">
                    <button
                      type="button"
                      className="btn btn-secondary"
                      data-bs-dismiss="modal"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={handleEditSave}
                    >
                      Save Changes
                    </button>
                  </div>
                </div>
              </div>
            </div>


            {/* Delete Modal */}
            {/* Delete Modal */}
            <div
              className="modal fade"
              id="delete_order_modal"
              tabIndex="-1"
              aria-hidden="true"
            >
              <div className="modal-dialog modal-dialog-centered modal-sm">
                <div className="modal-content">
                  <div className="modal-body text-center">
                    <div className="mb-3">
                      <img src="/assets/img/icons/delete.svg" alt="delete" />
                    </div>
                    <h6 className="mb-1">Delete Order</h6>
                    <p>Are you sure you want to delete?</p>
                    <div className="d-flex justify-content-center">
                      <button
                        type="button"
                        className="btn btn-outline-white me-3"
                        data-bs-dismiss="modal"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={handleDelete}
                      >
                        Yes, Delete
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>


            {/* Offcanvas Filter for Orders (similar to ManageUsers) */}
            <div className="offcanvas offcanvas-offset offcanvas-end" tabIndex="-1" id="order_offcanvas">
              <div className="offcanvas-header d-block pb-0">
                <div className="border-bottom d-flex align-items-center justify-content-between pb-3">
                  <h6 className="offcanvas-title">Filter </h6>
                  <button type="button" className="btn-close btn-close-modal custom-btn-close" data-bs-dismiss="offcanvas" aria-label="Close">
                    <i className="fa-solid fa-x"></i>
                  </button>
                </div>
              </div>

              <div className="offcanvas-body pt-3">
                <form>
                  {/* Customer FILTER */}
                  <div className="mb-3">
                    <label className="form-label">Customer ID</label>
                    <Select
                      isMulti
                      options={customerOptions}
                      value={selectedCustomer}
                      onChange={setSelectedCustomer}
                      placeholder="Search Customer"
                      isClearable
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

                  {/* STATUS FILTER */}
                  <div className="mb-3">
                    <label className="form-label">Payment Status</label>
                    <Select
                      isMulti
                      options={[
                        { value: "PAID", label: "PAID" },
                        { value: "UNPAID", label: "UNPAID" },
                        { value: "COD", label: "COD" },
                        { value: "PARTIAL", label: "PARTIAL" },
                      ]}
                      value={
                        tempPaymentStatus.length > 0
                          ? [
                            { value: "PAID", label: "PAID" },
                            { value: "UNPAID", label: "UNPAID" },
                            { value: "COD", label: "COD" },
                            { value: "PARTIAL", label: "PARTIAL" },
                          ].filter((s) => tempPaymentStatus.includes(s.value))
                          : []
                      }
                      onChange={(selected) =>
                        setTempPaymentStatus(selected ? selected.map((s) => s.value) : [])
                      }
                      placeholder="Select Payment Status..."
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


                  {/* DATE RANGE */}
                  <div className="mb-4">
                    <label className="form-label" style={{ fontWeight: 500 }}>Filter by Date (Created)</label>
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

                  <div className="offcanvas-footer mt-3">
                    <div className="row g-2">
                      <div className="col-6">
                        <button
                          type="button"
                          className="btn btn-outline-white w-100"
                          onClick={() => {
                            resetFilters();
                          }}
                        >
                          Reset
                        </button>
                      </div>
                      <div className="col-6">
                        <button
                          type="button"
                          className="btn btn-primary w-100"
                          data-bs-dismiss="offcanvas"
                          onClick={applyFilters}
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
        </div>
      </div>
    </div>
  );
};

export default OrderSummaryReview;














