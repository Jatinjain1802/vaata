import React, { useState, useEffect } from "react";
import axios from "axios";
import { showSuccessToast, showErrorToast } from "../../../utils/customToast";

const AccountSettings = () => {
  const [loading, setLoading] = useState(false);
  const [userData, setUserData] = useState(null);
  const [employeeDetails, setEmployeeDetails] = useState(null);
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [loading2FA, setLoading2FA] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    mobile: "",
    gender: "",
    date_of_birth: "",
    address: "",
    country: "",
    state: "",
    city: "",
    pin_code: "",
    driving_license: "",
    pan_card_no: "",
    aadhar_no: "",
    emergency_contact: "",
    bank_name: "",
    ac_holder_name: "",
    account_number: "",
    ifsc_code: "",
  });
  const [profilePic, setProfilePic] = useState(null);
  const [profilePicPreview, setProfilePicPreview] = useState(null);
  const [editMode, setEditMode] = useState(false);

  // Password change states
  const [showPasswordChange, setShowPasswordChange] = useState(false);
  const [passwordStep, setPasswordStep] = useState(1); // 1: Request OTP, 2: Verify OTP, 3: Change Password
  const [passwordForm, setPasswordForm] = useState({
    otp: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [passwordErrors, setPasswordErrors] = useState({});
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [otpTimer, setOtpTimer] = useState(0);
  const [otpSent, setOtpSent] = useState(false);

  // Fetch user data and employee details
  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const storedData = JSON.parse(localStorage.getItem("data")) || {};
        setUserData(storedData);
        setTwoFactorEnabled(storedData.twoFA || false);
        const userId = storedData.id || storedData.employee_id;

        if (userId) {
          // Fetch employee details
          const response = await axios.get(
            `http://localhost:7000/api/employees/details/employeealldetails/${userId}`,
            { withCredentials: true }
          );
          const empData = response.data;
          const details = empData.detailsNotFiled ? empData.details : empData;

          setEmployeeDetails(details);

          // Set form data
          setFormData({
            name: details.name || storedData.name || "",
            email: details.email || storedData.email || "",
            mobile: details.mobile || "",
            gender: details.gender || "",
            date_of_birth: details.date_of_birth || "",
            address: details.address || "",
            country: details.country || "",
            state: details.state || "",
            city: details.city || "",
            pin_code: details.pin_code || "",
            driving_license: details.driving_license || "",
            pan_card_no: details.pan_card_no || "",
            aadhar_no: details.aadhar_no || "",
            emergency_contact: details.emergency_contact || "",
            bank_name: details.bank_name || "",
            ac_holder_name: details.ac_holder_name || "",
            account_number: details.account_number || "",
            ifsc_code: details.ifsc_code || "",
          });

          // Set profile picture preview
          if (details.profile_pic && details.profile_pic !== ".P" && details.profile_pic !== "") {
            setProfilePicPreview(
              `${process.env.REACT_APP_SERVER_URL || window.location.origin}/uploads/profile/${details.profile_pic}`
            );
          } else {
            setProfilePicPreview("/assets/img/vaatadefault.png");
          }
        }
      } catch (error) {
        console.error("Error fetching user data:", error);
        showErrorToast("Failed to load profile data");
      }
    };

    fetchUserData();
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleProfilePicChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        showErrorToast("Image size should not exceed 5MB");
        return;
      }
      if (!file.type.startsWith("image/")) {
        showErrorToast("Please upload a valid image file");
        return;
      }
      setProfilePic(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setProfilePicPreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDeleteProfilePic = async () => {
    try {
      const userId = userData?.id || userData?.employee_id;
      if (!userId) return;

      await axios.delete(`http://localhost:7000/api/employees/details/delete-profile-pic/${userId}`, {
        withCredentials: true,
      });

      setProfilePic(null);
      setProfilePicPreview("/assets/img/vaatadefault.png");
      showSuccessToast("Profile picture deleted successfully");
    } catch (error) {
      console.error("Error deleting profile picture:", error);
      showErrorToast("Failed to delete profile picture");
    }
  };

  const handle2FAToggle = async (e) => {
    const newStatus = e.target.checked;
    setLoading2FA(true);

    try {
      await axios.put(
        "http://localhost:7000/api/employees/two-factor",
        { status: newStatus },
        { withCredentials: true }
      );

      setTwoFactorEnabled(newStatus);

      const storedData = JSON.parse(localStorage.getItem("data")) || {};
      storedData.twoFA = newStatus;
      localStorage.setItem("data", JSON.stringify(storedData));

      showSuccessToast(
        `Two Factor Authentication ${newStatus ? "enabled" : "disabled"} successfully`
      );
    } catch (error) {
      console.error("Error updating 2FA:", error);
      showErrorToast(
        error.response?.data?.message || "Failed to update Two Factor Authentication"
      );
      e.target.checked = !newStatus;
    } finally {
      setLoading2FA(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const userId = userData?.id || userData?.employee_id;
      if (!userId) {
        showErrorToast("User ID not found");
        setLoading(false);
        return;
      }

      // Step 1: Update employees table (name, email, mobile)
      const employeesData = {
        name: formData.name || "",
        email: formData.email || "",
        mobile: formData.mobile || "",
      };

      // Only update employees table if at least one field has changed
      const hasEmployeeChanges =
        employeesData.name !== (userData.name || "") ||
        employeesData.email !== (userData.email || "") ||
        employeesData.mobile !== (employeeDetails?.mobile || "");

      if (hasEmployeeChanges) {
        await axios.put(
          `http://localhost:7000/api/employees/update/${userId}`,
          employeesData,
          {
            withCredentials: true,
            headers: { "Content-Type": "application/json" },
          }
        );
      }

      // Step 2: Update employee_details table (all other fields)
      const submitFormData = new FormData();

      // Add profile picture if changed
      if (profilePic) {
        submitFormData.append("profile_pic", profilePic);
      }

      // Only append fields that belong to employee_details table
      // Exclude fields that belong to employees table (name, email, mobile)
      const excludedFields = ['name', 'email', 'mobile'];

      Object.keys(formData).forEach((key) => {
        // Skip fields that don't belong to employee_details table
        if (excludedFields.includes(key)) {
          return;
        }

        const value = formData[key];
        // Only send if value exists and is not empty string
        if (value && value.toString().trim() !== "") {
          // Convert to uppercase for specific fields
          if (key === "ifsc_code" || key === "pan_card_no") {
            submitFormData.append(key, value.toString().trim().toUpperCase());
          } else {
            submitFormData.append(key, value.toString().trim());
          }
        }
      });

      // Only send employee_details update if there are fields to update
      if (profilePic || Object.keys(submitFormData).length > 0) {
        await axios.put(
          `http://localhost:7000/api/employees/details/update/${userId}`,
          submitFormData,
          {
            withCredentials: true,
            headers: {
              "Content-Type": "multipart/form-data",
            },
          }
        );
      }

      showSuccessToast("Profile updated successfully");
      setEditMode(false);
      setProfilePic(null);

      // Refresh data
      const refreshResponse = await axios.get(
        `http://localhost:7000/api/employees/details/employeealldetails/${userId}`,
        { withCredentials: true }
      );
      const empData = refreshResponse.data;
      const details = empData.detailsNotFiled ? empData.details : empData;

      // Update localStorage with new name and email
      const updatedUserData = {
        ...userData,
        name: details.name || formData.name || userData.name,
        email: details.email || formData.email || userData.email,
      };
      localStorage.setItem("data", JSON.stringify(updatedUserData));
      setUserData(updatedUserData);

      // Update form data with refreshed values
      setFormData({
        name: details.name || userData.name || "",
        email: details.email || userData.email || "",
        mobile: details.mobile || "",
        gender: details.gender || "",
        date_of_birth: details.date_of_birth || "",
        address: details.address || "",
        country: details.country || "",
        state: details.state || "",
        city: details.city || "",
        pin_code: details.pin_code || "",
        driving_license: details.driving_license || "",
        pan_card_no: details.pan_card_no || "",
        aadhar_no: details.aadhar_no || "",
        emergency_contact: details.emergency_contact || "",
        bank_name: details.bank_name || "",
        ac_holder_name: details.ac_holder_name || "",
        account_number: details.account_number || "",
        ifsc_code: details.ifsc_code || "",
      });

      if (details.profile_pic && details.profile_pic !== ".P" && details.profile_pic !== "") {
        setProfilePicPreview(
          `${process.env.REACT_APP_SERVER_URL || window.location.origin}/uploads/profile/${details.profile_pic}`
        );
      }
    } catch (error) {
      console.error("Error updating profile:", error);
      console.error("Error response:", error.response?.data);

      // Handle validation errors
      let errorMessage = "Failed to update profile. Please check your input and try again.";

      if (error.response?.data) {
        // Check for validation errors array
        if (error.response.data.errors && Array.isArray(error.response.data.errors)) {
          const errorMessages = error.response.data.errors
            .map(err => err.msg || err.message || JSON.stringify(err))
            .filter(msg => msg && msg.trim() !== "")
            .join(", ");
          if (errorMessages) {
            errorMessage = errorMessages;
          }
        }
        // Check for direct message
        else if (error.response.data.message) {
          errorMessage = error.response.data.message;
        }
        // Check for error string
        else if (typeof error.response.data === 'string') {
          errorMessage = error.response.data;
        }
      } else if (error.message) {
        errorMessage = error.message;
      }

      showErrorToast(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const employeeId = employeeDetails?.employee_id || userData?.id || userData?.employee_id || "-";

  // OTP Timer effect
  useEffect(() => {
    let interval = null;
    if (otpTimer > 0) {
      interval = setInterval(() => {
        setOtpTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [otpTimer]);

  // Send OTP
  const handleSendOTP = async () => {
    if (!formData.email) {
      showErrorToast("Email not found");
      return;
    }

    setPasswordLoading(true);
    try {
      const response = await axios.post(
        "http://localhost:7000/api/employees/forgot-password",
        { email: formData.email },
        { withCredentials: true }
      );

      if (response.data.message && response.data.message.toLowerCase().includes("otp sent")) {
        showSuccessToast("OTP sent to your email successfully");
        setOtpSent(true);
        setPasswordStep(2);
        setOtpTimer(60); // 60 seconds timer
      } else {
        showErrorToast(response.data.message || "Failed to send OTP");
      }
    } catch (error) {
      console.error("Error sending OTP:", error);
      showErrorToast(error.response?.data?.message || "Failed to send OTP");
    } finally {
      setPasswordLoading(false);
    }
  };

  // Resend OTP
  const handleResendOTP = async () => {
    if (otpTimer > 0) return; image.png
    await handleSendOTP();
  };

  // Password input change handler
  const handlePasswordInputChange = (e) => {
    const { name, value } = e.target;
    setPasswordForm((prev) => ({
      ...prev,
      [name]: value,
    }));
    // Clear error when user starts typing
    if (passwordErrors[name]) {
      setPasswordErrors((prev) => ({
        ...prev,
        [name]: "",
      }));
    }
  };

  // Validate password form
  const validatePasswordForm = () => {
    const errors = {};

    if (passwordStep === 2) {
      if (!passwordForm.otp) {
        errors.otp = "OTP is required";
      } else if (passwordForm.otp.length !== 6) {
        errors.otp = "OTP must be 6 digits";
      }
    }

    if (passwordStep === 3) {
      if (!passwordForm.newPassword) {
        errors.newPassword = "New password is required";
      } else if (passwordForm.newPassword.length < 6) {
        errors.newPassword = "Password must be at least 6 characters";
      }

      if (!passwordForm.confirmPassword) {
        errors.confirmPassword = "Please confirm your password";
      } else if (passwordForm.newPassword !== passwordForm.confirmPassword) {
        errors.confirmPassword = "Passwords do not match";
      }
    }

    setPasswordErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Handle password change submit
  const handlePasswordChangeSubmit = async (e) => {
    e.preventDefault();

    if (!validatePasswordForm()) {
      return;
    }

    setPasswordLoading(true);

    try {
      if (passwordStep === 2) {
        // Verify OTP
        const response = await axios.post(
          "http://localhost:7000/api/employees/verify-otp",
          {
            email: formData.email,
            otp: passwordForm.otp,
          },
          { withCredentials: true }
        );

        if (response.data.message && response.data.message.toLowerCase().includes("otp verified")) {
          showSuccessToast("OTP verified successfully");
          setPasswordStep(3);
        } else {
          showErrorToast(response.data.message || "Invalid OTP");
        }
      } else if (passwordStep === 3) {
        // Change password
        const response = await axios.post(
          "http://localhost:7000/api/employees/reset-password",
          {
            email: formData.email,
            otp: passwordForm.otp,
            newPassword: passwordForm.newPassword,
          },
          { withCredentials: true }
        );

        if (response.data.message) {
          showSuccessToast("Password changed successfully");
          setShowPasswordChange(false);
          setPasswordStep(1);
          setPasswordForm({ otp: "", newPassword: "", confirmPassword: "" });
          setPasswordErrors({});
          setOtpSent(false);
          setOtpTimer(0);
        } else {
          showErrorToast("Failed to change password");
        }
      }
    } catch (error) {
      console.error("Error in password change:", error);
      if (passwordStep === 2) {
        showErrorToast(error.response?.data?.message || "Invalid OTP. Please try again.");
      } else {
        showErrorToast(error.response?.data?.message || "Failed to change password");
      }
    } finally {
      setPasswordLoading(false);
    }
  };

  return (
    <div className="col-12">
      {/* Profile Header */}
      <div className="card bg-light customer-details-info position-relative overflow-hidden mb-3">
        <div className="card-body position-relative z-1">
          <div className="d-flex align-items-center justify-content-between mb-3 flex-wrap gap-3">
            <div className="d-flex align-items-center gap-3">
              <div className="avatar avatar-xxl rounded-circle flex-shrink-0 position-relative">
                <img
                  src={profilePicPreview || "/assets/img/vaatadefault.png"}
                  alt={formData.name || "User"}
                  className="img-fluid rounded-circle border border-white border-2"
                  style={{ width: "80px", height: "80px", objectFit: "cover" }}
                  onError={(e) => {
                    e.currentTarget.src = "/assets/img/vaatadefault.png";
                  }}
                />
                {editMode && (
                  <div className="position-absolute bottom-0 end-0">
                    <label className="btn btn-sm btn-primary rounded-circle p-1 mb-0">
                      <i className="isax isax-camera fs-12" />
                      <input
                        type="file"
                        className="d-none"
                        accept="image/*"
                        onChange={handleProfilePicChange}
                      />
                    </label>
                  </div>
                )}
              </div>
              <div>
                <p className="text-dark fs-14 fw-medium mb-1">
                  <span className="fw-semibold">Employee ID:</span> {employeeId}
                </p>
                <h6 className="mb-1 text-capitalize">
                  {formData.name || "-"}
                  <img
                    src="/assets/img/icons/confirme.svg"
                    alt="confirmed"
                    className="ms-1"
                  />
                </h6>
              </div>
            </div>
            <div className="d-flex align-items-center gap-2">
              {/* 2FA Toggle */}
              <div className="d-flex align-items-center gap-2 me-3">
                <span className={`badge ${twoFactorEnabled ? "bg-success" : "bg-danger"}`}>
                  {twoFactorEnabled ? "2FA Enabled" : "2FA Disabled"}
                </span>
                <div className="form-check form-switch">
                  <input
                    className="form-check-input"
                    type="checkbox"
                    role="switch"
                    id="twoFactorToggle"
                    checked={twoFactorEnabled}
                    onChange={handle2FAToggle}
                    disabled={loading2FA}
                    style={{ width: "3rem", height: "1.5rem" }}
                  />
                </div>
              </div>
              {!editMode ? (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => setEditMode(true)}
                >
                  <i className="isax isax-edit-2 me-1" />
                  Edit Profile
                </button>
              ) : (
                <div className="d-flex gap-2">
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm"
                    onClick={() => {
                      setEditMode(false);
                      window.location.reload();
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={handleSubmit}
                    disabled={loading}
                  >
                    {loading ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Personal Details */}
      <div className="card shadow-sm mb-3 bg-white">
        <div className="card-header bg-cust-vaata text-white fw-semibold">
          Personal Details
        </div>
        <div className="card-body border-0 shadow-none">
          <div className="row">
            <div className="col-md-3 mb-4">
              <div className="mb-1 fs-14 d-flex align-items-center">
                <i className="isax isax-sms text-danger fs-14 me-2" />
                <small className="text-muted d-block">Email</small>
              </div>
              {editMode ? (
                <input
                  type="email"
                  className="form-control"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                />
              ) : (
                <p className="fw-semibold text-black mb-0">
                  {formData.email ? <a href={`mailto:${formData.email}`}>{formData.email}</a> : "-"}
                </p>
              )}
            </div>
            <div className="col-md-3 mb-4">
              <div className="mb-1 fs-14 d-flex align-items-center">
                <i className="isax isax-call text-success fs-14 me-2" />
                <small className="text-muted d-block">Phone</small>
              </div>
              {editMode ? (
                <input
                  type="text"
                  className="form-control"
                  name="mobile"
                  value={formData.mobile}
                  onChange={handleInputChange}
                />
              ) : (
                <p className="fw-semibold text-black mb-0">{formData.mobile || "-"}</p>
              )}
            </div>
            <div className="col-md-3 mb-4">
              <div className="mb-1 fs-14 d-flex align-items-center">
                <i className="isax isax-calendar text-primary fs-14 me-2" />
                <small className="text-muted d-block">Date of Birth</small>
              </div>
              {editMode ? (
                <input
                  type="date"
                  className="form-control"
                  name="date_of_birth"
                  value={formData.date_of_birth}
                  onChange={handleInputChange}
                />
              ) : (
                <p className="fw-semibold text-black mb-0">
                  {formData.date_of_birth
                    ? new Date(formData.date_of_birth).toLocaleDateString()
                    : "-"}
                </p>
              )}
            </div>
            <div className="col-md-3 mb-4">
              <div className="mb-1 fs-14 d-flex align-items-center">
                <i className="isax isax-buildings text-info fs-14 me-2" />
                <small className="text-muted d-block">City</small>
              </div>
              {editMode ? (
                <input
                  type="text"
                  className="form-control"
                  name="city"
                  value={formData.city}
                  onChange={handleInputChange}
                />
              ) : (
                <p className="fw-semibold text-black mb-0">{formData.city || "-"}</p>
              )}
            </div>
            <div className="col-md-3">
              <div className="mb-1 fs-14 d-flex align-items-center">
                <i className="isax isax-map text-success fs-14 me-2" />
                <small className="text-muted d-block">State</small>
              </div>
              {editMode ? (
                <input
                  type="text"
                  className="form-control"
                  name="state"
                  value={formData.state}
                  onChange={handleInputChange}
                />
              ) : (
                <p className="fw-semibold text-black mb-0">{formData.state || "-"}</p>
              )}
            </div>
            <div className="col-md-3">
              <div className="mb-1 fs-14 d-flex align-items-center">
                <i className="isax isax-location text-warning fs-14 me-2" />
                <small className="text-muted d-block">Location</small>
              </div>
              {editMode ? (
                <input
                  type="text"
                  className="form-control"
                  name="address"
                  value={formData.address}
                  onChange={handleInputChange}
                />
              ) : (
                <p className="fw-semibold text-black mb-0">
                  {formData.address ? `${formData.address} ${formData.pin_code || ""}` : "-"}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>


      {/* Password Change Section */}
      <div className="card shadow-sm mb-3 bg-white">
        <div className="card-header bg-cust-vaata text-white fw-semibold">
          Change Password
        </div>
        <div className="card-body">
          <div className="d-flex align-items-center justify-content-between flex-wrap gap-3">
            <div className="d-flex align-items-center">
              <div className="avatar avatar-lg border bg-light me-3 flex-shrink-0">
                <i className="isax isax-lock-circle text-dark fs-24 d-flex align-items-center justify-content-center h-100" />
              </div>
              <div>
                <h6 className="fs-16 fw-semibold mb-1">Password</h6>
                <p className="fs-14 text-muted mb-0">
                  Change your password with email verification for security
                </p>
              </div>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                setShowPasswordChange(true);
                setPasswordStep(1);
                setPasswordForm({ otp: "", newPassword: "", confirmPassword: "" });
                setPasswordErrors({});
                setOtpSent(false);
                setOtpTimer(0);
              }}
            >
              <i className="isax isax-edit me-1" />
              Change Password
            </button>
          </div>
        </div>
      </div>

      {/* Password Change Modal */}
      {showPasswordChange && (
        <>
          <div
            className="modal-backdrop fade show"
            style={{ zIndex: 1040 }}
            onClick={() => {
              setShowPasswordChange(false);
              setPasswordStep(1);
              setPasswordForm({ otp: "", newPassword: "", confirmPassword: "" });
              setPasswordErrors({});
              setOtpSent(false);
              setOtpTimer(0);
            }}
          ></div>
          <div
            className="modal fade show"
            style={{ display: "block", zIndex: 1050 }}
            tabIndex="-1"
            role="dialog"
          >
            <div className="modal-dialog modal-dialog-centered" role="document">
              <div className="modal-content">
                <div className="modal-header">
                  <h5 className="modal-title fw-semibold">
                    {passwordStep === 1 && "Request OTP"}
                    {passwordStep === 2 && "Verify OTP"}
                    {passwordStep === 3 && "Change Password"}
                  </h5>
                  <button
                    type="button"
                    className="btn-close"
                    onClick={() => {
                      setShowPasswordChange(false);
                      setPasswordStep(1);
                      setPasswordForm({ otp: "", newPassword: "", confirmPassword: "" });
                      setPasswordErrors({});
                      setOtpSent(false);
                      setOtpTimer(0);
                    }}
                  ></button>
                </div>
                <form onSubmit={handlePasswordChangeSubmit}>
                  <div className="modal-body">
                    {passwordStep === 1 && (
                      <div>
                        <p className="text-muted mb-3">
                          We'll send a verification code to your email: <strong>{formData.email}</strong>
                        </p>
                        <button
                          type="button"
                          className="btn btn-primary w-100"
                          onClick={handleSendOTP}
                          disabled={passwordLoading || otpTimer > 0}
                        >
                          {passwordLoading ? (
                            <>
                              <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                              Sending...
                            </>
                          ) : otpTimer > 0 ? (
                            `Resend OTP in ${otpTimer}s`
                          ) : (
                            <>
                              <i className="isax isax-send-2 me-2" />
                              Send OTP to Email
                            </>
                          )}
                        </button>
                      </div>
                    )}

                    {passwordStep === 2 && (
                      <div>
                        <p className="text-muted mb-3">
                          Enter the 6-digit OTP sent to <strong>{formData.email}</strong>
                        </p>
                        <div className="mb-3">
                          <label className="form-label fw-semibold">
                            OTP <span className="text-danger">*</span>
                          </label>
                          <input
                            type="text"
                            className={`form-control ${passwordErrors.otp ? "is-invalid" : ""}`}
                            name="otp"
                            value={passwordForm.otp}
                            onChange={handlePasswordInputChange}
                            maxLength={6}
                            placeholder="Enter 6-digit OTP"
                            required
                          />
                          {passwordErrors.otp && (
                            <div className="invalid-feedback">{passwordErrors.otp}</div>
                          )}
                        </div>
                        <div className="d-flex gap-2">
                          <button
                            type="button"
                            className="btn btn-outline-secondary flex-fill"
                            onClick={() => setPasswordStep(1)}
                          >
                            Back
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline-primary flex-fill"
                            onClick={handleResendOTP}
                            disabled={otpTimer > 0}
                          >
                            {otpTimer > 0 ? `Resend in ${otpTimer}s` : "Resend OTP"}
                          </button>
                        </div>
                      </div>
                    )}

                    {passwordStep === 3 && (
                      <div>
                        <p className="text-muted mb-3">
                          Create a new password for your account
                        </p>
                        <div className="mb-3">
                          <label className="form-label fw-semibold">
                            New Password <span className="text-danger">*</span>
                          </label>
                          <input
                            type="password"
                            className={`form-control ${passwordErrors.newPassword ? "is-invalid" : ""}`}
                            name="newPassword"
                            value={passwordForm.newPassword}
                            onChange={handlePasswordInputChange}
                            required
                            placeholder="Enter new password (min 6 characters)"
                          />
                          {passwordErrors.newPassword && (
                            <div className="invalid-feedback">{passwordErrors.newPassword}</div>
                          )}
                          <small className="text-muted">
                            Password must be at least 6 characters long
                          </small>
                        </div>
                        <div className="mb-3">
                          <label className="form-label fw-semibold">
                            Confirm Password <span className="text-danger">*</span>
                          </label>
                          <input
                            type="password"
                            className={`form-control ${passwordErrors.confirmPassword ? "is-invalid" : ""}`}
                            name="confirmPassword"
                            value={passwordForm.confirmPassword}
                            onChange={handlePasswordInputChange}
                            required
                            placeholder="Confirm your new password"
                          />
                          {passwordErrors.confirmPassword && (
                            <div className="invalid-feedback">{passwordErrors.confirmPassword}</div>
                          )}
                        </div>
                        <button
                          type="button"
                          className="btn btn-outline-secondary w-100 mb-2"
                          onClick={() => setPasswordStep(2)}
                        >
                          Back
                        </button>
                      </div>
                    )}
                  </div>
                  {(passwordStep === 2 || passwordStep === 3) && (
                    <div className="modal-footer">
                      <button
                        type="button"
                        className="btn btn-outline-secondary"
                        onClick={() => {
                          setShowPasswordChange(false);
                          setPasswordStep(1);
                          setPasswordForm({ otp: "", newPassword: "", confirmPassword: "" });
                          setPasswordErrors({});
                          setOtpSent(false);
                          setOtpTimer(0);
                        }}
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="btn btn-primary"
                        disabled={passwordLoading}
                      >
                        {passwordLoading ? (
                          <>
                            <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                            {passwordStep === 2 ? "Verifying..." : "Changing..."}
                          </>
                        ) : (
                          passwordStep === 2 ? "Verify OTP" : "Change Password"
                        )}
                      </button>
                    </div>
                  )}
                </form>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default AccountSettings;
