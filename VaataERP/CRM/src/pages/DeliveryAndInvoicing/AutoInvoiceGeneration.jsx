import React, { useState, useEffect } from "react";
import DataTable from "react-data-table-component";
import { toast } from "react-toastify";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import axios from "axios";
import { showSuccessToast, showErrorToast } from "../../utils/customToast";

// Helper for API base URL (assuming config or environment)
const API_BASE_URL = import.meta.env.VITE_SERVER_URL || "http://localhost:7000/";

const AutoInvoiceGeneration = () => {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  const fetchOrders = async () => {
    try {
      setLoading(true);
      // Fetch all orders
      const response = await axios.get(`${API_BASE_URL}http://localhost:7000/api/orders`, {
        withCredentials: true // If needed for auth
      });

      const orders = response.data.data || [];

      // Filter only orders that have invoices generated (or show all and status)
      // Map to invoice structure
      const mappedInvoices = orders.map(order => ({
        id: order.id,
        invoice_id: order.invoice_number || "Not Generated",
        order_id: order.order_uid,
        customer_name: order.customer_name || "Unknown",
        customer_phone: order.wa_phone || order.customer_phone || "",
        amount: order.total,
        status: order.invoice_path ? "Generated" : "Pending",
        invoice_path: order.invoice_path, // Capture the path
        date: order.created_at,
        items: [], // Would need to fetch items if needed for preview but for list it's okay
        details: order // Store full object if needed
      }));

      // Sort by newest first
      mappedInvoices.sort((a, b) => new Date(b.date) - new Date(a.date));

      setInvoices(mappedInvoices);
    } catch (error) {
      console.error("Error fetching orders:", error);
      toast.error("Failed to load invoices");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  // ---------- Helpers ----------
  const filteredData = invoices.filter((item) =>
    ["invoice_id", "order_id", "customer_name", "customer_phone"].some((key) =>
      (item[key] || "").toString().toLowerCase().includes(searchTerm.toLowerCase())
    )
  );

  const handleView = (invoice) => {
    // If invoice is generated, show PDF preview directly
    if (invoice.status === "Generated" && invoice.invoice_path) {
      handlePreviewPDF(invoice);
    } else {
      // Otherwise show details
      setSelectedInvoice(invoice);
      setShowViewModal(true);
    }
  };

  const handlePreviewPDF = (invoice) => {
    setSelectedInvoice(invoice);
    setShowPreviewModal(true);
  };

  const handleForceDownload = async (invoice) => {
    if (!invoice.invoice_path) {
      toast.info("Invoice has not been generated for this order yet.");
      return;
    }

    try {
      const cleanPath = invoice.invoice_path.startsWith('/') || invoice.invoice_path.startsWith('\\')
        ? invoice.invoice_path.substring(1)
        : invoice.invoice_path;

      const fileUrl = `${API_BASE_URL}/${cleanPath}`;

      const response = await axios.get(fileUrl, {
        responseType: 'blob',
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      // Extract filename from path or default
      const filename = cleanPath.split('/').pop() || `Invoice_${invoice.invoice_id}.pdf`;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success("Invoice downloading...");
    } catch (error) {
      console.error("Download error:", error);
      toast.error("Failed to download invoice. Opening in new tab instead.");
      // Fallback
      const cleanPath = invoice.invoice_path.startsWith('/') || invoice.invoice_path.startsWith('\\')
        ? invoice.invoice_path.substring(1)
        : invoice.invoice_path;
      window.open(`${API_BASE_URL}/${cleanPath}`, '_blank');
    }
  };

  const columns = [
    {
      name: "#",
      selector: (row, index) => index + 1,
      width: "60px",
      sortable: false,
      center: true,
    },
    { name: "Invoice ID", selector: (row) => row.invoice_id, sortable: true },
    { name: "Order ID", selector: (row) => row.order_id, sortable: true },
    {
      name: "Customer Name",
      selector: (row) => row.customer_name,
      sortable: true,
      wrap: true
    },
    {
      name: "Phone Number",
      selector: (row) => row.customer_phone,
      sortable: true,
    },
    {
      name: "Amount",
      selector: (row) => `₹${Number(row.amount).toFixed(2)}`,
      sortable: true,
      right: true,
    },
    {
      name: "Status",
      selector: (row) => row.status,
      sortable: true,
      center: true,
      cell: (row) => (
        <span
          className={`badge text-capitalize ${row.status === "Pending"
            ? "badge badge-soft-warning d-inline-flex align-items-center"
            : row.status === "Generated"
              ? "badge badge-soft-success d-inline-flex align-items-center"
              : "badge badge-soft-secondary d-inline-flex align-items-center"
            }`}
          style={{ fontSize: "13px", padding: "6px 10px" }}
        >
          {row.status}
        </span>
      ),
    },
    {
      name: "Action",
      center: true,
      cell: (row) => (
        <div className="d-flex action-item align-items-center" style={{ gap: 8 }}>
          <button
            className="action-btn"
            onClick={() => handleView(row)}
            title={row.status === "Generated" ? "View Invoice PDF" : "View Order Details"}
          >
            <i className="isax isax-eye icon" />
          </button>

          {row.status === "Generated" && (
            <button
              className="action-btn"
              onClick={() => handleForceDownload(row)}
              title="Download Invoice"
              style={{ color: '#28a745', borderColor: '#28a745' }}
            >
              <i className="isax isax-document-download icon" />
            </button>
          )}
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
        fontFamily: "Arial, Helvetica, sans-serif",
        backgroundColor: "#fff",
        color: "#111827",
        fontWeight: "700",
        fontSize: "12px",
        borderBottom: "2px solid #c8c8c8",
        paddingTop: "6px",
        paddingBottom: "6px",
        lineHeight: "1.1",
      },
    },
    rows: {
      style: {
        borderBottom: "1px solid #dcdcdc",
        fontSize: "13px",
        fontFamily: "Arial, Helvetica, sans-serif",
        color: "#222",
        "&:hover": { backgroundColor: "#fbfbfb", minHeight: "36px" },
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

  // Export helpers used client side filtering
  const exportToPDF = () => {
    try {
      const doc = new jsPDF();
      doc.setFontSize(16);
      doc.text("Invoice Report", 14, 20);
      doc.setFontSize(10);
      doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 28);

      const tableColumns = ["S.No", "Invoice ID", "Order ID", "Customer", "Amount", "Status"];
      const tableData = filteredData.map((row, i) => [
        i + 1,
        row.invoice_id,
        row.order_id,
        row.customer_name,
        `₹${Number(row.amount).toFixed(2)}`,
        row.status,
      ]);

      autoTable(doc, {
        head: [tableColumns],
        body: tableData,
        startY: 36,
        styles: { fontSize: 8, cellPadding: 3 },
        headStyles: { fillColor: [79, 172, 254], textColor: 255 },
      });

      doc.save("invoices_report.pdf");
      showSuccessToast("PDF exported successfully!"); // ✅ custom toast
    } catch (err) {
      console.error(err);
      showErrorToast("Failed to export PDF!"); // ✅ custom toast
    }
  };


  const exportToExcel = () => {
    try {
      const excelData = filteredData.map((row, i) => ({
        "S.No": i + 1,
        "Invoice ID": row.invoice_id,
        "Order ID": row.order_id,
        Customer: row.customer_name,
        Amount: `₹${Number(row.amount).toFixed(2)}`,
        Status: row.status,
      }));

      const ws = XLSX.utils.json_to_sheet(excelData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Invoices");

      // Optional: auto column widths
      const colWidths = Object.keys(excelData[0] || {}).map((k) => ({ wch: k.length + 5 }));
      ws["!cols"] = colWidths;

      XLSX.writeFile(wb, "invoices_report.xlsx");
      showSuccessToast("Excel exported successfully!"); // ✅ custom toast
    } catch (err) {
      console.error(err);
      showErrorToast("Failed to export Excel!"); // ✅ custom toast
    }
  };

  const copyToClipboard = async () => {
    try {
      const headers = ["S.No", "Invoice ID", "Order ID", "Customer", "Amount", "Status"];
      const rows = filteredData.map((row, i) => [
        i + 1,
        row.invoice_id || "",
        row.order_id || "",
        row.customer || "",
        `₹${Number(row.amount).toFixed(2)}` || "",
        row.status || "",
      ]);
      const tsv = [headers.join("\t"), ...rows.map((r) => r.join("\t"))].join("\n");
      await navigator.clipboard.writeText(tsv);
      toast.success("Data copied to clipboard!");
    } catch (err) {
      console.error(err);
      toast.error("Failed to copy data to clipboard!");
    }
  };

  return (
    <div className="page-wrapper">
      <div className="content content-two">
        <div className="card">
          <div className="card-body">
            {/* Search & Filter */}
            <div className="mb-3">
              <div className="d-flex align-items-center justify-content-between flex-wrap gap-3">
                <div className="d-flex gap-2">
                  <div className="position-relative">
                    <input
                      type="text"
                      className="form-control ps-5"
                      placeholder="Search by Invoice ID, Order ID or Customer..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                    <i className="isax isax-search-normal position-absolute top-50 start-0 translate-middle-y ms-3 text-muted"></i>
                  </div>
                  <button className="btn btn-outline-primary" onClick={fetchOrders} title="Refresh List">
                    <i className="isax isax-refresh"></i>
                  </button>
                </div>
                <div className="d-flex align-items-center gap-2">
                  <div className="d-flex gap-2 ms-2">
                    <button onClick={exportToPDF} className="btn btn-outline-danger d-flex align-items-center">
                      <i className="isax isax-document me-2"></i> PDF
                    </button>
                    <button onClick={exportToExcel} className="btn btn-outline-success d-flex align-items-center">
                      <i className="isax isax-document-text me-2"></i> Excel
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* DataTable */}
            <>
              <style>{`
                .action-btn{width:34px;height:34px;border:1px solid #cfcfcf;background:#fff;display:flex;align-items:center;justify-content:center;border-radius:4px;cursor:pointer;color:#444;padding:0}
                .action-btn .icon{font-size:14px}
                .action-btn.pdf{border-color:#d9534f;color:#d9534f}
                .action-btn.delete{border-color:#ef1e1e;color:#ef1e1e}
                .action-item{font-family:Arial, Helvetica, sans-serif}
                /* Ensure table uses compact Arial font and clear borders */
                .rdt_TableHead, .rdt_Table { font-family: Arial, Helvetica, sans-serif; }
                .rdt_TableRow { border-bottom:1px solid #dcdcdc; }
              `}</style>

              <DataTable
                columns={columns}
                data={loading ? [] : filteredData}
                keyField="id"
                noDataComponent={loading ? "Loading orders..." : "No orders found"}
                responsive
                striped
                pagination
                persistTableHead
                customStyles={customStyles}
              />
            </>

            {/* Preview Invoice Modal */}
            {showPreviewModal && selectedInvoice && (
              <>
                <div className="modal-backdrop fade show" onClick={() => setShowPreviewModal(false)}></div>
                <div className="modal fade show d-block" tabIndex="-1" style={{ zIndex: 1055 }}>
                  <div className="modal-dialog modal-xl modal-dialog-centered modal-dialog-scrollable">
                    <div className="modal-content" style={{ height: '90vh' }}>
                      <div className="modal-header">
                        <h5 className="modal-title">Invoice Preview - {selectedInvoice.invoice_id}</h5>
                        <button
                          type="button"
                          className="btn-close"
                          onClick={() => setShowPreviewModal(false)}
                        ></button>
                      </div>
                      <div className="modal-body p-0" style={{ background: '#333' }}>
                        {selectedInvoice.invoice_path ? (
                          <iframe
                            src={`${API_BASE_URL}/${selectedInvoice.invoice_path.replace(/^\/+/, '')}#toolbar=0`}
                            style={{ width: '100%', height: '100%', border: 'none' }}
                            title="Invoice PDF"
                          />
                        ) : (
                          <div className="d-flex justify-content-center align-items-center h-100 text-white">
                            <p>No Invoice PDF found. (Order ID: {selectedInvoice.id})</p>
                          </div>
                        )}
                      </div>
                      <div className="modal-footer">
                        <button className="btn btn-secondary" onClick={() => setShowPreviewModal(false)}>Close</button>
                        {selectedInvoice.invoice_path && (
                          <button className="btn btn-primary" onClick={() => handleForceDownload(selectedInvoice)}>
                            <i className="isax isax-document-download me-2"></i> Download
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}


            {/* Offcanvas Filter */}
            <div className="offcanvas offcanvas-offset offcanvas-end" tabIndex="-1" id="invoice_offcanvas">
              <div className="offcanvas-header d-block pb-0">
                <div className="border-bottom d-flex align-items-center justify-content-between pb-3">
                  <h6 className="offcanvas-title">Filter</h6>
                  <button type="button" className="btn-close btn-close-modal custom-btn-close" data-bs-dismiss="offcanvas" aria-label="Close">
                    <i className="fa-solid fa-x"></i>
                  </button>
                </div>
              </div>

              <div className="offcanvas-body pt-3">
                <form>
                  <div className="mb-3">
                    <label className="form-label">Customer</label>
                    <input type="text" className="form-control" placeholder="Customer name" />
                  </div>

                  <div className="mb-3">
                    <label className="form-label">Amount Range</label>
                    <div className="d-flex gap-2">
                      <input type="number" className="form-control" placeholder="Min" />
                      <input type="number" className="form-control" placeholder="Max" />
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label">Status</label>
                    <select className="form-control">
                      <option value="">Any</option>
                      <option>Pending</option>
                      <option>Generated</option>
                      <option>Cancelled</option>
                    </select>
                  </div>

                  <div className="d-flex justify-content-center">
                    <button type="button" className="btn btn-outline-secondary me-2" data-bs-dismiss="offcanvas">Reset</button>
                    <button type="button" className="btn btn-primary" data-bs-dismiss="offcanvas">Apply</button>
                  </div>
                </form>
              </div>
            </div>

          </div>
        </div>
      </div >
    </div >
  );
};

export default AutoInvoiceGeneration;
