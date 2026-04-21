//authentication.middleware.js
const jwt = require("jsonwebtoken");
const RoleModulePermission = require("../models/role_module_permissions.model.js");

//login required
const requireAuth = (req, res, next) => {
  let token = req.cookies?.token;
  if (!token && req.headers.authorization) {
    const parts = req.headers.authorization.split(" ");
    if (parts.length === 2 && parts[0] === "Bearer") {
      token = parts[1];
    }
  }

  if (!token) {
    console.log(" [AUTH] Unauthorized: No token provided for", req.url);
    return res.status(401).json({ message: "Unauthorized: No token provided" });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    console.error("[JWT Error]", err.message);
    return res
      .status(401)
      .json({ message: "Unauthorized: Invalid or expired token" });
  }
};


//Super Admin required
const isSuperAdmin = (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: "Unauthorized: No user found" });
    }

    // Check role
    if (req.user.role !== "super admin") {
      return res.status(403).json({ message: "Forbidden: Super Admin only" });
    }
    next();
  } catch (error) {
    console.error("SuperAdmin Middleware Error:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

// Agent required (sales or delivery agents)
const isAgent = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ message: "Unauthorized: No user found" });
  }

  // normalize role (replace spaces with underscores, lowercase)
  const normalizedRole = req.user.role.toLowerCase().replace(/\s+/g, "_");

  if (["sales_agent", "delivery_agent"].includes(normalizedRole)) {
    return next();
  }

  return res.status(403).json({ message: "Forbidden: Agent access only" });
};

// Manager required (SM/ASM/Level3 etc.)
const isManager = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ message: "Unauthorized: No user found" });
  }

  const normalizedRole = req.user.role.toLowerCase().replace(/\s+/g, "_");

  if (["sales_manager", "asm", "level_3"].includes(normalizedRole)) {
    return next();
  }
  return res.status(403).json({ message: "Forbidden: Manager access only" });
};

// Require module CRUD permission
const requirePermission = (moduleName, action) => {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Unauthorized: No user found" });
      }
      // Super Admin bypass
      if (req.user.role && (req.user.role.toLowerCase() === "super admin" || req.user.role.toLowerCase() === "admin")) {
        return next();
      }
      const roleId = req.user.role_id || req.user.roleId || req.user.roleID; // tolerate different token fields
      const moduleKey = String(moduleName).toLowerCase();
      
      console.log(`[AUTH] Checking permission for RoleID: ${roleId}, Module: ${moduleKey}, Action: ${action}`);

      if (!roleId) {
        return res.status(400).json({ message: "User token missing role id" });
      }
      
      const perm = await RoleModulePermission.getOne(roleId, moduleKey);
      console.log(`[AUTH] Permission found:`, !!perm);
      if (!perm) {
        return res.status(403).json({ message: "Forbidden: Permission not configured" });
      }
      const actionKey = String(action).toLowerCase();
      const flagMap = {
        create: "can_create",
        read: "can_read",
        update: "can_update",
        delete: "can_delete",
      };
      const flagField = flagMap[actionKey];
      if (!flagField) {
        return res.status(500).json({ message: "Invalid permission action" });
      }
      if (perm[flagField] !== 1) {
        return res.status(403).json({ message: `Forbidden: ${actionKey} denied for ${moduleKey}` });
      }
      return next();
    } catch (error) {
      console.error("requirePermission Error:", error);
      return res.status(500).json({ message: "Internal Server Error" });
    }
  };
};

module.exports = { requireAuth, isSuperAdmin, isAgent, isManager, requirePermission };
