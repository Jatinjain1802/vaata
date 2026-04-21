// /controllers/offer.controller.js
const Offer = require("../models/offers.model.js");
const db = require("../config/db");


const createOffer = async (req, res) => {
  try {
    console.log(req.body);
    const data = { ...req.body };

    // If bundle_details is sent as object/array, stringify before saving
    if (data.bundle_details && typeof data.bundle_details !== "string") {
      data.bundle_details = JSON.stringify(data.bundle_details);
    }

    const offerId = await Offer.create(data);
    res.status(201).json({ message: "Offer created", offerId });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
const checkAndInactiveOffers = async (req, res) => {
  try {
    // Fetch all non-deleted offers
    const [offers] = await db.query(`
      SELECT id, title, start_date, end_date, status 
      FROM offers 
      WHERE is_deleted = 0
    `);

    const today = new Date();
    let updatedCount = 0;

    for (const offer of offers) {
      const startDate = offer.start_date ? new Date(offer.start_date) : null;
      const endDate = offer.end_date ? new Date(offer.end_date) : null;

      // Set times for accurate comparison
      if (startDate) startDate.setHours(0, 0, 0, 0);
      if (endDate) endDate.setHours(23, 59, 59, 999);

      let shouldDeactivate = false;

      // Case 1: Offer has expired (Now > End Date 23:59:59)
      if (endDate && endDate < today && offer.status === "Active") {
        shouldDeactivate = true;
      }

      // Case 2: Offer start_date is in future (Start Date 00:00:00 > Now) but still marked Active
      // actually, if start date is today, it should be active. So if Start Date > Today means future.
      // But 'today' includes time. So we should compare Start Date > Now.
      // If Start Date is "2023-10-27 00:00", and Now is "2023-10-27 12:00", Start < Now, so valid.
      // If Start Date is "2023-10-28 00:00", and Now is "2023-10-27 12:00", Start > Now, so invalid.
      if (startDate && startDate > today && offer.status === "Active") {
        shouldDeactivate = true;
      }

      if (shouldDeactivate) {
        await db.query(
          `UPDATE offers 
           SET status = 'Inactive', updated_at = NOW()
           WHERE id = ?`,
          [offer.id]
        );
        updatedCount++;
      }
    }

    // console.log(` Offers checked. ${updatedCount} offer(s) set to Inactive.`);
    return { message: `${updatedCount} offers inactivated` };
  } catch (err) {
    console.error("Error checking offers:", err.message);
    throw err;
  }
};

const getAllOffers = async (req, res) => {
  await checkAndInactiveOffers();
  try {
    const limit = req.query.limit ? parseInt(req.query.limit) : null;
    const offset = req.query.offset ? parseInt(req.query.offset) : null;

    const rows = await Offer.getAll(limit, offset);


    // Parse bundle_details JSON back
    const parsedRows = rows.map((row) => ({
      ...row,
      bundle_details: row.bundle_details ? JSON.parse(row.bundle_details) : null,
    }));


    res.json(parsedRows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const getOfferById = async (req, res) => {
  await checkAndInactiveOffers();

  try {
    const id = req.params.id;
    const offer = await Offer.getById(id);

    if (!offer) {
      return res.status(404).json({ message: "Offer not found" });
    }

    // Parse JSON
    if (offer.bundle_details) {
      offer.bundle_details = JSON.parse(offer.bundle_details);
    }

    res.json(offer);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const updateOffer = async (req, res) => {
  await checkAndInactiveOffers();

  try {
    const id = req.params.id;

    const existing = await Offer.getById(id);
    if (!existing) {
      return res.status(404).json({ message: "Offer not found" });
    }

    const updates = { ...req.body };
    if (updates.bundle_details && typeof updates.bundle_details !== "string") {
      updates.bundle_details = JSON.stringify(updates.bundle_details);
    }

    await Offer.updateById(id, updates);
    res.json({ message: "Offer updated" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const updateStatus = async (req, res) => {
  await checkAndInactiveOffers();

  try {
    const id = req.params.id;

    const existing = await Offer.getById(id);
    if (!existing) {
      return res.status(404).json({ message: "Offer not found" });
    }

    const { status } = { ...req.body };


    const result = await Offer.updateStatus(id, status);
    console.log(result);
    res.json({ result: result, message: "Offer status updated" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const deleteOffer = async (req, res) => {
  await checkAndInactiveOffers();
  try {
    const id = req.params.id;

    const existing = await Offer.getById(id);
    if (!existing) {
      return res.status(404).json({ message: "Offer not found" });
    }

    await Offer.delete(id);
    res.json({ message: "Offer deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = {
  createOffer,
  getAllOffers,
  getOfferById,
  updateOffer,
  deleteOffer,
  updateStatus
};

