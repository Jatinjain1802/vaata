
// JATIN CODE
const { verifyPayment, getPaymentDetails } = require("../utils/razorpay.js");
const Orders = require("../models/orders.model.js");
const { sendWhatsAppText, uploadWhatsAppMedia, sendWhatsAppDocument } = require("../utils/meta.js");
const { formatCurrency } = require("../utils/format.js");
const { generateInvoicePDF } = require("../utils/invoiceGenerator.js");
const db = require("../config/db");
const path = require("path");
const fs = require("fs");
const WaSessions = require("../models/wa_sessions.model.js");
const { getSessionContext } = require("./whatsapp.controller.js");

// Serve payment page with Razorpay key
const servePaymentPage = (req, res) => {
  const { order_id, amount, phone } = req.query;

  if (!order_id || !amount) {
    return res.status(400).send("Invalid payment parameters");
  }

  const paymentPageHTML = `
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Payment - Vaata ERP</title>
    <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
    <style>
      body {
        font-family: Arial, sans-serif;
        max-width: 500px;
        margin: 50px auto;
        padding: 20px;
        background-color: #f5f5f5;
      }
      .payment-container {
        background: white;
        padding: 30px;
        border-radius: 10px;
        box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
        text-align: center;
      }
      .order-details {
        background: #f8f9fa;
        padding: 20px;
        border-radius: 5px;
        margin: 20px 0;
      }
      .pay-button {
        background: #007bff;
        color: white;
        border: none;
        padding: 15px 30px;
        font-size: 16px;
        border-radius: 5px;
        cursor: pointer;
        margin: 20px 0;
      }
      .pay-button:hover {
        background: #0056b3;
      }
      .pay-button:disabled {
        background: #6c757d;
        cursor: not-allowed;
      }
      .status {
        padding: 10px;
        border-radius: 5px;
        margin: 10px 0;
      }
      .success {
        background: #d4edda;
        color: #155724;
        border: 1px solid #c3e6cb;
      }
      .error {
        background: #f8d7da;
        color: #721c24;
        border: 1px solid #f5c6cb;
      }
    </style>
  </head>
  <body>
    <div class="payment-container">
      <h2>Complete Your Payment</h2>

      <div class="order-details">
        <h3>Order Details</h3>
        <p><strong>Order ID:</strong> <span id="orderId">${order_id}</span></p>
        <p><strong>Amount:</strong> ₹<span id="amount">${amount}</span></p>
        <p><strong>Phone:</strong> <span id="phone">${phone || "-"}</span></p>
      </div>

      <button id="payButton" class="pay-button" onclick="initiatePayment()">
        Pay Now
      </button>

      <div id="status"></div>
    </div>

    <script>
      const orderId = '${order_id}';
      const amount = ${amount};
      const phone = '${phone || ""}';
      const razorpayKey = '${process.env.RAZORPAY_KEY_ID}';

      function showStatus(message, type) {
        const statusDiv = document.getElementById("status");
        statusDiv.innerHTML = \`<div class="status \${type}">\${message}</div>\`;
      }

      function initiatePayment() {
        if (!orderId || !amount) {
          showStatus("Invalid payment details", "error");
          return;
        }

        const payButton = document.getElementById("payButton");
        payButton.disabled = true;
        payButton.textContent = "Processing...";

        const options = {
          key: razorpayKey,
          amount: Math.round(parseFloat(amount) * 100), // Convert to paise
          currency: "INR",
          name: "Vaata ERP",
          description: "Order Payment",
          order_id: orderId,
          handler: function (response) {
            // Payment successful
            showStatus("Payment successful! Verifying...", "success");

            // Verify payment with your server
            verifyPayment(response);
          },
          prefill: {
            contact: phone || "",
          },
          theme: {
            color: "#007bff",
          },
          modal: {
            ondismiss: function () {
              payButton.disabled = false;
              payButton.textContent = "Pay Now";
            },
          },
        };

        const rzp = new Razorpay(options);
        rzp.open();
      }

      function verifyPayment(paymentResponse) {
        fetch("/api/payment/verify", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            order_id: paymentResponse.razorpay_order_id,
            payment_id: paymentResponse.razorpay_payment_id,
            signature: paymentResponse.razorpay_signature,
          }),
        })
          .then((response) => {
            console.log("Response status:", response.status);
            return response.json();
          })
          .then((data) => {
            console.log("Verification response details:", data);
            if (data.status === "success") {
              showStatus(
                "Payment verified! Your order has been confirmed. You will receive a WhatsApp confirmation shortly.",
                "success"
              );
            } else {
              showStatus(
                "Payment verification failed: " + (data.message || "Unknown error"),
                "error"
              );
            }
          })
          .catch((error) => {
             console.error("Fetch Error:", error);
             showStatus("Connection error during verification. Please contact support.", "error");
          });
      }
    </script>
  </body>
</html>
  `;

  res.send(paymentPageHTML);
};

