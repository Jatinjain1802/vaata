
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import DataTable from "react-data-table-component";
import { showSuccessToast, showErrorToast } from "../../utils/customToast";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import Select from "react-select";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";

import usePermission from "../../hooks/usePermission";

const Rolles = () => {
  const navigate = useNavigate();

  /* ---------------- BASIC STATES ---------------- */
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedRole, setSelectedRole] = useState(null);
  const [editRole, setEditRole] = useState(null);
  const [roleName, setRoleName] = useState("");

  // Permission Hook
  const { canCreate, canRead, canUpdate, canDelete } = usePermission('roles');

  const [modules, setModules] = useState([]);
  const [permissions, setPermissions] = useState([]);
  const [assignedPermissions, setAssignedPermissions] = useState([]);

  const [editForm, setEditForm] = useState({
    name: "",
    status: "Active",
    created_on: "",
  });

  // 🔹 Filter States (Active)
  const [roleFilter, setRoleFilter] = useState([]);
  const [statusFilter, setStatusFilter] = useState([]);

  // Date filter states
  const [filterDateRange, setFilterDateRange] = useState([null, null]);
  const [startDate, endDate] = filterDateRange;
  const [isFilterActive, setIsFilterActive] = useState(false);

  // 🔹 Temporary selections inside dropdown (before submit)
  const [tempRoleFilter, setTempRoleFilter] = useState([]);
  const [tempStatusFilter, setTempStatusFilter] = useState([]);
  const [tempDateRange, setTempDateRange] = useState([null, null]);
  const [tempStartDate, tempEndDate] = tempDateRange;

  const fetchRoles = async () => {
    try {
      setLoading(true);
      const response = await axios.get("http://localhost:7000/api/roles", {
        withCredentials: true,
      });
      setRoles(response.data);
      return response.data;
    } catch (error) {
      console.error("Error fetching roles:", error);
      alert("Failed to fetch roles");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRoles();
  }, []);

  /* ---------------- FILTER LOGIC ---------------- */
  const filteredRoles = roles
    .filter(role => Number(role.is_deleted) !== 1)
    .filter(role => {
      // Role Name Filter
      if (roleFilter.length === 0) return true;
      return roleFilter.includes(role.name);
    })
    .filter(role => {
      // Status Filter
      if (statusFilter.length === 0) return true;
      return statusFilter.includes(role.status);
    })

    // Apply Date Range filter
    .filter(role => {
      // Date Range Filter
      if (startDate || endDate) {
        const dateStr = role.created_on || role.created_at || role.createdAt;
        if (!dateStr) return false;

        const roleDate = new Date(dateStr);
        if (isNaN(roleDate.getTime())) return false;

        if (startDate) {
          const sDate = new Date(startDate);
          sDate.setHours(0, 0, 0, 0);
          if (roleDate < sDate) return false;
        }
        if (endDate) {
          const eDate = new Date(endDate);
          eDate.setHours(23, 59, 59, 999);
          if (roleDate > eDate) return false;
        }
      }
      return true;
    })
    // Apply Search filter
    .filter(role =>
      Object.values(role).some(
        val =>
          typeof val === "string" &&
          val.toLowerCase().includes(searchTerm.toLowerCase())
      )
    );


  const handleSearch = (e) => {
    setSearchTerm(e.target.value);
  };

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    setRoleFilter(tempRoleFilter);
    setStatusFilter(tempStatusFilter);
    setFilterDateRange(tempDateRange);
    setIsFilterActive(true);

    const offcanvasEl = document.getElementById("customcanvas");
    if (offcanvasEl) {
      const bsOffcanvas = window.bootstrap?.Offcanvas?.getInstance(offcanvasEl) || new window.bootstrap.Offcanvas(offcanvasEl);
      bsOffcanvas?.hide();
    }
  };

  const handleFilterReset = () => {
    setTempRoleFilter([]);
    setTempStatusFilter([]);
    setTempDateRange([null, null]);

    setRoleFilter([]);
    setStatusFilter([]);
    setFilterDateRange([null, null]);
    setIsFilterActive(false);
  };

  const handleDelete = async () => {
    if (!selectedRole) return;

    try {
      await axios.delete(`http://localhost:7000/api/roles/${selectedRole.id}`, {
        withCredentials: true,
      });

      setRoles(roles.filter((r) => r.id !== selectedRole.id));
      setSelectedRole(null);

      const modal = document.getElementById("delete_modal");
      if (modal) {
        const bsModal = window.bootstrap.Modal.getInstance(modal);
        bsModal?.hide();
      }

      showSuccessToast("Role deleted successfully!");
    } catch (error) {
      console.error("Error deleting role:", error);

      if (
        error.response &&
        error.response.data?.message &&
        error.response.data.message.includes("Cannot delete or update a parent row")
      ) {
        showErrorToast("This role is assigned to an employee");
      } else if (error.response && error.response.data?.message) {
        showErrorToast(error.response.data.message);
      } else {
        showErrorToast("Failed to delete role");
      }
    }
  };

  const openEdit = (role) => {
    setEditRole(role);
    setEditForm({
      name: role.name || "",
      status: role.status || "Active",
      created_on: role.created_on || "",
    });
  };

  const closeDropdown = (e) => {
    const dropdown = e.target.closest(".dropdown").querySelector("[data-bs-toggle='dropdown']");
    const instance = window.bootstrap.Dropdown.getInstance(dropdown);
    if (instance) instance.hide();
  };

  const handleEditChange = (e) => {
    const { name, value } = e.target;
    setEditForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editRole) return;

    if (!editForm.name?.trim()) {
      showErrorToast("Role name is required");
      return;
    }

    if (editForm.name.trim().length > 20) {
      showErrorToast("Role name should not be greater than 20 characters");
      return;
    }

    const normalizedRole = editForm.name.trim().toLowerCase().replace(/\s+/g, "");
    if (normalizedRole === "superadmin") {
      showErrorToast("You have not permission to do this");
      return;
    }

    try {
      const response = await axios.put(`http://localhost:7000/api/roles/${editRole.id}`, editForm, {
        withCredentials: true,
      });

      setRoles((prev) =>
        prev.map((r) => (r.id === editRole.id ? response.data : r))
      );

      setEditRole(null);

      setEditRole(null);

      const modal = document.getElementById("edit_modal");
      if (modal) {
        const bsModal = window.bootstrap.Modal.getInstance(modal);
        bsModal?.hide();
      }

      fetchRoles();

      showSuccessToast("Role updated successfully!");
    } catch (error) {
      console.error("Error updating role:", error);

      if (
        error.response &&
        error.response.data?.message &&
        error.response.data.message.includes("Cannot delete or update a parent row")
      ) {
        showErrorToast("This role is assigned to an employee and cannot be updated");
      } else if (error.response && error.response.data?.message) {
        showErrorToast(error.response.data.message);
      } else {
        showErrorToast("Failed to update role");
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!roleName.trim()) {
      showErrorToast("Role name is required");
      return;
    }

    if (roleName.trim().length > 20) {
      showErrorToast("Role name should not be greater than 20 characters");
      return;
    }

    const normalizedRole = roleName.trim().toLowerCase().replace(/\s+/g, "");

    if (normalizedRole === "superadmin") {
      showErrorToast("You have not permission to do this");
      return;
    }

    try {
      await axios.post(
        "http://localhost:7000/api/roles/create",
        { name: roleName },
        { withCredentials: true }
      );

      fetchRoles();
      setRoleName("");

      const modal = document.getElementById("add_modal");
      if (modal) {
        const bsModal = window.bootstrap.Modal.getInstance(modal);
        bsModal?.hide();
      }

      showSuccessToast("Role created successfully!");
    } catch (error) {
      console.error("Error creating role:", error);

      if (error.response && error.response.data?.message) {
        showErrorToast(error.response.data.message);
      } else {
        showErrorToast("Failed to create role");
      }
    }
  };

  const handlePermissionToggle = (permissionId) => {
    setAssignedPermissions((prev) =>
      prev.includes(permissionId)
        ? prev.filter((id) => id !== permissionId)
        : [...prev, permissionId]
    );
  };

  const savePermissions = async () => {
    try {
      if (!selectedRole) return;

      await axios.post(
        "http://localhost:7000/api/role/permissions/bulk-assign",
        {
          role_id: selectedRole.id,
          permission_ids: assignedPermissions,
        },
        { withCredentials: true }
      );

      showSuccessToast("Permissions updated successfully!");
      const modal = document.getElementById("permission_modal");
      const bsModal = window.bootstrap.Modal.getInstance(modal);
      bsModal?.hide();
    } catch (err) {
      console.error("Error saving permissions:", err);
      showErrorToast("Failed to save permissions");
    }
  };

  const updateStatus = async (role, newStatus) => {
    try {
      if (!role) return;
      if (role.status === newStatus) return;

      const payload = { ...role, status: newStatus };
      const response = await axios.put(`http://localhost:7000/api/roles/${role.id}`, payload, { withCredentials: true });

      setRoles((prev) => prev.map((r) => (r.id === role.id ? { ...r, status: newStatus } : r)));
      showSuccessToast(`Role marked ${newStatus}`);
      return response.data;
    } catch (err) {
      console.error("Error updating status:", err);
      showErrorToast("Failed to update status");
    }
  };

  const columns = [
    {
      name: "S.No",
      selector: (row, index) => index + 1,
      width: "70px",
      sortable: false,
    },
    {
      name: "Role",
      selector: (row) => row.name,
      sortable: true,
    },
    {
      name: "Permissions",
      cell: (row) => (
        <button
          className="btn btn-outline-white d-inline-flex align-items-center"
          onClick={() => navigate(`/roles/permissions/${row.id}`)}
        >
          <i className="isax isax-shield-tick me-1"></i> Permissions
        </button>
      ),
    },
    {
      name: "Status",
      selector: (row) => row.status,
      cell: (row) => (
        <span
          className={`badge text-capitalize ${row.status === "Active" ? "badge badge-soft-success d-inline-flex align-items-center" : "badge badge badge-soft-danger d-inline-flex align-items-center"}`}
          style={{ fontSize: "13px", padding: "6px 10px" }}
        >
          {row.status || "Inactive"}
        </span>
      ),
      sortable: true,
    },
    {
      name: "Change Status",
      selector: (row) => row.status,
      cell: (row) => (
        <select
          className="form-select form-select-sm"
          value={row.status || "Inactive"}
          onChange={(e) => updateStatus(row, e.target.value)}
          style={{ width: 120 }}
          disabled={!canUpdate}
        >
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
        </select>
      ),
      sortable: false,
    },
    {
      name: "Action",
      cell: (row) => (
        <div className="d-flex action-item">
          <button
            className="dropdown-item d-flex align-items-center me-2"
            data-bs-toggle={canUpdate ? "modal" : undefined}
            data-bs-target={canUpdate ? "#edit_modal" : undefined}
            onClick={() => {
              if (canUpdate) openEdit(row);
            }}
            disabled={!canUpdate}
          >
            <i className="isax isax-edit" />
          </button>
          <button
            className="dropdown-item d-flex align-items-center me-2"
            data-bs-toggle={canDelete ? "modal" : undefined}
            data-bs-target={canDelete ? "#delete_modal" : undefined}
            onClick={() => {
              if (canDelete) setSelectedRole(row);
            }}
            disabled={!canDelete}
          >
            <i className="isax isax-trash" />
          </button>
        </div>
      ),
    },
  ];

  const customStyles = {
    table: { style: { border: "1px solid #e5e7eb", borderRadius: "4px", backgroundColor: "#fff" } },
    headCells: { style: { backgroundColor: "#f9fafb", color: "#111827", fontWeight: "600", fontSize: "14px", borderBottom: "1px solid #e5e7eb", paddingTop: "4px", paddingBottom: "4px", lineHeight: "1.2" } },
    rows: { style: { borderBottom: "1px solid #f1f1f1", fontSize: "14px" } },
    cells: { style: { paddingTop: "12px", paddingBottom: "12px" } },
    pagination: { style: { borderTop: "1px solid #e5e7eb", backgroundColor: "#fff", padding: "10px" } },
  };

  const exportToPDF = () => {
    try {
      const doc = new jsPDF();
      doc.setFontSize(20);
      doc.text('Roles List', 14, 22);
      doc.setFontSize(10);
      doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 30);

      const tableColumns = ['S.No', 'Role', 'Status'];

      const tableData = filteredRoles.map((role, index) => [
        index + 1,
        role.name || '',
        role.status || 'Inactive'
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

      doc.save(`roles_${new Date().toISOString().split('T')[0]}.pdf`);
      showSuccessToast("PDF exported successfully!");

    } catch (error) {
      console.error('Error exporting PDF:', error);
      showErrorToast("Failed to export PDF!");
    }
  };

  const exportToExcel = () => {
    try {
      const worksheet = XLSX.utils.json_to_sheet(filteredRoles.map((role, index) => ({
        "S.No": index + 1,
        "Role": role.name,
        "Status": role.status || "Inactive",
      })));
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Roles");
      XLSX.writeFile(workbook, "roles.xlsx");

      setTimeout(() => {
        showSuccessToast("Excel exported successfully!");
      }, 300);

    } catch (error) {
      console.error('Error exporting Excel:', error);
      showErrorToast("Failed to export Excel!");
    }
  };

  return (
    <div className="page-wrapper">
      <div className="content content-two">
        <div className="card">
          <div className="card-header d-flex align-items-center justify-content-between">
            <h5 className="mb-0"><i className="isax isax-user-square isax-bold me-2"></i>All Roles</h5>
          </div>
          <div className="card-body">
            {/* Header */}
            <div className="mb-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
              {/* Left side: Search + Filter */}
              <div className="d-flex align-items-center flex-wrap gap-2">
                <div className="position-relative">
                  <input
                    type="text"
                    id="customSearchInput"
                    className="form-control ps-5"
                    placeholder="Search roles..."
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

              {/* Right side: Export + New Role */}
              <div className="d-flex align-items-center flex-wrap gap-2">
                <div className="d-flex gap-2">
                  <button onClick={exportToPDF} className="btn btn-outline-danger d-flex align-items-center">
                    <i className="isax isax-document me-2"></i> Export PDF
                  </button>
                  <button onClick={exportToExcel} className="btn btn-outline-success d-flex align-items-center">
                    <i className="isax isax-document-text me-2"></i> Export Excel
                  </button>
                </div>

                <button
                  className="btn btn-primary d-flex align-items-center"
                  data-bs-toggle={canCreate ? "modal" : undefined}
                  data-bs-target={canCreate ? "#add_modal" : undefined}
                  disabled={!canCreate}
                >
                  <i className="isax isax-add-circle5 me-1" />
                  Add New Role
                </button>
              </div >
            </div >

            {/* Table */}
            < DataTable
              columns={columns}
              data={filteredRoles}
              progressPending={loading}
              progressComponent={
                < div className="text-center py-4" >
                  <div className="spinner-border text-primary" role="status">
                    <span className="visually-hidden">Loading...</span>
                  </div>
                  <p className="mt-2 text-muted">Fetching Roles...</p>
                </div >
              }
              noDataComponent={
                loading ? (
                  <div className="text-center py-4" >
                    <div className="spinner-border text-primary" role="status">
                      <span className="visually-hidden">Loading...</span>
                    </div>
                    <p className="mt-2 text-muted">Fetching Roles...</p>
                  </div>
                ) : (
                  <div className="text-center py-4">
                    <p className="text-muted">No roles found</p>
                  </div>
                )
              }
              responsive
              striped
              pagination
              persistTableHead
              customStyles={customStyles}
            />
          </div >
        </div >
      </div >

      {/* New Role Modal */}
      < div id="add_modal" className="modal fade" >
        <div className="modal-dialog modal-dialog-centered modal-md">
          <div className="modal-content">
            <div className="modal-header">
              <h4 className="modal-title">Add New Role</h4>
              <button type="button" className="btn-close" data-bs-dismiss="modal"></button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="mb-0">
                  <label className="form-label">Role Name</label>
                  <input
                    type="text"
                    className="form-control"
                    value={roleName}
                    onChange={(e) => setRoleName(e.target.value)}
                  />
                </div>
              </div>
              <div className="modal-footer d-flex align-items-center justify-content-End">
                <button
                  type="button"
                  className="btn btn-outline-white"
                  data-bs-dismiss="modal"
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Add Role
                </button>
              </div>
            </form>
          </div>
        </div>
      </div >

      <div id="permission_modal" className="modal fade">
        <div className="modal-dialog modal-lg modal-dialog-centered">
          <div className="modal-content shadow-lg border-0 rounded-3">
            <div className="modal-header">
              <h5 className="modal-title">
                <i className="isax isax-shield-tick me-2"></i> Assign Permissions to {selectedRole?.name}
              </h5>
              <button type="button" className="btn-close" data-bs-dismiss="modal" aria-label="Close" />
            </div>

            <div className="modal-body">
              {modules.map((mod) => (
                <div key={mod} className="mb-3 border rounded p-3">
                  <h6 className="mb-2 text-capitalize">{mod}</h6>
                  <div className="row">
                    {permissions
                      .filter((p) => p.module === mod)
                      .map((perm) => (
                        <div key={perm.id} className="col-md-4">
                          <div className="form-check">
                            <input
                              type="checkbox"
                              className="form-check-input"
                              id={`perm-${perm.id}`}
                              checked={assignedPermissions.includes(perm.id)}
                              onChange={() => handlePermissionToggle(perm.id)}
                            />
                            <label className="form-check-label" htmlFor={`perm-${perm.id}`}>
                              {perm.action}
                            </label>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="modal-footer">
              <button className="btn btn-outline-secondary" data-bs-dismiss="modal">Close</button>
              <button className="btn btn-primary" onClick={savePermissions}>Save Permissions</button>
            </div>
          </div>
        </div>
      </div>

      {/* Edit Modal */}
      <div id="edit_modal" className="modal fade">
        <div className="modal-dialog modal-dialog-centered modal-md">
          <div className="modal-content">
            <form onSubmit={handleEditSubmit}>
              <div className="modal-header">
                <h4 className="modal-title">Edit Role</h4>
                <button type="button" className="btn-close" data-bs-dismiss="modal"></button>
              </div>
              <div className="modal-body pb-0">
                <div className="row">
                  <div className="col-md-12">
                    <div className="mb-3">
                      <label className="form-label">Role</label>
                      <input
                        type="text"
                        className="form-control"
                        name="name"
                        value={editForm.name}
                        onChange={handleEditChange}
                      />
                    </div>
                    <div className="mb-3">
                      <label className="form-label">Status</label>
                      <select
                        className="form-control"
                        name="status"
                        value={editForm.status}
                        onChange={handleEditChange}
                      >
                        <option value="Active">Active</option>
                        <option value="Inactive">Inactive</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>
              <div className="modal-footer d-flex justify-content-end">
                <button
                  type="button"
                  className="btn btn-outline-white"
                  data-bs-dismiss="modal"
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Edit Role
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* Delete Modal */}
      <div className="modal fade" id="delete_modal" tabIndex="-1">
        <div className="modal-dialog modal-dialog-centered modal-sm">
          <div className="modal-content">
            <div className="modal-body text-center">
              <div className="mb-3">
                <img src="assets/img/icons/delete.svg" alt="delete" />
              </div>
              <h6 className="mb-1">Delete Role</h6>
              <p>
                Are you sure you want to delete?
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
          <form onSubmit={handleFilterSubmit}>
            {/* Filter by Role Name */}
            <div className="mb-3">
              <label className="form-label">Select Roles</label>
              <Select
                isMulti
                options={roles.map((r) => ({
                  value: r.name,
                  label: r.name,
                }))}
                value={
                  tempRoleFilter.length > 0
                    ? roles
                      .filter((r) => tempRoleFilter.includes(r.name))
                      .map((r) => ({
                        value: r.name,
                        label: r.name,
                      }))
                    : []
                }
                onChange={(selected) => {
                  setTempRoleFilter(selected ? selected.map((s) => s.value) : []);
                }}
                placeholder="Select Roles..."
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

            {/* Filter by Status */}
            <div className="mb-3">
              <label className="form-label">Select Status</label>
              <Select
                isMulti
                options={[
                  { value: "Active", label: "Active" },
                  { value: "Inactive", label: "Inactive" }
                ]}
                value={
                  tempStatusFilter.length > 0
                    ? [
                      { value: "Active", label: "Active" },
                      { value: "Inactive", label: "Inactive" }
                    ].filter(s => tempStatusFilter.includes(s.value))
                    : []
                }
                onChange={(selected) => {
                  setTempStatusFilter(selected ? selected.map((s) => s.value) : []);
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

            {/* Filter by Date */}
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

            {/* FOOTER BUTTONS */}
            <div className="offcanvas-footer">
              <div className="row g-2">
                <div className="col-6">
                  <button type="button" onClick={handleFilterReset} className="btn btn-outline-white w-100">
                    Reset
                  </button>
                </div>
                <div className="col-6">
                  <button
                    type="submit"
                    className="btn btn-primary w-100"
                    id="filter-submit"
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
}
export default Rolles;