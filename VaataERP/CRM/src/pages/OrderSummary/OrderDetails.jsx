import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import DataTable from "react-data-table-component";
import usePermission from "../../hooks/usePermission";

const OrderDetails = () => {
  const { canUpdate } = usePermission("orders");
  const navigate = useNavigate();

  const [order, setOrder] = useState(null);
  const [lineItems, setLineItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showRefusalPopup, setShowRefusalPopup] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);

  // Example static order data
  const staticOrder = {
    order_no: "ORD-1001",
    customer_name: "Amit Kumar",
    delivery_date: "2025-10-20",
    area: "Sector 21",
    agent_name: "Rohit Sharma",
    priority: "High",
    status: "Pending",
  };

  // Example static line items
  const staticLineItems = [
    { id: 1, product_name: "Product A", quantity: 2, unit: "pcs", price: 100, total: 200, status: "Pending", remarks: "" },
    { id: 2, product_name: "Product B", quantity: 1, unit: "pcs", price: 150, total: 150, status: "Delivered", remarks: "" },
  ];

  // Load static data on mount
  useEffect(() => {
    setOrder(staticOrder);
    setLineItems(staticLineItems);
    setLoading(false);
  }, []);

  // Mark order as delivered (simulate)
  const handleMarkDelivered = () => {
    if (!order) return;
    if (!canUpdate) return;
    setOrder({ ...order, status: "Delivered" });
    toast.success("Order marked as delivered");
  };

  // Open refusal popup for a line item
  const handleAddRefusal = (item) => {
    setSelectedItem(item);
    setShowRefusalPopup(true);
  };

  const handleRefusalSaved = () => {
    if (!canUpdate) return;
    setShowRefusalPopup(false);
    toast.success("Refusal saved successfully");
  };

  const columns = [
    { name: "#", selector: (row, index) => index + 1, width: "60px" },
    { name: "Product", selector: (row) => row.product_name, sortable: true },
    { name: "Quantity", selector: (row) => row.quantity, sortable: true },
    { name: "Unit", selector: (row) => row.unit, sortable: true },
    { name: "Price", selector: (row) => row.price, sortable: true },
    { name: "Total", selector: (row) => row.total, sortable: true },
    { name: "Status", selector: (row) => row.status, sortable: true },
    { name: "Remarks", selector: (row) => row.remarks || "-" },
    {
      name: "Action",
      cell: (row) => (
        <button
          className="btn btn-sm btn-outline-danger"
          onClick={() => handleAddRefusal(row)}
          disabled={!canUpdate}
          style={{ opacity: !canUpdate ? 0.5 : 1, cursor: !canUpdate ? "not-allowed" : "pointer" }}
        >
          Add Refusal
        </button>
      ),
      width: "130px",
    },
  ];

  if (loading) return <div>Loading order details...</div>;
  if (!order) return <div>No order found</div>;

  return (
    <div className="page-wrapper">
      <div className="content content-two">
        <div className="card">
          <div className="card-body">
            {/* Header Section */}
            <div className="mb-4">
              <h6>Order Details - {order.order_no}</h6>
              <div className="d-flex flex-wrap gap-3 mt-2">
                <span><strong>Customer:</strong> {order.customer_name}</span>
                <span><strong>Delivery Date:</strong> {order.delivery_date}</span>
                <span><strong>Area:</strong> {order.area}</span>
                <span><strong>Agent:</strong> {order.agent_name}</span>
                <span><strong>Priority:</strong> {order.priority}</span>
                <span><strong>Status:</strong> {order.status}</span>
              </div>
            </div>

            {/* Line Items Table */}
            <DataTable
              columns={columns}
              data={lineItems}
              noDataComponent="No line items found"
              responsive
              striped
              pagination
              persistTableHead
              customStyles={{
                table: { style: { border: "1px solid #e5e7eb", borderRadius: "4px", backgroundColor: "#fff" } },
                headCells: { style: { backgroundColor: "#f9fafb", fontWeight: "600" } },
                rows: { style: { borderBottom: "1px solid #f1f1f1" } },
                cells: { style: { paddingTop: "12px", paddingBottom: "12px" } },
              }}
            />

            {/* Action Buttons */}
            <div className="mt-4 d-flex gap-2">
              <button
                className="btn btn-success"
                onClick={handleMarkDelivered}
                disabled={!canUpdate}
                style={{ opacity: !canUpdate ? 0.6 : 1, cursor: !canUpdate ? "not-allowed" : "pointer" }}
              >
                Mark as Delivered
              </button>
              <button
                className="btn btn-secondary"
                onClick={() => navigate("/OrderSummary")}
              >
                Back to List
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Refusal Popup */}
      {showRefusalPopup && selectedItem && (
        <div className="modal fade show d-block" tabIndex="-1">
          <div className="modal-dialog modal-dialog-centered modal-sm">
            <div className="modal-content text-center">
              <div className="modal-body">
                <h6 className="mb-3">Add Refusal - {selectedItem.product_name}</h6>
                <textarea
                  className="form-control mb-3"
                  placeholder="Enter refusal reason..."
                />
                <div className="d-flex justify-content-center">
                  <button className="btn btn-white me-3" onClick={() => setShowRefusalPopup(false)}>Cancel</button>
                  <button className="btn btn-primary" onClick={handleRefusalSaved}>Save</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default OrderDetails;