// Handle Razorpay payment webhook
const handlePaymentWebhook = async (req, res) => {
  try {
    const { event, payload } = req.body;

    if (event === "payment.captured") {
      const { payment } = payload.payment.entity;
      const { order_id } = payment;

      // Find order by Razorpay order ID
      const [orderRows] = await db.query(
        "SELECT * FROM orders WHERE razorpay_order_id = ?",
        [order_id]
      );

      if (orderRows.length > 0) {
        const order = orderRows[0];

        // Verify payment signature
        const isValid = verifyPayment(
          order_id,
          payment.id,
          req.headers["x-razorpay-signature"]
        );

        if (isValid) {
          const orderFull = await Orders.getById(order.id);
          const paymentAmount = Number(payment.amount) / 100; // paise to rupees
          const newPaidAmount = Number(orderFull.paid_amount || 0) + paymentAmount;
          
          await Orders.updatePaymentStatus(order.id, null, payment.id, newPaidAmount);

          // Send confirmation message to customer
          await sendOrderConfirmation(order.wa_phone, order.id);

          console.log(`Payment confirmed for order ${order.id}`);
        } else {
          console.error(`Invalid payment signature for order ${order.id}`);
        }
      }
    }

    res.status(200).json({ status: "success" });
  } catch (error) {
    console.error("Payment webhook error:", error);
    res.status(500).json({ status: "error", message: error.message });
  }
};

