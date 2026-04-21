// Utility functions for formatting data
// JATIN CODE
/**
 * Safely format a decimal number to 2 decimal places
 * Handles both string and number inputs from database
 * @param {string|number} value - The value to format
 * @returns {string} - Formatted number string
 */
const formatCurrency = (value) => {
  const numValue = Number(value || 0);
  return numValue.toFixed(2);
};

/**
 * Safely convert a value to a number
 * @param {string|number} value - The value to convert
 * @returns {number} - Converted number
 */
const toNumber = (value) => {
  return Number(value || 0);
};

/**
 * Format a price with currency symbol
 * @param {string|number} value - The value to format
 * @param {string} currency - Currency symbol (default: ₹)
 * @returns {string} - Formatted currency string
 */
const formatPrice = (value, currency = "₹") => {
  return `${currency}${formatCurrency(value)}`;
};

module.exports = {
  formatCurrency,
  toNumber,
  formatPrice,
};
// JATIN CODE ABOVE THIS LINE
