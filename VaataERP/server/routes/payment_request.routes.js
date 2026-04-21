const express = require("express");
const router = express.Router();

const {
    createRequest,
    getAllRequests,
    approveRequest,
    rejectRequest,
    getRequestStats
} = require("../controllers/payment_request.controller");

const { requireAuth } = require("../middlewares/authentication.middleware");
const upload = require("../middlewares/multer.middleware");
const compressImageMiddleware = require("../middlewares/compressImage.middleware");

// GET stats summary
router.get("/stats/summary", requireAuth, getRequestStats);

// GET all requests
router.get("/", requireAuth, getAllRequests);

// CREATE request
router.post(
    "/create",
    requireAuth,
    upload.single("payment_proof"),
    compressImageMiddleware,
    createRequest
);

// APPROVE
router.put("/:id/approve", requireAuth, approveRequest);

// REJECT
router.put("/:id/reject", requireAuth, rejectRequest);

module.exports = router;
