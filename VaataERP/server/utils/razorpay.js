// // JATIN CODE
// const Razorpay = require("razorpay");

// // Initialize Razorpay instance
// const razorpay = new Razorpay({
//   key_id: process.env.RAZORPAY_KEY_ID,
//   key_secret: process.env.RAZORPAY_KEY_SECRET,
// });

// // Create a payment order
// const createPaymentOrder = async (amount, currency = "INR", receipt = null) => {
//   try {
//     // Razorpay minimum amount is ₹1.00 (100 paise)
//     const minAmount = 1.0;
//     const finalAmount = Math.max(amount, minAmount);

//     const options = {
//       amount: Math.round(finalAmount * 100), // Razorpay expects amount in paise
//       currency,
//       receipt: receipt || `receipt_${Date.now()}`,
//       payment_capture: 1, // Auto capture payment
//     };

//     console.log(
//       `Creating Razorpay order for amount: ₹${finalAmount} (${options.amount} paise)`
//     );

//     const order = await razorpay.orders.create(options);
//     return order;
//   } catch (error) {
//     console.error("Error creating Razorpay order:", error);
//     throw error;
//   }
// };

// // Verify payment signature
// const verifyPayment = (
//   razorpay_order_id,
//   razorpay_payment_id,
//   razorpay_signature
// ) => {
//   try {
//     const crypto = require("crypto");
//     const body = razorpay_order_id + "|" + razorpay_payment_id;
//     const expectedSignature = crypto
//       .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
//       .update(body.toString())
//       .digest("hex");

//     return expectedSignature === razorpay_signature;
//   } catch (error) {
//     console.error("Error verifying payment:", error);
//     return false;
//   }
// };

// // Get payment details
// const getPaymentDetails = async (paymentId) => {
//   try {
//     const payment = await razorpay.payments.fetch(paymentId);
//     return payment;
//   } catch (error) {
//     console.error("Error fetching payment details:", error);
//     throw error;
//   }
// };

// // Create refund for a payment
// const createRefund = async (paymentId, amount = null, notes = {}) => {
//   try {
//     const refundData = {
//       payment_id: paymentId,
//       notes: {
//         reason: "Order cancelled by customer",
//         ...notes,
//       },
//     };

//     // If amount is specified, add it to refund data
//     if (amount) {
//       refundData.amount = Math.round(amount * 100); // Convert to paise
//     }

//     console.log(`Creating refund for payment ${paymentId}`, refundData);

//     const refund = await razorpay.payments.refund(paymentId, refundData);
//     return refund;
//   } catch (error) {
//     console.error("Error creating refund:", error);
//     throw error;
//   }
// };

// // Get refund details
// const getRefundDetails = async (refundId) => {
//   try {
//     const refund = await razorpay.refunds.fetch(refundId);
//     return refund;
//   } catch (error) {
//     console.error("Error fetching refund details:", error);
//     throw error;
//   }
// };

// module.exports = {
//   createPaymentOrder,
//   verifyPayment,
//   getPaymentDetails,
//   createRefund,
//   getRefundDetails,
//   razorpay,
// };

// JATIN CODE

require("dotenv").config();          // ✅ Load .env before using keys
const Razorpay = require("razorpay");
const crypto = require("crypto");

// Initialize Razorpay instance
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

// Create a payment order
const createPaymentOrder = async (amount, currency = "INR", receipt = null) => {
  try {
    const minAmount = 1.0; // Minimum ₹1
    const finalAmount = Math.max(amount, minAmount);

    const options = {
      amount: Math.round(finalAmount * 100), // paise
      currency,
      receipt: receipt || `receipt_${Date.now()}`,
      payment_capture: 1, // auto-capture
    };

    console.log(
      `Creating Razorpay order for amount: ₹${finalAmount} (${options.amount} paise)`
    );

    const order = await razorpay.orders.create(options);
    return order;
  } catch (error) {
    console.error("Error creating Razorpay order:", error);
    throw error;
  }
};

// Verify payment signature
const verifyPayment = (
  razorpay_order_id,
  razorpay_payment_id,
  razorpay_signature
) => {
  try {
    const body = `${razorpay_order_id}|${razorpay_payment_id}`;

    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(body)
      .digest("hex");

    return expectedSignature === razorpay_signature;
  } catch (error) {
    console.error("Error verifying payment:", error);
    return false;
  }
};

// Get payment details
const getPaymentDetails = async (paymentId) => {
  try {
    const payment = await razorpay.payments.fetch(paymentId);
    return payment;
  } catch (error) {
    console.error("Error fetching payment details:", error);
    throw error;
  }
};

// Create refund
const createRefund = async (paymentId, amount = null, notes = {}) => {
  try {
    const refundData = {
      payment_id: paymentId,
      notes: {
        reason: "Order cancelled by customer",
        ...notes,
      },
    };

    if (amount) {
      refundData.amount = Math.round(amount * 100); // paise
    }

    console.log(`Creating refund for payment ${paymentId}`, refundData);

    const refund = await razorpay.payments.refund(paymentId, refundData);
    return refund;
  } catch (error) {
    console.error("Error creating refund:", error);
    throw error;
  }
};

// Get refund details
const getRefundDetails = async (refundId) => {
  try {
    const refund = await razorpay.refunds.fetch(refundId);
    return refund;
  } catch (error) {
    console.error("Error fetching refund details:", error);
    throw error;
  }
};

module.exports = {
  createPaymentOrder,
  verifyPayment,
  getPaymentDetails,
  createRefund,
  getRefundDetails,
  razorpay,
};
