
import React, { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { showSuccessToast, showErrorToast } from "../../utils/customToast";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import DataTable from "react-data-table-component";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import Select from "react-select";
import usePermission from "../../hooks/usePermission";


const ManageUsers = () => {

  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dataLoaded, setDataLoaded] = useState(false);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState({});
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedUser, setSelectedUser] = useState(null); // delete modal
  const [editUser, setEditUser] = useState(null);

  // Use the permission hook for 'employees' module
  const { canCreate, canRead, canUpdate, canDelete } = usePermission('employees');



  // Filter States (Active)
  const [filterDateRange, setFilterDateRange] = useState([null, null]);
  const [startDate, endDate] = filterDateRange;
  const [filterEmployeeIds, setFilterEmployeeIds] = useState([]);
  const [filterRoles, setFilterRoles] = useState([]);
  const [isFilterActive, setIsFilterActive] = useState(false);

  // Offcanvas Temp States
  const [tempDateRange, setTempDateRange] = useState([null, null]);
  const [tempStartDate, tempEndDate] = tempDateRange;
  const [tempEmployeeIds, setTempEmployeeIds] = useState([]);
  const [tempRoles, setTempRoles] = useState([]);

  // Fetch employees from API
  useEffect(() => {
    fetchRoles();
    fetchEmployees();
  }, []);

  const fetchRoles = async () => {
    try {
      const response = await axios.get("http://localhost:7000/api/roles", {
        withCredentials: true,
      });
      setRoles(response.data);
      setDataLoaded(true);
      return response.data;
    } catch (error) {
      console.error("Error fetching roles:", error);
      showErrorToast("Failed to fetch roles");
      setDataLoaded(true); // Set to true to allow table rendering even on error
    }
  };

  const updateStatus = async (row, newStatus) => {
    try {
      const statusValue = newStatus === "Active" ? 1 : 0;

      await axios.patch(
        `http://localhost:7000/api/employees/status/${row.employee_id}`,
        {},  // 👈 send empty body (IMPORTANT)
        { withCredentials: true }
      );

      showSuccessToast("Status updated!");

      // update UI instantly
      setUsers(prev =>
        prev.map(u =>
          u.employee_id === row.employee_id ? { ...u, status: statusValue } : u
        )
      );
    } catch (err) {
      console.error("Error updating status:", err);
      showErrorToast("Failed to update status");
    }
  };



  const fetchEmployees = async () => {
    try {
      setLoading(true);
      const res = await axios.get("http://localhost:7000/api/employees/details/allemployees", {
        withCredentials: true,
      });


      // Assuming your API returns { success: true, data: [...] }
      setUsers((res.data || []).filter(u => !u.is_deleted || u.is_deleted === 0 || u.is_deleted === "0" || u.is_deleted === false));
      setDataLoaded(true);
    } catch (err) {
      console.error("Error fetching employees:", err);
      setError("Failed to load employees");
      setDataLoaded(true); // Set to true even on error to show "No users found"
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    {
      name: "S.No",
      selector: (row, index) => index + 1,
      width: "80px",
      sortable: false,
    },
    {
      name: "Employee ID",
      selector: (row) => row.employee_id,
      width: "140px",
      sortable: true,
    },
    {
      name: "Name",
      width: "180px",
      cell: (row) => (
        <div className="d-flex align-items-center gap-2" >
          <img
            src={`${SERVER_URL}/uploads/profile/${row.profile_pic}`}
            className="avatar-sm-cust rounded-circle flex-shrink-0"
            alt="user"
            onError={(e) => (e.currentTarget.src = "assets/img/profile.png")}
          />
          <span>{row.name}</span>
        </div>
      ),
      sortable: true,
    },
    { name: "Mobile", selector: (row) => row.mobile, sortable: true, },
    { name: "Email", width: "250px", selector: (row) => row.email, sortable: true },
    {
      name: "Role",
      width: "150px",
      selector: (row) => row.role,
      sortable: true,
      cell: (row) => {
        let className = "";

        if (row.role === "Admin") {
          className = "cust-bage-admin";
        } else if (row.role === "Delivery Agent") {
          className = "cust-bage-delivery-agent";
        } else if (row.role === "Sales Agent") {
          className = "cust-bage-sales-agent";
        } else {
          className = "cust-bage-new-role";
        }

        return <span className={className}>{row.role}</span>;
      },
    },

    {
      name: "Status",
      selector: (row) => row.status,
      cell: (row) => (
        <span
          className={`badge text-capitalize ${row.status === 1
            ? "badge badge-soft-success"
            : "badge badge-soft-danger"
            }`}
          style={{ fontSize: "13px", padding: "6px 10px" }}
        >
          {row.status === 1 ? "Active" : "Inactive"}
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
          value={row.status === 1 ? "Active" : "Inactive"}
          onChange={(e) => updateStatus(row, e.target.value)}
          style={{ width: 120 }}
        >
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
        </select>
      ),
      sortable: false,
    },


    {
      name: "Action",
      width: "150px",
      cell: (row) => (
        <div className="d-flex action-item">

          {/* EDIT */}
          <button
            className="dropdown-item d-flex align-items-center me-2"
            onClick={() => {
              if (!canUpdate) return;
              handleEdit(row.employee_id);
            }}
            disabled={!canUpdate}
          >
            <i className="isax isax-edit" />
          </button>

          {/* VIEW (sabke liye allowed, isliye unchanged) */}
          <button
            onClick={() => handleView(row.employee_id)}
            className="dropdown-item d-flex align-items-center me-2"
          >
            <i className="isax isax-eye"></i>
          </button>

          {/* DELETE */}
          <button
            className="dropdown-item d-flex align-items-center me-2"
            data-bs-toggle={canDelete ? "modal" : undefined}
            data-bs-target={canDelete ? "#delete_modal" : undefined}
            onClick={() => {
              if (!canDelete) return;
              setSelectedUser(row);
            }}
            disabled={!canDelete}
          >
            <i className="isax isax-trash" />
          </button>

        </div>
      ),
    }

  ];
  const customStyles = {
    table: { style: { border: "1px solid #e5e7eb", borderRadius: "4px", backgroundColor: "#fff" } },
    headCells: { style: { backgroundColor: "#f9fafb", color: "#111827", fontWeight: "600", fontSize: "14px", borderBottom: "1px solid #e5e7eb", paddingTop: "4px", paddingBottom: "4px", lineHeight: "1.2" } },
    rows: { style: { borderBottom: "1px solid #f1f1f1", fontSize: "14px", "&:hover": { backgroundColor: "#f9fafb", minHeight: "35px" } } },
    cells: { style: { paddingTop: "12px", paddingBottom: "12px" } },
    pagination: { style: { borderTop: "1px solid #e5e7eb", backgroundColor: "#fff", padding: "10px" } },
  };
  const [editForm, setEditForm] = useState({
    "name": "Super Admin",
    "email": "rathoremanish1926@gmail.com",
    "mobile": "9568263458",
    "device_id": "",
    "role": "super admin",
    "two_factor_enabled": 0,
    "profile_pic": "1755670013024.P",
    "date_of_birth": "1990-05-14",
    "address": "123 Main Street, Business Park",
    "country": "us",
    "state": "Maharashtra",
    "city": "Mumbai",
    "pin_code": "400001",
    "home_lat": "12.78542",
    "home_long": "25.78542",
    "emergency_contact": "9123456789",
    "driving_license": "MH01-1234567",
    "pan_card_no": "ABCDE1234F",
    "aadhar_no": "326536124578",
    "account_number": "123456789012",
    "ifsc_code": "SBIN0000456",
    "ac_holder_name": "John Doe",
  });

  const handleSearch = (e) => setSearchTerm(e.target.value);

  const filteredUsers = users.filter((user) => {
    // 1. Search Term
    const matchesSearch = Object.values(user).some(
      (val) =>
        typeof val === "string" &&
        val.toLowerCase().includes(searchTerm.toLowerCase())
    );
    if (!matchesSearch) return false;

    // 2. Filter Active Checks
    if (isFilterActive) {
      // Filter by Employee ID
      if (filterEmployeeIds.length > 0 && !filterEmployeeIds.includes(user.employee_id)) {
        return false;
      }
      // Filter by Role
      if (filterRoles.length > 0 && !filterRoles.includes(user.role)) {
        return false;
      }
      // Filter by Date Range (Joined Date / Created At / DOB fallback)
      if (startDate && endDate) {
        const dateStr = user.created_at || user.createdAt || user.date_of_birth;
        if (dateStr) {
          const userDate = new Date(dateStr);
          const sDate = new Date(startDate);
          const eDate = new Date(endDate);
          sDate.setHours(0, 0, 0, 0);
          eDate.setHours(23, 59, 59, 999);

          if (userDate < sDate || userDate > eDate) return false;
        }
      }
    }
    return true;
  });

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    setFilterDateRange(tempDateRange);
    setFilterEmployeeIds(tempEmployeeIds);
    setFilterRoles(tempRoles);
    setIsFilterActive(true);

    // Close offcanvas
    const offcanvasEl = document.getElementById("customcanvas");
    if (offcanvasEl) {
      const bsOffcanvas = window.bootstrap?.Offcanvas?.getInstance(offcanvasEl) || new window.bootstrap.Offcanvas(offcanvasEl);
      bsOffcanvas?.hide();
    }
  };

  const handleFilterReset = () => {
    setTempDateRange([null, null]);
    setTempEmployeeIds([]);
    setTempRoles([]);

    setFilterDateRange([null, null]);
    setFilterEmployeeIds([]);
    setFilterRoles([]);
    setIsFilterActive(false);
  };

  const handleNewUser = () => {
    navigate("/userManageForm");
  };
  const handleDelete = async () => {
    if (selectedUser) {
      // remove user from UI immediately
      setUsers(users.filter((u) => u.employee_id !== selectedUser.employee_id));

      // call API
      await deleteUser(selectedUser.employee_id);

      // close modal (optional)
      const modal = document.getElementById("delete_modal");
      if (modal) {
        const modalInstance = window.bootstrap.Modal.getInstance(modal);
        modalInstance.hide();
      }
    }
  };

  const deleteUser = async (id) => {
    try {
      const response = await axios.delete(`http://localhost:7000/api/employees/delete/${id}`, { withCredentials: true });

      // re-fetch employees (if you want to stay in sync with backend)
      fetchEmployees();

      // ✅ show success toast
      showSuccessToast("User deleted successfully!");

    } catch (error) {
      console.error("Error deleting user:", error.response?.data || error.message);

      showErrorToast("Failed to delete user!");
    }
  };


  const openEdit = (user) => {
    setEditUser(user);
    setEditForm({
      employee_id: user.employee_id || "",
      name: user.name || "",
      email: user.email || "",
      mobile: user.mobile || "",
      device_id: user.device_id || "",
      role: user.role || "",
      two_factor_enabled: !!user.two_factor_enabled,
      profile_pic: user.profile_pic || "",
      date_of_birth: user.date_of_birth
        ? user.date_of_birth.split("T")[0]
        : "",
      address: user.address || "",
      country: user.country || "",
      state: user.state || "",
      city: user.city || "",
      pin_code: user.pin_code || "",
      home_lat: user.home_lat || "",
      home_long: user.home_long || "",
      emergency_contact: user.emergency_contact || "",
      driving_license: user.driving_license || "",
      pan_card_no: user.pan_card_no || "",
      aadhar_no: user.aadhar_no || "",
      account_number: user.account_number || "",
      ifsc_code: user.ifsc_code || "",
      ac_holder_name: user.ac_holder_name || "",
    });

    // 👉 RUN VALIDATION WHEN MODAL OPENS
    setTimeout(() => validateEditForm(), 50);
  };


  const handleEditChange = (e) => {
    const { name, type, files, value } = e.target;

    setEditForm((prev) => ({
      ...prev,
      [name]: type === "file" ? files[0] : value,  // store File object if file input
    }));
  };

  const validateEditForm = () => {
    const newErrors = {};

    // REQUIRED FIELDS
    if (!editForm.email?.trim())
      newErrors.email = "Email is required";

    if (!editForm.mobile?.trim())
      newErrors.mobile = "Mobile number is required";

    if (!editForm.state?.trim())
      newErrors.state = "State is required";

    if (!editForm.city?.trim())
      newErrors.city = "City is required";

    if (!editForm.pin_code?.trim())
      newErrors.pin_code = "Pin Code is required";

    if (!editForm.driving_license?.trim())
      newErrors.driving_license = "Driving License is required";

    if (!editForm.aadhar_no?.trim())
      newErrors.aadhar_no = "Aadhar Number is required";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0; // if NO errors → true
  };


  const handleEditSubmit = async (e) => {
    e.preventDefault();

    // RUN VALIDATION
    if (!validateEditForm()) {
      return; // ❌ Stop submission if required fields missing
    }

    await SubmitUpdateForm(); // ✔ Only runs if valid
  };


  const SubmitUpdateForm = async (e) => {

    try {

      const employeesForm = new FormData();
      const employeesDetailsForm = new FormData();


      // prepare employees form
      employeesForm.append("name", editForm.name);
      employeesForm.append("email", editForm.email);
      employeesForm.append("mobile", editForm.mobile);
      employeesForm.append("password", editForm.password);
      employeesForm.append("role", editForm.role);
      employeesForm.append("device_id", editForm.device_id);
      employeesForm.append("two_factor_enabled", editForm.two_factor_enabled);


      const responseEmp = await axios.put(
        `http://localhost:7000/api/employees/update/${editUser.employee_id}`,
        employeesForm,

        { headers: { "Content-Type": "application/json" }, withCredentials: true }
      );

      // prepare employee details form
      employeesDetailsForm.append("date_of_birth", editForm.date_of_birth);
      employeesDetailsForm.append("address", editForm.address);
      employeesDetailsForm.append("country", editForm.country);
      employeesDetailsForm.append("state", editForm.state);
      employeesDetailsForm.append("city", editForm.city);
      employeesDetailsForm.append("pin_code", editForm.pin_code);
      employeesDetailsForm.append("home_lat", editForm.home_lat);
      employeesDetailsForm.append("home_long", editForm.home_long);
      employeesDetailsForm.append("emergency_contact", editForm.pan_card_no);
      employeesDetailsForm.append("driving_license", editForm.driving_license);
      employeesDetailsForm.append("pan_card_no", editForm.pan_card_no);
      employeesDetailsForm.append("aadhar_no", editForm.aadhar_no);
      employeesDetailsForm.append("account_number", editForm.account_number);
      employeesDetailsForm.append("ifsc_code", editForm.ifsc_code);
      employeesDetailsForm.append("ac_holder_name", editForm.ac_holder_name);

      if (editForm.profile_pic instanceof File) {
        employeesDetailsForm.append("profile_pic", editForm.profile_pic);

      }

      const responseEmpDetails = await axios.put(
        `http://localhost:7000/api/employees/details/update/${editUser.employee_id}`,
        employeesDetailsForm,
        { withCredentials: true }
      );


      fetchEmployees();

      showSuccessToast("Employee updated successfully!");

      if (responseEmpDetails.status == "200") {
        const modal = document.getElementById("edit_modal");
        if (modal) {
          const bsModal = window.bootstrap.Modal.getInstance(modal);
          bsModal?.hide();
        }
      }
      // setEditUser(updatedUser); // store updated user
    } catch (err) {
      console.error("Error updating user:", err.response?.data || err);
      const errorMsg = err.response?.data?.message || "Please check your input.";
      showErrorToast(`Failed to update user. ${errorMsg}`);
    }
  };





  const handleView = (id) => {
    navigate("/manageUserView", { state: { id } });
  };
  const handleEdit = (id) => {

    navigate("/ManageEditForm", { state: { id } });
  };


  const exportToPDF = () => {
    try {
      const doc = new jsPDF();
      doc.setFontSize(20);
      doc.text('Employee List', 14, 22);
      doc.setFontSize(10);
      doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 30);

      const tableColumns = [
        'S.No',
        'Employee ID',
        'Name',
        'Mobile',
        'Email',
        'Role'
      ];

      const tableData = filteredUsers.map((user, index) => [
        index + 1,
        user.employee_id || '',
        user.name || '',
        user.mobile || '',
        user.email || '',
        user.role || ''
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


      doc.save(`employees_${new Date().toISOString().split('T')[0]}.pdf`);
      showSuccessToast("PDF exported successfully!");

    } catch (error) {
      console.error('Error exporting PDF:', error);
      showErrorToast("Failed to export PDF!");
    }
  };

  const exportToExcel = () => {
    try {

      const excelData = filteredUsers.map((user, index) => ({
        'S.No': index + 1,
        'Employee ID': user.employee_id || '',
        'Name': user.name || '',
        'Mobile': user.mobile || '',
        'Email': user.email || '',
        'Role': user.role || '',
        'Address': user.address || '',
        'Country': user.country || '',
        'State': user.state || '',
        'City': user.city || '',
        'Pin Code': user.pin_code || '',
        'Date of Birth': user.date_of_birth || '',
        'Emergency Contact': user.emergency_contact || '',
        'Driving License': user.driving_license || '',
        'PAN Card': user.pan_card_no || '',
        'Aadhar No': user.aadhar_no || '',
        'Account Number': user.account_number || '',
        'IFSC Code': user.ifsc_code || '',
        'Account Holder Name': user.ac_holder_name || ''
      }));


      const ws = XLSX.utils.json_to_sheet(excelData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Employees');


      const colWidths = Object.keys(excelData[0] || {}).map(key => ({ wch: key.length + 5 }));
      ws['!cols'] = colWidths;


      XLSX.writeFile(wb, `employees_${new Date().toISOString().split('T')[0]}.xlsx`);
      showSuccessToast("Excel file exported successfully!");

    } catch (error) {
      console.error('Error exporting Excel:', error);
      showErrorToast("Failed to export Excel file!");
    }
  };

  const copyToClipboard = async () => {
    try {
      const headers = ['S.No', 'Employee ID', 'Name', 'Mobile', 'Email', 'Role'];
      const csvData = filteredUsers.map((user, index) => [
        index + 1,
        user.employee_id || '',
        user.name || '',
        user.mobile || '',
        user.email || '',
        user.role || ''
      ]);

      const csvContent = [
        headers.join('\t'),
        ...csvData.map(row => row.join('\t'))
      ].join('\n');

      // Copy to clipboard
      await navigator.clipboard.writeText(csvContent);
      showSuccessToast("Data copied to clipboard!");

    } catch (error) {
      console.error('Error copying to clipboard:', error);
      showErrorToast("Failed to copy data to clipboard!");
    }
  };

  return (
    <div className="page-wrapper">
      <div className="content content-two">

        <div className="card">
          <div className="card-header d-flex align-items-center justify-content-between">
            <h5 className="mb-0"><i className="isax isax-people5 me-2"></i>All Employees</h5>
          </div>
          <div className="card-body">
            <div className="mb-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
              {/* Left side: Search + Filter */}
              <div className="d-flex align-items-center flex-wrap gap-2">
                <div className="position-relative">
                  <input
                    type="text"
                    id="customSearchInput"
                    className="form-control ps-5"
                    placeholder="Search users..."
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

              {/* Right side: Export + New Employees */}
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
                  onClick={handleNewUser}
                  disabled={!canCreate}
                >
                  <i className="isax isax-add-circle5 me-1" />
                  Add New Employee
                </button>
              </div>
            </div>


            {/* Table */}
            <DataTable
              columns={columns}
              data={filteredUsers}
              pagination
              highlightOnHover
              responsive
              striped
              persistTableHead
              progressPending={loading}
              progressComponent={
                <div className="text-center py-4">
                  <div className="spinner-border text-primary" role="status">
                    <span className="visually-hidden">Loading...</span>
                  </div>
                  <p className="mt-2 text-muted">Fetching Employees Data...</p>
                </div>
              }
              noDataComponent={
                loading ? (
                  <div className="text-center py-4">
                    <div className="spinner-border text-primary" role="status">
                      <span className="visually-hidden">Loading...</span>
                    </div>
                    <p className="mt-2 text-muted">Loading data...</p>
                  </div>
                ) : (
                  <div className="text-center py-4">
                    <p className="text-muted">No users found</p>
                  </div>
                )
              }
              customStyles={customStyles}
            />
          </div>
        </div>

      </div>
      {/* Edit Modal */}
      <div id="edit_modal" className="modal fade">
        <div className="modal-dialog modal-dialog-centered modal-lg">
          <div className="modal-content">
            <div className="modal-header">
              <h4 className="modal-title">Edit User</h4>
              <button
                type="button"
                className="btn-close btn-close-modal custom-btn-close"
                data-bs-dismiss="modal"
                aria-label="Close"
              >
                <i className="fa-solid fa-x" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit}>
              <div className="modal-body pb-0">
                {/* ---------- Personal Details Section ---------- */}
                <h5 className="fw-bold mb-3">Personal Details</h5>
                <div className="row">
                  {/* Profile Pic */}
                  <div className="col-md-12">
                    <div className="mb-3">

                      <div className="">
                        <div className="text-center rounded-circle">

                          <img
                            src={
                              editForm.profile_pic instanceof File
                                ? URL.createObjectURL(editForm.profile_pic) // show preview if new file selected
                                : editForm.profile_pic
                                  ? `${SERVER_URL}/uploads/profile/${editForm.profile_pic}` // else show from DB
                                  : "assets/img/profile.png" // fallback
                            }
                            className="cust-img rounded-circle"
                            alt="User Img"
                            onError={(e) => (e.currentTarget.src = "assets/img/profile.png")}
                          />
                          <div className="cust-trash">                              <a
                            href="javascript:void(0);"
                            className=""
                          >
                            <i className="isax isax-trash" />
                          </a>
                          </div>

                        </div>
                        <div className="">
                          <div className="d-block text-center mt-3">
                            <div className="drag-upload-btn btn btn-sm btn-primary position-relative ">
                              <i className="isax isax-image me-1" />
                              Upload Image
                              <input
                                type="file"
                                name="profile_pic"
                                className="form-control image-sign"
                                accept="image/*"
                                onChange={handleEditChange} />
                            </div>
                            {errors.profile_pic && (
                              <small className="text-danger">
                                {errors.profile_pic}
                              </small>
                            )}
                          </div>
                          <span className="fs-12 w-100 text-danger text-center d-inline-block mt-2">
                            JPG or PNG format, not exceeding 5MB.
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* First / Last Name */}
                  <div className="col-md-6">
                    <div className="mb-3">
                      <label className="form-label">Full Name<span className="text-danger ms-1">*</span></label>
                      <input type="text" className="form-control" name="name" value={editForm.name} onChange={handleEditChange} />
                    </div>
                    {errors.name && (
                      <small className="text-danger">
                        {errors.name}
                      </small>
                    )}
                  </div>
                  <div className="col-md-6">
                    <div className="mb-3">
                      <label className="form-label">Email<span className="text-danger ms-1">*</span></label>
                      <input type="email" className="form-control" name="email" value={editForm.email} onChange={handleEditChange} />
                    </div>
                    {errors.email && (
                      <small className="text-danger">
                        {errors.email}
                      </small>
                    )}
                  </div>

                  {/* password */}
                  <div className="col-md-6">
                    <div className="mb-3">
                      <label className="form-label">Password<span className="text-danger ms-1">*</span></label>
                      <input type="password" className="form-control" name="password" value={editForm.password} onChange={handleEditChange} />
                    </div>
                    {errors.password && (
                      <small className="text-danger">
                        {errors.password}
                      </small>
                    )}
                  </div>

                  {/* Device-id */}
                  <div className="col-md-6">
                    <div className="mb-3">
                      <label className="form-label">Device ID<span className="text-danger ms-1">*</span></label>
                      <input type="text" className="form-control" name="device_id" value={editForm.device_id} onChange={handleEditChange} />
                    </div>
                    {errors.device_id && (
                      <small className="text-danger">
                        {errors.device_id}
                      </small>
                    )}
                  </div>
                  <div className="col-md-6">
                    <div className="mb-3">
                      <label className="form-label d-block">Date of Birth<span className="text-danger ms-1">*</span></label>
                      <input type="date" className="form-control" name="date_of_birth" value={editForm.date_of_birth} onChange={handleEditChange} />
                    </div>
                    {errors.date_of_birth && (
                      <small className="text-danger">
                        {errors.date_of_birth}
                      </small>
                    )}
                  </div>

                  {/* DOB */}
                  <div className="col-md-6">
                    <div className="mb-3">
                      <label className="form-label">Phone Mobile</label>
                      <input type="text" className="form-control" name="mobile" value={editForm.mobile} onChange={handleEditChange} />
                    </div>
                    {errors.mobile && (
                      <small className="text-danger">
                        {errors.mobile}
                      </small>
                    )}
                  </div>

                  {/* Address */}
                  <div className="col-md-6">
                    <div className="mb-3">
                      <label className="form-label">Address</label>
                      <textarea className="form-control" rows="1" name="address" value={editForm.address} onChange={handleEditChange}></textarea>
                    </div>
                    {errors.address && (
                      <small className="text-danger">
                        {errors.address}
                      </small>
                    )}
                  </div>

                  {/* Country / State */}
                  <div className="col-md-6">
                    <div className="mb-3">
                      <label className="form-label">Country</label>
                      <input type="text" className="form-control" name="country" value={editForm.country} onChange={handleEditChange} />
                    </div>
                    {errors.country && (
                      <small className="text-danger">
                        {errors.country}
                      </small>
                    )}
                  </div>
                  <div className="col-md-6">
                    <div className="mb-3">
                      <label className="form-label">State</label>
                      <input type="text" className="form-control" name="state" value={editForm.state} onChange={handleEditChange} />
                    </div>
                    {errors.state && (
                      <small className="text-danger">
                        {errors.state}
                      </small>
                    )}
                  </div>

                  {/* City / Pincode */}
                  <div className="col-md-6">
                    <div className="mb-3">
                      <label className="form-label">City</label>
                      <input type="text" className="form-control" name="city" value={editForm.city} onChange={handleEditChange} />
                    </div>
                    {errors.city && (
                      <small className="text-danger">
                        {errors.city}
                      </small>
                    )}
                  </div>
                  <div className="col-md-6">
                    <div className="mb-3">
                      <label className="form-label">Pin Code</label>
                      <input type="text" className="form-control" name="pin_code" value={editForm.pin_code} onChange={handleEditChange} />
                    </div>
                    {errors.pin_code && (
                      <small className="text-danger">
                        {errors.pin_code}
                      </small>
                    )}
                  </div>
                  <div className="col-md-6">
                    <div className="mb-3">
                      <label className="form-label">Home Latitude</label>
                      <input type="text" className="form-control" name="home_lat" value={editForm.home_lat} onChange={handleEditChange} />
                    </div>
                    {errors.home_lat && (
                      <small className="text-danger">
                        {errors.home_lat}
                      </small>
                    )}
                  </div>
                  <div className="col-md-6">
                    <div className="mb-3">
                      <label className="form-label">Home Longitude</label>
                      <input type="text" className="form-control" name="home_long" value={editForm.home_long} onChange={handleEditChange} />
                    </div>
                    {errors.home_long && (
                      <small className="text-danger">
                        {errors.home_long}
                      </small>
                    )}
                  </div>

                  {/* Emergency Contact */}
                  <div className="col-md-6">
                    <div className="mb-3">
                      <label className="form-label">Emergency Contact</label>
                      <input type="text" className="form-control" name="emergency_contact" value={editForm.emergency_contact} onChange={handleEditChange} />
                    </div>
                    {errors.emergency_contact && (
                      <small className="text-danger">
                        {errors.emergency_contact}
                      </small>
                    )}
                  </div>

                  {/* Driving License / PAN */}
                  <div className="col-md-6">
                    <div className="mb-3">
                      <label className="form-label">Driving License</label>
                      <input type="text" className="form-control" name="driving_license" value={editForm.driving_license} onChange={handleEditChange} />
                    </div>
                    {errors.driving_license && (
                      <small className="text-danger">
                        {errors.driving_license}
                      </small>
                    )}
                  </div>
                  <div className="col-md-6">
                    <div className="mb-3">
                      <label className="form-label">PAN Card No</label>
                      <input type="text" className="form-control" name="pan_card_no" value={editForm.pan_card_no} onChange={handleEditChange} />
                    </div>
                    {errors.pan_card_no && (
                      <small className="text-danger">
                        {errors.pan_card_no}
                      </small>
                    )}
                  </div>

                  {/* Aadhaar */}
                  <div className="col-md-6">
                    <div className="mb-3">
                      <label className="form-label">Aadhar No</label>
                      <input type="text" className="form-control" name="aadhar_no" value={editForm.aadhar_no} onChange={handleEditChange} />
                    </div>
                    {errors.aadhar_no && (
                      <small className="text-danger">
                        {errors.aadhar_no}
                      </small>
                    )}
                  </div>


                  {/* Two Factor Toggle */}
                  <div className="col-md-6">
                    <div className="mb-3 form-check form-switch mt-4">
                      <input
                        className="form-check-input"
                        type="checkbox"
                        id="twoFactorToggle"
                        name="two_factor_enabled"
                        checked={!!editForm.two_factor_enabled}
                        onChange={(e) => setEditForm(prev => ({ ...prev, two_factor_enabled: e.target.checked }))}
                      />
                      <label className="form-check-label " htmlFor="twoFactorToggle">
                        Two Factor Authentication
                      </label>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bank Details */}
              <div className="modal-body pb-0">
                <h5 className="fw-bold mt-4 mb-3">Banking Details</h5>
                <div className="row">
                  <div className="col-md-6">
                    <div className="mb-3">
                      <label className="form-label">Account Number</label>
                      <input type="text" className="form-control" name="account_number" value={editForm.account_number} onChange={handleEditChange} />
                    </div>
                    {errors.account_number && (
                      <small className="text-danger">
                        {errors.account_number}
                      </small>
                    )}
                  </div>
                  <div className="col-md-6">
                    <div className="mb-3">
                      <label className="form-label">IFSC Code</label>
                      <input type="text" className="form-control" name="ifsc_code" value={editForm.ifsc_code} onChange={handleEditChange} />
                    </div>
                    {errors.ifsc_code && (
                      <small className="text-danger">
                        {errors.ifsc_code}
                      </small>
                    )}
                  </div>
                </div>
                {/* Account Holder Name */}
                <div className="row">
                  <div className="col-md-6">
                    <div className="mb-3">
                      <label className="form-label">Account Holder Name</label>
                      <input type="text" className="form-control" name="ac_holder_name" value={editForm.ac_holder_name} onChange={handleEditChange} />
                    </div>
                    {errors.ac_holder_name && (
                      <small className="text-danger">
                        {errors.ac_holder_name}
                      </small>
                    )}
                  </div>

                  {/* Role */}
                  <div className="col-lg-4 col-md-6">
                    <div className="mb-3">

                      <label className="form-label">Roles</label>
                      <select
                        className="select form-control" name="role" value={editForm.role} onChange={handleEditChange}>
                        <option value="">Select</option>
                        {loading ? (
                          <option>Loading...</option>
                        ) : (
                          roles.map((r) => (
                            <option key={r.id} value={r.name}>
                              {r.name}
                            </option>
                          ))
                        )}
                      </select>
                    </div>
                    {errors.role && (
                      <small className="text-danger">
                        {errors.role}
                      </small>
                    )}
                  </div>

                  {/* Status */}
                  <div className="col-md-6">
                    <div className="mb-3">
                      <label className="form-label">Status</label>
                      <select className="select" name="status" value={editForm.status} onChange={handleEditChange}>
                        <option>Select</option>
                        <option value="Active">Active</option>
                        <option value="Inactive">Inactive</option>
                      </select>
                    </div>
                  </div>
                </div>

              </div>

              <div className="modal-footer d-flex align-items-center justify-content-between gap-1">
                <button type="button" className="btn btn-outline-white" data-bs-dismiss="modal">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save Changes
                </button>
              </div>
            </form>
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
            {/* Employee Select */}
            <div className="mb-3">
              <label className="form-label">Select Employees</label>
              <Select
                isMulti
                options={users.map((u) => ({
                  value: u.employee_id,
                  label: u.name,
                  profile_pic: u.profile_pic,
                }))}
                value={
                  tempEmployeeIds && tempEmployeeIds.length > 0
                    ? users
                      .filter((u) => tempEmployeeIds.includes(u.employee_id))
                      .map((u) => ({
                        value: u.employee_id,
                        label: u.name,
                        profile_pic: u.profile_pic,
                      }))
                    : []
                }
                onChange={(selected) => {
                  setTempEmployeeIds(selected ? selected.map((s) => s.value) : []);
                }}
                formatOptionLabel={(option) => (
                  <div className="d-flex align-items-center">
                    <img
                      src={`${SERVER_URL}/uploads/profile/${option.profile_pic}`}
                      alt=""
                      className="rounded-circle me-2"
                      style={{ width: "24px", height: "24px", objectFit: "cover" }}
                      onError={(e) => (e.currentTarget.src = "assets/img/profile.png")}
                    />
                    <span>{option.label}</span>
                  </div>
                )}
                placeholder="Search & Select Employees..."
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
              <div className="form-text text-muted">
                Leave empty to show all.
              </div>
            </div>

            {/* Role Select */}
            <div className="mb-3">
              <label className="form-label">Select Role</label>
              <Select
                isMulti
                options={roles.map((r) => ({
                  value: r.name,
                  label: r.name,
                }))}
                value={
                  tempRoles && tempRoles.length > 0
                    ? roles
                      .filter((r) => tempRoles.includes(r.name))
                      .map((r) => ({
                        value: r.name,
                        label: r.name,
                      }))
                    : []
                }
                onChange={(selected) => {
                  setTempRoles(selected ? selected.map((s) => s.value) : []);
                }}
                placeholder="Select Role..."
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
              <label className="form-label" style={{ fontWeight: 500 }}>Filter by Date (Joined)</label>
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
      {/* End Filter */}

      {/* Delete Modal */}
      <div
        className="modal fade"
        id="delete_modal"
        tabIndex="-1"
      >
        <div className="modal-dialog modal-dialog-centered modal-sm">
          <div className="modal-content">
            <div className="modal-body text-center">
              <div className="mb-3">
                <img src="assets/img/icons/delete.svg" alt="delete" />

                <h6 className="mb-1">Delete User</h6>
                <p className="mb-3">
                  Are you sure, you want to delete{" "}
                  <strong>{selectedUser?.ac_holder_name}</strong>?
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
                    onClick={handleDelete}
                  >
                    Yes, Delete
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

  );
};

export default ManageUsers;