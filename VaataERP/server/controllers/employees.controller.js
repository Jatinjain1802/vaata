//employees.controller
const Employee = require("../models/employees.model.js");
const Role = require("../models/roles.model.js");
const RolePermission = require("../models/role_permissions.model.js");
const db = require("../config/db.js");
const { comparePassword, hashPassword } = require("../utils/password.js");
const { createToken } = require("../utils/token.js");
const { sendOTPEmail, sendPasswordChangedEmail, sendCredentialEmail, sendOTP2FA } = require("../utils/email.js");
const Notification = require("../models/notification.model.js");
const fcmService = require("../services/fcmService.js");

const DEVICE_BOUND_ROLES = ["sales agent", "delivery agent"];

const createEmployee = async (req, res) => {
  try {
    const { name, email, password, mobile, role } = req.body;

    // Check if role exists
    const roleExists = await Role.getByName(role);
    if (roleExists.length === 0) {
      return res.status(400).json({ message: "Invalid role name" });
    }

    // Check if email already exists
    const emailExists = await Employee.getByEmail(email);
    if (emailExists.length > 0) {
      return res.status(400).json({ message: "Email already exists" });
    }

    // Hash password
    const hashedPassword = await hashPassword(password);

    // Create employee and get insertId
    const newEmployee = await Employee.create({
      name,
      email,
      password: hashedPassword,
      mobile,
      role,
      role_id: roleExists[0].id,
    });

    res.status(201).json({
      message: "Employee created successfully",
      employeeId: newEmployee.id,
    });

    // Send Welcome Notification (Async - don't block response)
    if (DEVICE_BOUND_ROLES.includes(role.toLowerCase())) {
      (async () => {
        try {
          const notificationTitle = "Welcome to Vaata";
          const notificationBody = "Please change your password and complete your profile details";

          // 1. Create DB Notification (so they see it in-app history)
          await Notification.createDeviceNotification({
            employee_id: newEmployee.id,
            title: notificationTitle,
            message: notificationBody,
            type: "info",
            entity_id: newEmployee.id,
            entity_type: "employee"
          });

          // 2. Try sending Push Notification (if tokens exist)
          const tokens = await Notification.getFCMTokens(newEmployee.id);
          if (tokens && tokens.length > 0) {
            await fcmService.sendMulticastNotification(tokens, {
              title: notificationTitle,
              body: notificationBody
            }, {
              type: "info",
              entity_id: String(newEmployee.id),
              entity_type: "employee"
            });
          }
        } catch (notifErr) {
          console.error("Error sending welcome notification:", notifErr);
        }
      })();
    }
  } catch (err) {
    console.error("Error creating employee:", err.message);
    res.status(500).json({ message: "Internal server error" });
  }
};

