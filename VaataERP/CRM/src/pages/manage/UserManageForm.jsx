import { useState, useEffect } from "react";
import axios from "axios";
import Cookies from "js-cookie";
import { Link } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { showSuccessToast, showErrorToast } from "../../utils/customToast";
import Select from "react-select";
import { useNavigate } from "react-router-dom";
import EmployeeCreatedCard from "./EmployeeCreatedCard";

const UserManageForm = () => {
  const navigate = useNavigate();
  const [roles, setRoles] = useState([]);

  const [loading, setLoading] = useState(true);

  const [employeeCreated, setEmployeeCreated] = useState(false);
  const [createdEmployeeId, setCreatedEmployeeId] = useState("");
  const [errors, setErrors] = useState({});
  const [extraErrors, setExtraErrors] = useState({});
  const [showEmployeeDetailsForm, setShowEmployeeDetailsForm] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    mobile: "",
    role: "",
    status: 1,
  });

  // Extra employee details
  const [extraDetails, setExtraDetails] = useState({
    employee_id: "",
    profile_pic: "",
    date_of_birth: "",
    address: "",
    // country: "",
    state: "",
    city: "",
    pin_code: "",
    driving_license: "",
    pan_card_no: "",
    aadhar_no: "",
    account_number: "",
    ifsc_code: "",
    ac_holder_name: "",
    bank_name: "",
  });

  useEffect(() => {
    const fetchRoles = async () => {
      try {
        const res = await axios.get("http://localhost:7000/api/roles", {
          withCredentials: true,
        });

        setRoles(res.data);
      } catch (err) {
        console.error(
          "Error fetching roles:",
          err.response?.data || err.message,
        );
      } finally {
        setLoading(false);
      }
    };

    fetchRoles();
  }, []);

  // Generic field change handler with error clearing
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" })); // clear error
    }
  };

  const indiaStates = [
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
    {
      value: "Andaman and Nicobar Islands",
      label: "Andaman and Nicobar Islands",
    },
    { value: "Chandigarh", label: "Chandigarh" },
    {
      value: "Dadra and Nagar Haveli and Daman and Diu",
      label: "Dadra and Nagar Haveli and Daman and Diu",
    },
    { value: "Delhi", label: "Delhi" },
    { value: "Jammu and Kashmir", label: "Jammu and Kashmir" },
    { value: "Ladakh", label: "Ladakh" },
    { value: "Lakshadweep", label: "Lakshadweep" },
    { value: "Puducherry", label: "Puducherry" },
  ];

  const validateFields = () => {
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = "Name is required";
    if (!formData.email.trim()) newErrors.email = "Email is required";
    else if (!/\S+@\S+\.\S+/.test(formData.email))
      newErrors.email = "Enter a valid email";
    if (!formData.password.trim()) newErrors.password = "Password is required";
    else if (formData.password.length < 6)
      newErrors.password = "Password must be at least 6 characters";
    if (!formData.mobile.trim()) newErrors.mobile = "Mobile number is required";
    else if (!/^\d{10}$/.test(formData.mobile))
      newErrors.mobile = "Enter a valid 10-digit number";
    if (!formData.role.trim()) newErrors.role = "Please select a role";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateExtraForm = () => {
    const newErrors = {};
    if (!extraDetails.address) newErrors.address = "Address is required";
    // if (!extraDetails.country) newErrors.country = "Country is required";
    if (!extraDetails.state) newErrors.state = "State is required";
    if (!extraDetails.city) newErrors.city = "City is required";
    if (!extraDetails.pin_code) newErrors.pin_code = "Pin code is required";
    setExtraErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleCreateEmployee = async () => {
    try {
      if (!validateFields()) return;

      const token = Cookies.get("token");
      if (!token) {
        showErrorToast("Authentication failed! Please log in again.");
        return;
      }

      const payload = {
        name: formData.name,
        email: formData.email,
        password: formData.password,
        mobile: formData.mobile,
        role: formData.role,
        status: formData.status,
      };

      const res = await axios.post("http://localhost:7000/api/employees/create", payload, {
        // headers: { Authorization: `Bearer ${token}` },
        withCredentials: true,
      });

      showSuccessToast("Employee created successfully!");
      setEmployeeCreated(true);
      setCreatedEmployeeId(res.data.employeeId || "");
      setExtraDetails({
        ...extraDetails,
        employee_id: res.data.employeeId || "",
      });

      // Auto-send email with credentials
      const roleLabel =
        roles.find((r) => r.name === formData.role)?.name || formData.role;
      const credentialText = `Hello ${formData.name},

Your account has been created.

Email: ${formData.email}
Password: ${formData.password}
Employee ID: ${res.data.employeeId || ""}
Role: ${roleLabel}

Please change the password after first login.

Regards,
Vaata Team
`;

      try {
        await axios.post(
          "http://localhost:7000/api/employees/send-credentials",
          {
            email: formData.email,
            text: credentialText,
          },
          {
            withCredentials: true,
          },
        );
        showSuccessToast("Credentials sent to employee email!");
      } catch (emailErr) {
        console.error("Error sending email:", emailErr);
        showErrorToast("Employee created but failed to send email.");
      }
    } catch (err) {
      const message =
        err?.response?.data?.message ||
        (err?.request ? "No response received from backend" : err?.message) ||
        "Unknown error";

      showErrorToast(` ${message}`);
    }
  };

  const roleOptions = roles
    .filter((r) => r.status === "Active") // Only Active show
    .map((r) => ({
      value: r.name,
      label: r.name,
    }));

  // Random password generator function
  const generatePassword = () => {
    const length = 10; // password length
    const chars =
      "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()";
    let password = "";
    for (let i = 0; i < length; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setFormData((prev) => ({ ...prev, password })); // set in formData
  };

  const handleExtraFormChange = (e) => {
    setExtraDetails({ ...extraDetails, [e.target.name]: e.target.value });
  };

  const handleExtraFormSubmit = async (e) => {
    e.preventDefault();
    try {
      if (!validateExtraForm()) return;

      // Create a new FormData object
      const submitFormData = new FormData();

      for (const key in extraDetails) {
        if (key === "profile_pic") {
          if (extraDetails.profile_pic) {
            submitFormData.append("profile_pic", extraDetails.profile_pic);
          }
        } else {
          submitFormData.append(key, extraDetails[key]);
        }
      }

      await axios.post("http://localhost:7000/api/employees/details/create", submitFormData, {
        withCredentials: true,
      });

      // Toast with clear message
      showSuccessToast("Employee details saved successfully!");

      // Reset form fields
      setExtraDetails({
        employee_id: "",
        date_of_birth: "",
        address: "",
        state: "",
        city: "",
        pin_code: "",
        driving_license: "",
        pan_card_no: "",
        aadhar_no: "",
        account_number: "",
        ifsc_code: "",
        ac_holder_name: "",
        bank_name: "",
      });

      // Delay navigation so toast shows properly
      setTimeout(() => {
        navigate("/ManageUsers");
      }, 1500);
    } catch (err) {
      let messages = [];

      if (Array.isArray(err?.response?.data)) {
        // agar array hai aur uske andar errors[] hai
        err.response.data.forEach((item) => {
          if (Array.isArray(item.errors)) {
            item.errors.forEach((e) => messages.push(e.msg));
          }
        });
      } else if (err?.response?.data?.errors) {
        // agar direct object me errors hai
        err.response.data.errors.forEach((e) => messages.push(e.msg));
      } else {
        // fallback
        messages.push(
          err?.request
            ? "No response received from backend"
            : err?.message || "Unknown error",
        );
      }

      messages.forEach((msg) => showErrorToast(msg));
    }
  };

  return (
    <div className="page-wrapper">
      <div className="content">
        <div className="row">
          <div className="col-12">
            <Toaster position="top-right" />
            <div>
              <div className="card">
                <div className="card-body">
                  {!employeeCreated && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        handleCreateEmployee();
                      }}
                    >
                      <div className="row gx-3">
                        <div className="col-lg-4 col-md-6">
                          <div className="mb-3">
                            <label className="form-label">
                              Name <span className="text-danger ">*</span>
                            </label>
                            <input
                              type="text"
                              name="name"
                              className="form-control"
                              value={formData.name}
                              onChange={handleChange}
                              placeholder="Enter full name"
                              disabled={loading || employeeCreated}
                            />
                            <small className="text-danger">{errors.name}</small>
                          </div>
                        </div>

                        <div className="col-lg-4 col-md-6">
                          <div className="mb-3">
                            <label className="form-label">
                              Email <span className="text-danger ">*</span>
                            </label>
                            <input
                              type="email"
                              name="email"
                              className="form-control"
                              value={formData.email}
                              onChange={handleChange}
                              placeholder="Enter email address"
                              disabled={loading || employeeCreated}
                            />

                            <small className="text-danger">
                              {errors.email}
                            </small>
                          </div>
                        </div>

                        <div className="col-lg-4 col-md-6">
                          <div className="mb-3">
                            <label className="form-label">
                              Password <span className="text-danger ">*</span>
                            </label>
                            <div className="input-group">
                              <input
                                type="text"
                                name="password"
                                className="form-control"
                                value={formData.password}
                                onChange={handleChange}
                                placeholder="Enter password"
                                disabled={loading || employeeCreated}
                              />
                              <button
                                type="button"
                                className="btn btn-outline-primary"
                                onClick={generatePassword}
                                disabled={loading || employeeCreated}
                              >
                                Generate
                              </button>
                            </div>

                            <small className="text-danger">
                              {errors.password}
                            </small>
                          </div>
                        </div>

                        <div className="col-lg-4 col-md-6">
                          <div className="mb-3">
                            <label className="form-label">
                              Phone Number{" "}
                              <span className="text-danger ">*</span>
                            </label>
                            <input
                              type="number"
                              name="mobile"
                              className="form-control"
                              value={formData.mobile}
                              onChange={handleChange}
                              placeholder="Enter phone number"
                              disabled={loading || employeeCreated}
                            />

                            <small className="text-danger">
                              {errors.mobile}
                            </small>
                          </div>
                        </div>

                        <div className="col-lg-4 col-md-6">
                          <div className="mb-3">
                            <label className="form-label">
                              Roles <span className="text-danger ">*</span>
                            </label>
                            <Select
                              name="role"
                              options={roleOptions}
                              value={
                                roleOptions.find(
                                  (opt) => opt.value === formData.role,
                                ) || null
                              }
                              onChange={(selectedOption) =>
                                handleChange({
                                  target: {
                                    name: "role",
                                    value: selectedOption?.value || "",
                                  },
                                })
                              }
                              isDisabled={loading || employeeCreated}
                              placeholder={
                                loading ? "Loading..." : "Select role"
                              }
                              isSearchable
                            />
                            {errors.role && (
                              <small className="text-danger">
                                {errors.role}
                              </small>
                            )}
                          </div>
                        </div>

                        {/* Status (Active / Inactive) using react-select */}
                        <div className="col-lg-4 col-md-6">
                          <div className="mb-3">
                            <label className="form-label">Status</label>

                            <Select
                              name="status"
                              options={[
                                { value: 1, label: "Active" },
                                { value: 0, label: "Inactive" },
                              ]}
                              value={
                                formData.status === 1
                                  ? { value: 1, label: "Active" }
                                  : { value: 0, label: "Inactive" }
                              }
                              onChange={(selectedOption) =>
                                setFormData((prev) => ({
                                  ...prev,
                                  status: selectedOption.value,
                                }))
                              }
                              isDisabled={loading || employeeCreated}
                              placeholder="Select status"
                              isSearchable={false}
                            />
                          </div>
                        </div>

                        {!employeeCreated && (
                          <div className="col-lg-4 col-md-6 d-flex  align-items-center">
                            <div className="">
                              <button type="submit" className="btn btn-primary">
                                Create Employee
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </form>
                  )}

                  {employeeCreated && (
                    <EmployeeCreatedCard
                      formData={formData}
                      roleOptions={roleOptions}
                      createdEmployeeId={createdEmployeeId}
                      onCreateAnother={() => {
                        setFormData({
                          name: "",
                          email: "",
                          password: "",
                          mobile: "",
                          role: "",
                        });
                        setEmployeeCreated(false);
                        setErrors({});
                        setShowEmployeeDetailsForm(false);
                      }}
                      onToggleDetailsForm={() => {
                        setShowEmployeeDetailsForm((prev) => !prev);
                      }}
                    />
                  )}

                  {employeeCreated && showEmployeeDetailsForm && (
                    <div className="col-12 mt-4">
                      <h6 className="mb-3">Employee Details</h6>
                      <form onSubmit={handleExtraFormSubmit}>
                        <div className="row gx-3">
                          <div className="col-md-4 mb-3">
                            <label className="form-label">
                              Employee ID{" "}
                              <span className="text-danger ">*</span>
                            </label>
                            <input
                              type="text"
                              name="employee_id"
                              className="form-control"
                              value={createdEmployeeId}
                              readOnly
                            />
                            <small className="text-muted d-block mt-1">
                              Auto-generated Employee ID.
                            </small>
                          </div>
                          <div className="col-md-4 mb-3">
                            <label className="form-label">
                              Profile Picture
                            </label>
                            <input
                              type="file"
                              name="profile_pic"
                              className="form-control"
                              accept="image/*"
                              onChange={(e) => {
                                const file = e.target.files[0];
                                setExtraDetails({
                                  ...extraDetails,
                                  profile_pic: file,
                                });
                                setExtraErrors({
                                  ...extraErrors,
                                  profile_pic: "",
                                });
                              }}
                            />
                            <small className="text-muted d-block mt-1">
                              Upload a clear profile picture.
                            </small>
                            {extraErrors.profile_pic && (
                              <small className="text-danger">
                                {extraErrors.profile_pic}
                              </small>
                            )}
                          </div>

                          <div className="col-md-4 mb-3">
                            <label className="form-label">Date of Birth</label>
                            <input
                              type="date"
                              name="date_of_birth"
                              className="form-control"
                              value={extraDetails.date_of_birth}
                              onChange={(e) => {
                                setExtraDetails({
                                  ...extraDetails,
                                  [e.target.name]: e.target.value,
                                });
                                setExtraErrors({
                                  ...extraErrors,
                                  date_of_birth: "",
                                });
                              }}
                            />

                            <small className="text-danger">
                              {extraErrors.date_of_birth}
                            </small>
                          </div>

                          <div className="col-md-4 mb-3">
                            <label className="form-label">
                              Address<span className="text-danger ">*</span>
                            </label>
                            <input
                              type="text"
                              name="address"
                              className="form-control"
                              placeholder="Enter address"
                              value={extraDetails.address}
                              onChange={(e) => {
                                setExtraDetails({
                                  ...extraDetails,
                                  address: e.target.value,
                                });
                                setExtraErrors({ ...extraErrors, address: "" });
                              }}
                            />
                            <small className="text-danger">
                              {extraErrors.address}
                            </small>
                          </div>

                          <div className="col-md-4 mb-3">
                            <label className="form-label">
                              State<span className="text-danger">*</span>
                            </label>
                            <Select
                              options={indiaStates}
                              value={
                                indiaStates.find(
                                  (s) => s.value === extraDetails.state,
                                ) || null
                              }
                              onChange={(selectedOption) => {
                                setExtraDetails({
                                  ...extraDetails,
                                  state: selectedOption?.value || "",
                                });
                                setExtraErrors({ ...extraErrors, state: "" });
                              }}
                              placeholder="Select state"
                              isSearchable
                              isClearable
                            />
                            <small className="text-danger">
                              {extraErrors.state}
                            </small>
                          </div>

                          <div className="col-md-4 mb-3">
                            <label className="form-label">
                              City<span className="text-danger ">*</span>
                            </label>
                            <input
                              type="text"
                              name="city"
                              placeholder="Enter city"
                              className="form-control"
                              value={extraDetails.city}
                              onChange={(e) => {
                                setExtraDetails({
                                  ...extraDetails,
                                  city: e.target.value,
                                });
                                setExtraErrors({ ...extraErrors, city: "" });
                              }}
                            />
                            <small className="text-danger">
                              {extraErrors.city}
                            </small>
                          </div>

                          <div className="col-md-4 mb-3">
                            <label className="form-label">
                              Pin Code
                              <span className="text-danger ">*</span>
                            </label>
                            <input
                              type="text"
                              name="pin_code"
                              placeholder="Enter pin code"
                              className="form-control"
                              value={extraDetails.pin_code}
                              onChange={(e) => {
                                setExtraDetails({
                                  ...extraDetails,
                                  pin_code: e.target.value,
                                });
                                setExtraErrors({
                                  ...extraErrors,
                                  pin_code: "",
                                });
                              }}
                            />
                            <small className="text-muted d-block mt-1">
                              Enter valid 6-digit pin code.
                            </small>
                            {extraErrors.pin_code && (
                              <small className="text-danger">
                                {extraErrors.pin_code}
                              </small>
                            )}
                          </div>

                          <div className="col-md-4 mb-3">
                            <label className="form-label">
                              Emergency Contact No.
                            </label>
                            <input
                              type="tel"
                              name="emergency_contact"
                              placeholder="Enter Emergency Contact No"
                              className="form-control"
                              value={extraDetails.emergency_contact}
                              onChange={(e) => {
                                setExtraDetails({
                                  ...extraDetails,
                                  emergency_contact: e.target.value,
                                });
                                setExtraErrors({
                                  ...extraErrors,
                                  emergency_contact: "",
                                });
                              }}
                            />

                            <small className="text-danger">
                              {extraErrors.emergency_contact}
                            </small>
                          </div>

                          <div className="col-md-4 mb-3">
                            <label className="form-label">
                              Driving License
                            </label>
                            <input
                              type="text"
                              placeholder="Enter Driving License No."
                              name="driving_license"
                              className="form-control"
                              value={extraDetails.driving_license}
                              onChange={(e) => {
                                setExtraDetails({
                                  ...extraDetails,
                                  driving_license: e.target.value,
                                });
                                setExtraErrors({
                                  ...extraErrors,
                                  driving_license: "",
                                });
                              }}
                            />
                            <small className="text-muted d-block mt-1">
                              Enter valid driving license number.
                            </small>
                            {extraErrors.driving_license && (
                              <small className="text-danger">
                                {extraErrors.driving_license}
                              </small>
                            )}
                          </div>

                          <div className="col-md-4 mb-3">
                            <label className="form-label">PAN Card No</label>
                            <input
                              type="text"
                              name="pan_card_no"
                              placeholder="Enter Pan Card No."
                              className="form-control"
                              value={extraDetails.pan_card_no}
                              onChange={(e) => {
                                setExtraDetails({
                                  ...extraDetails,
                                  pan_card_no: e.target.value,
                                });
                                setExtraErrors({
                                  ...extraErrors,
                                  pan_card_no: "",
                                });
                              }}
                            />
                            <small className="text-muted d-block mt-1">
                              Enter valid PAN card number.
                            </small>
                            {extraErrors.pan_card_no && (
                              <small className="text-danger">
                                {extraErrors.pan_card_no}
                              </small>
                            )}
                          </div>

                          <div className="col-md-4 mb-3">
                            <label className="form-label">Aadhar No</label>
                            <input
                              type="text"
                              placeholder="Enter Aadhar No."
                              name="aadhar_no"
                              className="form-control"
                              value={extraDetails.aadhar_no}
                              onChange={(e) => {
                                setExtraDetails({
                                  ...extraDetails,
                                  aadhar_no: e.target.value,
                                });
                                setExtraErrors({
                                  ...extraErrors,
                                  aadhar_no: "",
                                });
                              }}
                            />
                            <small className="text-muted d-block mt-1">
                              Enter valid 12-digit Aadhar number.
                            </small>
                            {extraErrors.aadhar_no && (
                              <small className="text-danger">
                                {extraErrors.aadhar_no}
                              </small>
                            )}
                          </div>

                          <div className="col-md-4 mb-3">
                            <label className="form-label">Bank Name</label>
                            <input
                              type="text"
                              placeholder="Enter Bank Name"
                              name="bank_name"
                              className="form-control"
                              value={extraDetails.bank_name}
                              onChange={(e) => {
                                setExtraDetails({
                                  ...extraDetails,
                                  bank_name: e.target.value,
                                });
                                setExtraErrors({
                                  ...extraErrors,
                                  bank_name: "",
                                });
                              }}
                            />

                            <small className="text-danger">
                              {extraErrors.bank_name}
                            </small>
                          </div>

                          <div className="col-md-4 mb-3">
                            <label className="form-label">Account Number</label>
                            <input
                              type="text"
                              placeholder="Enter Bank Account No."
                              name="account_number"
                              className="form-control"
                              value={extraDetails.account_number}
                              onChange={(e) => {
                                setExtraDetails({
                                  ...extraDetails,
                                  account_number: e.target.value,
                                });
                                setExtraErrors({
                                  ...extraErrors,
                                  account_number: "",
                                });
                              }}
                            />
                            <small className="text-muted d-block mt-1">
                              Enter valid bank account number.
                            </small>
                            {extraErrors.account_number && (
                              <small className="text-danger">
                                {extraErrors.account_number}
                              </small>
                            )}
                          </div>

                          <div className="col-md-4 mb-3">
                            <label className="form-label">IFSC Code</label>
                            <input
                              type="text"
                              placeholder="Enter IFSC Code"
                              name="ifsc_code"
                              className="form-control"
                              value={extraDetails.ifsc_code}
                              onChange={(e) => {
                                setExtraDetails({
                                  ...extraDetails,
                                  ifsc_code: e.target.value,
                                });
                                setExtraErrors({
                                  ...extraErrors,
                                  ifsc_code: "",
                                });
                              }}
                            />
                            <small className="text-muted d-block mt-1">
                              Enter valid IFSC code.
                            </small>
                            {extraErrors.ifsc_code && (
                              <small className="text-danger">
                                {extraErrors.ifsc_code}
                              </small>
                            )}
                          </div>

                          <div className="col-md-4 mb-3">
                            <label className="form-label">
                              Account Holder Name
                            </label>
                            <input
                              type="text"
                              placeholder="Enter Account Holder Name"
                              name="ac_holder_name"
                              className="form-control"
                              value={extraDetails.ac_holder_name}
                              onChange={(e) => {
                                setExtraDetails({
                                  ...extraDetails,
                                  ac_holder_name: e.target.value,
                                });
                                setExtraErrors({
                                  ...extraErrors,
                                  ac_holder_name: "",
                                });
                              }}
                            />
                            <small className="text-muted d-block mt-1">
                              Name as per bank records.
                            </small>
                            {extraErrors.ac_holder_name && (
                              <small className="text-danger">
                                {extraErrors.ac_holder_name}
                              </small>
                            )}
                          </div>
                          <div className="col-12 text-end">
                            <button type="submit" className="btn btn-primary">
                              Add Employee Details
                            </button>
                          </div>
                        </div>
                      </form>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserManageForm;
