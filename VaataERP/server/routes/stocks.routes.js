
// routes/stocks.routes.js
const express = require("express");
const router = express.Router();

const {
  createStock,
  getAllStocks,
  getStocksBySalesAgent,
  updateStockTransaction,
  approveStockRequest,
  rejectStockRequest, //  added
  getPendingStockRequests,
  getStockTransactionDetails,
  deleteStockTransaction,
  getAgentStocksPaginated
} = require("../controllers/stocks.controller");
const { requireAuth, requirePermission } = require("../middlewares/authentication.middleware.js");

//  Create new stock request (PENDING)
router.post("/create", requireAuth, requirePermission("stocks", "create"), createStock);

//  Get all stock transactions
router.get("/all", requireAuth, requirePermission("stocks", "read"), getAllStocks);

//  Get stock requests by sales agent (Paginated)
router.get("/agent-paginated/:agentId", requireAuth, requirePermission("stocks", "read"), getAgentStocksPaginated);

//  Get stock requests by sales agent
router.get("/sales-agent/:sales_agent_id", requireAuth, requirePermission("stocks", "read"), getStocksBySalesAgent);

//  Get all pending stock requests (For Approval UI)
router.get("/pending", requireAuth, requirePermission("stocks", "read"), getPendingStockRequests);

//  Approve stock request (Deduct stock & update product history)
router.put("/approve/:transaction_id", requireAuth, requirePermission("stocks", "update"), approveStockRequest);

//  Reject stock request (No stock movement)
router.put("/reject/:transaction_id", requireAuth, requirePermission("stocks", "update"), rejectStockRequest);

//  Update stock request (Allowed only if status = PENDING)
router.put("/update/:transaction_id", requireAuth, requirePermission("stocks", "update"), updateStockTransaction);

router.get("/details/:transaction_id", requireAuth, requirePermission("stocks", "read"), getStockTransactionDetails);

router.delete("/delete/:id", requireAuth, requirePermission("stocks", "delete"), deleteStockTransaction);



module.exports = router;
