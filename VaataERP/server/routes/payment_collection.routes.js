const express = require("express");
const router = express.Router();

const {
    createPayment,
    getAllPayments,
    deletePayment
} = require("../controllers/payment_collection.controller");

const { createPaymentValidation } = require("../validations/payment_collection.validation");
const validate = require("../middlewares/validation.middleware");
const { requireAuth } = require("../middlewares/authentication.middleware");
const upload = require("../middlewares/multer.middleware");
const compressImageMiddleware = require("../middlewares/compressImage.middleware");

// GET all payments
router.get("/", requireAuth, getAllPayments);

// CREATE payment
router.post(
    "/create",
    requireAuth,
    upload.single("payment_proof"),
    compressImageMiddleware,
    createPayment
);

// DELETE payment
router.delete("/:id", requireAuth, deletePayment);

module.exports = router;
