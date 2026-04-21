import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import DataTable from "react-data-table-component";
import Select from "react-select";
import { Toaster } from "react-hot-toast";
import { showSuccessToast, showErrorToast } from "../../../utils/customToast";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import usePermission from "../../../hooks/usePermission";

const initialLeadState = {
  shop_name: "",
  person_name: "",
  phone: "",
  email: "",
  address: "",
  city: "",
  state: "",
  postal_code: "",
  country: "",
  status: "New",
  source: "Website",
  industry_type: "",
  next_followup_date: "",
  followup_status: "Pending",
  notes: "",
  created_by: "",
};

const ViewLeads = () => {
  // Permission control for customer module (leads are potential customers)
  const { canCreate, canUpdate, canDelete } = usePermission('customer');

  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  // --- Shop reference form states ---
  const [shopList, setShopList] = useState([]); // All shops for dropdown
  const [selectedShop, setSelectedShop] = useState(null); // Selected shop's complete details

  // Fetch all shops for lead creation
  const fetchShopList = async () => {
    try {
      // COMMENT: Brings all shops for dropdown
      const res = await axios.get("http://localhost:7000/api/shops/get", { withCredentials: true });
      setShopList(res.data || []);
    } catch (err) {
      setShopList([]);
    }
  };
  // Open lead add modal: fetch shops
  useEffect(() => {
    // COMMENT: Fetch only when modal is about to be shown (optimization skipped)
    fetchShopList();
  }, []); // Only once/mount



  const [filteredData, setFilteredData] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedUser, setSelectedUser] = useState(null);
  const [addForm, setAddForm] = useState(initialLeadState);
  const [filteredShops, setFilteredShops] = useState([]);

  // Filter states
  const [filterStatus, setFilterStatus] = useState([]);
  const [filterSource, setFilterSource] = useState([]);
  const [filterIndustryType, setFilterIndustryType] = useState([]);

  // Temporary filter states for offcanvas
  const [tempFilterStatus, setTempFilterStatus] = useState([]);
  const [tempFilterSource, setTempFilterSource] = useState([]);
  const [tempFilterIndustryType, setTempFilterIndustryType] = useState([]);

  // Apply filters
  const applyFilters = () => {
    setFilterStatus(tempFilterStatus);
    setFilterSource(tempFilterSource);
    setFilterIndustryType(tempFilterIndustryType);
  };

  // Reset filters
  const resetFilters = () => {
    setTempFilterStatus([]);
    setTempFilterSource([]);
    setTempFilterIndustryType([]);
    setFilterStatus([]);
    setFilterSource([]);
    setFilterIndustryType([]);
  };

  // Export to PDF
  const exportToPDF = () => {
    const doc = new jsPDF();
    doc.text("Leads Report", 14, 22);
    const tableData = filteredData.map((row, i) => [
      i + 1,
      row.person_name || "-",
      row.shop_name || "-",
      row.status || "-",
      row.source || "-",
      row.created_at ? row.created_at.split("T")[0] : "-",
    ]);
    autoTable(doc, {
      head: [["S.No", "Owner Name", "Shop Name", "Status", "Source", "Created At"]],
      body: tableData,
    });
    doc.save("leads_report.pdf");
    setTimeout(() => {
      SuccessToast("Lead deleted successfully!");
    }, 300);

  };

  // Export to Excel
  const exportToExcel = () => {
    const excelData = filteredData.map((row, i) => ({
      "S.No": i + 1,
      "Owner Name": row.person_name || "-",
      "Shop Name": row.shop_name || "-",
      "Phone": row.phone || "-",
      "Email": row.email || "-",
      "Address": row.address || "-",
      "City": row.city || "-",
      "State": row.state || "-",
      "Status": row.status || "-",
      "Source": row.source || "-",
      "Industry Type": row.industry_type || "-",
      "Created At": row.created_at ? row.created_at.split("T")[0] : "-",
    }));
    const ws = XLSX.utils.json_to_sheet(excelData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Leads");
    XLSX.writeFile(wb, "leads_report.xlsx");
    XLSX.writeFile(wb, "leads_report.xlsx");
    showSuccessToast("Excel Exported!");
  };

  // Fetch data from API
  const fetchLeads = async () => {
    try {
      setLoading(true);
      const res = await axios.get("http://localhost:7000/api/leads/get", { withCredentials: true }); // your backend route
      const activeLeads = (res.data || []).filter(lead => lead.is_delete !== 1);
      setData(activeLeads);
    } catch (err) {
      setData([]);
      console.error("API fetch error:", err);
      showErrorToast("Failed to load leads!");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeads();
  }, []);

  const [employeeList, setEmployeeList] = useState([]);
  const navigate = useNavigate();
  const [customerList, setCustomerList] = useState([]);

  useEffect(() => {
    axios.get("http://localhost:7000/api/employees/details/allemployees", { withCredentials: true }).then((res) => {
      setEmployeeList(res.data);
    });
    axios.get("http://localhost:7000/api/customers/get", { withCredentials: true })
      .then((res) => {
        setCustomerList(res.data);
      })
      .catch(err => console.error("Customer fetch error:", err));
  }, []);

  // Search filter
  useEffect(() => {
    setFilteredData(
      data.filter((item) => {
        // Search Filter
        const matchesSearch = [
          "shop_name",
          "person_name",
          "phone",
          "email",
          "address",
          "state",
          "postal_code",
          "country",
          "status",
          "source",
          "industry_type",
          "next_followup_date",
          "followup_status",
          "notes",
          "created_by",
        ].some((key) =>
          (item[key] || "")
            .toString()
            .toLowerCase()
            .includes(searchTerm.toLowerCase())
        );

        // Additional Filters
        const matchesStatus = filterStatus.length > 0 ? filterStatus.includes(item.status) : true;
        const matchesSource = filterSource.length > 0 ? filterSource.includes(item.source) : true;
        const matchesIndustry = filterIndustryType.length > 0 ? filterIndustryType.includes(item.industry_type) : true;

        return matchesSearch && matchesStatus && matchesSource && matchesIndustry;
      })
    );
  }, [searchTerm, data, filterStatus, filterSource, filterIndustryType]);

  // ---------- Actions --------------
  const openAdd = () => setAddForm(initialLeadState);
  // --- Shop selection logic for Add Lead modal ---
  const handleShopSelect = (shopObj) => {
    setSelectedShop(shopObj);
    setAddForm(prev => ({
      ...prev,
      shop_name: shopObj ? shopObj.shop_name : "",
      person_name: shopObj ? shopObj.owner_name : "", // owner_name->person_name
      address: shopObj ? shopObj.shop_address : "",
      city: shopObj ? shopObj.shop_city : "",
      state: shopObj ? shopObj.shop_state : "",
      postal_code: shopObj ? shopObj.shop_postal_code : "",
      phone: shopObj ? shopObj.phone : "",
      email: shopObj ? shopObj.email : "",
      country: shopObj ? shopObj.country : "",
      industry_type: shopObj ? shopObj.industry_type : "",
      notes: shopObj ? shopObj.notes : "",
      gstin: shopObj ? shopObj.gstin : "",
      customer_id: shopObj ? shopObj.customer_id : "", // autofill
      // status field will NOT autofill from shop now!
      // created_by: loggedInUser // (REMOVED: Fill in backend)
    }));
  };
  // Lead form field change (other than shop dropdown)
  const handleAddChange = (e) => {
    const { name, value } = e.target;
    setAddForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...addForm,
        created_at: new Date().toISOString().slice(0, 19).replace('T', ' '),
      };
      if (!payload.customer_id) payload.customer_id = null;

      await axios.post("http://localhost:7000/api/leads/create", payload, { withCredentials: true });
      document.getElementById("add_modal_close").click();
      await fetchLeads();
      showSuccessToast("Lead added successfully!");
    } catch (err) {
      console.error("Lead create error:", err);
      showErrorToast("Failed to add lead!");
    }
  };

  const handleDelete = async () => {
    if (!selectedUser?.id) return;

    try {
      // 1️⃣ delete API
      await axios.delete(`http://localhost:7000/api/leads/delete/${selectedUser.id}`, { withCredentials: true });

      // 2️⃣ refresh list (same as fetchEmployees)
      await fetchLeads();

      // 3️⃣ clear selection
      setSelectedUser(null);

      // 4️⃣ SUCCESS toast (EXACT same pattern)
      showSuccessToast("Lead deleted successfully!");

    } catch (error) {
      console.error(
        "Error deleting lead:",
        error.response?.data || error.message
      );

      // ❌ error toast
      showErrorToast("Failed to delete lead!");
    }
  };

  // legacy alias used in file
  const SuccessToast = showSuccessToast;





  // Table columns (primary only)
  const columns = [
    { name: "S.No", selector: (row, i) => i + 1, width: "70px" },
    { name: "Owner Name", selector: (row) => row.person_name },
    { name: "Shop Name", selector: (row) => row.shop_name },
    {
      name: "Status",
      selector: (row) => row.status,
      cell: (row) => {
        let badgeClass = "badge badge-soft-secondary";
        if (row.status === "New") badgeClass = "badge badge-soft-primary";
        else if (row.status === "Contacted") badgeClass = "badge badge-soft-warning";
        else if (row.status === "Converted") badgeClass = "badge badge-soft-success";
        else if (row.status === "Lost") badgeClass = "badge badge-soft-danger";

        return (
          <span
            className={`${badgeClass} d-inline-flex align-items-center text-capitalize`}
            style={{ fontSize: "13px", padding: "6px 10px" }}
          >
            {row.status}
          </span>
        );
      },
      sortable: true,
    },
    { name: "Source", selector: (row) => row.source, },
    {
      name: "Created By", selector: (row) => row.created_by_name || row.created_by || "-",
    },
    {
      name: "Created At",
      selector: (row) => (row.created_at ? row.created_at.split("T")[0] : ""),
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
                showErrorToast('You do not have permission to edit leads');
                return;
              }
              navigate("/editLeadsForm", { state: { leadData: row } });
            }}
            title={canUpdate ? "Edit" : "No permission to edit"}
            disabled={!canUpdate}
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
            onClick={() => navigate("/viewLeadDetails", { state: { leadData: row } })}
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
                showErrorToast('You do not have permission to delete leads');
                return;
              }
              setSelectedUser(row);
            }}
            title={canDelete ? "Delete" : "No permission to delete"}
            disabled={!canDelete}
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

  // ---------- Custom Styles ----------
  const customStyles = {
    table: { style: { border: "1px solid #e5e7eb", borderRadius: "4px", backgroundColor: "#fff" } },
    headCells: { style: { backgroundColor: "#f9fafb", color: "#111827", fontWeight: "600", fontSize: "14px", borderBottom: "1px solid #e5e7eb", paddingTop: "4px", paddingBottom: "4px", lineHeight: "1.2" } },
    rows: { style: { borderBottom: "1px solid #f1f1f1", fontSize: "14px" } },
    cells: { style: { paddingTop: "12px", paddingBottom: "12px" } },
    pagination: { style: { borderTop: "1px solid #e5e7eb", backgroundColor: "#fff", padding: "10px" } },
  };

  const indianStates = [
    { value: "Andhra Pradesh", label: "Andhra Pradesh" },
    { value: "Arunachal Pradesh", label: "Arunachal Pradesh" },
    { value: "Assam", label: "Assam" },
    { value: "Bihar", label: "Bihar" },
    { value: "Chhattisgarh", label: "Chhattisgarh" },
    { value: "Goa", label: "Goa" },
    { value: "Gujarat", label: "Gujarat" },
    { value: "Haryana", label: "Haryana" },
    { value: "Himachal Pradesh", label: "Himachal Pradesh" },
    { value: "Jharkhand", label: "Jharkhand" },
    { value: "Karnataka", label: "Karnataka" },
    { value: "Kerala", label: "Kerala" },
    { value: "Madhya Pradesh", label: "Madhya Pradesh" },
    { value: "Maharashtra", label: "Maharashtra" },
    { value: "Manipur", label: "Manipur" },
    { value: "Meghalaya", label: "Meghalaya" },
    { value: "Mizoram", label: "Mizoram" },
    { value: "Nagaland", label: "Nagaland" },
    { value: "Odisha", label: "Odisha" },
    { value: "Punjab", label: "Punjab" },
    { value: "Rajasthan", label: "Rajasthan" },
    { value: "Sikkim", label: "Sikkim" },
    { value: "Tamil Nadu", label: "Tamil Nadu" },
    { value: "Telangana", label: "Telangana" },
    { value: "Tripura", label: "Tripura" },
    { value: "Uttar Pradesh", label: "Uttar Pradesh" },
    { value: "Uttarakhand", label: "Uttarakhand" },
    { value: "West Bengal", label: "West Bengal" },
    { value: "Delhi", label: "Delhi" },
    { value: "Puducherry", label: "Puducherry" },
  ];

  return (
    <>
      <Toaster position="top-right" reverseOrder={false} />
      <div className="page-wrapper">
        <div className="content content-two">
          <div className="card">
            <div className="card-header d-flex align-items-center justify-content-between">
              <h5 className="mb-0"><i className="isax isax-user-square isax-bold me-2"></i>View Leads</h5>
            </div>
            <div className="card-body">
              {/* Page Header */}
              <div className="d-flex align-items-center justify-content-between flex-wrap gap-3 mb-3">
                <div className="d-flex align-items-center flex-wrap gap-2">
                  <div className="position-relative">
                    <input
                      type="text"
                      id="customSearchInput"
                      className="form-control ps-5"
                      placeholder="Search leads..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                    <i className="isax isax-search-normal position-absolute top-50 start-0 translate-middle-y ms-3 text-muted"></i>
                  </div>
                  <a
                    className="btn btn-outline-white fw-normal d-inline-flex align-items-center"
                    href="#"
                    data-bs-toggle="offcanvas"
                    data-bs-target="#filterOffcanvas"
                  >
                    <i className="isax isax-filter me-1"></i>
                    Filter
                  </a>
                </div>
                <div className="d-flex my-xl-auto right-content align-items-center flex-wrap gap-2">
                  <div>
                    <div className="d-flex gap-2">
                      <button onClick={exportToPDF} className="btn btn-outline-danger d-flex align-items-center">
                        <i className="isax isax-document me-2"></i> Export PDF
                      </button>
                      <button onClick={exportToExcel} className="btn btn-outline-success d-flex align-items-center">
                        <i className="isax isax-document-text me-2"></i> Export Excel
                      </button>
                    </div>
                  </div>
                  <div>
                    <button
                      type="button"
                      className="btn btn-primary d-flex align-items-center"
                      onClick={() => {
                        if (!canCreate) {
                          showErrorToast('You do not have permission to create leads');
                          return;
                        }
                        navigate("/viewLeadsForm");
                      }}
                      disabled={!canCreate}
                    >
                      <i className="isax isax-add-circle5 me-1" />
                      New Leads
                    </button>
                  </div>
                </div>
              </div>
              {/* End Page Header */}

              <div className="table-responsive">
                <DataTable
                  columns={columns}
                  data={filteredData}
                  progressPending={loading}
                  progressComponent={
                    <div className="text-center py-4">
                      <div className="spinner-border text-primary" role="status">
                        <span className="visually-hidden">Loading...</span>
                      </div>
                      <p className="mt-2 text-muted">Fetching Leads Data...</p>
                    </div>
                  }
                  responsive
                  striped
                  pagination
                  persistTableHead
                  noDataComponent={<div className="text-center py-4"><p className="text-muted">No results found</p></div>}
                  customStyles={customStyles}
                />
              </div>
            </div>
          </div>
        </div>
        {/* End Content */}

      </div>





      {/* Add Lead Modal */}
      <div id="add_modal" className="modal fade">
        <div className="modal-dialog modal-dialog-centered modal-xl">
          <div className="modal-content">
            <div className="modal-header">
              <h4 className="modal-title">Add New Lead</h4>
              <button
                type="button"
                className="btn-close"
                data-bs-dismiss="modal"
                id="add_modal_close"
              ></button>
            </div>

            <form onSubmit={handleAddSubmit}>
              <div className="modal-body pb-0">
                <div className="row g-3">
                  {/* Shop Name */}
                  <div className="col-md-4">
                    <label className="form-label">Shop Name</label>
                    <input
                      type="text"
                      className="form-control"
                      name="shop_name"
                      value={addForm.shop_name || ""}
                      onChange={handleAddChange}
                      placeholder="Enter Shop Name"
                    />
                  </div>


                  {/* All other fields except shop_name, mapped for auto or user fill */}
                  {[ // COMMENT: Ye fields ya to shop se fill kar lo ya manual bhi user bhar sakta hai
                    ["person_name", "Owner Name", "text"],
                    ["phone", "Phone", "text"],
                    ["email", "Email", "email"],
                    ["state", "State", "text"],
                    ["city", "City", "text"],
                    ["address", "Address", "text"],
                    ["postal_code", "Postal Code", "text"],
                    ["country", "Country", "text"],
                    ["industry_type", "Industry Type", "text"],
                    ["notes", "Notes", "textarea"],
                  ].map(([name, label, type]) => (
                    <div className="col-md-4" key={name}>
                      <label className="form-label">{label}</label>
                      {type === "textarea" ? (
                        <textarea
                          className="form-control"
                          name={name}
                          value={addForm[name] || ""}
                          onChange={handleAddChange}
                        />
                      ) : (
                        <input
                          className="form-control"
                          name={name}
                          type={type}
                          value={addForm[name] || ""}
                          onChange={handleAddChange}
                        />
                      )}
                    </div>
                  ))}

                  {/* Created By removed from frontend, will be handled in backend */}

                  {/* Status (manual select dropdown) */}
                  <div className="col-md-4">
                    <label className="form-label">Status</label>
                    <Select
                      options={[
                        { value: "New", label: "New" },
                        { value: "Contacted", label: "Contacted" },
                        { value: "Converted", label: "Converted" },
                        { value: "Lost", label: "Lost" },
                      ]}
                      name="status"
                      value={{ value: addForm.status, label: addForm.status }}
                      onChange={selectedOption =>
                        setAddForm((prev) => ({
                          ...prev,
                          status: selectedOption ? selectedOption.value : "",
                        }))
                      }
                      placeholder="Select Status"
                    />
                  </div>

                  {/* Source */}
                  <div className="col-md-4">
                    <label className="form-label">Source</label>
                    <Select
                      options={[
                        { value: "Referral", label: "Referral" },
                        { value: "Cold Call", label: "Cold Call" },
                        { value: "Website", label: "Website" },
                        { value: "Other", label: "Other" },
                      ]}
                      name="source"
                      value={{
                        value: addForm.source,
                        label: addForm.source,
                      }}
                      onChange={(selectedOption) =>
                        setAddForm((prev) => ({
                          ...prev,
                          source: selectedOption ? selectedOption.value : "",
                        }))
                      }
                      placeholder="Select Source"
                    />
                  </div>

                  {/* Follow-up Status */}
                  <div className="col-md-4">
                    <label className="form-label">Follow-up Status</label>
                    <Select
                      options={[
                        { value: "Pending", label: "Pending" },
                        { value: "Done", label: "Done" },
                      ]}
                      name="followup_status"
                      value={{
                        value: addForm.followup_status,
                        label: addForm.followup_status,
                      }}
                      onChange={(selectedOption) =>
                        setAddForm((prev) => ({
                          ...prev,
                          followup_status: selectedOption
                            ? selectedOption.value
                            : "",
                        }))
                      }
                      placeholder="Select Follow-up Status"
                    />
                  </div>

                  {/* Next Followup Date */}
                  <div className="col-md-4">
                    <label className="form-label">Next Followup Date</label>
                    <input
                      className="form-control"
                      name="next_followup_date"
                      type="date"
                      value={addForm.next_followup_date || ""}
                      onChange={handleAddChange}
                    />
                  </div>

                  <div className="col-md-4">
                    <label className="form-label">Date</label>
                    <input
                      type="text"
                      className="form-control"
                      value={new Date().toISOString().split("T")[0]}
                      readOnly
                    />
                  </div>

                </div>
              </div>

              <div className="modal-footer border-none d-flex align-items-center justify-content-between gap-1" style={{
                border: "none",
              }}>
                <button
                  type="button"
                  className="btn btn-outline-white"
                  data-bs-dismiss="modal"
                  onClick={() =>
                    document.getElementById("add_modal_close").click()
                  }
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" data-bs-dismiss="modal">
                  Add Lead
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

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
              <h6 className="mb-1">Delete Lead</h6>
              <p className="mb-3">
                Are you sure, you want to delete{" "}
                <strong></strong>?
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
      {/* Filter Offcanvas */}
      <div
        className="offcanvas offcanvas-offset offcanvas-end"
        tabIndex="-1"
        id="filterOffcanvas"
        aria-labelledby="filterOffcanvasLabel"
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

        {/* Body */}
        <div className="offcanvas-body pt-3">
          {/* Status Filter */}
          <div className="mb-3">
            <label className="form-label">Status</label>
            <Select
              isMulti
              options={[
                { value: "New", label: "New" },
                { value: "Contacted", label: "Contacted" },
                { value: "Converted", label: "Converted" },
                { value: "Lost", label: "Lost" },
              ]}
              value={[
                { value: "New", label: "New" },
                { value: "Contacted", label: "Contacted" },
                { value: "Converted", label: "Converted" },
                { value: "Lost", label: "Lost" },
              ].filter((opt) => tempFilterStatus.includes(opt.value))}
              onChange={(selected) => {
                setTempFilterStatus(selected ? selected.map((s) => s.value) : []);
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

          {/* Source Filter */}
          <div className="mb-3">
            <label className="form-label">Source</label>
            <Select
              isMulti
              options={[
                { value: "Referral", label: "Referral" },
                { value: "Cold Call", label: "Cold Call" },
                { value: "Website", label: "Website" },
                { value: "Other", label: "Other" },
              ]}
              value={[
                { value: "Referral", label: "Referral" },
                { value: "Cold Call", label: "Cold Call" },
                { value: "Website", label: "Website" },
                { value: "Other", label: "Other" },
              ].filter((opt) => tempFilterSource.includes(opt.value))}
              onChange={(selected) => {
                setTempFilterSource(selected ? selected.map((s) => s.value) : []);
              }}
              placeholder="Select Source..."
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

          {/* Industry Type Filter */}
          <div className="mb-3">
            <label className="form-label">Industry Type</label>
            <Select
              isMulti
              options={[...new Set(data.map((item) => item.industry_type).filter(Boolean))].map(
                (type) => ({ value: type, label: type })
              )}
              value={[...new Set(data.map((item) => item.industry_type).filter(Boolean))]
                .map((type) => ({ value: type, label: type }))
                .filter((opt) => tempFilterIndustryType.includes(opt.value))}
              onChange={(selected) => {
                setTempFilterIndustryType(selected ? selected.map((s) => s.value) : []);
              }}
              placeholder="Select Industry..."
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

          <div className="offcanvas-footer">
            <div className="row g-2">
              <div className="col-6">
                <button
                  type="button"
                  className="btn btn-outline-white w-100"
                  onClick={resetFilters}
                >
                  Reset
                </button>
              </div>
              <div className="col-6">
                <button
                  type="button"
                  className="btn btn-primary w-100"
                  id="filter-submit"
                  onClick={() => {
                    applyFilters();
                    const offcanvas = document.getElementById("filterOffcanvas");
                    const bsOffcanvas =
                      window.bootstrap.Offcanvas.getInstance(offcanvas);
                    if (bsOffcanvas) bsOffcanvas.hide();
                  }}
                >
                  Submit
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

    </>
  );
};

export default ViewLeads;
