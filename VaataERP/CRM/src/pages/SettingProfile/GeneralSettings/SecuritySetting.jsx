import React, { useState, useEffect } from "react";
import axios from "axios";
import { showSuccessToast, showErrorToast } from "../../../utils/customToast";

const SecuritySetting = () => {
  const [userData, setUserData] = useState(null);
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [loading2FA, setLoading2FA] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);

  // Password change form
  const [passwordForm, setPasswordForm] = useState({
    oldPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [passwordErrors, setPasswordErrors] = useState({});
  const [showPasswordModal, setShowPasswordModal] = useState(false);

  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const storedData = JSON.parse(localStorage.getItem("data")) || {};
        setUserData(storedData);
        setTwoFactorEnabled(storedData.twoFA || false);
      } catch (error) {
        console.error("Error fetching user data:", error);
      }
    };

    fetchUserData();
  }, []);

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

      // Update localStorage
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
      // Revert toggle on error
      e.target.checked = !newStatus;
    } finally {
      setLoading2FA(false);
    }
  };

  const validatePassword = () => {
    const errors = {};

    if (!passwordForm.oldPassword) {
      errors.oldPassword = "Old password is required";
    }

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

    setPasswordErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();

    if (!validatePassword()) {
      return;
    }

    setPasswordLoading(true);

    try {
      const email = userData?.email;
      if (!email) {
        showErrorToast("Email not found");
        return;
      }

      await axios.post(
        "http://localhost:7000/api/employees/change-password",
        {
          email,
          oldPassword: passwordForm.oldPassword,
          newPassword: passwordForm.newPassword,
        },
        { withCredentials: true }
      );

      showSuccessToast("Password changed successfully");
      setPasswordForm({
        oldPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
      setShowPasswordModal(false);
      setPasswordErrors({});
    } catch (error) {
      console.error("Error changing password:", error);
      showErrorToast(
        error.response?.data?.message || "Failed to change password"
      );
    } finally {
      setPasswordLoading(false);
    }
  };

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

  return (
    <>
      <div className="col-12">
        <div className="card shadow-sm mb-3">
          <div className="card-header bg-cust-vaata text-white fw-semibold">
            Security Settings
          </div>
          <div className="card-body">
            {/* Password Section */}
            <div className="card mb-3 border">
              <div className="card-body">
                <div className="d-flex align-items-center justify-content-between flex-wrap gap-3">
                  <div className="d-flex align-items-center">
                    <div className="avatar avatar-lg border bg-light me-3 flex-shrink-0">
                      <i className="isax isax-lock-circle text-dark fs-24 d-flex align-items-center justify-content-center h-100" />
                    </div>
                    <div>
                      <h6 className="fs-16 fw-semibold mb-1">Password</h6>
                      <p className="fs-14 text-muted mb-0">
                        Set a unique password to secure your account
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => setShowPasswordModal(true)}
                  >
                    <i className="isax isax-edit me-1" />
                    Change Password
                  </button>
                </div>
              </div>
            </div>

            {/* Two Factor Authentication Section */}
            <div className="card mb-3 border">
              <div className="card-body">
                <div className="d-flex align-items-center justify-content-between flex-wrap gap-3">
                  <div className="d-flex align-items-center">
                    <div className="avatar avatar-lg border bg-light me-3 flex-shrink-0">
                      <i className="isax isax-security-safe text-dark fs-24 d-flex align-items-center justify-content-center h-100" />
                    </div>
                    <div>
                      <h6 className="fs-16 fw-semibold mb-1">Two Factor Authentication</h6>
                      <p className="fs-14 text-muted mb-0">
                        {twoFactorEnabled
                          ? "Two Factor Authentication is enabled. You'll receive OTP on login."
                          : "Enable Two Factor Authentication for additional security."}
                      </p>
                    </div>
                  </div>
                  <div className="d-flex align-items-center gap-3">
                    <span
                      className={`badge ${twoFactorEnabled ? "bg-success" : "bg-danger"}`}
                    >
                      {twoFactorEnabled ? "Enabled" : "Disabled"}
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
                        style={{
                          width: "3.5rem",
                          height: "1.75rem",
                          cursor: loading2FA ? "not-allowed" : "pointer"
                        }}
                      />
                      {loading2FA && (
                        <span className="spinner-border spinner-border-sm ms-2" role="status">
                          <span className="visually-hidden">Loading...</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Password Change Modal */}
      {showPasswordModal && (
        <div
          className="modal fade show"
          style={{ display: "block", backgroundColor: "rgba(0,0,0,0.5)" }}
          tabIndex="-1"
          role="dialog"
        >
          <div className="modal-dialog modal-dialog-centered" role="document">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title fw-semibold">Change Password</h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => {
                    setShowPasswordModal(false);
                    setPasswordForm({
                      oldPassword: "",
                      newPassword: "",
                      confirmPassword: "",
                    });
                    setPasswordErrors({});
                  }}
                ></button>
              </div>
              <form onSubmit={handlePasswordChange}>
                <div className="modal-body">
                  <div className="mb-3">
                    <label className="form-label fw-semibold">
                      Old Password <span className="text-danger">*</span>
                    </label>
                    <input
                      type="password"
                      className={`form-control ${passwordErrors.oldPassword ? "is-invalid" : ""}`}
                      name="oldPassword"
                      value={passwordForm.oldPassword}
                      onChange={handlePasswordInputChange}
                      required
                      placeholder="Enter your current password"
                    />
                    {passwordErrors.oldPassword && (
                      <div className="invalid-feedback">{passwordErrors.oldPassword}</div>
                    )}
                  </div>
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
                </div>
                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => {
                      setShowPasswordModal(false);
                      setPasswordForm({
                        oldPassword: "",
                        newPassword: "",
                        confirmPassword: "",
                      });
                      setPasswordErrors({});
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
                        <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                        Changing...
                      </>
                    ) : (
                      "Change Password"
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
          <div
            className="modal-backdrop fade show"
            onClick={() => {
              setShowPasswordModal(false);
              setPasswordForm({
                oldPassword: "",
                newPassword: "",
                confirmPassword: "",
              });
              setPasswordErrors({});
            }}
          ></div>
        </div>
      )}
    </>
  );
};

export default SecuritySetting;
