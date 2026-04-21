import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { showSuccessToast, showErrorToast } from "../../utils/customToast";
import { Link } from "react-router-dom";
import axios from "axios";
import Select from "react-select";

const ManageEditForm = () => {
  const [roles, setRoles] = useState([]);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState({});
  const [editUser, setEditUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const location = useLocation();
  const navigate = useNavigate();
  const [dataLoaded, setDataLoaded] = useState(true);
  const [showDeleteDeviceModal, setShowDeleteDeviceModal] = useState(false);

  const [initialForm, setInitialForm] = useState(null);

  const [editForm, setEditForm] = useState({
    name: "",
    email: "",
    mobile: "",
    device_id: "",
    role: "",
    two_factor_enabled: 0,
    profile_pic: ".P",
    date_of_birth: "",
    address: "",
    state: "",
    city: "",
    pin_code: "",
    home_lat: "",
    home_long: "",
    emergency_contact: "",
    driving_license: "",
    pan_card_no: "",
    aadhar_no: "",
    account_number: "",
    ifsc_code: "",
    ac_holder_name: "",
    bank_name: "",
  });

  useEffect(() => {
    const { id } = location.state || {};
    fetchRoles();
    fetchEmployee(id);
  }, []);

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
    { value: "Andaman and Nicobar Islands", label: "Andaman and Nicobar Islands" },
    { value: "Chandigarh", label: "Chandigarh" },
    { value: "Dadra and Nagar Haveli and Daman and Diu", label: "Dadra and Nagar Haveli and Daman and Diu" },
    { value: "Delhi", label: "Delhi" },
    { value: "Jammu and Kashmir", label: "Jammu and Kashmir" },
    { value: "Ladakh", label: "Ladakh" },
    { value: "Lakshadweep", label: "Lakshadweep" },
    { value: "Puducherry", label: "Puducherry" }
  ];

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
      alert("Failed to fetch roles");
      setDataLoaded(true); // Set to true to allow table rendering even on error
    }
  };

  const defaultForm = {
    name: "",
    email: "",
    mobile: "",
    device_id: "",
    role: "",
    two_factor_enabled: 0,
    profile_pic: ".P",
    date_of_birth: "",
    address: "",
    state: "",
    city: "",
    pin_code: "",
    home_lat: "",
    home_long: "",
    emergency_contact: "",
    driving_license: "",
    pan_card_no: "",
    aadhar_no: "",
    account_number: "",
    ifsc_code: "",
    ac_holder_name: "",
    bank_name: "",
  };

  const fetchEmployee = async (id) => {
    try {
      const res = await axios.get(
        `http://localhost:7000/api/employees/details/employeealldetails/${id}`
        , { withCredentials: true });
      const data = res.data;

      // Helper to sanitize null/undefined to empty string
      const sanitize = (obj) => {
        const newObj = {};
        for (const key in obj) {
          newObj[key] = obj[key] === null || obj[key] === undefined ? "" : obj[key];
        }
        return newObj;
      };

      // Assuming your API returns { success: true, data: [...] }
      if (data) {
        if (data.detailsNotFiled) {
          let warning = document.getElementById("Warning");
          const sanitizedData = { ...defaultForm, ...sanitize(data.details) };
          setEditForm(sanitizedData);
          setInitialForm(sanitizedData);
        } else {
          const sanitizedData = { ...defaultForm, ...sanitize(data) };
          setEditForm(sanitizedData);
          setInitialForm(sanitizedData);
        }
      }
      return res.data;
    } catch (err) {
      console.error("Error fetching employees:", err);
      console.error("Error response:", err.response?.data);
      setError("Failed to load employees");
    } finally {
      setLoading(false);
    }
  };

  const handleEditChange = (e) => {
    const { name, type, files, value } = e.target;

    setEditForm((prev) => ({
      ...prev,
      [name]: type === "file" ? files[0] : value, // store File object if file input
    }));

    // Clear error for this field when user starts typing
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handleDeleteImage = () => {
    setEditForm((prev) => ({
      ...prev,
      profile_pic: null,
    }));
  };

  // Validation function similar to Add Employee
  const validateFields = () => {
    const newErrors = {};
    if (!editForm.name.trim()) newErrors.name = "Name is required";
    if (!editForm.email.trim()) newErrors.email = "Email is required";
    else if (!/\S+@\S+\.\S+/.test(editForm.email))
      newErrors.email = "Enter a valid email";
    if (!editForm.mobile.trim()) newErrors.mobile = "Mobile number is required";
    else if (!/^\d{10}$/.test(editForm.mobile))
      newErrors.mobile = "Enter a valid 10-digit number";
    if (!editForm.role.trim()) newErrors.role = "Please select a role";

    // Extra details validations
    if (!editForm.address) newErrors.address = "Address is required";
    if (!editForm.state) newErrors.state = "State is required";
    if (!editForm.city) newErrors.city = "City is required";
    if (!editForm.pin_code) newErrors.pin_code = "Pin code is required";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!validateFields()) return;
    await SubmitUpdateForm(); // now it only runs after checks pass
  };
  const handleCancel = () => {
    navigate("/manageUsers");
  };

  // Handle Remove Device ID
  const handleRemoveDeviceId = async () => {
    try {
      const id = editForm.employee_id;


      const response = await axios.delete(
        `http://localhost:7000/api/employees/device-id/${id}`,
        { withCredentials: true }
      );


      setEditForm((prev) => ({ ...prev, device_id: "" }));
      setInitialForm((prev) => ({ ...prev, device_id: "" }));
      setShowDeleteDeviceModal(false);

      showSuccessToast("Device ID removed successfully!");

    } catch (err) {
      console.error("Error removing device ID:", err);
      console.error("Error response:", err.response?.data);
      console.error("Error status:", err.response?.status);

      const errorMsg = err.response?.data?.message || "Failed to remove Device ID";
      showErrorToast(errorMsg);
    }
  };

  const SubmitUpdateForm = async (e) => {
    setErrors({});

    // Check for changes
    const isChanged = Object.keys(editForm).some((key) => {
      if (key === "profile_pic") {
        // If it's a File, it's changed
        if (editForm.profile_pic instanceof File) return true;
        // If it's null (deleted) and wasn't null before, or vice versa (though initial is usually string or empty)
        if (editForm.profile_pic !== initialForm.profile_pic) return true;
        return false;
      }
      // For other fields, simple comparison
      return editForm[key] !== initialForm[key];
    });

    if (!isChanged) {
      showErrorToast("No changes detected.");
      return;
    }

    try {
      const id = editForm.employee_id;

      // prepare employees object (JSON)
      const employeesData = {
        name: editForm.name || "",
        email: editForm.email || "",
        mobile: editForm.mobile || "",
        role: editForm.role || "",
        device_id: editForm.device_id || "",
        two_factor_enabled: editForm.two_factor_enabled ? 1 : 0,
      };


      const responseEmp = await axios.put(
        `http://localhost:7000/api/employees/update/${id}`,
        employeesData,
        { headers: { "Content-Type": "application/json" }, withCredentials: true }
      );

      // prepare employee details form (FormData)
      const employeesDetailsForm = new FormData();
      employeesDetailsForm.append("date_of_birth", editForm.date_of_birth || "");
      employeesDetailsForm.append("address", editForm.address || "");
      employeesDetailsForm.append("state", editForm.state || "");
      employeesDetailsForm.append("city", editForm.city || "");
      employeesDetailsForm.append("pin_code", (editForm.pin_code || "").replace(/\s+/g, ''));
      employeesDetailsForm.append("home_lat", editForm.home_lat || "");
      employeesDetailsForm.append("home_long", editForm.home_long || "");
      employeesDetailsForm.append("emergency_contact", (editForm.emergency_contact || "").replace(/\s+/g, ''));
      employeesDetailsForm.append("driving_license", (editForm.driving_license || "").toUpperCase());
      employeesDetailsForm.append("pan_card_no", (editForm.pan_card_no || "").toUpperCase());
      employeesDetailsForm.append("aadhar_no", (editForm.aadhar_no || "").replace(/\s+/g, ''));
      employeesDetailsForm.append("account_number", (editForm.account_number || "").replace(/\s+/g, ''));
      employeesDetailsForm.append("ifsc_code", (editForm.ifsc_code || "").toUpperCase());
      employeesDetailsForm.append("ac_holder_name", editForm.ac_holder_name || "");
      employeesDetailsForm.append("bank_name", editForm.bank_name || "");

      if (editForm.profile_pic instanceof File) {
        employeesDetailsForm.append("profile_pic", editForm.profile_pic);

      }
      else if (editForm.profile_pic === null) {
        // Explicitly tell backend to remove pic
        employeesDetailsForm.append("profile_pic", "");
      }

      const responseEmpDetails = await axios.put(
        `http://localhost:7000/api/employees/details/update/${id}`,
        employeesDetailsForm,
        { withCredentials: true }
      );

      await fetchEmployee(id); // Refresh data to show new coordinates

      showSuccessToast("User updated successfully!");

      setTimeout(() => {
        navigate("/manageUsers");
      }, 2000); // 2.5 seconds delay to allow toast to show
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

      if (err.response?.data?.errors && Array.isArray(err.response.data.errors)) {
        const newErrors = {};
        err.response.data.errors.forEach((error) => {
          if (error.path) {
            newErrors[error.path] = error.msg;
          } else if (error.param) {
            newErrors[error.param] = error.msg;
          }
        });
        setErrors(newErrors);
      }

      const errorMsg = err.response?.data?.message ||
        (err.response?.data?.errors && err.response.data.errors[0]?.msg) ||
        "Please check your input.";
      showErrorToast(`Failed to update user. ${errorMsg}`);
    }
  };

  return (
    <div id="edit_modal" className="">

      <div className="page-wrapper">
        <div className="content content-two">
          <div className="card">
            <div className="card-body">
              <form onSubmit={handleEditSubmit}>
                <div className="modal-body pb-0">
                  <div className="row">
                    {/* Profile Pic */}
                    <div className="col-md-12">
                      <div className="mb-3">
                        <div className="">
                          <div className="text-center rounded-circle">
                            <img
                              src={
                                editForm.profile_pic instanceof File
                                  ? URL.createObjectURL(editForm.profile_pic)
                                  : editForm.profile_pic
                                    ? `${SERVER_URL}/uploads/profile/${editForm.profile_pic}`
                                    : "assets/img/profile.png"
                              }
                              className="cust-img rounded-circle"
                              alt="User Img"
                              onError={(e) =>
                                (e.currentTarget.src = "assets/img/profile.png")
                              }
                            />

                            <div className="cust-trash">
                              <button
                                type="button"
                                className="trash-btn-cust-ty"
                                onClick={handleDeleteImage}
                              >
                                <i className="isax isax-trash" />
                              </button>
                            </div>
                          </div>
                          <div className="mt-3">
                            <div className="d-block text-center mt-3">
                              <div className="drag-upload-btn btn btn-sm btn-primary position-relative ">
                                <i className="isax isax-image me-1" />
                                Upload Image
                                <input
                                  type="file"
                                  name="profile_pic"
                                  className="form-control image-sign"
                                  accept="image/*"
                                  onChange={handleEditChange}
                                />
                              </div>
                              {errors.profile_pic && (
                                <small className="text-danger">
                                  {errors.profile_pic}
                                </small>
                              )}
                            </div>
                            <span className="d-none fs-12 w-100 text-danger text-center d-inline-block mt-2">
                              JPG or PNG format, not exceeding 5MB.
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* First / Last Name */}
                    <div className="col-md-4 mb-3">
                      <label className="form-label">
                        Full Name<span className="text-danger ms-1">*</span>
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        name="name"
                        value={editForm.name}
                        onChange={handleEditChange}
                      />
                      {errors.name && (
                        <small className="text-danger">{errors.name}</small>
                      )}
                    </div>
                    <div className="col-md-4 mb-3">
                      <label className="form-label">
                        Email<span className="text-danger ms-1">*</span>
                      </label>
                      <input
                        type="email"
                        className="form-control"
                        name="email"
                        value={editForm.email}
                        onChange={handleEditChange}
                      />
                      {errors.email && (
                        <small className="text-danger">{errors.email}</small>
                      )}
                    </div>



                    {/* Device-id */}
                    <div className="col-md-4">
                      <div className="">
                        <label className="form-label">
                          Device ID
                        </label>
                        <div className="d-flex gap-2">
                          <input
                            type="text"
                            className="form-control"
                            name="device_id"
                            value={editForm.device_id || ""}
                            readOnly
                            placeholder="No Device ID assigned"
                          />
                          {editForm.device_id && editForm.device_id.trim() !== "" && (
                            <button
                              type="button"
                              className="btn btn-outline-danger"
                              onClick={() => {
                                setShowDeleteDeviceModal(true);
                              }}
                              title="Remove Device ID"
                            >
                              <i className="isax isax-trash"></i>
                            </button>
                          )}
                        </div>
                      </div>
                      {errors.device_id && (
                        <small className="text-danger">
                          {errors.device_id}
                        </small>
                      )}
                    </div>
                    <div className="col-md-4">
                      <div className="">
                        <label className="form-label">
                          Date of Birth
                        </label>
                        <input
                          type="date"
                          className="form-control"
                          name="date_of_birth"
                          value={editForm.date_of_birth}
                          onChange={handleEditChange}
                        />
                      </div>
                      {errors.date_of_birth && (
                        <small className="text-danger">
                          {errors.date_of_birth}
                        </small>
                      )}
                    </div>

                    {/* DOB */}
                    <div className="col-md-4 mb-3">
                      <label className="form-label">
                        Phone Mobile<span className="text-danger ms-1">*</span>
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        name="mobile"
                        value={editForm.mobile}
                        onChange={handleEditChange}
                      />
                      {errors.mobile && (
                        <small className="text-danger">{errors.mobile}</small>
                      )}
                    </div>

                    <div className="col-md-4 mb-3">
                      <label className="form-label">State<span className="text-danger ms-1">*</span></label>
                      <Select
                        options={indianStates}
                        name="state"
                        value={indianStates.find(option => option.value === editForm.state) || null}
                        onChange={(selectedOption) => {
                          setEditForm((prev) => ({ ...prev, state: selectedOption ? selectedOption.value : "" }));
                          if (errors.state) {
                            setErrors((prev) => ({ ...prev, state: "" }));
                          }
                        }}
                        placeholder="Select State"
                      />
                      {errors.state && (
                        <small className="text-danger">{errors.state}</small>
                      )}
                    </div>


                    <div className="col-md-4 mb-3">
                      <label className="form-label">
                        City<span className="text-danger ms-1">*</span>
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        name="city"
                        value={editForm.city}
                        onChange={handleEditChange}
                      />
                      {errors.city && (
                        <small className="text-danger">{errors.city}</small>
                      )}
                    </div>

                    <div className="col-md-4 mb-3">
                      <label className="form-label">
                        Pin Code<span className="text-danger ms-1">*</span>
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        name="pin_code"
                        value={editForm.pin_code}
                        onChange={handleEditChange}
                      />
                      {errors.pin_code && (
                        <small className="text-danger">{errors.pin_code}</small>
                      )}
                    </div>

                    {/* Address */}
                    <div className="col-md-4 mb-3">
                      <label className="form-label">
                        Address<span className="text-danger ms-1">*</span>
                      </label>
                      <textarea
                        className="form-control"
                        rows="1"
                        name="address"
                        value={editForm.address}
                        onChange={handleEditChange}
                      ></textarea>
                      {errors.address && (
                        <small className="text-danger">{errors.address}</small>
                      )}
                    </div>




                    {/* City / Pincode */}

                    <div className="col-md-4 mb-3">
                      <label className="form-label">Home Latitude</label>
                      <input
                        type="text"
                        className="form-control"
                        name="home_lat"
                        value={editForm.home_lat}
                        onChange={handleEditChange}
                        readOnly
                      />
                      {errors.home_lat && (
                        <small className="text-danger">{errors.home_lat}</small>
                      )}
                    </div>
                    <div className="col-md-4 mb-3">
                      <label className="form-label">Home Longitude</label>
                      <input
                        type="text"
                        className="form-control"
                        name="home_long"
                        value={editForm.home_long}
                        onChange={handleEditChange}
                        readOnly
                      />
                      {errors.home_long && (
                        <small className="text-danger">
                          {errors.home_long}
                        </small>
                      )}
                    </div>

                    {/* Emergency Contact */}
                    <div className="col-md-4 mb-3">
                      <label className="form-label">
                        Emergency Contact
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        name="emergency_contact"
                        value={editForm.emergency_contact}
                        onChange={handleEditChange}
                      />
                      {errors.emergency_contact && (
                        <small className="text-danger">
                          {errors.emergency_contact}
                        </small>
                      )}
                    </div>

                    {/* Driving License / PAN */}
                    <div className="col-md-4 mb-3">
                      <label className="form-label">
                        Driving License
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        name="driving_license"
                        value={editForm.driving_license}
                        onChange={handleEditChange}
                      />
                      {errors.driving_license && (
                        <small className="text-danger">
                          {errors.driving_license}
                        </small>
                      )}
                    </div>


                    <div className="col-md-4 mb-3">
                      <label className="form-label">
                        PAN Card No
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        name="pan_card_no"
                        value={editForm.pan_card_no}
                        onChange={handleEditChange}
                      />
                      {errors.pan_card_no && (
                        <small className="text-danger">
                          {errors.pan_card_no}
                        </small>
                      )}
                    </div>


                    {/* Aadhaar */}
                    <div className="col-md-4 mb-3">
                      <label className="form-label">
                        Aadhar No
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        name="aadhar_no"
                        value={editForm.aadhar_no}
                        onChange={handleEditChange}
                      />
                      {errors.aadhar_no && (
                        <small className="text-danger">
                          {errors.aadhar_no}
                        </small>
                      )}
                    </div>

                    {/* Two Factor Toggle */}
                    <div className="col-md-4 d-none">
                      <div className="mb-3 form-check form-switch mt-4">
                        <input
                          className="form-check-input"
                          type="checkbox"
                          id="twoFactorToggle"
                          name="two_factor_enabled"
                          checked={!!editForm.two_factor_enabled}
                          onChange={(e) =>
                            setEditForm((prev) => ({
                              ...prev,
                              two_factor_enabled: e.target.checked,
                            }))
                          }
                        />
                        <label
                          className="form-check-label "
                          htmlFor="twoFactorToggle"
                        >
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
                    <div className="col-md-4 mb-3">
                      <label className="form-label">
                        Account Number
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        name="account_number"
                        value={editForm.account_number}
                        onChange={handleEditChange}
                      />
                      {errors.account_number && (
                        <small className="text-danger">
                          {errors.account_number}
                        </small>
                      )}
                    </div>
                    <div className="col-md-4 mb-3">
                      <label className="form-label">
                        IFSC Code
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        name="ifsc_code"
                        value={editForm.ifsc_code}
                        onChange={handleEditChange}
                      />
                      {errors.ifsc_code && (
                        <small className="text-danger">
                          {errors.ifsc_code}
                        </small>
                      )}
                    </div>
                    <div className="col-md-4 mb-3">
                      <label className="form-label">
                        Bank Name
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        name="bank_name"
                        value={editForm.bank_name}
                        onChange={handleEditChange}
                      />
                      {errors.bank_name && (
                        <small className="text-danger">
                          {errors.bank_name}
                        </small>
                      )}
                    </div>
                    <div className="col-md-4 mb-3">
                      <label className="form-label">
                        Account Holder Name
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        name="ac_holder_name"
                        value={editForm.ac_holder_name}
                        onChange={handleEditChange}
                      />
                      {errors.ac_holder_name && (
                        <small className="text-danger">
                          {errors.ac_holder_name}
                        </small>
                      )}
                    </div>

                    {/* Role */}
                    <div className="col-lg-4 col-md-6 mb-3">
                      <label className="form-label">
                        Roles<span className="text-danger ms-1">*</span>
                      </label>
                      <select
                        className="select form-control"
                        name="role"
                        value={editForm.role}
                        onChange={handleEditChange}
                      >
                        <option value="">Select</option>
                        {loading ? (
                          <option>Loading...</option>
                        ) : (
                          roles
                            .filter((r) => r.status === "Active") // Sirf Active
                            .map((r) => (
                              <option key={r.id} value={r.name}>
                                {r.name}
                              </option>
                            ))
                        )}
                      </select>
                      {errors.role && (
                        <small className="text-danger">{errors.role}</small>
                      )}
                    </div>

                    {/* Status */}
                    <div className="col-lg-4 col-md-6 mb-3">
                      <label className="form-label">Status</label>
                      <select
                        className="select form-control"
                        name="status"
                        value={editForm.status}
                        onChange={handleEditChange}
                      >
                        <option>Select</option>
                        <option value="Active">Active</option>
                        <option value="Inactive">Inactive</option>
                      </select>
                    </div>
                  </div>
                </div>


                <div className="modal-footer d-flex align-items-center justify-content-end gap-1">
                  <button
                    type="button"
                    className="btn btn-outline-white"
                    onClick={handleCancel}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Edit Employee
                  </button>

                </div>
              </form>
            </div>
          </div>
        </div>
      </div >
      <br />
      <br />

      {/* Remove Device ID Confirmation Modal */}
      {showDeleteDeviceModal && (
        <div className="modal fade show" style={{ display: "block" }} tabIndex="-1">
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Confirm Remove Device ID</h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setShowDeleteDeviceModal(false)}
                ></button>
              </div>
              <div className="modal-body">
                <p>Are you sure you want to delete the Device ID?</p>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowDeleteDeviceModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={handleRemoveDeviceId}
                >
                  Delete Device ID
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {showDeleteDeviceModal && (
        <div className="modal-backdrop fade show"></div>
      )}

    </div >
  );
};
export default ManageEditForm;
