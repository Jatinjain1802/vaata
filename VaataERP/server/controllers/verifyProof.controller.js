// /controllers/verifyProof.controller.js
const Proof = require("../models/verifyProof.model.js");

const createProof = async (req, res) => {
  try {
    const {
      order_id,
      customer,
      delivery_agent,
      proof_uploaded,
      proof_url,
      remarks,
      status,
    } = req.body;

    // Check duplicate order_id
    const exists = await Proof.getByOrderId(order_id);
    if (exists.length > 0) {
      return res.status(409).json({ message: "Proof already exists for this order_id" });
    }

    const result = await Proof.create({
      order_id,
      customer,
      delivery_agent,
      proof_uploaded,
      proof_url,
      remarks,
      status
    });

    res.status(201).json({ message: "Proof created", proofId: result.insertId });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const getAllProofs = async (req, res) => {
  try {
    const proofs = await Proof.getAll();
    if (proofs.length === 0) {
      return res.status(404).json({ message: "No proofs found" });
    }
    res.json(proofs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const getProofById = async (req, res) => {
  try {
    const proof = await Proof.getById(req.params.id);
    if (!proof) {
      return res.status(404).json({ message: "Proof not found" });
    }
    res.json(proof);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const updateProof = async (req, res) => {
  try {
    const id = req.params.id;
    const current = await Proof.getById(id);

    if (!current) {
      return res.status(404).json({ message: "Proof not found" });
    }

    const merged = { ...current, ...req.body };

    const result = await Proof.update(id, merged);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Proof not found" });
    }

    res.json({ message: "Proof updated" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const deleteProof = async (req, res) => {
  try {
    const id = req.params.id;
    const current = await Proof.getById(id);

    if (!current) {
      return res.status(404).json({ message: "Proof not found" });
    }

    const result = await Proof.delete(id);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Proof not found" });
    }

    res.json({ message: "Proof deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = {
  createProof,
  getAllProofs,
  getProofById,
  updateProof,
  deleteProof,
};
