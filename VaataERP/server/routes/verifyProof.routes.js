// /routes/proof.routes.js
const express = require("express");
const {
  createProof,
  getAllProofs,
  getProofById,
  updateProof,
  deleteProof,
} = require("../controllers/verifyProof.controller.js");

const { requireAuth, requirePermission } = require("../middlewares/authentication.middleware.js");
const router = express.Router();

router.post("/create", requireAuth, requirePermission("verifyProof", "create"), createProof);
router.get("/getall", requireAuth, requirePermission("verifyProof", "read"), getAllProofs);
router.get("/get/:id", requireAuth, requirePermission("verifyProof", "read"), getProofById);
router.put("/update/:id", requireAuth, requirePermission("verifyProof", "update"), updateProof);
router.delete("/delete/:id", requireAuth, requirePermission("verifyProof", "delete"), deleteProof);

module.exports = router;