//Login employee
const loginEmployee = async (req, res) => {
  try {
    const { email, password, rememberMe } = req.body;
    const deviceId = req.headers["x-device-id"] || req.body.deviceId || null;

    const [employee] = await Employee.getByEmail(email);
    if (!employee) return res.status(400).json({ message: "Invalid email" });

    // Check if account is active
    if (employee.status === 0) {
      return res.status(403).json({ message: "Access denied. Your account is inactive. Please contact administrator." });
    }


    const isMatch = await comparePassword(password, employee.password);
    if (!isMatch) return res.status(400).json({ message: "Invalid email or password" });

    // Role Restriction Check (for specific login routes)
    if (req.restrict_role) {
      console.log(`🔒 Login Restriction Check: Required '${req.restrict_role}', User has '${employee.role}'`);

      if (employee.role && employee.role.toLowerCase() !== req.restrict_role.toLowerCase()) {
        console.log("❌ Access Denied: Role mismatch");
        return res.status(403).json({ message: "Access denied: This login is restricted to " + req.restrict_role });
      }
    }

    // Fix for missing role_id
    if (!employee.role_id) {
      const roleData = await Role.getByName(employee.role);
      if (roleData.length > 0) {
        employee.role_id = roleData[0].id;
        // Update DB so next time it's there
        await Employee.update(employee.id, { role_id: employee.role_id });
      }
    }

    if (DEVICE_BOUND_ROLES.includes(employee.role.toLowerCase())) {
      if (!employee.device_id) {
        if (!deviceId) {
          return res.status(400).json({ message: "Device ID required for first login" });
        }
        await Employee.updateDeviceId(employee.id, deviceId);
        employee.device_id = deviceId;
      } else if (employee.device_id !== deviceId) {
        return res.status(403).json({ message: "Login not allowed from this device" });
      }
    }

    if (employee.two_factor_enabled) {
      // Generate OTP
      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      const otpExpiry = new Date(Date.now() + 10 * 60 * 1000);

      await Employee.updateOTP(employee.id, otp, otpExpiry);

      // Send OTP to email
      await sendOTP2FA(email, otp);

      return res.status(200).json({
        message: "OTP sent to your email for verification",
        twoFactorRequired: true,
        userId: employee.id
      });
    } else {
      // Direct login if 2FA disabled
      const token = createToken({
        id: employee.id,
        employee_id: employee.id,
        name: employee.name,
        email: employee.email,
        role: employee.role,
        role_id: employee.role_id,
      },
        rememberMe,
      );

      res.cookie("token", token, {
        httpOnly: false,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        // maxAge: 24 * 60 * 60 * 1000,
        maxAge: rememberMe
          ? 30 * 24 * 60 * 60 * 1000 // 30 din
          : 24 * 60 * 60 * 1000     // 1 din
      });

      const module_permissions = await RolePermission.getModulesWithPermissionsByRole(employee.role_id);
      const accessible_modules = module_permissions.map(p => p.module);

      return res.status(200).json({
        message: "Login successful",
        twoFactorRequired: false,
        user: {
          id: employee.id,
          name: employee.name,
          email: employee.email,
          role: employee.role,
          device_id: employee.device_id,
          biometric: employee.biometric_enabled,
          twoFA: employee.two_factor_enabled,
          accessible_modules,
          module_permissions,
          token,
        },
      });
    }
  } catch (err) {
    console.error("2FA Login Error:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
};

//update biometric on off Status
const biometricStatus = async (req, res) => {
  try {
    const id = req.user.id;
    let { status } = req.body;

    // convert to 0 or 1
    status =
      status === true || status === "true" || status === 1 || status === "1"
        ? 1
        : 0;

    await Employee.updateBiometric(id, status);

    res.json({ message: `biometric ${status ? "enabled" : "disabled"}` });
  } catch (err) {
    res.status(500).json({ message: "Error updating biometric" });
  }
};



//Logut employee
const logoutEmployee = (req, res) => {
  try {
    res.clearCookie("token", {
      httpOnly: false,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
    });

    return res.status(200).json({
      success: true,
      message: "Logged out successfully",
    });
  } catch (error) {
    console.error("Logout error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error during logout",
    });
  }
};

// Forgot Password - Send OTP, ResendOTP  - Send OTP
const OTPSender = async (req, res) => {
  try {
    const { email } = req.body;

    // Check user existence
    const [user] = await Employee.getByEmail(email);
    if (!user) {
      return res.status(400).json({ message: "Email not found" });
    }

    // Generate OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 min expiry

    // Save OTP in DB
    await Employee.updateOTP(user.id, otp, otpExpiry);

    // Send OTP via email
    await sendOTPEmail(email, otp);

    return res.status(200).json({ message: "OTP sent to your email" });
  } catch (err) {
    console.error("Forgot Password Error:", err);
    res.status(500).json({ message: "Internal server error" });
  }
};

// Send Credentials 
const CredentialSender = async (req, res) => {
  try {
    const { email, text } = req.body;

    if (!email || !text) {
      return res.status(400).json({ message: "Recipient email and text are required" });
    }

    // Check user existence
    const [user] = await Employee.getByEmail(email);
    if (!user) {
      return res.status(400).json({ message: "Email not found" });
    }

    await sendCredentialEmail(email, text);

    return res.status(200).json({ message: "Credentials sent successfully" });
  } catch (err) {
    console.error("Credential Sender Error:", err);
    res.status(500).json({ message: "Internal server error" });
  }
};

// Verify forgot-password OTP
const verifyOTP = async (req, res) => {
  try {
    const { email, otp } = req.body;

    const [user] = await Employee.getByEmail(email);
    if (!user) return res.status(400).json({ message: "Invalid email" });

    // Validate OTP and expiry
    if (user.otp !== otp || new Date() > new Date(user.otp_expiry)) {
      return res.status(400).json({ message: "Invalid or expired OTP" });
    }

    return res.status(200).json({ message: "OTP verified successfully" });
  } catch (err) {
    console.error("Verify OTP Error:", err);
    res.status(500).json({ message: "Internal server error" });
  }
};

// Reset Password
const resetPassword = async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;

    const [user] = await Employee.getByEmail(email);
    if (!user) return res.status(400).json({ message: "Invalid email" });

    // Check OTP validity again for safety
    if (user.otp !== otp || new Date() > new Date(user.otp_expiry)) {
      return res.status(400).json({ message: "Invalid or expired OTP" });
    }

    // Hash and update password
    const hashed = await hashPassword(newPassword);
    await Employee.updatePassword(user.id, hashed);

    // Clear OTP after reset
    await Employee.clearOTP(user.id);

    try {
      await sendPasswordChangedEmail(email);
      res.json({ message: "Password reset and email sent" });
    } catch {
      res.json({ message: "Password reset, but email failed" });
    }
  } catch (err) {
    console.error("Reset Password Error:", err);
    res.status(500).json({ message: "Internal server error" });
  }
};


