const Holiday = require("../models/holiday.model");

const pad = (n) => (n < 10 ? `0${n}` : `${n}`);

// Formats a Date object as local YYYY-MM-DD (avoids UTC shift from toISOString)
const formatLocalDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(
  d.getDate()
)}`;

const generateSundays = (year, month) => {
  const sundays = [];
  const date = new Date(year, month - 1, 1);

  while (date.getMonth() === month - 1) {
    if (date.getDay() === 0) {
      sundays.push({
        // use local date parts to prevent timezone conversion which can
        // shift midnight to previous UTC day (e.g. Sunday -> Saturday)
        date: formatLocalDate(date),
        type: "holiday",
        reason: "Sunday",
        isSunday: true,
      });
    }
    date.setDate(date.getDate() + 1);
  }
  return sundays;
};

const getAllHolidaysData = async (year, month) => {
  const sundays = generateSundays(year, month);
  const holidays = await Holiday.getByMonth(year, month);
  return [...sundays, ...holidays.map((h) => ({ ...h, isSunday: false }))];
};

// API endpoint version
const getAllHolidays = async (req, res) => {
  try {
    const { year, month } = req.query;
    const now = new Date();
    const selectedYear = parseInt(year) || now.getFullYear();
    const selectedMonth = parseInt(month) || now.getMonth() + 1;

    const combined = await getAllHolidaysData(selectedYear, selectedMonth);
    res.json(combined);
  } catch (err) {
    console.error("Error in getAllHolidays:", err.message);
    res.status(500).json({ message: err.message });
  }
};


// Add or update a holiday
const addOrUpdateHoliday = async (req, res) => {
  try {
    const { date, type, reason } = req.body;

    if (!date || !type) {
      return res.status(400).json({ message: "Date and type are required" });
    }

    const result = await Holiday.upsert(date, type, reason);

    res.json({
      message: "Holiday added or updated successfully",
      data: result,
    });
  } catch (err) {
    console.error("Error in addOrUpdateHoliday:", err.message);
    res.status(500).json({ message: err.message });
  }
};

// Delete holiday
const deleteHoliday = async (req, res) => {
  try {
    const id = req.params.id;
    const deletedRows = await Holiday.delete(id);

    if (!deletedRows) {
      return res.status(404).json({ message: "Holiday not found or already deleted" });
    }

    res.json({ message: "Holiday deleted successfully" });
  } catch (err) {
    console.error("Error in deleteHoliday:", err.message);
    res.status(500).json({ message: err.message });
  }
};

module.exports = {
  addOrUpdateHoliday,
  getAllHolidays,
  getAllHolidaysData,
  deleteHoliday,
};
