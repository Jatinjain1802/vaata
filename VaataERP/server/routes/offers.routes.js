// /routes/offer.routes.js
const express = require("express");
const router = express.Router();

const validate = require("../middlewares/validation.middleware.js");
const {
  offerIdParamValidation,
  createOfferValidation,
  updateOfferValidation,
} = require("../validations/offers.validation.js");

const {
  requireAuth,
  isSuperAdmin,
  requirePermission,
} = require("../middlewares/authentication.middleware.js");

const {
  createOffer,
  getAllOffers,
  getOfferById,
  updateOffer,
  deleteOffer,
  updateStatus,
} = require("../controllers/offers.controller.js");


const check = (req, res, next) => {
  console.log('comes here');
  next();
};
// Create new offer
router.post(
  "/create",
  createOfferValidation,
  validate,
  check,
  requireAuth,
  requirePermission("offers", "create"),
  createOffer
);

// Get all offers
router.get(
  "/get",
  validate,
  requireAuth,
  requirePermission("offers", "read"),
  getAllOffers
);

// Get single offer
router.get(
  "/get/:id",
  offerIdParamValidation,
  validate,
  requireAuth,
  requirePermission("offers", "read"),
  getOfferById
);

// Update offer
router.put(
  "/update/:id",
  offerIdParamValidation,
  updateOfferValidation,
  validate,
  requireAuth,
  requirePermission("offers", "update"),
  updateOffer
);
router.put(
  "/update/status/:id",
  offerIdParamValidation,
  updateOfferValidation,
  validate,
  requireAuth,
  requirePermission("offers", "update"),
  updateStatus
);

// Delete offer
router.delete(
  "/delete/:id",
  offerIdParamValidation,
  validate,
  requireAuth,
  requirePermission("offers", "delete"),
  deleteOffer
);

module.exports = router;