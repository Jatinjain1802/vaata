import React, { useState, useEffect } from "react";
import DataTable from "react-data-table-component";
import { toast } from "react-toastify";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import { showSuccessToast, showErrorToast } from "../../utils/customToast";
import Select from "react-select";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";




const VerifyProofs = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  // Filter State
  const [filterStatus, setFilterStatus] = useState([]);
  const [filterCustomers, setFilterCustomers] = useState([]);
  const [filterAgents, setFilterAgents] = useState([]);
  const [filterDateRange, setFilterDateRange] = useState([null, null]);
  const [startDate, endDate] = filterDateRange;

  // Temp State (Offcanvas)
  const [tempStatus, setTempStatus] = useState([]);
  const [tempCustomers, setTempCustomers] = useState([]);
  const [tempAgents, setTempAgents] = useState([]);
  const [tempDateRange, setTempDateRange] = useState([null, null]);
  const [tempStartDate, tempEndDate] = tempDateRange;

  const [selectedProof, setSelectedProof] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  useEffect(() => {
    fetchProofs();
  }, []);


  const fetchProofs = async () => {
    try {
      const res = await fetch("http://localhost:7000/api/verifyProof/getall", { withCredentials: true }); // ← your backend URL
      const result = await res.json();

      if (res.ok) {
        setData(result);
      } else {
        toast.error(result.message || "Failed to fetch proofs");
      }
    } catch (err) {
      toast.error("Server error while fetching proofs");
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => setSearchTerm(e.target.value);

  const filteredData = data.filter((item) => {
    const matchesSearch = ["order_id", "customer", "delivery_agent"].some((key) =>
      (item[key] || "").toLowerCase().includes(searchTerm.toLowerCase())
    );
    const matchesStatus = filterStatus.length === 0 || filterStatus.includes(item.status);
    const matchesCustomer = filterCustomers.length === 0 || filterCustomers.includes(item.customer);
    const matchesAgent = filterAgents.length === 0 || filterAgents.includes(item.delivery_agent);

    // Date Range Filter
    let matchesDate = true;
    if (startDate || endDate) {
      const dateStr = item.created_at || item.uploaded_at;
      if (!dateStr) matchesDate = false;
      else {
        const itemDate = new Date(dateStr);
        if (startDate) {
          const sDate = new Date(startDate);
          sDate.setHours(0, 0, 0, 0);
          if (itemDate < sDate) matchesDate = false;
        }
        if (endDate) {
          const eDate = new Date(endDate);
          eDate.setHours(23, 59, 59, 999);
          if (itemDate > eDate) matchesDate = false;
        }
      }
    }

    return matchesSearch && matchesStatus && matchesCustomer && matchesAgent && matchesDate;
  });

  const uniqueCustomers = [...new Set(data.map((item) => item.customer))].filter(Boolean);
  const uniqueAgents = [...new Set(data.map((item) => item.delivery_agent))].filter(Boolean);

  const handleFilterReset = () => {
    setTempStatus([]);
    setTempCustomers([]);
    setTempAgents([]);
    setTempDateRange([null, null]);

    setFilterStatus([]);
    setFilterCustomers([]);
    setFilterAgents([]);
    setFilterDateRange([null, null]);
  };

  const handleFilterSubmit = () => {
    setFilterStatus(tempStatus);
    setFilterCustomers(tempCustomers);
    setFilterAgents(tempAgents);
    setFilterDateRange(tempDateRange);
    const offcanvas = document.getElementById("verify_proofs_offcanvas");
    const bsOffcanvas = window.bootstrap?.Offcanvas?.getInstance(offcanvas);
    bsOffcanvas?.hide();
  };

  const confirmDelete = async () => {
    try {
      const res = await fetch(`http://localhost:7000/api/verifyProof/delete/${selectedProof.id}`, {
        method: "DELETE",
        credentials: "include", // Include credentials for CORS
      });

      const result = await res.json();

      if (res.ok) {
        // Remove from UI without refreshing page
        setData((prev) => prev.filter((p) => p.id !== selectedProof.id));
        toast.success("Proof deleted successfully");
      } else {
        toast.error(result.message || "Failed to delete proof");
      }
    } catch (err) {
      toast.error("Server error while deleting proof");
    }

    setShowDeleteModal(false);
  };

  const handleView = (proof) => {
    setSelectedProof(proof);
    setShowModal(true);
  };

  const handleEdit = (proof) => {
    setSelectedProof(proof);
    setShowModal(true);
  };

  const handleDelete = (proof) => {
    setSelectedProof(proof);
    setShowDeleteModal(true);
  };
  const exportToPDF = () => {
    try {
      const doc = new jsPDF();
      doc.text("Verify Proofs Report", 20, 10);

      const tableColumn = ["Order ID", "Customer", "Delivery Agent", "POD", "Status"];
      const tableRows = filteredData.map(row => [
        row.order_id,
        row.customer,
        row.delivery_agent,
        row.proof_uploaded ? "Uploaded" : "Missing",
        row.status
      ]);

      autoTable(doc, {
        head: [tableColumn],
        body: tableRows,
        startY: 20,
      });

      doc.save("verify_proofs.pdf");
      showSuccessToast("PDF exported successfully!"); // ✅ toast added
    } catch (error) {
      console.error(error);
      showErrorToast("Failed to export PDF!"); // ✅ toast for error
    }
  };

  const exportToExcel = () => {
    try {
      const worksheet = XLSX.utils.json_to_sheet(filteredData.map(row => ({
        "Order ID": row.order_id,
        "Customer": row.customer,
        "Delivery Agent": row.delivery_agent,
        "POD": row.proof_uploaded ? "Uploaded" : "Missing",
        "Status": row.status
      })));

      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Verify Proofs");

      XLSX.writeFile(workbook, "verify_proofs.xlsx");
      showSuccessToast("Excel file exported successfully!"); // ✅ toast added
    } catch (error) {
      console.error(error);
      showErrorToast("Failed to export Excel!"); // ✅ toast for error
    }
  };


  const copyToClipboard = async () => {
    try {
      const headers = ["Order ID", "Customer", "Delivery Agent", "POD", "Status"];
      const rows = filteredData.map((row) => [
        row.order_id || "",
        row.customer || "",
        row.delivery_agent || "",
        row.proof_uploaded ? "Uploaded" : "Missing",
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

  const columns = [
    { name: "Order ID", selector: (row) => row.order_id, sortable: true },
    { name: "Customer", selector: (row) => row.customer, sortable: true },
    { name: "Delivery Agent", selector: (row) => row.delivery_agent },
    { name: "POD", selector: (row) => (row.proof_uploaded ? " Uploaded" : " Missing"), center: true },
    {
      name: "Actions",
      cell: (row) => (
        <div className="d-flex gap-1">
          <button className="btn btn-sm btn-outline-primary" onClick={() => handleView(row)}>View</button>
          <button className="btn btn-sm btn-outline-danger" onClick={() => handleDelete(row)}>Delete</button>
        </div>
      ),
      width: "220px",
    },
  ];

  const customStyles = {
    table: { style: { border: "1px solid #e5e7eb", borderRadius: "8px", backgroundColor: "#fff", boxShadow: "0 2px 4px rgba(0,0,0,0.1)" } },
    headCells: { style: { backgroundColor: "#f8fafc", color: "#374151", fontWeight: "700", fontSize: "14px", borderBottom: "2px solid #e5e7eb" } },
    rows: { style: { borderBottom: "1px solid #f1f5f9", fontSize: "14px", '&:hover': { backgroundColor: '#f8fafc' } } },
    cells: { style: { paddingTop: "14px", paddingBottom: "14px" } },
    pagination: { style: { borderTop: "1px solid #e5e7eb", backgroundColor: "#fff", padding: "12px", fontSize: "14px" } }
  };

  // ---------------- Proof Verification Modal ----------------
  const ProofVerificationModal = ({ proofData, onClose }) => {
    return (
      <div className="modal-backdrop" style={{ display: "flex", justifyContent: "center", alignItems: "center" }}>
        <div className="modal-card p-4 bg-white rounded shadow-lg" style={{ width: "500px" }}>
          <h6 className="mb-3">Proof Verification - {proofData.order_id}</h6>

          <div className="mb-2">
            <label>Proof Image</label>
            <div className="border p-2 mb-2">
              {proofData.proof_uploaded ? (
                <img src={proofData.proof_url} alt="Proof" style={{ width: "100%" }} />
              ) : (
                <span> No proof uploaded</span>
              )}
            </div>
          </div>

          <div className="mb-2">
            <label>Remarks</label>
            <textarea className="form-control" value={proofData.remarks} readOnly />
          </div>

          <div className="mb-3">
            <label>Verification Status</label>
            <input type="text" className="form-control" value={proofData.status} readOnly />
          </div>

          <div className="d-flex justify-content-end gap-2">
            <button className="btn btn-secondary" onClick={onClose}>Close</button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="page-wrapper">
      <div className="content content-two">
        <div className="card">
          <div className="card-header d-flex align-items-center justify-content-between">
            <h5 className="mb-0"><i className="isax isax-tick-circle me-2"></i>Verify Proofs</h5>
          </div>
          <div className="card-body">


            {/* Search & Filter */}
            <div className="mb-3">
              <div className="d-flex align-items-center justify-content-between flex-wrap gap-3">
                <div className="d-flex gap-2">
                  <div className="position-relative">
                    <input
                      type="text"
                      className="form-control ps-5"
                      placeholder="Search by Order, Customer, Agent..."
                      value={searchTerm}
                      onChange={handleSearch}
                    />
                    <i className="isax isax-search-normal position-absolute top-50 start-0 translate-middle-y ms-3 text-muted"></i>
                  </div>
                  <button
                    className="btn btn-outline-white fw-normal d-inline-flex align-items-center"
                    data-bs-toggle="offcanvas"
                    data-bs-target="#verify_proofs_offcanvas"
                    onClick={() => {
                      setTempStatus(filterStatus);
                      setTempCustomers(filterCustomers);
                      setTempAgents(filterAgents);
                      setTempDateRange(filterDateRange);
                    }}
                  >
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
              data={loading ? [] : filteredData}
              keyField="id"
              noDataComponent={loading ? "Loading..." : "No proofs found"}
              responsive
              striped
              pagination
              persistTableHead
              customStyles={customStyles}
            />
          </div>
        </div>
      </div>

      {showModal && selectedProof && (
        <ProofVerificationModal
          proofData={selectedProof}
          onClose={() => setShowModal(false)}
        />
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && selectedProof && (
        <div className="modal-backdrop" style={{ display: "flex", justifyContent: "center", alignItems: "center" }}>
          <div className="modal-card p-4 bg-white rounded shadow-lg" style={{ width: "400px" }}>
            <h6>Delete Proof - {selectedProof.order_id}</h6>
            <p>Are you sure you want to delete this proof?</p>
            <div className="d-flex justify-content-end gap-2">
              <button className="btn btn-secondary" onClick={() => setShowDeleteModal(false)}>Cancel</button>
              <button className="btn btn-danger" onClick={confirmDelete}>Delete</button>
            </div>
          </div>
        </div>
      )}

      {/* Offcanvas Filter */}
      <div className="offcanvas offcanvas-offset offcanvas-end" tabIndex="-1" id="verify_proofs_offcanvas">
        <div className="offcanvas-header d-block pb-0">
          <div className="border-bottom d-flex align-items-center justify-content-between pb-3">
            <h6 className="offcanvas-title">Filter</h6>
            <button type="button" className="btn-close btn-close-modal custom-btn-close" data-bs-dismiss="offcanvas" aria-label="Close">
              <i className="fa-solid fa-x"></i>
            </button>
          </div>
        </div>

        <div className="offcanvas-body pt-3">
          <form onSubmit={(e) => { e.preventDefault(); handleFilterSubmit(); }}>
            <div className="mb-3">
              <label className="form-label">Status</label>
              <Select
                isMulti
                options={[
                  { value: "Verified", label: "Verified" },
                  { value: "Pending", label: "Pending" },
                  { value: "Rejected", label: "Rejected" },
                ]}
                value={
                  tempStatus.length > 0
                    ? [
                      { value: "Verified", label: "Verified" },
                      { value: "Pending", label: "Pending" },
                      { value: "Rejected", label: "Rejected" },
                    ].filter(s => tempStatus.includes(s.value))
                    : []
                }
                onChange={(selected) => {
                  setTempStatus(selected ? selected.map((s) => s.value) : []);
                }}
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
                  menu: (base) => ({
                    ...base,
                    zIndex: 9999,
                  }),
                }}
              />
            </div>

            {/* Customer Filter */}
            <div className="mb-3">
              <label className="form-label">Customer</label>
              <Select
                isMulti
                options={uniqueCustomers.map((c) => ({ value: c, label: c }))}
                value={tempCustomers.map((c) => ({ value: c, label: c }))}
                onChange={(selected) => {
                  setTempCustomers(selected ? selected.map((s) => s.value) : []);
                }}
                placeholder="Select Customer..."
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

            {/* Delivery Agent Filter */}
            <div className="mb-3">
              <label className="form-label">Delivery Agent</label>
              <Select
                isMulti
                options={uniqueAgents.map((a) => ({ value: a, label: a }))}
                value={tempAgents.map((a) => ({ value: a, label: a }))}
                onChange={(selected) => {
                  setTempAgents(selected ? selected.map((s) => s.value) : []);
                }}
                placeholder="Select Agent..."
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
              <label className="form-label" style={{ fontWeight: 500 }}>Filter by Date</label>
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

            {/* Footer Buttons */}
            <div className="offcanvas-footer mt-3">
              <div className="row g-2">
                <div className="col-6">
                  <button
                    type="button"
                    className="btn btn-outline-white w-100"
                    onClick={handleFilterReset}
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
  );
};

export default VerifyProofs;
