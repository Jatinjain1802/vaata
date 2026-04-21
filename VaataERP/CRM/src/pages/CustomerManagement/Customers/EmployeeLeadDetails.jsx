import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import axios from "axios";
import DataTable from "react-data-table-component";

const EmployeeLeadDetails = () => {
  const [loading, setLoading] = useState(true);
  const location = useLocation();
  const navigate = useNavigate();
  const [employee, setEmployee] = useState(null);
  const [leads, setLeads] = useState([]);
  const [filteredLeads, setFilteredLeads] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");

  // Filter states
  const [filterStatus, setFilterStatus] = useState("");
  const [filterSource, setFilterSource] = useState("");
  const [filterIndustryType, setFilterIndustryType] = useState("");

  // Temporary filter states for offcanvas
  const [tempFilterStatus, setTempFilterStatus] = useState("");
  const [tempFilterSource, setTempFilterSource] = useState("");
  const [tempFilterIndustryType, setTempFilterIndustryType] = useState("");

  // Apply filters
  const applyFilters = () => {
    setFilterStatus(tempFilterStatus);
    setFilterSource(tempFilterSource);
    setFilterIndustryType(tempFilterIndustryType);
  };

  // Reset filters
  const resetFilters = () => {
    setTempFilterStatus("");
    setTempFilterSource("");
    setTempFilterIndustryType("");
    setFilterStatus("");
    setFilterSource("");
    setFilterIndustryType("");
  };

  useEffect(() => {
    const employeeId = location.state?.employeeId;
    const employeeName = location.state?.employeeName;

    if (employeeId) {
      fetchEmployeeDetails(employeeId);
      fetchEmployeeLeads(employeeId);
    } else {
      setLoading(false);
    }
  }, [location]);

  const fetchEmployeeDetails = async (employeeId) => {
    try {
      const res = await axios.get(`http://localhost:7000/api/employees/details/employeealldetails/${employeeId}`, { withCredentials: true });
      // Handle different response structures
      const empData = res.data?.details || res.data || {};
      setEmployee({
        ...empData,
        employee_id: empData.employee_id || employeeId,
        name: empData.name || location.state?.employeeName || "Unknown Employee"
      });
    } catch (err) {
      console.error("Error fetching employee details:", err);
      // Try alternative endpoint
      try {
        const altRes = await axios.get(`http://localhost:7000/api/employees/get/${employeeId}`, { withCredentials: true });
        const empData = altRes.data?.data || altRes.data || {};
        setEmployee({
          ...empData,
          employee_id: empData.id || employeeId,
          name: empData.name || location.state?.employeeName || "Unknown Employee"
        });
      } catch (altErr) {
        // If both fail, create a basic employee object
        setEmployee({
          employee_id: employeeId,
          name: location.state?.employeeName || "Unknown Employee"
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchEmployeeLeads = async (employeeId) => {
    try {
      const res = await axios.get(`http://localhost:7000/api/leads/get/employee/${employeeId}`, { withCredentials: true });
      setLeads(res.data || []);
      setFilteredLeads(res.data || []);
    } catch (err) {
      console.error("Error fetching employee leads:", err);
      setLeads([]);
      setFilteredLeads([]);
    }
  };

  // Filter leads by search and filters
  useEffect(() => {
    setFilteredLeads(
      leads.filter((item) => {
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
        ].some((key) =>
          (item[key] || "")
            .toString()
            .toLowerCase()
            .includes(searchTerm.toLowerCase())
        );

        // Additional Filters
        const matchesStatus = filterStatus ? item.status === filterStatus : true;
        const matchesSource = filterSource ? item.source === filterSource : true;
        const matchesIndustry = filterIndustryType ? item.industry_type === filterIndustryType : true;

        return matchesSearch && matchesStatus && matchesSource && matchesIndustry;
      })
    );
  }, [searchTerm, leads, filterStatus, filterSource, filterIndustryType]);

  // Table columns
  const columns = [
    { name: "S.No", selector: (row, i) => i + 1, width: "70px" },
    { name: "Owner Name", selector: (row) => row.person_name },
    { name: "Shop Name", selector: (row) => row.shop_name },
    { name: "Status", selector: (row) => row.status },
    { name: "Source", selector: (row) => row.source },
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
            className="dropdown-item d-flex align-items-center me-2"
            onClick={() => navigate("/viewLeadDetails", { state: { leadData: row } })}
            title="View"
          >
            <i className="isax isax-eye" />
          </button>
        </div>
      ),
      ignoreRowClick: true,
      allowOverflow: true,
      button: true,
    },
  ];

  // Custom Styles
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
    rows: {
      style: {
        borderBottom: "1px solid #f1f1f1",
        fontSize: "14px",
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

  if (loading) {
    return (
      <div className="page-wrapper">
        <div className="content content-two">
          <div className="d-flex justify-content-center align-items-center" style={{ minHeight: "400px" }}>
            <div className="spinner-border text-primary" role="status">
              <span className="visually-hidden">Loading...</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!employee) {
    return (
      <div className="page-wrapper">
        <div className="content content-two">
          <div className="card">
            <div className="card-body text-center py-5">
              <i className="isax isax-danger text-muted" style={{ fontSize: "48px" }}></i>
              <p className="text-muted mt-3">Employee not found</p>
              <button className="btn btn-primary" onClick={() => navigate("/viewLeads")}>
                Back to Leads
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-wrapper">
      <div className="content content-two">
        {/* Page Header */}
        <div className="d-flex d-block align-items-center justify-content-between flex-wrap gap-3 mb-3">
          <div>
            <h6>
              <button
                onClick={() => navigate("/viewLeads")}
                className="btn btn-link text-decoration-none p-0"
                style={{ border: "none", background: "none" }}
              >
                <i className="isax isax-arrow-left fs-16 me-2" />
                Employee Lead Details
              </button>
            </h6>
          </div>
        </div>

        <div className="row">
          <div className="col-xl-12">
            {/* Employee Details Card */}
            <div className="card bg-light customer-details-info position-relative overflow-hidden mb-3">
              <div className="card-body position-relative z-1">
                {/* Profile Header */}
                <div className="d-flex align-items-center justify-content-between mb-3 flex-wrap gap-3">
                  <div className="d-flex align-items-center justify-content-between flex-wrap gap-3">
                    <div className="avatar avatar-xxl rounded-circle flex-shrink-0 bg-primary d-flex align-items-center justify-content-center">
                      {employee.profile_pic && employee.profile_pic !== ".P" ? (
                        <img
                          src={`${window.location.origin}/uploads/profile/${employee.profile_pic}`}
                          alt={employee.name}
                          className="rounded-circle"
                          style={{ width: "100%", height: "100%", objectFit: "cover" }}
                          onError={(e) => {
                            e.currentTarget.style.display = "none";
                            if (e.currentTarget.nextSibling) {
                              e.currentTarget.nextSibling.style.display = "flex";
                            }
                          }}
                        />
                      ) : null}
                      <i
                        className="isax isax-user text-white"
                        style={{
                          fontSize: "40px",
                          display: (employee.profile_pic && employee.profile_pic !== ".P") ? "none" : "flex"
                        }}
                      ></i>
                    </div>
                    <div>
                      <p className="text-dark fs-14 fw-medium mb-1">
                        <span className="fw-semibold">Employee ID:</span> &nbsp;
                        {employee.employee_id || employee.id || "-"}
                      </p>
                      <h6 className="mb-1 text-capitalize">
                        {employee.name || "-"}
                        <img
                          src="assets/img/icons/confirme.svg"
                          alt="confirme"
                          className="ms-1"
                        />
                      </h6>
                      <p className="text-muted mb-0 small">
                        {employee.role || "Employee"}
                      </p>
                    </div>
                  </div>
                  <div className="d-flex gap-2">
                    <span className="badge bg-primary px-3 py-2 rounded-pill">
                      {leads.length} Leads Generated
                    </span>
                  </div>
                </div>

                {/* Employee Contact Details */}
                <div className="card shadow-sm mb-3 bg-white">
                  <div className="card-header bg-cust-vaata text-white fw-semibold">
                    Employee Details
                  </div>
                  <div className="card-body border-0 shadow-none">
                    <div className="row">
                      <div className="col-md-3">
                        <div className="mb-1 fs-14 d-flex align-items-center">
                          <i className="isax isax-sms text-danger fs-14 me-2" />
                          <small className="text-muted d-block">Email</small>
                        </div>
                        <p className="fw-semibold text-black">
                          {employee.email ? (
                            <a href={`mailto:${employee.email}`} className="text-decoration-none">
                              {employee.email}
                            </a>
                          ) : (
                            "-"
                          )}
                        </p>
                      </div>
                      <div className="col-md-3">
                        <div className="mb-1 fs-14 d-flex align-items-center">
                          <i className="isax isax-call text-success fs-14 me-2" />
                          <small className="text-muted d-block">Mobile</small>
                        </div>
                        <p className="fw-semibold text-black">
                          {employee.mobile ? (
                            <a href={`tel:${employee.mobile}`} className="text-decoration-none">
                              {employee.mobile}
                            </a>
                          ) : (
                            "-"
                          )}
                        </p>
                      </div>
                      <div className="col-md-3">
                        <div className="mb-1 fs-14 d-flex align-items-center">
                          <i className="isax isax-briefcase text-info fs-14 me-2" />
                          <small className="text-muted d-block">Role</small>
                        </div>
                        <p className="fw-semibold text-black">{employee.role || "-"}</p>
                      </div>
                      <div className="col-md-3">
                        <div className="mb-1 fs-14 d-flex align-items-center">
                          <i className="isax isax-calendar text-primary fs-14 me-2" />
                          <small className="text-muted d-block">Date of Birth</small>
                        </div>
                        <p className="fw-semibold text-black">
                          {employee.date_of_birth
                            ? new Date(employee.date_of_birth).toLocaleDateString("en-GB")
                            : "-"}
                        </p>
                      </div>
                      <div className="col-md-3">
                        <div className="mb-1 fs-14 d-flex align-items-center">
                          <i className="isax isax-location text-warning fs-14 me-2" />
                          <small className="text-muted d-block">City</small>
                        </div>
                        <p className="fw-semibold text-black">{employee.city || "-"}</p>
                      </div>
                      <div className="col-md-3">
                        <div className="mb-1 fs-14 d-flex align-items-center">
                          <i className="isax isax-map text-success fs-14 me-2" />
                          <small className="text-muted d-block">State</small>
                        </div>
                        <p className="fw-semibold text-black">{employee.state || "-"}</p>
                      </div>
                      <div className="col-md-3">
                        <div className="mb-1 fs-14 d-flex align-items-center">
                          <i className="isax isax-archive-tick text-primary fs-14 me-2" />
                          <small className="text-muted d-block">Pin Code</small>
                        </div>
                        <p className="fw-semibold text-black">{employee.pin_code || "-"}</p>
                      </div>
                      <div className="col-md-3">
                        <div className="mb-1 fs-14 d-flex align-items-center">
                          <i className="isax isax-location text-warning fs-14 me-2" />
                          <small className="text-muted d-block">Address</small>
                        </div>
                        <p className="fw-semibold text-black">{employee.address || "-"}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Leads Table Card */}
            <div className="card">
              <div className="card-header d-flex align-items-center justify-content-between">
                <h5 className="mb-0">
                  <i className="isax isax-user-square me-2"></i>Leads Generated by {employee.name || "Employee"}
                </h5>
              </div>
              <div className="card-body">
                {/* Filters */}
                <div className="d-flex align-items-center justify-content-between flex-wrap gap-3 mb-3">
                  <div className="d-flex align-items-center gap-2 flex-wrap">
                    <div className="position-relative" style={{ minWidth: "300px" }}>
                      <input
                        type="text"
                        className="form-control ps-5"
                        placeholder="Search leads..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                      />
                      <i className="isax isax-search-normal position-absolute top-50 start-0 translate-middle-y ms-3 text-muted"></i>
                    </div>
                    <button
                      className="btn btn-outline-white fw-normal d-flex align-items-center"
                      data-bs-toggle="offcanvas"
                      data-bs-target="#filterOffcanvas"
                    >
                      <i className="isax isax-filter me-2"></i>
                      Filter
                    </button>
                    {(filterStatus || filterSource || filterIndustryType) && (
                      <button
                        className="btn btn-outline-secondary btn-sm"
                        onClick={resetFilters}
                      >
                        Clear Filters
                      </button>
                    )}
                  </div>
                  <div className="text-muted">
                    Total: {filteredLeads.length} lead(s)
                  </div>
                </div>

                {/* Table */}
                <div className="table-responsive">
                  <DataTable
                    columns={columns}
                    data={filteredLeads}
                    pagination
                    highlightOnHover
                    striped
                    responsive
                    noDataComponent="No leads found"
                    customStyles={customStyles}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Filter Offcanvas */}
        <div
          className="offcanvas offcanvas-end"
          tabIndex="-1"
          id="filterOffcanvas"
          aria-labelledby="filterOffcanvasLabel"
        >
          <div className="offcanvas-header">
            <h5 className="offcanvas-title" id="filterOffcanvasLabel">
              Filter Leads
            </h5>
            <button
              type="button"
              className="btn-close"
              data-bs-dismiss="offcanvas"
              aria-label="Close"
            ></button>
          </div>
          <div className="offcanvas-body">
            {/* Status Filter */}
            <div className="mb-3">
              <label className="form-label fw-semibold">Status</label>
              <select
                className="form-select"
                value={tempFilterStatus}
                onChange={(e) => setTempFilterStatus(e.target.value)}
              >
                <option value="">All Status</option>
                <option value="New">New</option>
                <option value="Contacted">Contacted</option>
                <option value="Converted">Converted</option>
                <option value="Lost">Lost</option>
              </select>
            </div>

            {/* Source Filter */}
            <div className="mb-3">
              <label className="form-label fw-semibold">Source</label>
              <select
                className="form-select"
                value={tempFilterSource}
                onChange={(e) => setTempFilterSource(e.target.value)}
              >
                <option value="">All Sources</option>
                <option value="Referral">Referral</option>
                <option value="Cold Call">Cold Call</option>
                <option value="Website">Website</option>
                <option value="Other">Other</option>
              </select>
            </div>

            {/* Industry Type Filter */}
            <div className="mb-3">
              <label className="form-label fw-semibold">Industry Type</label>
              <select
                className="form-select"
                value={tempFilterIndustryType}
                onChange={(e) => setTempFilterIndustryType(e.target.value)}
              >
                <option value="">All Industries</option>
                {[...new Set(leads.map((item) => item.industry_type).filter(Boolean))].map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <div className="d-flex gap-2 mt-4">
              <button
                className="btn btn-primary flex-fill"
                onClick={() => {
                  applyFilters();
                  const offcanvas = document.getElementById("filterOffcanvas");
                  const bsOffcanvas = window.bootstrap?.Offcanvas?.getInstance(offcanvas);
                  if (bsOffcanvas) bsOffcanvas.hide();
                }}
              >
                Apply Filter
              </button>
              <button
                className="btn btn-outline-secondary flex-fill"
                onClick={() => {
                  resetFilters();
                  const offcanvas = document.getElementById("filterOffcanvas");
                  const bsOffcanvas = window.bootstrap?.Offcanvas?.getInstance(offcanvas);
                  if (bsOffcanvas) bsOffcanvas.hide();
                }}
              >
                Reset
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmployeeLeadDetails;