// Forgot Password - Send OTP, ResendOTP  - Send OTP
const twoFAOTPSender = async (req, res) => {
  try {
    const { email } = req.body;

    // Check user existence
    const [user] = await Employee.getByEmail(email);
    if (!user) {
      return res.status(400).json({ message: "Email not found" });
    }

    // Generate OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 min expiry

    // Save OTP in DB
    await Employee.updateOTP(user.id, otp, otpExpiry);

    // Send OTP via email
    await sendOTP2FA(email, otp);

    return res.status(200).json({ message: "OTP sent to your email" });
  } catch (err) {
    console.error("Forgot Password Error:", err);
    res.status(500).json({ message: "Internal server error" });
  }
};


//verify Two Factor OTP
const verifyTwoFactorOTP = async (req, res) => {
  try {
    const { email, otp } = req.body;

    const [employee] = await Employee.getByEmail(email);
    if (!employee) return res.status(400).json({ message: "Invalid email" });

    if (employee.otp !== otp || new Date() > new Date(employee.otp_expiry)) {
      return res.status(400).json({ message: "Invalid or expired OTP" });
    }

    // Clear OTP
    await Employee.clearOTP(employee.id);

    // Create token
    const token = createToken({
      id: employee.id,
      name: employee.name,
      email: employee.email,
      role: employee.role,
      role_id: employee.role_id,
    });

    res.cookie("token", token, {
      httpOnly: false,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 24 * 60 * 60 * 1000,
    });

    const module_permissions = await RolePermission.getModulesWithPermissionsByRole(employee.role_id);
    const accessible_modules = module_permissions.map(p => p.module);

    return res.status(200).json({
      message: "Login successful",
      user: {
        id: employee.id,
        name: employee.name,
        email: employee.email,
        role: employee.role,
        device_id: employee.device_id,
        token,
        accessible_modules,
        module_permissions,
      },
    });
  } catch (err) {
    console.error("Verify 2FA OTP Error:", err);
    res.status(500).json({ message: "Internal server error" });
  }
};

//update Two Factor Status
const updateTwoFactorStatus = async (req, res) => {
  try {
    const id = req.user.id;
    let { status } = req.body;

    // convert to 0 or 1
    status = (status === true || status === "true" || status === 1 || status === "1") ? 1 : 0;

    await Employee.updateTwoFactor(id, status);

    res.json({ message: `Two-factor ${status ? "enabled" : "disabled"}` });
  } catch (err) {
    res.status(500).json({ message: "Error updating two factor" });
  }
};


const getAllEmployees = async (req, res) => {
  try {

    const limit = req.query.limit ? parseInt(req.query.limit) : null;
    const offset = req.query.offset ? parseInt(req.query.offset) : null;

    const details = await Employee.getAll(limit, offset);
    res.status(200).json(details);
  } catch (err) {
    console.error("Error fetching employee:", err.message);
    res.status(500).json({ message: err.message });
  }
};

const getEmployeeById = async (req, res) => {
  try {
    const { id } = req.params;

    // Fetch employee
    const employee = await Employee.getById(id);

    if (!employee || employee.length === 0) {
      return res.status(404).json({ message: "Employee not found" });
    }

    // Remove sensitive fields
    const emp = employee[0];
    delete emp.password;
    delete emp.otp;
    delete emp.otp_expiry;

    res.status(200).json({
      message: "Employee fetched successfully",
      data: emp
    });
  } catch (err) {
    console.error("Error fetching employee by ID:", err);
    res.status(500).json({ message: "Internal server error" });
  }
};


const updateById = async (req, res) => {
  try {
    const { id } = req.params;

    // Start with body fields
    const updates = { ...req.body };
    // If still nothing, return error
    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ message: "No fields provided for update" });
    }

    // Handle password hashing
    if (updates.password) {
      updates.password = await hashPassword(updates.password);
    }

    // Always update updated_at
    updates.updated_at = new Date();

    await Employee.update(id, updates);

    res.status(200).json({ message: "Employee updated successfully" });
  } catch (err) {
    console.error("Error updating employees table:", err.message);
    res.status(500).json({ message: err.message });
  }
};

