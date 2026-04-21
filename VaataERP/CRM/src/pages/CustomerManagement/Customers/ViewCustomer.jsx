import { useEffect, useRef } from "react";
import React, { useState } from "react";
import axios from "axios";
import DataTable from "react-data-table-component";
import { showSuccessToast, showErrorToast } from "../../../utils/customToast";
import toast, { Toaster } from 'react-hot-toast';
import { useNavigate, useLocation } from "react-router-dom";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import Select from "react-select";
import usePermission from "../../../hooks/usePermission";


const ViewCustomer = () => {
  const navigate = useNavigate();
  const location = useLocation();

  // Permission control for customer module (matches localStorage module_permissions)
  const { canCreate, canUpdate, canDelete } = usePermission('customer');

  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedUser, setSelectedUser] = useState(null);
  const [viewUser, setViewUser] = useState(null);
  const [originalForm, setOriginalForm] = useState(null);
  // FILTER STATES
  const [filterCustomers, setFilterCustomers] = useState([]);
  const [filterStatus, setFilterStatus] = useState([]);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // TEMP states (dropdown preview)
  const [tempCustomers, setTempCustomers] = useState([]);
  const [tempStatus, setTempStatus] = useState([]);



  // Temporary values for dropdown preview
  const [tempStart, setTempStart] = useState(null);
  const [tempEnd, setTempEnd] = useState(null);



  useEffect(() => {
    setTempCustomers(filterCustomers);
    setTempStatus(filterStatus);
  }, [filterCustomers, filterStatus]);



  const [editForm, setEditForm] = useState({
    id: null,
    name: "",
    phone: "",
    email: "",
    dob: "",
    gender: "",
    profile_pic: "",
    kyc_status: "pending",
    aadhaar_no: "",
    pan_card_no: "",
    gstin: "",
    account_no: "",
    ifsc_code: "",
    account_holder_name: "",
    saved_addresses_count: 0,
    membership_level: "normal",
    order_count: 0,
    alternate_phone: "",
  });

  const [shops, setShops] = useState([]);

  // Bulk Upload States
  const [bulkFile, setBulkFile] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadResults, setUploadResults] = useState(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    fetchCustomers();
  }, []);

  // Refresh data when navigating back to this page
  useEffect(() => {
    fetchCustomers();
  }, [location.pathname]);

  // Clean up modal backdrop when modals are closed
  useEffect(() => {
    // Add event listeners to all modals
    const bulkUploadModal = document.getElementById('bulk_upload_modal');
    const successModal = document.getElementById('bulk_upload_success_modal');
    const errorModal = document.getElementById('bulk_upload_error_modal');

    const handleModalHidden = () => {
      cleanupModalBackdrop();
    };

    const handleModalShown = () => {
      // Reset file input when modal opens
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      setBulkFile(null);
    };

    if (bulkUploadModal) {
      bulkUploadModal.addEventListener('hidden.bs.modal', handleModalHidden);
      bulkUploadModal.addEventListener('shown.bs.modal', handleModalShown);
    }
    if (successModal) {
      successModal.addEventListener('hidden.bs.modal', handleModalHidden);
    }
    if (errorModal) {
      errorModal.addEventListener('hidden.bs.modal', handleModalHidden);
    }

    return () => {
      if (bulkUploadModal) {
        bulkUploadModal.removeEventListener('hidden.bs.modal', handleModalHidden);
        bulkUploadModal.removeEventListener('shown.bs.modal', handleModalShown);
      }
      if (successModal) {
        successModal.removeEventListener('hidden.bs.modal', handleModalHidden);
      }
      if (errorModal) {
        errorModal.removeEventListener('hidden.bs.modal', handleModalHidden);
      }
    };
  }, []);

  const fetchCustomers = async () => {
    try {
      setLoading(true);
      const res = await axios.get("http://localhost:7000/api/customers/get", { withCredentials: true }); // your backend route


      // Ensure we have an array
      if (Array.isArray(res.data)) {
        setData(res.data);
      } else {
        console.warn("API response is not an array:", res.data);
        setData([]);
      }
    } catch (err) {
      console.error("Error fetching customers:", err);
      setData([]); // Set empty array on error
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => setSearchTerm(e.target.value);

  const filteredData = (data || [])
    // step 1: pehle deleted users hata de
    .filter((item) => !item.is_delete || item.is_delete === 0)
    // step 2: search filter apply kar
    .filter((item) => {
      if (!item || typeof item !== 'object') return false;
      return [
        "name",
        "phone",
        "email",
        "created_at",
      ].some(
        (key) =>
          item[key] &&
          typeof item[key] === "string" &&
          item[key].toLowerCase().includes(searchTerm.toLowerCase())
      );
    });

  const handleCreateCustomer = (e) => {
    e.preventDefault();

    // Navigate to the CustomerManageForm page
    navigate("/CustomerManageForm");
  };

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

  // Helper function to get KYC Status badge
  const getKYCStatusBadge = (status) => {
    const kycStatus = status || "pending";
    if (kycStatus === "verified") {
      return (
        <span className="badge badge-soft-success badge-sm d-inline-flex align-items-center">
          Verified
          <i className="isax isax-tick-circle ms-1" />
        </span>
      );
    } else if (kycStatus === "rejected") {
      return (
        <span className="badge badge-soft-danger badge-sm d-inline-flex align-items-center">
          Rejected
          <i className="isax isax-danger ms-1" />
        </span>
      );
    } else {
      return (
        <span className="badge badge-soft-warning badge-sm d-inline-flex align-items-center">
          Pending
          <i className="isax isax-timer ms-1" />
        </span>
      );
    }
  };

  const columns = [
    { name: "Customer ID", selector: (row) => row.customer_code || "-", width: "100px", sortable: true },
    { name: "Customer Name", selector: (row) => row.name || "", sortable: true },
    { name: "Mobile Number", selector: (row) => row.phone || "", sortable: true },
    { name: "Email", selector: (row) => row.email || "", sortable: true },
    { name: "Customer Created Date", selector: (row) => row.created_at ? new Date(row.created_at).toLocaleDateString("en-GB") : "", sortable: true },
    {
      name: "KYC Status",
      selector: (row) => row.kyc_status || "pending",
      sortable: true,
      cell: (row) => getKYCStatusBadge(row.kyc_status),
      width: "140px",
    },
    {
      name: "Action",
      width: "140px",
      cell: (row) => (
        <div className="d-flex action-item">
          <button
            className={`dropdown-item d-flex align-items-center me-2 ${!canUpdate ? 'disabled' : ''}`}
            onClick={(e) => {
              if (!canUpdate) {
                e.preventDefault();
                e.stopPropagation();
                showErrorToast('You do not have permission to edit customers');
                return;
              }
              navigate("/EditviewCustomer", { state: { id: row.id } });
            }}
            disabled={!canUpdate}
            title={canUpdate ? "Edit" : "No permission to edit"}
            style={{
              opacity: !canUpdate ? 0.5 : 1,
              cursor: !canUpdate ? 'not-allowed' : 'pointer',
              pointerEvents: !canUpdate ? 'none' : 'auto'
            }}
          >
            <i className="isax isax-edit" />
          </button>
          <button
            className="dropdown-item d-flex align-items-center me-2"
            onClick={() => navigate("/ManageCustomerView", { state: { customerId: row.id } })}
            title="View"
          >
            <i className="isax isax-eye" />
          </button>
          <button
            className={`dropdown-item d-flex align-items-center me-2 ${!canDelete ? 'disabled' : ''}`}
            data-bs-toggle={canDelete ? "modal" : undefined}
            data-bs-target={canDelete ? "#delete_modal" : undefined}
            onClick={(e) => {
              if (!canDelete) {
                e.preventDefault();
                e.stopPropagation();
                showErrorToast('You do not have permission to delete customers');
                return;
              }
              setSelectedUser(row);
            }}
            disabled={!canDelete}
            title={canDelete ? "Delete" : "No permission to delete"}
            style={{
              opacity: !canDelete ? 0.5 : 1,
              cursor: !canDelete ? 'not-allowed' : 'pointer',
              pointerEvents: !canDelete ? 'none' : 'auto'
            }}
          >
            <i className="isax isax-trash" />
          </button>

        </div>
      ),
      ignoreRowClick: true,
      allowOverflow: true,
      button: true,
    },
  ];


  const handleDelete = async () => {
    if (!selectedUser) return;

    try {
      // Call backend API to delete customer
      await axios.delete(`http://localhost:7000/api/customers/delete/${selectedUser.id}`, { withCredentials: true });

      // Update local state after successful deletion
      setData((prev) => prev.filter((u) => u.id !== selectedUser.id));
      setSelectedUser(null);

      showSuccessToast("Customer deleted successfully");
    } catch (err) {
      console.error("Error deleting customer:", err);
    }
  };


  // Edit handlers moved to EditviewCustomer page

  const handleExportPDF = () => {
    try {
      const title = "Customer List";
      const columns = ["S.No", "Name", "Email", "Mobile", "City"];
      const data = filteredData.map((cust, i) => [
        i + 1,
        cust.name || "",
        cust.email || "",
        cust.phone || "",
        cust.city || "",
      ]);

      const doc = new jsPDF();
      doc.setFontSize(20);
      doc.text(title, 14, 22);
      doc.setFontSize(10);
      doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 30);

      autoTable(doc, {
        head: [columns],
        body: data,
        startY: 40,
        styles: { fontSize: 8, cellPadding: 3 },
        headStyles: {
          fillColor: [79, 172, 254],
          textColor: 255,
          fontStyle: "bold",
        },
        alternateRowStyles: { fillColor: [245, 245, 245] },
      });

      const filename = `customer_list_${new Date()
        .toISOString()
        .split("T")[0]}.pdf`;
      doc.save(filename);
      showSuccessToast("PDF exported successfully!");
    } catch (error) {
      console.error("Error exporting PDF:", error);
      showErrorToast("Failed to export PDF!");
    }
  };

  // ✅ Export Excel
  const handleExportExcel = () => {
    try {
      const title = "Customer List";


      const jsonData = filteredData.map((cust, i) => ({
        "S.No": i + 1,
        "Name": cust.name || "",
        "Email": cust.email || "",
        "Mobile": cust.phone || "",
        "City": cust.city || "",
      }));

      const ws = XLSX.utils.json_to_sheet(jsonData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, title);

      // Adjust column width
      const colWidths = Object.keys(jsonData[0] || {}).map((key) => ({
        wch: key.length + 5,
      }));
      ws["!cols"] = colWidths;

      XLSX.writeFile(
        wb,
        `customer_list_${new Date().toISOString().split("T")[0]}.xlsx`
      );
      showSuccessToast("Excel file exported successfully!");
    } catch (error) {
      console.error("Error exporting Excel:", error);
      showErrorToast("Failed to export Excel file!");
    }
  };

  // ✅ Copy to Clipboard
  const handleCopyData = async () => {
    try {
      const columns = ["S.No", "Name", "Email", "Mobile", "City"];
      const data = filteredData.map((cust, i) => [
        i + 1,
        cust.name || "",
        cust.email || "",
        cust.mobile || "",
        cust.city || "",
      ]);

      const csvContent = [
        columns.join("\t"),
        ...data.map((row) => row.join("\t")),
      ].join("\n");

      await navigator.clipboard.writeText(csvContent);
      showSuccessToast("Data copied to clipboard!");
    } catch (error) {
      console.error("Error copying data:", error);
      showErrorToast("Failed to copy data!");
    }
  };

  // ✅ Bulk Upload Handlers
  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      const validTypes = [
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "application/vnd.ms-excel",
        "text/csv",
        "application/csv",
      ];
      const validExtensions = [".xlsx", ".xls", ".csv"];
      const fileExtension = file.name.toLowerCase().substring(file.name.lastIndexOf("."));

      if (validTypes.includes(file.type) || validExtensions.includes(fileExtension)) {
        setBulkFile(file);
      } else {
        showErrorToast("Please upload a valid CSV or Excel file (.csv, .xlsx, .xls).");
      }
    }
  };

  const handleFileChange = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const validExtensions = [".xlsx", ".xls", ".csv"];
      const fileExtension = file.name.toLowerCase().substring(file.name.lastIndexOf("."));

      if (validExtensions.includes(fileExtension)) {
        setBulkFile(file);
      } else {
        showErrorToast("Please upload a valid CSV or Excel file (.csv, .xlsx, .xls).");
        if (e.target) {
          e.target.value = "";
        }
        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }
      }
    }
  };

  // Function to trigger file input
  const triggerFileInput = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    } else {
      // Fallback to getElementById if ref is not available
      const input = document.getElementById("bulk_file_input");
      if (input) {
        input.click();
      }
    }
  };

  // Helper function to cleanup modal backdrop
  const cleanupModalBackdrop = () => {
    setTimeout(() => {
      const backdrops = document.querySelectorAll('.modal-backdrop');
      backdrops.forEach(backdrop => backdrop.remove());
      document.body.classList.remove('modal-open');
      document.body.style.overflow = '';
      document.body.style.paddingRight = '';
    }, 100);
  };

  // Validate mobile number (Indian format: 10 digits, optionally with +91)
  const validateMobile = (mobile) => {
    if (!mobile) return false;
    const cleaned = String(mobile).trim().replace(/[\s-()]/g, "");
    // Check for Indian mobile: 10 digits, or +91 followed by 10 digits
    const indianMobileRegex = /^(\+91)?[6-9]\d{9}$/;
    return indianMobileRegex.test(cleaned);
  };

  // Validate record
  const validateRecord = (record, rowIndex) => {
    const errors = [];

    // Check Name
    const name = record.name || record.Name || record["Customer Name"] || record["Name"] || "";
    if (!name || name.trim() === "") {
      errors.push("Missing Name");
    }

    // Check Mobile Number
    const mobile = record.mobile || record.Mobile || record["Mobile Number"] || record["Mobile"] || record.phone || record.Phone || "";
    if (!mobile || mobile.toString().trim() === "") {
      errors.push("Missing Mobile Number");
    } else if (!validateMobile(mobile)) {
      errors.push("Invalid Mobile Number");
    }

    // Check Address
    const address = record.address || record.Address || record["Address"] || "";
    if (!address || address.trim() === "") {
      errors.push("Missing Address");
    }

    return {
      isValid: errors.length === 0,
      errors,
      data: {
        name: name.trim(),
        phone: String(mobile).trim().replace(/[\s-()]/g, ""),
        address: address.trim(),
        email: (record.email || record.Email || record["Email"] || "").trim() || null,
        state: (record.state || record.State || record["State"] || "").trim() || null,
        city: (record.city || record.City || record["City"] || "").trim() || null,
        refer_by: (record.refer_by || record["Refer By"] || record["Refer By"] || record.referBy || "").trim() || null,
      }
    };
  };

  const handleBulkSubmit = async () => {
    if (!bulkFile) {
      showErrorToast("Please select a file to upload");
      return;
    }

    setUploading(true);
    try {
      const fileExtension = bulkFile.name.toLowerCase().substring(bulkFile.name.lastIndexOf("."));
      let jsonData = [];

      // Use XLSX library for both CSV and Excel files (better CSV parsing)
      if (fileExtension === ".csv") {
        // Parse CSV file as text
        const text = await bulkFile.text();
        const workbook = XLSX.read(text, { type: "string" });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        jsonData = XLSX.utils.sheet_to_json(worksheet);
      } else {
        // Parse Excel file
        const data = await bulkFile.arrayBuffer();
        const workbook = XLSX.read(data, { type: "array" });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        jsonData = XLSX.utils.sheet_to_json(worksheet);
      }

      if (jsonData.length === 0) {
        showErrorToast("File is empty or has no data rows!");
        setUploading(false);
        return;
      }

      // Validate and process records
      const results = {
        success: [],
        failed: []
      };

      // Process each record - only skip if validation fails
      for (let i = 0; i < jsonData.length; i++) {
        const record = jsonData[i];
        const validation = validateRecord(record, i + 2); // +2 because row 1 is header

        // Only process if validation passes (Name, Mobile, Address are valid)
        if (validation.isValid) {
          try {

            const response = await axios.post("http://localhost:7000/api/customers/bulk-create", validation.data, {
              withCredentials: true,
            });

            // Add to success list
            results.success.push({
              row: i + 2,
              name: validation.data.name,
              mobile: validation.data.phone,
            });
          } catch (err) {
            console.error(`Row ${i + 2} - Error:`, err.response?.data || err.message);
            const errorMsg = err.response?.data?.message || err.message || "Unknown error";
            // Add to failed list with error reason
            results.failed.push({
              row: i + 2,
              name: validation.data.name || "N/A",
              mobile: validation.data.phone || "N/A",
              reason: errorMsg,
            });
          }
        } else {
          // Validation failed - skip this row and add to failed list
          console.warn(`Row ${i + 2} - Validation failed:`, validation.errors);
          results.failed.push({
            row: i + 2,
            name: record.name || record.Name || record["Customer Name"] || "N/A",
            mobile: record.mobile || record.Mobile || record["Mobile Number"] || "N/A",
            reason: validation.errors.join(", "),
          });
        }
      }

      setUploadResults(results);
      setBulkFile(null);

      // Close upload modal and cleanup backdrop
      const modalEl = document.getElementById("bulk_upload_modal");
      if (modalEl) {
        const modal = window.bootstrap.Modal.getInstance(modalEl);
        if (modal) {
          modal.hide();
          // Cleanup backdrop after modal is hidden
          modalEl.addEventListener('hidden.bs.modal', () => {
            const backdrops = document.querySelectorAll('.modal-backdrop');
            backdrops.forEach(backdrop => backdrop.remove());
            document.body.classList.remove('modal-open');
            document.body.style.overflow = '';
            document.body.style.paddingRight = '';
          }, { once: true });
        }
      }

      // Show results modal
      if (results.failed.length === 0) {
        // All successful - show success modal
        const successModalEl = document.getElementById("bulk_upload_success_modal");
        if (successModalEl) {
          const successModal = new window.bootstrap.Modal(successModalEl);
          successModal.show();
        }
      } else {
        // Some failed - show error modal
        const errorModalEl = document.getElementById("bulk_upload_error_modal");
        if (errorModalEl) {
          const errorModal = new window.bootstrap.Modal(errorModalEl);
          errorModal.show();
        }
      }

      // Refresh customer list after a short delay to ensure database is updated
      setTimeout(() => {
        fetchCustomers();
      }, 500);

    } catch (err) {
      console.error("Error processing bulk upload:", err);
      showErrorToast("Error processing file: " + (err.message || "Unknown error"));
    } finally {
      setUploading(false);
    }
  };


  return (
    <>
      <div className="page-wrapper">
        <div className="content content-two">
          <div className="card">
            <div className="card-header d-flex align-items-center justify-content-between">
              <h5 className="mb-0"><i className="isax isax-people5 me-2"></i>View Customer</h5>
            </div>
            <div className="card-body">
              <div className="d-flex align-items-center justify-content-between flex-wrap gap-3 mb-3">
                <div className="d-flex align-items-center flex-wrap gap-2">
                  <div className="position-relative">
                    <input
                      type="text"
                      id="customSearchInput"
                      className="form-control ps-5"
                      placeholder="Search customers..."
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
                <Toaster position="top-right" />
                <div className="d-flex my-xl-auto right-content align-items-center flex-wrap gap-2">
                  <div className="d-flex gap-2">
                    <button onClick={handleExportPDF} className="btn btn-outline-danger d-flex align-items-center">
                      <i className="isax isax-document me-2"></i> Export PDF
                    </button>
                    <button onClick={handleExportExcel} className="btn btn-outline-success d-flex align-items-center">
                      <i className="isax isax-document-text me-2"></i> Export Excel
                    </button>

                    <button
                      className="btn btn-outline-primary d-flex align-items-center"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        if (!canCreate) {
                          showErrorToast('You do not have permission to create customers');
                          return;
                        }
                        const modalEl = document.getElementById("bulk_upload_modal");
                        if (modalEl) {
                          // Check if Bootstrap is available
                          if (window.bootstrap && window.bootstrap.Modal) {
                            // Check if modal instance already exists
                            let modal = window.bootstrap.Modal.getInstance(modalEl);
                            if (!modal) {
                              modal = new window.bootstrap.Modal(modalEl);
                            }
                            modal.show();
                          } else {
                            // Fallback: use data attributes if Bootstrap is not available
                            modalEl.classList.add('show');
                            modalEl.style.display = 'block';
                            document.body.classList.add('modal-open');
                            const backdrop = document.createElement('div');
                            backdrop.className = 'modal-backdrop fade show';
                            document.body.appendChild(backdrop);
                          }
                        } else {
                          console.error('Bulk upload modal not found');
                          showErrorToast('Unable to open bulk upload modal');
                        }
                      }}
                      disabled={!canCreate}
                    >
                      <i className="isax isax-import me-1" />
                      Bulk Upload
                    </button>

                    <button
                      className="btn btn-primary d-flex align-items-center"
                      onClick={(e) => {
                        if (!canCreate) {
                          showErrorToast('You do not have permission to create customers');
                          return;
                        }
                        handleCreateCustomer(e);
                      }}
                      disabled={!canCreate}
                    >
                      <i className="isax isax-add-circle5 me-1" />
                      New Customer
                    </button>
                  </div>
                </div>
              </div>



              <div className="table-responsive">
                <DataTable
                  columns={columns}
                  data={filteredData.filter(cust => {
                    // Customer Name filter
                    if (filterCustomers.length > 0 && !filterCustomers.includes(cust.id)) {
                      return false;
                    }

                    // Status filter (mapped to kyc_status)
                    if (filterStatus.length > 0) {
                      // If 'Verified' selected, check if kyc_status is 'verified'
                      // If 'Pending' selected, check if kyc_status is 'pending'
                      // Note: Convert selection/status to lowercase to be safe
                      const statusMatch = filterStatus.some(fs =>
                        (cust.kyc_status || 'pending').toLowerCase() === fs.toLowerCase()
                      );
                      if (!statusMatch) return false;
                    }

                    // Date Range filter
                    if (startDate && endDate) {
                      const custDate = new Date(cust.created_at);
                      if (custDate < new Date(startDate) || custDate > new Date(endDate)) return false;
                    }

                    return true;
                  })}
                  progressPending={loading}
                  progressComponent={
                    <div className="text-center py-4">
                      <div className="spinner-border text-primary" role="status">
                        <span className="visually-hidden">Loading...</span>
                      </div>
                      <p className="mt-2 text-muted">Fetching Customers Data...</p>
                    </div>
                  }
                  pagination
                  highlightOnHover
                  responsive
                  persistTableHead
                  noDataComponent={<div className="text-center py-4"><p className="text-muted">No results found</p></div>}
                  customStyles={customStyles}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Start Filter */}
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
          <form action="#">
            {/* Customer Name Filter */}
            <div className="mb-3">
              <label className="form-label">Customer Name</label>
              <Select
                isMulti
                options={data.map((cust) => ({
                  value: cust.id,
                  label: cust.name,
                }))}
                value={
                  tempCustomers.length > 0
                    ? data
                      .filter((c) => tempCustomers.includes(c.id))
                      .map((c) => ({
                        value: c.id,
                        label: c.name,
                      }))
                    : []
                }
                onChange={(selected) => {
                  setTempCustomers(selected ? selected.map((s) => s.value) : []);
                }}
                placeholder="Select Customers..."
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

            {/* Status Filter */}
            <div className="mb-3">
              <label className="form-label">Status</label>
              <Select
                isMulti
                options={[
                  { value: "Verified", label: "Verified" },
                  { value: "Pending", label: "Pending" }
                ]}
                value={
                  tempStatus.length > 0
                    ? [
                      { value: "Verified", label: "Verified" },
                      { value: "Pending", label: "Pending" }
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

            {/* Date Range Filter */}
            <div className="mb-4">
              <label className="form-label" style={{ fontWeight: 500 }}>Filter by Date (Created)</label>
              <div className="row g-2">
                <div className="col-6">
                  <label className="form-label small text-muted mb-1">From Date</label>
                  <div className="position-relative">
                    <DatePicker
                      selected={tempStart ? new Date(tempStart) : null}
                      onChange={(date) => {
                        if (date) {
                          const offsetDate = new Date(date.getTime() - (date.getTimezoneOffset() * 60000));
                          setTempStart(offsetDate.toISOString().split('T')[0]);
                        } else {
                          setTempStart("");
                        }
                      }}
                      selectsStart
                      startDate={tempStart ? new Date(tempStart) : null}
                      endDate={tempEnd ? new Date(tempEnd) : null}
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
                      selected={tempEnd ? new Date(tempEnd) : null}
                      onChange={(date) => {
                        if (date) {
                          const offsetDate = new Date(date.getTime() - (date.getTimezoneOffset() * 60000));
                          setTempEnd(offsetDate.toISOString().split('T')[0]);
                        } else {
                          setTempEnd("");
                        }
                      }}
                      selectsEnd
                      startDate={tempStart ? new Date(tempStart) : null}
                      endDate={tempEnd ? new Date(tempEnd) : null}
                      minDate={tempStart ? new Date(tempStart) : null}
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
                {/* RESET BUTTON */}
                <div className="col-6">
                  <button
                    type="button"
                    className="btn btn-outline-white w-100"
                    onClick={() => {
                      setTempStart("");
                      setTempEnd("");
                      setStartDate("");
                      setEndDate("");
                      setTempCustomers([]);
                      setTempStatus([]);
                      setFilterCustomers([]);
                      setFilterStatus([]);
                    }}
                  >
                    Reset
                  </button>
                </div>
                {/* SUBMIT BUTTON */}
                <div className="col-6">
                  <button
                    type="button"
                    className="btn btn-primary w-100"
                    id="filter-submit"
                    data-bs-dismiss="offcanvas"
                    onClick={() => {
                      setStartDate(tempStart);
                      setEndDate(tempEnd);
                      setFilterCustomers(tempCustomers);
                      setFilterStatus(tempStatus);
                    }}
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

      {/* Edit Modal - Moved to /EditviewCustomer page */}


      {/*  Delete Modal */}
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
                <strong>{selectedUser?.owner_name}</strong>?
              </p>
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

      {/* Bulk Upload Modal */}
      <div className="modal fade" id="bulk_upload_modal" tabIndex="-1" aria-hidden="true">
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content border-0 shadow-lg rounded-4">
            <div className="modal-header border-bottom-0 pb-0">
              <h5 className="modal-title fw-bold">
                <i className="isax isax-import me-2"></i>Bulk Upload Customers
              </h5>
              <button
                type="button"
                className="btn-close"
                data-bs-dismiss="modal"
                aria-label="Close"
                onClick={() => {
                  setBulkFile(null);
                  if (fileInputRef.current) {
                    fileInputRef.current.value = "";
                  }
                  cleanupModalBackdrop();
                }}
              ></button>
            </div>
            <div className="modal-body p-4">
              <p className="text-muted small mb-3">
                Upload a CSV or Excel file (.csv, .xlsx, .xls) to add multiple customers at once.
              </p>

              <div className="alert alert-light border mb-3">
                <div className="d-flex align-items-start">
                  <i className="isax isax-info-circle text-primary me-2 mt-1"></i>
                  <div className="small">
                    <strong className="d-block mb-1">Required fields:</strong>
                    <span className="text-muted">Name, Mobile Number, Address</span>
                    <br />
                    <strong className="d-block mb-1 mt-2">Optional fields:</strong>
                    <span className="text-muted">Email, State, City</span>
                  </div>
                </div>
              </div>

              <div
                className={`d-flex flex-column align-items-center justify-content-center p-4 border-2 rounded-3 ${dragActive ? "bg-light border-primary" : "bg-white border-secondary"}`}
                style={{ borderStyle: "dashed", transition: "all 0.2s", cursor: "pointer", minHeight: "200px", borderColor: dragActive ? "var(--bs-primary)" : "#e5e7eb" }}
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
                onClick={(e) => {
                  // Only trigger file input if clicking on the drop zone itself, not on buttons or labels
                  if (!bulkFile &&
                    e.target.tagName !== 'BUTTON' &&
                    e.target.tagName !== 'LABEL' &&
                    e.target.tagName !== 'INPUT' &&
                    !e.target.closest('button') &&
                    !e.target.closest('label') &&
                    !e.target.closest('input')) {
                    e.preventDefault();
                    e.stopPropagation();
                    triggerFileInput();
                  }
                }}
              >
                {!bulkFile ? (
                  <>
                    <div className="mb-3 text-primary opacity-75">
                      <i className="isax isax-document-upload" style={{ fontSize: "48px" }}></i>
                    </div>
                    <h6 className="fw-bold mb-1">Drag & Drop file here</h6>
                    <p className="text-muted small mb-3">or click to browse</p>
                    <button
                      type="button"
                      className="btn btn-sm btn-primary px-4 rounded-pill"
                      style={{ cursor: "pointer" }}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        triggerFileInput();
                      }}
                    >
                      Browse Files
                    </button>
                    <input
                      type="file"
                      id="bulk_file_input"
                      ref={fileInputRef}
                      onChange={handleFileChange}
                      accept=".csv,.xlsx,.xls"
                      className="d-none"
                      onClick={(e) => {
                        // Allow the file input to work normally
                        e.stopPropagation();
                      }}
                    />
                    <p className="text-muted small mt-3 mb-0">
                      Supported formats: CSV, Excel (.xlsx, .xls)
                    </p>
                  </>
                ) : (
                  <div className="text-center w-100">
                    <div className="mb-3">
                      <i className="isax isax-document-text text-success" style={{ fontSize: "48px" }}></i>
                    </div>
                    <h6 className="fw-bold text-dark mb-1">{bulkFile.name}</h6>
                    <p className="text-muted small mb-3">{(bulkFile.size / 1024).toFixed(2)} KB</p>
                    <button
                      className="btn btn-sm btn-outline-danger rounded-pill px-3"
                      onClick={(e) => {
                        e.stopPropagation();
                        setBulkFile(null);
                        if (fileInputRef.current) {
                          fileInputRef.current.value = "";
                        } else {
                          const input = document.getElementById("bulk_file_input");
                          if (input) input.value = "";
                        }
                      }}
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>

              {bulkFile && (
                <div className="mt-4">
                  <button
                    className="btn btn-primary w-100 py-2 rounded-3 fw-bold"
                    onClick={handleBulkSubmit}
                    disabled={uploading}
                  >
                    {uploading ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                        Uploading...
                      </>
                    ) : (
                      <>
                        <i className="isax isax-import me-2"></i>Upload File
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Bulk Upload Success Modal */}
      <div className="modal fade" id="bulk_upload_success_modal" tabIndex="-1" aria-hidden="true">
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content border-0 shadow-lg rounded-4">
            <div className="modal-body text-center p-5">
              <div className="mb-4">
                <div className="d-inline-flex align-items-center justify-content-center rounded-circle bg-success bg-opacity-10" style={{ width: "80px", height: "80px" }}>
                  <i className="isax isax-tick-circle text-success" style={{ fontSize: "48px" }}></i>
                </div>
              </div>
              <h4 className="fw-bold mb-2">Upload Successful!</h4>
              <p className="text-muted mb-4">
                All <strong className="text-success">{uploadResults?.success.length || 0}</strong> customer(s) have been successfully uploaded.
              </p>
              <button
                type="button"
                className="btn btn-primary px-4 rounded-pill fw-bold"
                data-bs-dismiss="modal"
                onClick={() => {
                  setUploadResults(null);
                  fetchCustomers();
                  cleanupModalBackdrop();
                }}
              >
                OK
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Bulk Upload Error Modal */}
      <div className="modal fade" id="bulk_upload_error_modal" tabIndex="-1" aria-hidden="true">
        <div className="modal-dialog modal-dialog-centered modal-lg">
          <div className="modal-content border-0 shadow-lg rounded-4">
            <div className="modal-header border-bottom-0 pb-0">
              <h5 className="modal-title fw-bold">
                <i className="isax isax-danger text-warning me-2"></i>
                Upload Results
              </h5>
              <button
                type="button"
                className="btn-close"
                data-bs-dismiss="modal"
                aria-label="Close"
                onClick={() => {
                  setUploadResults(null);
                  cleanupModalBackdrop();
                }}
              ></button>
            </div>
            <div className="modal-body p-4">
              {uploadResults && (
                <>
                  {uploadResults.success.length > 0 && (
                    <div className="alert alert-success border-0 shadow-sm mb-3">
                      <div className="d-flex align-items-center">
                        <i className="isax isax-tick-circle me-2 fs-5"></i>
                        <strong>
                          {uploadResults.success.length} customer(s) uploaded successfully
                        </strong>
                      </div>
                    </div>
                  )}

                  {uploadResults.failed.length > 0 && (
                    <>
                      <div className="alert alert-warning border-0 shadow-sm mb-3">
                        <div className="d-flex align-items-center">
                          <i className="isax isax-danger me-2 fs-5"></i>
                          <strong>
                            {uploadResults.failed.length} customer(s) failed to upload
                          </strong>
                        </div>
                      </div>

                      <div className="card border-0 shadow-sm">
                        <div className="card-header bg-light border-0">
                          <h6 className="mb-0 fw-bold">Failed Records</h6>
                        </div>
                        <div className="card-body p-0">
                          <div className="table-responsive" style={{ maxHeight: "400px", overflowY: "auto" }}>
                            <table className="table table-sm table-hover mb-0">
                              <thead className="table-light sticky-top">
                                <tr>
                                  <th className="fw-bold" style={{ width: "60px" }}>Row</th>
                                  <th className="fw-bold">Name</th>
                                  <th className="fw-bold">Mobile</th>
                                  <th className="fw-bold">Error Reason</th>
                                </tr>
                              </thead>
                              <tbody>
                                {uploadResults.failed.map((item, index) => (
                                  <tr key={index}>
                                    <td className="text-muted">{item.row}</td>
                                    <td>{item.name}</td>
                                    <td className="text-muted">{item.mobile}</td>
                                    <td>
                                      <span className="badge bg-danger bg-opacity-10 text-danger small">
                                        {item.reason}
                                      </span>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </div>
                    </>
                  )}
                </>
              )}
            </div>
            <div className="modal-footer border-top-0 pt-0">
              <button
                type="button"
                className="btn btn-primary px-4 rounded-pill fw-bold"
                data-bs-dismiss="modal"
                onClick={() => {
                  setUploadResults(null);
                  fetchCustomers();
                  cleanupModalBackdrop();
                }}
              >
                OK
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default ViewCustomer;
