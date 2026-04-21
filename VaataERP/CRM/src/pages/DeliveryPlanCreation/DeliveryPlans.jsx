import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import DataTable from "react-data-table-component";
import axios from "axios";
import { showSuccessToast, showErrorToast } from "../../utils/customToast";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import Select from "react-select";


const DeliveryPlans = () => {
  const navigate = useNavigate();
  const [plans, setPlans] = useState([]);
  const [assignedData, setAssignedData] = useState([]);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [search, setSearch] = useState("");
  const [searchApplied, setSearchApplied] = useState(false);
  const [filterStatus, setFilterStatus] = useState([]); // array
  const [filterArea, setFilterArea] = useState([]);     // array

  useEffect(() => {
    fetchPlans();
  }, []);

  const fetchPlans = async () => {
    try {
      const res = await axios.get("http://localhost:7000/api/deliveryplans/get", { withCredentials: true });
      setPlans(res.data || []);
    } catch (err) {
      showErrorToast("Failed to fetch delivery plans");
      console.error(err);
    }
  };



  const handleEdit = async () => {
    if (!selectedPlan) return;
    try {
      const payload = {
        ...selectedPlan,
        orders_count: Number(selectedPlan.orders_count),
        estimated_distance: Number(selectedPlan.estimated_distance),
      };
      await axios.put(`http://localhost:7000/api/deliveryplans/update/${selectedPlan.id}`, payload, { withCredentials: true });
      showSuccessToast("Plan updated successfully!");
      await fetchPlans();
    } catch (err) {
      showErrorToast("Failed to update plan");
      console.error(err);
    }
  };

  const handleDelete = async () => {
    if (!selectedPlan) return;
    try {
      await axios.delete(`http://localhost:7000/api/deliveryplans/delete/${selectedPlan.id}`, { withCredentials: true });
      setPlans(plans.filter((p) => p.id !== selectedPlan.id));
      showSuccessToast("Plan deleted successfully!");
    } catch (err) {
      showErrorToast("Failed to delete plan");
      console.error(err);
    }
  };

  const exportToPDF = () => {
    try {
      const doc = new jsPDF();
      doc.setFontSize(20);
      doc.text('Delivery Plans List', 14, 22);
      doc.setFontSize(10);
      doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 30);

      const tableColumns = [
        'S.No',
        'Plan ID',
        'Date',
        'Area/Zone',
        'Orders',
        'Agent',
        'Vehicle',
        'Status'
      ];

      const tableData = filteredPlans.map((plan, index) => [
        index + 1,
        plan.plan_id || plan.id || '',
        plan.date || '',
        plan.area_zone || '',
        plan.orders_count || '',
        plan.assigned_agent || '-',
        plan.assigned_vehicle || '-',
        plan.status || ''
      ]);

      autoTable(doc, {
        head: [tableColumns],
        body: tableData,
        startY: 40,
        styles: {
          fontSize: 8,
          cellPadding: 3,
        },
        headStyles: {
          fillColor: [79, 172, 254],
          textColor: 255,
          fontStyle: 'bold'
        },
        alternateRowStyles: {
          fillColor: [245, 245, 245]
        }
      });

      doc.save(`delivery_plans_${new Date().toISOString().split('T')[0]}.pdf`);
      showSuccessToast("PDF exported successfully!");

    } catch (error) {
      console.error('Error exporting PDF:', error);
      showErrorToast("Failed to export PDF!");
    }
  };

  const exportToExcel = () => {
    try {
      const excelData = filteredPlans.map((plan, index) => ({
        'S.No': index + 1,
        'Plan ID': plan.plan_id || plan.id || '',
        'Date': plan.date || '',
        'Area/Zone': plan.area_zone || '',
        'Orders': plan.orders_count || '',
        'Agent': plan.assigned_agent || '-',
        'Vehicle': plan.assigned_vehicle || '-',
        'Status': plan.status || ''
      }));

      const ws = XLSX.utils.json_to_sheet(excelData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Delivery Plans');

      const colWidths = Object.keys(excelData[0] || {}).map(key => ({ wch: key.length + 5 }));
      ws['!cols'] = colWidths;

      XLSX.writeFile(wb, `delivery_plans_${new Date().toISOString().split('T')[0]}.xlsx`);
      showSuccessToast("Excel file exported successfully!");

    } catch (error) {
      console.error('Error exporting Excel:', error);
      showErrorToast("Failed to export Excel file!");
    }
  };

  const handleView = (plan) => {
    setSelectedPlan(plan);
  };

  const columns = [
    { name: "S.No", selector: (row, index) => index + 1, width: "70px" },
    { name: "Plan ID", selector: (row) => row.plan_id || row.id, sortable: true },
    { name: "Date", selector: (row) => row.date, sortable: true },
    { name: "Area / Zone", selector: (row) => row.area_zone, sortable: true },
    {
      name: "Status",
      cell: (row) => {
        const color =
          row.status === "Completed"
            ? "badge-soft-success"
            : row.status === "In-Progress"
              ? "badge-soft-info"
              : "badge-soft-secondary";
        return <span className={`badge ${color}`}>{row.status}</span>;
      },
    },
    {
      name: "Action",
      cell: (row) => (
        <div className="d-flex action-item">
          <button
            className="dropdown-item d-flex align-items-center me-2"
            onClick={() => setSelectedPlan(row)}
            data-bs-toggle="modal"
            data-bs-target="#edit_modal"
            title="Edit"
          >
            <i className="isax isax-edit"></i>
          </button>

          <button
            className="dropdown-item d-flex align-items-center me-2"
            onClick={() => handleView(row)}
            data-bs-toggle="modal"
            data-bs-target="#view_modal"
            title="View"
          >
            <i className="isax isax-eye"></i>
          </button>

          <button
            className="dropdown-item d-flex align-items-center"
            onClick={() => setSelectedPlan(row)}
            data-bs-toggle="modal"
            data-bs-target="#delete_modal"
            title="Delete"
          >
            <i className="isax isax-trash"></i>
          </button>
        </div>
      ),
    },
  ];

  const filteredPlans = plans.filter((p) => {
    const statusMatch = filterStatus.length ? filterStatus.includes(p.status) : true;
    const areaMatch = filterArea.length ? filterArea.includes(p.area_zone) : true;
    const searchMatch =
      p.area_zone?.toLowerCase().includes(search.toLowerCase()) ||
      p.assigned_agent?.toLowerCase().includes(search.toLowerCase()) ||
      p.assigned_vehicle?.toLowerCase().includes(search.toLowerCase()) ||
      p.status?.toLowerCase().includes(search.toLowerCase());

    return statusMatch && areaMatch && searchMatch;
  });


  const selectStyles = {
    control: (base) => ({
      ...base,
      borderColor: "#e5e7eb",
      borderRadius: "8px",
      padding: "2px",
      boxShadow: "none",
      "&:hover": { borderColor: "#3b82f6" },
    }),
    multiValue: (base) => ({
      ...base,
      backgroundColor: "#eff6ff",
      borderRadius: "6px",
      border: "1px solid #bfdbfe",
    }),
    multiValueLabel: (base) => ({
      ...base,
      color: "#1e40af",
      fontWeight: "500",
    }),
    option: (base, { isFocused, isSelected }) => ({
      ...base,
      backgroundColor: isSelected ? "#eff6ff" : isFocused ? "#f9fafb" : "white",
      color: "#111827",
      cursor: "pointer",
      padding: "10px",
      borderBottom: "1px solid #f3f4f6",
    }),
    menu: (base) => ({
      ...base,
      borderRadius: "8px",
      boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.1)",
      overflow: "hidden",
      zIndex: 9999,
    }),
  };

  const formatOrderOption = (order) => (
    <div className="d-flex justify-content-between align-items-center w-100">
      <div className="d-flex align-items-center">
        <div className="me-3" style={{ minWidth: "100px" }}>
          <span className="badge bg-soft-primary text-primary border border-primary-light">
            #{order.order_no || order.order_uid || order.id}
          </span>
          <div className="small text-muted mt-1" style={{ fontSize: "11px" }}>
            Qty: {order.quantity || 1}
          </div>
        </div>
        <div>
          <div className="fw-bold text-dark">{order.customer_name}</div>
          <div
            className="small text-muted text-truncate"
            style={{ fontSize: "11px", maxWidth: "250px" }}
          >
            {order.area || order.shipping_address || "No address"}
          </div>
        </div>
      </div>
      <div className="text-end ms-3">
        <span
          className={`badge ${order.plan_context === "RE-DELIVERY"
            ? "badge-soft-danger"
            : order.plan_context === "RE-ATTEMPT"
              ? "badge-soft-warning"
              : "badge-soft-success"
            } mb-1`}
        >
          {order.plan_context || "NEW"}
        </span>
        {order.display_reason && (
          <div
            className="text-danger x-small"
            style={{ fontSize: "10px" }}
            title={order.display_reason}
          >
            <i className="isax isax-info-circle me-1"></i>
            {order.display_reason.length > 25
              ? order.display_reason.substring(0, 25) + "..."
              : order.display_reason}
          </div>
        )}
      </div>
    </div>
  );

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
  return (
    <div className="page-wrapper">
      <div className="content">
        <div className="card">
          <div className="card-header d-flex align-items-center justify-content-between">
            <h5 className="mb-0"><i className="isax isax-map-1 me-2"></i>Delivery Plans</h5>
          </div>
          <div className="card-body">

            {/* Search and Action Buttons */}
            <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-3">
              <div className="d-flex gap-2">
                <div className="position-relative">
                  <input
                    type="text"
                    className="form-control ps-5"
                    placeholder="Search plans..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                  <i className="isax isax-search-normal position-absolute top-50 start-0 translate-middle-y ms-3 text-muted"></i>
                </div>
                <a
                  className="btn btn-outline-white fw-normal d-inline-flex align-items-center"
                  href="#"
                  data-bs-toggle="offcanvas"
                  data-bs-target="#filterCanvas"
                >
                  <i className="isax isax-filter me-1"></i> Filter
                </a>
              </div>

              <div className="d-flex gap-2">
                <button onClick={exportToPDF} className="btn btn-outline-danger d-flex align-items-center">
                  <i className="isax isax-document me-2"></i> Export PDF
                </button>
                <button onClick={exportToExcel} className="btn btn-outline-success d-flex align-items-center">
                  <i className="isax isax-document-text me-2"></i> Export Excel
                </button>
                <button
                  className="btn btn-primary d-flex align-items-center"
                  onClick={() => navigate("/delivery-plans/create")}
                >
                  <i className="isax isax-add-circle5 me-2"></i>
                  Add Plan
                </button>
              </div>
            </div>

            {/* Data Table */}
            <DataTable
              columns={columns}
              data={filteredPlans}
              pagination
              highlightOnHover
              persistTableHead
              customStyles={customStyles}
              noDataComponent={<div>No Delivery Plans Found</div>}
            />
          </div>
        </div>
      </div>



      {/* EDIT MODAL */}
      <div className="modal fade" id="edit_modal" tabIndex="-1">
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">Edit Delivery Plan</h5>
              <button type="button" className="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            {selectedPlan && (
              <div className="modal-body">
                <div className="mb-3">
                  <label className="form-label">Area / Zone</label>
                  <input
                    type="text"
                    className="form-control"
                    value={selectedPlan.area_zone || ''}
                    onChange={(e) =>
                      setSelectedPlan({ ...selectedPlan, area_zone: e.target.value })
                    }
                  />
                </div>
                <div className="mb-0">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={selectedPlan.status || 'Planned'}
                    onChange={(e) =>
                      setSelectedPlan({ ...selectedPlan, status: e.target.value })
                    }
                  >
                    <option value="Planned">Planned</option>
                    <option value="In-Progress">In-Progress</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>
              </div>
            )}
            <div className="modal-footer">
              <button className="btn btn-outline-secondary" data-bs-dismiss="modal">
                Cancel
              </button>
              <button className="btn btn-primary" data-bs-dismiss="modal" onClick={handleEdit}>
                Save Changes
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* VIEW MODAL */}
      <div className="modal fade" id="view_modal" tabIndex="-1" aria-hidden="true">
        <div className="modal-dialog modal-dialog-centered modal-lg">
          <div className="modal-content">
            <div className="modal-header">
              <h5>Delivery Plan Details</h5>
              <button
                type="button"
                className="btn-close"
                data-bs-dismiss="modal"
                aria-label="Close"
              ></button>
            </div>

            <div className="modal-body">
              {/* Plan ID and Status */}
              <div className="d-flex justify-content-between align-items-center mb-2 pb-2 border-bottom">
                <div>
                  <small className="text-muted d-block mb-1">Plan ID</small>
                  <h4 className="mb-0 text-primary fw-bold">{selectedPlan?.plan_id || 'N/A'}</h4>
                </div>
                {selectedPlan?.status && (
                  <span
                    className={`badge ${selectedPlan.status === 'Completed'
                      ? 'bg-success'
                      : selectedPlan.status === 'In-Progress'
                        ? 'bg-info'
                        : 'bg-secondary'
                      }`}
                    style={{ padding: "10px 20px", fontSize: "15px" }}
                  >
                    {selectedPlan.status}
                  </span>
                )}
              </div>

              {/* Side by Side Tables */}
              <div className="row">
                {/* Plan Details */}
                <div className="col-md-6">
                  <h6 className="mb-3 fw-bold text-primary">Plan Information</h6>
                  <div className="table-responsive">
                    <table className="table table-bordered table-sm">
                      <tbody>
                        <tr>
                          <td className="bg-light fw-semibold" style={{ width: '45%' }}>Date</td>
                          <td>{selectedPlan?.date || '—'}</td>
                        </tr>
                        <tr>
                          <td className="bg-light fw-semibold">Area / Zone</td>
                          <td>{selectedPlan?.area_zone || '—'}</td>
                        </tr>
                        <tr>
                          <td className="bg-light fw-semibold">Total Orders</td>
                          <td><strong className="text-primary">{selectedPlan?.orders_count || '—'}</strong></td>
                        </tr>
                        <tr>
                          <td className="bg-light fw-semibold">Optimized Route</td>
                          <td>
                            {selectedPlan?.optimized_route ? (
                              <span className="badge bg-success">Yes</span>
                            ) : (
                              <span className="badge bg-secondary">No</span>
                            )}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Logistics Details */}
                <div className="col-md-6">
                  <h6 className="mb-3 fw-bold text-info">Logistics & Assignment</h6>
                  <div className="table-responsive">
                    <table className="table table-bordered table-sm">
                      <tbody>
                        <tr>
                          <td className="bg-light fw-semibold" style={{ width: '45%' }}>Assigned Agent</td>
                          <td>{selectedPlan?.assigned_agent || '—'}</td>
                        </tr>
                        <tr>
                          <td className="bg-light fw-semibold">Assigned Vehicle</td>
                          <td>{selectedPlan?.assigned_vehicle || '—'}</td>
                        </tr>
                        <tr>
                          <td className="bg-light fw-semibold">Est. Distance</td>
                          <td>
                            {selectedPlan?.estimated_distance ? (
                              <strong className="text-dark">{selectedPlan.estimated_distance} km</strong>
                            ) : '—'}
                          </td>
                        </tr>
                        <tr>
                          <td className="bg-light fw-semibold">Est. Time</td>
                          <td>{selectedPlan?.estimated_time || '—'}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Orders List */}
                <div className="col-md-12 mt-4">
                  <h6 className="mb-3 fw-bold text-dark d-flex align-items-center">
                    <i className="isax isax-box-1 me-2 text-primary"></i>
                    Orders in this Plan
                  </h6>
                  <div className="table-responsive" style={{ maxHeight: '300px', overflowY: 'auto' }}>
                    <table className="table table-hover table-sm border">
                      <thead className="bg-light sticky-top">
                        <tr>
                          <th>Order Info</th>
                          <th>Customer</th>
                          <th>Area</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedPlan?.orders && selectedPlan.orders.length > 0 ? (
                          selectedPlan.orders.map((order, idx) => (
                            <React.Fragment key={idx}>
                              <tr className="bg-light">
                                <td>
                                  <div className="fw-bold">#{order.order_no || order.order_uid || order.id}</div>
                                  <span className={`badge badge-soft-${order.plan_context === 'RE-DELIVERY' ? 'danger' : order.plan_context === 'RE-ATTEMPT' ? 'warning' : 'primary'} x-small`}>
                                    {order.plan_context}
                                  </span>
                                </td>
                                <td>
                                  {order.customer_name}
                                  {order.display_reason && (
                                    <div className="text-danger small mt-1">
                                      <strong>Reason:</strong> {order.display_reason}
                                    </div>
                                  )}
                                </td>
                                <td>{order.area || order.shipping_address}</td>
                                <td>
                                  <span className={`badge ${order.delivery_status === 'Delivered' ? 'bg-success' :
                                    order.delivery_status === 'Returned' ? 'bg-danger' :
                                      order.delivery_status === 'Planned' ? 'bg-primary' :
                                        'bg-secondary'
                                    }`}>
                                    {order.delivery_status || 'Planned'}
                                  </span>
                                </td>
                              </tr>
                              {/* Order Items Sub-Table (Senior Dev Detail) */}
                              <tr>
                                <td colSpan="4" className="ps-4 py-0">
                                  <div className="bg-white border rounded my-1 shadow-sm">
                                    <table className="table table-sm table-borderless mb-0">
                                      <thead>
                                        <tr className="text-muted" style={{ fontSize: '11px' }}>
                                          <th className="ps-3">Product Name</th>
                                          <th className="text-center">Qty</th>
                                          <th className="text-end pe-3">Source</th>
                                        </tr>
                                      </thead>
                                      <tbody>
                                        {order.items && order.items.length > 0 ? (
                                          order.items.map((item, iIdx) => (
                                            <tr key={iIdx} style={{ fontSize: '12px' }}>
                                              <td className="ps-3">{item.product_name || item.product_code}</td>
                                              <td className="text-center fw-bold">{item.quantity || item.quantity_returned}</td>
                                              <td className="text-end pe-3">
                                                <span className="text-muted italic">
                                                  {item.quantity_returned ? 'Returned Item' : 'Standard Delivery'}
                                                </span>
                                              </td>
                                            </tr>
                                          ))
                                        ) : (
                                          <tr><td colSpan="3" className="text-center py-2 text-muted x-small">No item details available</td></tr>
                                        )}
                                      </tbody>
                                    </table>
                                  </div>
                                </td>
                              </tr>
                            </React.Fragment>
                          ))
                        ) : (
                          <tr>
                            <td colSpan="4" className="text-center py-3 text-muted">
                              No orders found for this plan.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* DELETE MODAL */}
      <div className="modal fade" id="delete_modal" tabIndex="-1">
        <div className="modal-dialog modal-dialog-centered modal-sm">
          <div className="modal-content">
            <div className="modal-body text-center">
              <div className="mb-3">
                <img src="assets/img/icons/delete.svg" alt="delete" />
              </div>
              <h6 className="mb-1">Delete Plan</h6>
              <p>
                Are you sure you want to delete{" "}
                <strong>{selectedPlan?.plan_id}</strong>?
              </p>
              <div className="d-flex justify-content-center">
                <button
                  type="button"
                  className="btn btn-outline-secondary me-3"
                  data-bs-dismiss="modal"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-danger"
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

      {/* Filter Offcanvas */}
      {/* Filter Offcanvas - Referral Code style */}
      <div className="offcanvas offcanvas-offset offcanvas-end"
        tabIndex="-1"
        id="filterCanvas"
        aria-labelledby="filterCanvasLabel"
      >
        <div className="offcanvas-header border-bottom">
          <h6 className="offcanvas-title fw-bold">Filters</h6>
          <button
            type="button"
            className="btn-close btn-close-modal custom-btn-close"
            data-bs-dismiss="offcanvas"
            aria-label="Close"
          >
            <i className="fa-solid fa-x"></i>
          </button>
        </div>

        <div className="offcanvas-body pt-3">
          <form>
            {/* Status Filter */}
            <div className="mb-3">
              <label className="form-label">Status</label>
              <Select
                isMulti
                options={["Planned", "In-Progress", "Completed"].map(s => ({ value: s, label: s }))}
                value={filterStatus.length > 0 ? filterStatus.map(s => ({ value: s, label: s })) : []}
                onChange={(selected) => setFilterStatus(selected ? selected.map(s => s.value) : [])}
                placeholder="Select Status..."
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
                  menu: (base) => ({ ...base, zIndex: 9999 }),
                }}
              />
            </div>

            {/* Area / Zone Filter */}
            <div className="mb-3">
              <label className="form-label">Area / Zone</label>
              <Select
                isMulti
                options={[...new Set(plans.map(p => p.area_zone))].filter(Boolean)
                  .map(area => ({ value: area, label: area }))}
                value={filterArea.length > 0 ? filterArea.map(a => ({ value: a, label: a })) : []}
                onChange={(selected) => setFilterArea(selected ? selected.map(s => s.value) : [])}
                placeholder="Select Areas..."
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
                  menu: (base) => ({ ...base, zIndex: 9999 }),
                }}
              />
            </div>

            {/* Action Buttons */}
            <div className="offcanvas-footer">
              <div className="row g-2">
                <div className="col-6">
                  <button type="button" className="btn btn-outline-white w-100"
                    onClick={() => {
                      setFilterStatus([]);
                      setFilterArea([]);
                      setSearchApplied(false);
                    }}
                  >
                    Reset
                  </button>
                </div>

                <div className="col-6">
                  <button type="submit" className="btn btn-primary w-100"
                    onClick={() => setSearchApplied(true)}
                    data-bs-dismiss="offcanvas"
                  >
                    Apply
                  </button>
                </div>

              </div>
            </div>
          </form>
        </div>
      </div>





    </div >
  );
};

export default DeliveryPlans;