const deleteById = async (req, res) => {
  try {
    const id = req.params.id;

    const current = await Employee.getById(id);
    if (current.length === 0) {
      return res.status(404).json({ message: "employee not found" });
    }

    const result = await Employee.delete(id);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "employee not found" });
    }

    res.json({ message: "employee deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};



// Remove Device ID
const removeDeviceId = async (req, res) => {
  try {
    const { id } = req.params;
    console.log("Remove Device ID - Employee ID:", id);

    // Check if employee exists
    const employee = await Employee.getById(id);
    if (!employee || employee.length === 0) {
      console.log("Remove Device ID - Employee not found:", id);
      return res.status(404).json({ success: false, message: "Employee not found" });
    }

    const currentDeviceId = employee[0].device_id;
    console.log("Remove Device ID - Current Device ID:", currentDeviceId);

    // Remove device_id by setting it to NULL
    await db.query(
      "UPDATE employees SET device_id = NULL, updated_at = NOW() WHERE id = ? AND is_deleted = 0",
      [id]
    );

    console.log("Remove Device ID - Successfully removed device ID for employee:", id);

    return res.status(200).json({
      success: true,
      message: "Device ID removed successfully",
      data: { id, previous_device_id: currentDeviceId }
    });
  } catch (err) {
    console.error("Error removing device ID:", err);
    return res.status(500).json({ success: false, message: err.message || "Internal server error" });
  }
};

// Switch status (Active <-> Inactive)
const switchStatus = async (req, res) => {
  try {
    const { id } = req.params;

    // Pehle employee ka record le lo
    const employee = await Employee.getById(id);

    if (!employee || employee.length === 0) {
      return res.status(404).json({ success: false, message: "Employee not found" });
    }

    const currentStatus = employee[0].status; // 1 ya 0
    const newStatus = currentStatus === 1 ? 0 : 1;

    // Status update karo
    await Employee.updateStatus(id, newStatus);

    return res.json({
      success: true,
      message: `Employee status updated successfully`,
      data: { id, old_status: currentStatus, new_status: newStatus }
    });
  } catch (err) {
    console.error("Error switching employee status:", err);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// Change Password
const changePassword = async (req, res) => {
  try {
    const { email, oldPassword, newPassword } = req.body;

    // Use email from authenticated user if available, otherwise from body
    const userEmail = req.user?.email || email;

    // Validate input
    if (!userEmail || !oldPassword || !newPassword) {
      return res.status(400).json({ message: "Email, old password, and new password are required" });
    }

    // Check if employee exists
    const [employee] = await Employee.getByEmail(userEmail);
    if (!employee) {
      return res.status(400).json({ message: "Invalid email" });
    }

    // Check if password field exists and is valid
    if (!employee.password) {
      console.error("Employee password field is missing for email:", userEmail);
      return res.status(500).json({ message: "Password field not found" });
    }

    // Check if password hash is valid (bcrypt hashes start with $2a$, $2b$, or $2y$)
    if (!employee.password) {
      console.error("Invalid password hash format for email:", userEmail);
      return res.status(500).json({ message: "Invalid password format" });
    }

    // Trim passwords to remove any whitespace
    const trimmedOldPassword = oldPassword.trim();
    const trimmedNewPassword = newPassword.trim();

    // Verify old password
    const isMatch = await comparePassword(trimmedOldPassword, employee.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Old password is incorrect" });
    }

    // Check if new password is same as old password
    const isSamePassword = await comparePassword(trimmedNewPassword, employee.password);
    if (isSamePassword) {
      return res.status(400).json({ message: "New password must be different from old password" });
    }

    // Hash new password
    const hashedPassword = await hashPassword(trimmedNewPassword);

    // Update password
    await Employee.updatePassword(employee.id, hashedPassword);

    // Create Notification and Broadcast to Socket (Only for Sales/Delivery Agents)
    if (DEVICE_BOUND_ROLES.includes((employee.role || "").toLowerCase())) {
      try {
        const notificationData = {
          title: "Password Change",
          message: `Employee ${employee.name} (ID: ${employee.employee_id || employee.id}) has changed their password.`,
          type: "info",
          entity_id: employee.id,
          entity_type: "employee",
        };

        await Notification.create(notificationData);

        if (req.io) {
          req.io.emit("new_profile_update", notificationData);
        }
      } catch (notifErr) {
        console.error("Error creating password change notification:", notifErr);
      }
    }

    // Send email notification
    try {
      await sendPasswordChangedEmail(userEmail);
      return res.status(200).json({ message: "Password changed successfully. Email notification sent." });
    } catch (emailErr) {
      console.error("Email sending error:", emailErr);
      return res.status(200).json({ message: "Password changed successfully, but email notification failed" });
    }
  } catch (err) {
    console.error("Change Password Error:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
};


module.exports = {
  createEmployee,
  loginEmployee,
  logoutEmployee,
  OTPSender,
  verifyOTP,
  resetPassword,
  verifyTwoFactorOTP,
  getAllEmployees,
  getEmployeeById,
  updateById,
  updateTwoFactorStatus,
  deleteById,
  CredentialSender,
  twoFAOTPSender,
  biometricStatus,
  switchStatus,
  changePassword,
  removeDeviceId
};