// Send order confirmation message
const sendOrderConfirmation = async (phone, orderId) => {
  try {
    const order = await Orders.getWithItems(orderId);
    if (!order) return;

    // Convert total to number and format it properly
    const formattedTotal = formatCurrency(order.total);

    const message = `🎉 Order Confirmed!\n\n🆔 Order ID: ${order.order_uid}\n💰 Total: ₹${formattedTotal}\n📦 Items: ${order.items.length}\n\nYour order will be delivered within 3-4 business days.\n\nThank you for your purchase! 🙏`;

    await sendWhatsAppText({
      to: phone,
      body: message,
    });

    // --- Generate and Send Invoice PDF ---
    try {
      // Generate Custom Invoice Number (VAATA + 7 random digits)
      const randomId = Math.floor(1000000 + Math.random() * 9000000);
      const invoiceNumber = `VAATA${randomId}`;
      order.invoice_number = invoiceNumber; // Set for PDF generator

      const invoiceDir = path.join(__dirname, "..", "uploads", "invoices");
      if (!fs.existsSync(invoiceDir)) {
        fs.mkdirSync(invoiceDir, { recursive: true });
      }

      const filename = `${invoiceNumber}.pdf`;
      const filePath = path.join(invoiceDir, filename);

      console.log(`Generating invoice PDF for Order ${orderId} (${invoiceNumber})...`);
      await generateInvoicePDF(order, filePath);

      // Update Database with Invoice Details (Store relative path)
      const relativePath = `uploads/invoices/${filename}`;
      await Orders.updateInvoice(orderId, invoiceNumber, relativePath);
      console.log(`Invoice details updated in DB: ${invoiceNumber}, Path: ${relativePath}`);

      console.log(`Uploading invoice PDF to WhatsApp...`);
      const mediaId = await uploadWhatsAppMedia(filePath);

      console.log(`Sending invoice document to ${phone}...`);
      await sendWhatsAppDocument({
        to: phone,
        mediaId: mediaId,
        filename: filename,
        caption: `📄 Here is your Tax Invoice for Order #${order.order_uid}`,
      });

      // NO DELETION: fs.unlinkSync(filePath);
      console.log(`✅ Invoice sent and stored at ${filePath}`);
    } catch (pdfError) {
      console.error("Error generating/sending invoice PDF:", pdfError.message);
      // Don't throw, as the main confirmation text was already sent
    }
    // Trigger feedback after 5 minutes
    setTimeout(async () => {
      try {
        let context = {};
        try {
          if (getSessionContext) {
            context = await getSessionContext(phone);
          } else {
            console.warn("⚠️ getSessionContext not found, using empty context");
          }
        } catch (sessionErr) {
          console.error("Error getting session context in confirmation:", sessionErr.message);
        }

        // Store feedback expectation in session
        context.awaiting_feedback = true;
        context.last_order_id = orderId;

        // Mark feedback pending (optional if you want to use sessions)
        await WaSessions.upsertState(phone, "WAITING_FOR_FEEDBACK", {
          last_order_id: orderId
        });

        await sendWhatsAppText({
          to: phone,
          body:
            "⭐ We'd love your feedback!\n\n" +
            "Please reply with a rating from 1 to 5 and an optional comment.\n\n" +
            "Examples:\n" +
            "5 Amazing experience\n" +
            "Or\n" +
            "4"
        });

        console.log(`📩 Feedback request sent to ${phone}`);
      } catch (err) {
        console.error("Error sending feedback request:", err.message);
      }
    }, 1000);

    // -------------------------------------
  } catch (error) {
    console.error("Error sending order confirmation:", error);
  }
};

// Manual payment verification endpoint
const verifyPaymentManually = async (req, res) => {
  try {
    const { order_id, payment_id, signature } = req.body;
    console.log(`🔍 [VERIFY] Manual verification attempt: Order=${order_id}, Payment=${payment_id}`);

    if (!order_id || !payment_id || !signature) {
      console.error("❌ [VERIFY] Missing verification parameters:", { order_id, payment_id, hasSignature: !!signature });
      return res.status(400).json({ status: "error", message: "Missing verification parameters" });
    }

    const isValid = verifyPayment(order_id, payment_id, signature);
    console.log(`🔍 [VERIFY] Signature valid: ${isValid}`);

    if (isValid) {
      // Find and update order
      console.log(`🔍 [VERIFY] Searching for order with razorpay_order_id: ${order_id}`);
      const [orderRows] = await db.query(
        "SELECT * FROM orders WHERE razorpay_order_id = ?",
        [order_id]
      );

      if (orderRows.length > 0) {
        const order = orderRows[0];
        // Manual verification assumes full payment unless we have amount info
        const newPaidAmount = Number(order.paid_amount || 0) + Number(order.total);
        await Orders.updatePaymentStatus(order.id, null, payment_id, newPaidAmount);
        await sendOrderConfirmation(order.wa_phone, order.id);

        res.json({
          status: "success",
          message: "Payment verified and order confirmed",
          orderId: order.id,
        });
      } else {
        res.status(404).json({ status: "error", message: "Order not found" });
      }
    } else {
      res
        .status(400)
        .json({ status: "error", message: "Invalid payment signature" });
    }
  } catch (error) {
    console.error("Manual payment verification error:", error);
    res.status(500).json({ status: "error", message: error.message });
  }
};

module.exports = {
  servePaymentPage,
  handlePaymentWebhook,
  sendOrderConfirmation,
  verifyPaymentManually,
};