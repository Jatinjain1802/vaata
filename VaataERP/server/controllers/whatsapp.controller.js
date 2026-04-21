// JATIN CODE BELOW THIS LINE
const crypto = require("crypto");
const {
  sendWhatsAppText,
  sendWhatsAppButtons,
  sendWhatsAppList,
  sendWhatsAppCatalogMessage,
  sendWhatsAppCTAUrl,
  uploadWhatsAppMedia,
  sendWhatsAppDocument,
} = require("../utils/meta.js");
const Customer = require("../models/customer.model.js");
const WaSessions = require("../models/wa_sessions.model.js");
const Product = require("../models/product.model.js");
const Orders = require("../models/orders.model.js");
const Coupon = require("../models/coupons.model.js");
const Feedback = require("../models/feedback.model.js");
const { generateInvoicePDF } = require("../utils/invoiceGenerator.js");
const path = require("path");
const fs = require("fs");
const {
  createPaymentOrder,
  verifyPayment,
  createRefund,
} = require("../utils/razorpay.js");
const Address = require("../models/address.model.js");
const Shop = require("../models/shop.model.js");
const BrandNewCustomer = require("../models/brand_new_customer.model.js");
const Notification = require("../models/notification.model.js");
// GET /api/whatsapp/webhook - Verification
exports.verifyWebhook = (req, res) => {
  const verifyToken = process.env.WHATSAPP_VERIFY_TOKEN;
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  if (mode === "subscribe" && token === verifyToken) {
    console.log("✅ Webhook verified successfully!");
    return res.status(200).send(challenge);
  }
  return res.sendStatus(403);
};

// POST /api/whatsapp/webhook - Event handler
exports.handleWebhook = async (req, res) => {
  try {
    // Meta requires a 200 OK quickly
    res.sendStatus(200);

    const body = req.body;
    console.log("📩 Webhook Event Received:", JSON.stringify(body, null, 2));
    if (!body || body.object !== "whatsapp_business_account") return;

    const entries = body.entry || [];
    for (const entry of entries) {
      const changes = entry.changes || [];
      for (const change of changes) {
        const value = change.value || {};
        const messages = value.messages || [];
        for (const msg of messages) {
          const fromPhone = msg.from;
          const type = msg.type;
          const text = type === "text" ? msg.text?.body?.trim() || "" : "";
          const buttonReplyId = msg?.interactive?.button_reply?.id;
          const listReplyId = msg?.interactive?.list_reply?.id;

          console.log(`🔍 Processing message: From=${fromPhone}, Type=${type}, Text="${text}", ButtonID=${buttonReplyId}, ListID=${listReplyId}`);

          await handleUserEntry({
            fromPhone,
            type,
            text,
            buttonReplyId,
            listReplyId,
            rawMessage: msg,
            io: req.io,
          });
        }
      }
    }
  } catch (err) {
    // swallow errors to avoid retries storm
    console.error("WA webhook error:", err?.message);
  }
};

async function handleUserEntry({
  fromPhone,
  type,
  text,
  buttonReplyId,
  listReplyId,
  rawMessage,
  io,
}) {
  const normalized = (text || "").toLowerCase();
  console.log(`Processing user entry for ${fromPhone}: normalized="${normalized}"`);

  // Check for waiting states first
  const waitingSession = await WaSessions.getByPhone(fromPhone);
  console.log(`🔍 DEBUG: Session for ${fromPhone}: State=${waitingSession?.current_state}`);

  if (waitingSession) {
    // -----------------------------------------------------------
    // 1. GLOBAL ESCAPE HATCH (Handles "Hi", "Cancel", "Menu", etc.)
    // -----------------------------------------------------------
    const ESCAPE_KEYWORDS = ["hi", "hello", "menu", "cancel", "restart", "start"];
    if (ESCAPE_KEYWORDS.includes(normalized)) {
      console.log(`User ${fromPhone} escaped session with '${normalized}'`);
      // Clear any waiting state
      await WaSessions.upsertState(fromPhone, null, {});
      // Proceed to standard greeting logic below is automatic because we cleared state
      // But we need to ensure we don't accidentally re-enter a waiting block if it relies on DB fetch below.
      // The code below fetches session again or just flows through. 
      // Let's explicitly NULL out waitingSession variable here so subsequent checks fail.
    }

    // -----------------------------------------------------------
    // 2. SESSION TIMEOUT CHECK (30 Minutes)
    // -----------------------------------------------------------
    // Re-fetch session in case it was just cleared, or use the one we have if we didn't clear it.
    // Actually, let's look at the *initial* fetch.

    if (waitingSession && !ESCAPE_KEYWORDS.includes(normalized)) {
      const lastTs = new Date(waitingSession.last_message_ts || waitingSession.updated_at).getTime();
      const now = Date.now();
      const diffMinutes = (now - lastTs) / (1000 * 60);

      if (diffMinutes > 30) {
        console.log(`Session for ${fromPhone} timed out (${diffMinutes.toFixed(1)} mins). Resetting.`);
        await WaSessions.upsertState(fromPhone, null, {});

        await sendWhatsAppText({
          to: fromPhone,
          body: "⚠️ Your session timed out due to inactivity. Starting fresh..."
        });

        return sendWhatsAppCatalogMessage({ to: fromPhone });
        // Or letting it flow to "Hi" logic? 
        // If we flow to "Hi" logic, it might show Menu or Catalog depending on new/returning.
        // Let's just fall through to the "Hi" logic by clearing session.
        // BUT: We need to stop the current block from executing waiting state handlers.

        // Force fall-through:
        // We can just rely on the fact that if we don't return here, strict "else" or flow control needed.
        // Simplest: clear local variable.
      } else {
        // Only process waiting states if NOT timed out and NOT escaped
        if (waitingSession.current_state === "WAITING_FOR_SHOP_NAME") {
          return handleShopNameInput(fromPhone, text);
        }
        if (waitingSession.current_state === "WAITING_FOR_SHOP_ADDRESS") {
          return handleShopAddressInput(fromPhone, text);
        }
        // New Customer Flow Handlers
        if (waitingSession.current_state === "WAITING_FOR_NC_NAME") {
          return handleNCNameInput(fromPhone, text);
        }
        if (waitingSession.current_state === "WAITING_FOR_NC_ADDRESS") {
          return handleNCAddressInput(fromPhone, text);
        }
        if (waitingSession.current_state === "WAITING_FOR_NC_CITY") {
          return handleNCCityInput(fromPhone, text);
        }
        if (waitingSession.current_state === "WAITING_FOR_NC_STATE") {
          return handleNCStateInput(fromPhone, text);
        }
        if (waitingSession.current_state === "WAITING_FOR_NC_PINCODE") {
          return handleNCPincodeInput(fromPhone, text);
        }
        if (waitingSession.current_state === "WAITING_FOR_NC_EMAIL") {
          return handleNCEmailInput(fromPhone, text);
        }
        if (waitingSession.current_state === "WAITING_FOR_FEEDBACK") {
          return handleFeedbackInput(fromPhone, text);
        }
      }
    }
  }

  // Explicitly handle Menu button
  if (buttonReplyId === "ENTRY_MENU" || normalized === "menu") {
    return presentEntryMenu(fromPhone, true);
  }

  // If message type is an order from WhatsApp Catalog, do not store cart; just acknowledge
  if (type === "order" && rawMessage?.order?.product_items?.length) {
    return handleCatalogOrderMessage(fromPhone, rawMessage);
  }

  // If user clicks one of entry buttons
  if (buttonReplyId === "ENTRY_NEW_ORDER") {
    // Strict Check: Only allow if not deep in checkout
    const allowedStates = ["NEW_USER", "RETURNING_USER", "NEW_ORDER", null, undefined];
    const currentState = waitingSession?.current_state;
    // We treat null/undefined as allowed. If state is something else (CHECKOUT_...), block it.
    // Actually, logic: if it IS one of allowed, proceed. If not (and it has a value), block.
    // Safest: If it starts with CHECKOUT or WAITING, block it.
    if (currentState && (currentState.startsWith("CHECKOUT") || currentState.startsWith("WAITING") || currentState === "PAYMENT_INITIATED")) {
      return sendMessageForStateFailure(fromPhone, waitingSession);
    }

    await WaSessions.upsertState(fromPhone, "NEW_ORDER", {});
    try {
      await sendWhatsAppCatalogMessage({ to: fromPhone });
      return;
    } catch (e) {
      return sendWhatsAppText({
        to: fromPhone,
        body: "Great! Send product code to add to cart. Example: ADD P123 x2",
      });
    }
  }
  if (buttonReplyId === "ENTRY_PREV_ORDERS") {
    // First send a simple test message
    try {
      await sendWhatsAppText({
        to: fromPhone,
        body: "Fetching your previous orders...",
      });
      // Then show the orders
      return showPreviousOrders(fromPhone);
    } catch (error) {
      console.error("Error in ENTRY_PREV_ORDERS:", error);
      return sendWhatsAppText({
        to: fromPhone,
        body: "Sorry, there was an error fetching your orders. Please try again later.",
      });
    }
  }

  // Handle coupon flow buttons
  if (buttonReplyId === "CHECKOUT") {
    if (waitingSession?.current_state !== "NEW_ORDER" && waitingSession?.current_state !== "CHECKOUT_SUMMARY") {
      return sendMessageForStateFailure(fromPhone, waitingSession);
    }
    const context = await getSessionContext(fromPhone);
    if (!context.cart || !context.cart.length) {
      return sendWhatsAppText({
        to: fromPhone,
        body: "Your cart is empty. Please add items first.",
      });
    }
    await setSessionContext(fromPhone, "CHECKOUT_SUMMARY", context); // Set specific valid state
    return sendOrderSummary(fromPhone);
  }

  if (buttonReplyId === "APPLY_COUPON") {
    if (waitingSession?.current_state !== "CHECKOUT_SUMMARY" && waitingSession?.current_state !== "CHECKOUT_COUPON_SELECTION") {
      return sendMessageForStateFailure(fromPhone, waitingSession);
    }
    return showAvailableCoupons(fromPhone);
  }
  if (buttonReplyId === "SKIP_COUPON") {
    // Allow skip from summary or selection
    if (waitingSession?.current_state !== "CHECKOUT_SUMMARY" && waitingSession?.current_state !== "CHECKOUT_COUPON_SELECTION") {
      return sendMessageForStateFailure(fromPhone, waitingSession);
    }
    return showAddressSelection(fromPhone);
  }
  if (buttonReplyId && buttonReplyId.startsWith("COUPON_")) {
    if (waitingSession?.current_state !== "CHECKOUT_COUPON_SELECTION") {
      return sendMessageForStateFailure(fromPhone, waitingSession);
    }
    const couponCode = buttonReplyId.replace("COUPON_", "");
    return applyCouponToOrder(fromPhone, couponCode);
  }
  if (buttonReplyId === "PROCEED_PAYMENT") {
    // Usually this is from "Online Payment"
    if (waitingSession?.current_state !== "CHECKOUT_PAYMENT_METHOD") {
      return sendMessageForStateFailure(fromPhone, waitingSession);
    }
    // Set state to initiated to prevent double clicks
    await WaSessions.upsertState(fromPhone, "PAYMENT_INITIATED", await getSessionContext(fromPhone));
    return proceedToPayment(fromPhone, io);
  }
  if (buttonReplyId === "PROCEED_COD" || buttonReplyId === "PAY_COD") {
    if (waitingSession?.current_state !== "CHECKOUT_PAYMENT_METHOD") {
      return sendMessageForStateFailure(fromPhone, waitingSession);
    }
    // For COD, we process immediately, so no intermediate state needed really, but let's be safe
    return proceedWithCOD(fromPhone, io);
  }
  if (buttonReplyId === "PAY_ONLINE") {
    if (waitingSession?.current_state !== "CHECKOUT_PAYMENT_METHOD") {
      return sendMessageForStateFailure(fromPhone, waitingSession);
    }
    // Set state to initiated
    await WaSessions.upsertState(fromPhone, "PAYMENT_INITIATED", await getSessionContext(fromPhone));
    return proceedToPayment(fromPhone, io);
  }
  if (buttonReplyId === "ADD_MORE_ITEMS") {
    if (waitingSession?.current_state !== "NEW_ORDER" && waitingSession?.current_state !== "CHECKOUT_SUMMARY" && waitingSession?.current_state !== "CHECKOUT_PAYMENT_METHOD") {
      return sendMessageForStateFailure(fromPhone, waitingSession);
    }
    await setSessionContext(
      fromPhone,
      "NEW_ORDER",
      await getSessionContext(fromPhone)
    );
    return sendWhatsAppText({
      to: fromPhone,
      body: "Please add more items to your cart. Send ADD <CODE> x<qty> to add items.",
    });
  }

  // Handle previous order interactions
  if (buttonReplyId && buttonReplyId.startsWith("ORDER_")) {
    const orderId = buttonReplyId.replace("ORDER_", "");
    return showOrderDetails(fromPhone, orderId);
  }
  if (buttonReplyId && buttonReplyId.startsWith("REORDER_")) {
    const orderId = buttonReplyId.replace("REORDER_", "");
    return reorderItems(fromPhone, orderId);
  }


  // Handle list reply interactions
  if (listReplyId && listReplyId.startsWith("ORDER_")) {
    const orderId = listReplyId.replace("ORDER_", "");
    return showOrderDetails(fromPhone, orderId);
  }
  if (listReplyId && listReplyId.startsWith("COUPON_")) {
    if (waitingSession?.current_state !== "CHECKOUT_COUPON_SELECTION") {
      return sendMessageForStateFailure(fromPhone, waitingSession);
    }
    const couponCode = listReplyId.replace("COUPON_", "");
    return applyCouponToOrder(fromPhone, couponCode);
  }
  if (listReplyId === "SKIP_COUPON") {
    if (waitingSession?.current_state !== "CHECKOUT_COUPON_SELECTION") {
      return sendMessageForStateFailure(fromPhone, waitingSession);
    }
    return showAddressSelection(fromPhone);
  }

  // Handle Address Selection
  if (listReplyId === "ADDR_NEW") {
    if (waitingSession?.current_state !== "CHECKOUT_ADDRESS_SELECTION") {
      return sendMessageForStateFailure(fromPhone, waitingSession);
    }
    return handleNewAddressRequest(fromPhone);
  }
  if (listReplyId && listReplyId.startsWith("ADDR_")) {
    if (waitingSession?.current_state !== "CHECKOUT_ADDRESS_SELECTION") {
      return sendMessageForStateFailure(fromPhone, waitingSession);
    }
    const addressId = listReplyId.replace("ADDR_", "");
    return handleAddressSelection(fromPhone, addressId);
  }
  if (buttonReplyId === "ADDR_NEW") {
    if (waitingSession?.current_state !== "CHECKOUT_ADDRESS_SELECTION") {
      return sendMessageForStateFailure(fromPhone, waitingSession);
    }
    return handleNewAddressRequest(fromPhone);
  }

  // Handle text-based order selection
  if (normalized.startsWith("order ")) {
    const input = normalized.replace("order ", "").trim();
    if (input) {
      // Allow number or ORD id
      return showOrderDetails(fromPhone, input);
    } else {
      return sendWhatsAppText({
        to: fromPhone,
        body: "Please enter a valid order number. Example: ORDER ORD123456789",
      });
    }
  }

  // Default: if first-time user sends any message
  // If user is already in NEW_ORDER, support text commands without buttons
  const existingSession = await WaSessions.getByPhone(fromPhone);
  if (existingSession && existingSession.current_state === "NEW_ORDER") {
    if (normalized.startsWith("add ")) {
      const parts = normalized.split(/\s+/);
      const code = parts[1] || "";
      const qtyToken = parts[2] || "x1";
      const qty = parseInt(qtyToken.replace("x", ""), 10) || 1;
      await addItemToCart(fromPhone, code, qty);
      return sendWhatsAppText({
        to: fromPhone,
        body: `Added ${qty} of ${code.toUpperCase()} to your cart. Reply CART to view or CHECKOUT to proceed.`,
      });
    }
    if (
      normalized === "cart" ||
      normalized === "view cart" ||
      normalized === "view"
    ) {
      return sendCartSummary(fromPhone);
    }
    if (normalized === "checkout") {
      const context = await getSessionContext(fromPhone);
      console.log("Checkout context:", JSON.stringify(context, null, 2));

      if (!context.cart || !context.cart.length) {
        return sendWhatsAppText({
          to: fromPhone,
          body: "Your cart is empty. Add items first before checkout. Send 'cart' to view your cart or 'ADD <CODE> x<qty>' to add items.",
        });
      }
      await setSessionContext(fromPhone, "CHECKOUT_SUMMARY", context);
      return sendOrderSummary(fromPhone);
    }

    // Support text-based payment selection (fallback)
    if (normalized === "cod" || normalized === "cash on delivery") {
      return proceedWithCOD(fromPhone, io);
    }
    if (normalized === "online" || normalized === "online payment") {
      return proceedToPayment(fromPhone, io);
    }
    if (normalized === "debug") {
      const context = await getSessionContext(fromPhone);
      return sendWhatsAppText({
        to: fromPhone,
        body: `Debug Info:\nCart: ${JSON.stringify(
          context.cart || []
        )}\nSubtotal: ${context.subtotal || 0}\nOrderItems: ${JSON.stringify(
          context.orderItems || []
        )}`,
      });
    }
    if (normalized.startsWith("check ")) {
      const code = normalized.replace("check ", "").toUpperCase();
      try {
        const prodRows = await Product.getByCode(code);
        const prod =
          Array.isArray(prodRows) && prodRows.length ? prodRows[0] : null;
        if (prod) {
          return sendWhatsAppText({
            to: fromPhone,
            body: `✅ Product Found:\nCode: ${prod.product_code}\nName: ${prod.product_name
              }\nPrice: ₹${prod.selling_price}\nStock: ${prod.stock_quantity
              }\nActive: ${prod.is_active ? "Yes" : "No"}`,
          });
        } else {
          return sendWhatsAppText({
            to: fromPhone,
            body: `❌ Product ${code} not found in database`,
          });
        }
      } catch (error) {
        return sendWhatsAppText({
          to: fromPhone,
          body: `Error checking product: ${error.message}`,
        });
      }
    }
  }

  const cust = await findCustomerByPhone(fromPhone);
  if (!cust) {
    await WaSessions.upsertState(fromPhone, "NEW_USER", {});
  } else {
    await WaSessions.upsertState(fromPhone, "RETURNING_USER", {
      customerId: cust.id,
    });
  }

  // Check existing orders to decide flow
  try {
    const orders = await Orders.getByPhone(fromPhone);
    if (!orders || orders.length === 0) {
      // First-time user (no orders): Send welcome + catalog
      await sendWhatsAppText({
        to: fromPhone,
        body: "Hello, Welcome to VAATA \n\nThank you for reaching out to us.\nWe’re sharing our product catalogue with you — please feel free to browse and select your favorites 🛍️✨\n\nIf you need any assistance, we’re happy to help 😊\n *Team VAATA*",
      });
      return sendWhatsAppCatalogMessage({ to: fromPhone });
    }
  } catch (error) {
    console.error("Error checking orders in fallback:", error);
  }

  return presentEntryMenu(fromPhone, !!cust);
}

async function presentEntryMenu(toPhone, isReturning) {
  const cust =
    isReturning === undefined
      ? await findCustomerByPhone(toPhone)
      : isReturning
        ? { id: true }
        : null;
  const welcome = cust ? "Welcome back! Would you like to:" : "Welcome!";
  return sendWhatsAppButtons({
    to: toPhone,
    body: `${welcome}\n1) New Order\n2) Previous Orders`,
    buttons: [
      { id: "ENTRY_NEW_ORDER", title: "New Order" },
      { id: "ENTRY_PREV_ORDERS", title: "Previous Orders" },
    ],
  });
}

async function findCustomerByPhone(phone) {
  try {
    console.log(`🔍 DEBUG: findCustomerByPhone called with: '${phone}'`);

    // Try exact match
    const rows = await Customer.getByPhone(phone);
    if (Array.isArray(rows) && rows.length > 0) {
      console.log(`✅ Customer found with exact match: ${rows[0].name} (ID: ${rows[0].id})`);
      return rows[0];
    }

    // Try without country code (assuming 91 for India, remove first 2 digits if length > 10)
    if (phone.length > 10) {
      const simplePhone = phone.slice(-10);
      console.log(`🔍 DEBUG: Retrying with simple phone: '${simplePhone}'`);
      const rowsSimple = await Customer.getByPhone(simplePhone);
      if (Array.isArray(rowsSimple) && rowsSimple.length > 0) {
        console.log(`✅ Customer found with simple match: ${rowsSimple[0].name} (ID: ${rowsSimple[0].id})`);
        return rowsSimple[0];
      }
    }

    console.log(`❌ Customer NOT found for phone: '${phone}'`);
    return null;
  } catch (e) {
    console.error("Error in findCustomerByPhone:", e);
    return null;
  }
}

// --- Session-cart helpers (no DB cart table) ---
async function getSessionContext(phone) {
  const session = await WaSessions.getByPhone(phone);
  if (!session) return { cart: [] };
  try {
    let context = {};
    if (typeof session.context_json === 'string') {
      context = JSON.parse(session.context_json);
    } else if (typeof session.context_json === 'object' && session.context_json !== null) {
      context = session.context_json;
    }

    if (!Array.isArray(context.cart)) context.cart = [];
    if (typeof context.subtotal !== "number") context.subtotal = 0;
    if (typeof context.couponDiscount !== "number") context.couponDiscount = 0;
    if (typeof context.finalTotal !== "number") context.finalTotal = 0;
    return context;
  } catch (error) {
    console.error("Error parsing session context:", error);
    return { cart: [], subtotal: 0, couponDiscount: 0, finalTotal: 0 };
  }
}

async function setSessionContext(phone, state, context) {
  return WaSessions.upsertState(phone, state, context);
}

async function addItemToCart(phone, itemCode, quantity) {
  const context = await getSessionContext(phone);

  // Ensure cart array exists
  if (!context.cart) {
    context.cart = [];
  }

  const code = String(itemCode || "").toUpperCase();
  const qty =
    Number.isFinite(quantity) && quantity > 0 ? Math.floor(quantity) : 1;
  const existing = context.cart.find((i) => i.code === code);
  if (existing) existing.qty += qty;
  else context.cart.push({ code, qty });

  console.log(
    `Added item to cart: ${code} x${qty}, Total items: ${context.cart.length}`
  );

  // Clear coupon and totals when cart changes
  delete context.appliedCoupon;
  context.couponDiscount = 0;
  context.finalTotal = 0;
  context.subtotal = 0; // Force recalculation
  context.orderItems = []; // Force rebuild

  await setSessionContext(phone, "NEW_ORDER", context);
  return context;
}

async function sendCartSummary(phone) {
  const context = await getSessionContext(phone);
  console.log("Cart context:", JSON.stringify(context, null, 2));

  if (!context.cart || !context.cart.length) {
    return sendWhatsAppText({
      to: phone,
      body: "Your cart is empty. Send ADD <CODE> x<qty> to add items.",
    });
  }

  const lines = context.cart.map((i) => `• ${i.code} x${i.qty}`);
  lines.unshift("🧺 Cart Summary:");
  lines.push("\nReply CHECKOUT to proceed or ADD <CODE> x<qty> to add more.");
  return sendWhatsAppText({ to: phone, body: lines.join("\n") });
}

// Extend main handler to process ADD/VIEW/checkout while in NEW_ORDER state
exports.handleWebhook._processOrderInput =
  async function processOrderInputShim() { };

async function handleCatalogOrderMessage(fromPhone, rawMessage) {
  try {
    const items = rawMessage?.order?.product_items || [];
    if (!items.length) return;

    const lines = [];
    let total = 0;
    const orderItems = [];
    for (const it of items) {
      const code = String(it.product_retailer_id || "").toUpperCase();
      const qty = Number(it.quantity || 1);
      console.log(`Looking up product: ${code}`);
      const prodRows = await Product.getByCode(code);
      console.log(`Product lookup result:`, prodRows);

      const prod =
        Array.isArray(prodRows) && prodRows.length ? prodRows[0] : null;
      const unitPrice = prod
        ? Number(prod.selling_price || 0)
        : Number(it.item_price || 0);
      const lineTotal = unitPrice * qty;
      total += lineTotal;
      const name = prod ? prod.product_name : code;

      console.log(
        `Product ${code}: ${name}, Price: ₹${unitPrice}, Qty: ${qty}, Total: ₹${lineTotal}`
      );

      lines.push(`• ${name} (${code}) × ${qty} - ₹${lineTotal.toFixed(2)}`);
      orderItems.push({
        code,
        name,
        qty,
        unitPrice,
        lineTotal,
        meta: { metaItem: it },
      });
    }

    // Store cart items and totals in session for coupon flow
    const context = {
      cart: orderItems.map((item) => ({ code: item.code, qty: item.qty })),
      orderItems: orderItems,
      subtotal: total,
      finalTotal: total,
    };
    await setSessionContext(fromPhone, "CHECKOUT_SUMMARY", context);

    const summary = lines.length
      ? `✅ Order received from catalog!\n\n${lines.join(
        "\n"
      )}\n\n💰 Subtotal: ₹${Number(total).toFixed(
        2
      )}\n\nWould you like to apply a coupon?`
      : "We could not recognize the ordered products. Please try again.";

    return sendWhatsAppButtons({
      to: fromPhone,
      body: summary,
      buttons: [
        { id: "APPLY_COUPON", title: "Apply Coupon" },
        { id: "SKIP_COUPON", title: "Skip Coupon" },
      ],
    });
  } catch (e) {
    console.error("Catalog order handling error:", e?.message);
  }
}

// Send order summary with coupon option
async function sendOrderSummary(fromPhone) {
  try {
    const context = await getSessionContext(fromPhone);
    if (!context.cart.length) {
      return sendWhatsAppText({
        to: fromPhone,
        body: "Your cart is empty. Add items first.",
      });
    }

    const lines = [];
    let subtotal = 0;
    const orderItems = [];

    for (const item of context.cart) {
      console.log(`Looking up product: ${item.code}`);
      const prodRows = await Product.getByCode(item.code);
      console.log(`Product lookup result:`, prodRows);

      const prod =
        Array.isArray(prodRows) && prodRows.length ? prodRows[0] : null;
      if (!prod) {
        console.log(`Product ${item.code} not found in database`);
        continue;
      }

      const unitPrice = Number(prod.selling_price || 0);
      const lineTotal = unitPrice * item.qty;
      subtotal += lineTotal;

      console.log(
        `Product ${item.code}: ${prod.product_name}, Price: ₹${unitPrice}, Qty: ${item.qty}, Total: ₹${lineTotal}`
      );

      lines.push(
        `• ${prod.product_name} (${item.code}) × ${item.qty
        } - ₹${lineTotal.toFixed(2)}`
      );
      orderItems.push({
        code: item.code,
        name: prod.product_name,
        qty: item.qty,
        unitPrice,
        lineTotal,
      });
    }

    // Store order items in context for later use
    context.orderItems = orderItems;
    context.subtotal = subtotal;
    context.finalTotal = subtotal; // Initialize finalTotal
    await setSessionContext(fromPhone, "CHECKOUT_SUMMARY", context);

    const summary = `🛒 Order Summary:\n\n${lines.join(
      "\n"
    )}\n\n💰 Subtotal: ₹${Number(subtotal).toFixed(
      2
    )}\n\nWould you like to apply a coupon?`;

    return sendWhatsAppButtons({
      to: fromPhone,
      body: summary,
      buttons: [
        { id: "APPLY_COUPON", title: "Apply Coupon" },
        { id: "SKIP_COUPON", title: "Skip Coupon" },
      ],
    });
  } catch (e) {
    console.error("Error sending order summary:", e?.message);
    return sendWhatsAppText({
      to: fromPhone,
      body: "Error generating order summary. Please try again.",
    });
  }
}

// Get cart categories for smart coupon filtering
async function getCartCategories(cartItems) {
  try {
    const categoryIds = new Set();
    const productIds = new Set();

    for (const item of cartItems) {
      // Get product details to find category_id
      const prodRows = await Product.getByCode(item.code);
      if (prodRows && prodRows.length > 0) {
        const product = prodRows[0];
        if (product.category_id) {
          categoryIds.add(product.category_id);
        }
        if (product.id) {
          productIds.add(product.id);
        }
      }
    }

    return {
      categoryIds: Array.from(categoryIds),
      productIds: Array.from(productIds),
    };
  } catch (error) {
    console.error("Error getting cart categories:", error);
    return { categoryIds: [], productIds: [] };
  }
}

// Show available coupons with smart filtering
async function showAvailableCoupons(fromPhone) {
  try {
    const context = await getSessionContext(fromPhone);
    const subtotal = context.subtotal || 0;
    const cartItems = context.cart || [];

    console.log(
      `🔍 DEBUG: Fetching available coupons for subtotal: ₹${subtotal}`
    );
    console.log(`🔍 DEBUG: Cart items:`, JSON.stringify(cartItems, null, 2));

    // Get cart categories and product IDs for smart filtering
    const { categoryIds, productIds } = await getCartCategories(cartItems);
    console.log(`🔍 DEBUG: Cart categories:`, categoryIds);
    console.log(`🔍 DEBUG: Cart product IDs:`, productIds);

    // Get all coupons
    const allCoupons = await Coupon.getAll();
    console.log(`🔍 DEBUG: Total coupons in database: ${allCoupons.length}`);

    // Smart filtering: Only show coupons that are applicable to cart items
    const availableCoupons = allCoupons.filter((coupon) => {
      // Basic validation
      const isActive = coupon.is_active && coupon.status === 'ACTIVE';
      const meetsMinOrder = coupon.min_order_value <= subtotal;
      const validStartDate =
        !coupon.start_date || new Date(coupon.start_date) <= new Date();
      const validEndDate =
        !coupon.end_date || new Date(coupon.end_date) >= new Date();

      if (!isActive || !meetsMinOrder || !validStartDate || !validEndDate) {
        return false;
      }

      // Smart filtering based on cart items
      const couponProductIds = coupon.product_ids || [];
      const couponCategoryIds = coupon.category_ids || [];

      // If coupon has no specific products/categories, it's applicable to all
      if (couponProductIds.length === 0 && couponCategoryIds.length === 0) {
        console.log(
          `🔍 DEBUG: Coupon ${coupon.code} is applicable to all items (no restrictions)`
        );
        return true;
      }

      // Check if any cart item matches coupon's product restrictions
      const hasMatchingProduct =
        couponProductIds.length > 0 &&
        productIds.some((productId) => couponProductIds.includes(productId));

      // Check if any cart item matches coupon's category restrictions
      const hasMatchingCategory =
        couponCategoryIds.length > 0 &&
        categoryIds.some((categoryId) =>
          couponCategoryIds.includes(categoryId)
        );

      const isApplicable = hasMatchingProduct || hasMatchingCategory;

      console.log(`🔍 DEBUG: Coupon ${coupon.code}: 
        - Product match: ${hasMatchingProduct} (${couponProductIds.length} restrictions)
        - Category match: ${hasMatchingCategory} (${couponCategoryIds.length} restrictions)
        - Applicable: ${isApplicable}`);

      return isApplicable;
    });

    console.log(
      `🔍 DEBUG: Found ${availableCoupons.length} applicable coupons`
    );

    if (availableCoupons.length > 0) {
      availableCoupons.forEach((coupon, index) => {
        console.log(
          `🔍 DEBUG: ${index + 1}. ${coupon.code} - ${coupon.discount_type} ${coupon.discount_value
          } (Min: ₹${coupon.min_order_value})`
        );
      });
    } else {
      console.log(
        `🔍 DEBUG: No applicable coupons found for current cart items`
      );
      console.log(
        `🔍 DEBUG: - Total coupons in database: ${allCoupons.length}`
      );
      console.log(`🔍 DEBUG: - Cart subtotal: ₹${subtotal}`);
      console.log(
        `🔍 DEBUG: - Cart categories: ${categoryIds.join(", ") || "None"}`
      );
      console.log(
        `🔍 DEBUG: - Cart product IDs: ${productIds.join(", ") || "None"}`
      );
    }

    if (!availableCoupons.length) {
      return sendWhatsAppText({
        to: fromPhone,
        body: "❌ No coupons available for your current cart items.\n\nProceeding to address selection...",
      }).then(() => showAddressSelection(fromPhone));
    }

    // Create list rows for coupons
    console.log(
      `🔍 DEBUG: Creating list rows for ${availableCoupons.length} coupons`
    );

    const couponRows = availableCoupons.slice(0, 10).map((coupon) => {
      const discountText =
        coupon.discount_type === "PERCENTAGE"
          ? `${coupon.discount_value}%`
          : `₹${coupon.discount_value}`;
      // Limit the description to 70 characters
      const description = coupon.description.slice(0, 70) || "Discount";
      const minOrder = coupon.min_order_value
        ? `Min: ₹${coupon.min_order_value}`
        : "";

      const row = {
        id: `COUPON_${coupon.code}`,
        title: `${coupon.code} - ${discountText}`,
        description: `${description}`,
      };

      console.log(`🔍 DEBUG: Created row:`, JSON.stringify(row, null, 2));
      return row;
    });

    // Add skip option
    couponRows.push({
      id: "SKIP_COUPON",
      title: "Skip Coupon",
      description: "Continue without applying any coupon",
    });

    // Create sections for the list
    const sections = [
      {
        title: "Available Coupons",
        rows: couponRows,
      },
    ];

    console.log(
      `🔍 DEBUG: Final list structure:`,
      JSON.stringify(sections, null, 2)
    );

    try {
      // Set strict state for coupon selection
      await WaSessions.upsertState(fromPhone, "CHECKOUT_COUPON_SELECTION", context);

      console.log(`🔍 DEBUG: Attempting to send WhatsApp list to ${fromPhone}`);
      return await sendWhatsAppList({
        to: fromPhone,
        body: "🎫 Select a coupon to apply to your order:",
        buttonText: "Select Coupon",
        sections: sections,
      });
    } catch (listError) {
      console.error("🔍 DEBUG: Error sending coupon list:", listError);

      // Fallback to buttons if list fails
      const buttons = availableCoupons.slice(0, 3).map((coupon) => ({
        id: `COUPON_${coupon.code}`,
        title: `${coupon.code}`,
      }));
      buttons.push({ id: "SKIP_COUPON", title: "Skip" });

      return sendWhatsAppButtons({
        to: fromPhone,
        body: "🎫 Select a coupon to apply to your order:",
        buttonText: "Select Coupon",
        sections: sections,
      });
    }
  } catch (e) {
    console.error("Error showing coupons:", e?.message);
    return showAddressSelection(fromPhone);
  }
}

// Apply coupon to order
async function applyCouponToOrder(fromPhone, couponCode) {
  try {
    const context = await getSessionContext(fromPhone);
    const coupon = await Coupon.getByCode(couponCode);

    if (!coupon || !coupon.is_active || coupon.status !== 'ACTIVE') {
      return sendWhatsAppText({
        to: fromPhone,
        body: "Invalid or inactive coupon code.",
      }).then(() => showAvailableCoupons(fromPhone));
    }

    // Ensure we have orderItems in context, rebuild if missing
    if (!context.orderItems || !context.orderItems.length) {
      console.log("🔍 DEBUG: OrderItems missing, rebuilding from cart...");
      const orderItems = [];
      let subtotal = 0;

      for (const item of context.cart || []) {
        const prodRows = await Product.getByCode(item.code);
        if (prodRows && prodRows.length > 0) {
          const product = prodRows[0];
          const unitPrice = Number(product.selling_price || 0);
          const lineTotal = unitPrice * item.qty;
          subtotal += lineTotal;

          orderItems.push({
            code: item.code,
            name: product.product_name,
            qty: item.qty,
            unitPrice,
            lineTotal,
          });
        }
      }

      context.orderItems = orderItems;
      context.subtotal = subtotal;
      console.log(
        `🔍 DEBUG: Rebuilt orderItems: ${orderItems.length} items, subtotal: ₹${subtotal}`
      );
    }

    const subtotal = context.subtotal || 0;
    let discount = 0;

    if (coupon.discount_type === "PERCENTAGE") {
      discount = (subtotal * coupon.discount_value) / 100;
      if (coupon.max_discount && discount > coupon.max_discount) {
        discount = coupon.max_discount;
      }
    } else {
      discount = coupon.discount_value;
    }

    const total = Math.max(0, subtotal - discount); // Ensure total doesn't go below 0
    context.appliedCoupon = coupon;
    context.couponDiscount = discount;
    context.finalTotal = total;
    // We are still in coupon/checkout flow, but about to move to address. 
    // Actually applyCouponToOrder immediately calls showAddressSelection, which sets its own state.
    // So we can keep a temporary state or just update context. 
    // Let's update context but technically we are transitioning. 
    await setSessionContext(fromPhone, "CHECKOUT_COUPON_SELECTION", context);

    console.log(
      `Coupon ${couponCode} applied. Discount: ₹${discount}, New total: ₹${total}`
    );

    console.log(
      `Coupon ${couponCode} applied. Discount: ₹${discount}, New total: ₹${total}`
    );

    // Proceed to Address Selection instead of immediate payment
    return showAddressSelection(fromPhone);
  } catch (e) {
    console.error("Error applying coupon:", e?.message);

    // Check if it's a Razorpay amount error
    if (
      e?.error?.code === "BAD_REQUEST_ERROR" &&
      e?.error?.description?.includes("minimum amount")
    ) {
      return sendWhatsAppButtons({
        to: fromPhone,
        body: "Order amount is too small for online payment (minimum ₹1.00). Would you like to proceed with Cash on Delivery instead?",
        buttons: [
          { id: "PROCEED_COD", title: "Cash on Delivery" },
          { id: "APPLY_COUPON", title: "Change Coupon" },
        ],
      });
    }

    return sendWhatsAppText({
      to: fromPhone,
      body: "Error applying coupon. Please try again or contact support.",
    });
  }
}

// Ask for Payment Method
// Ask for Payment Method
async function askPaymentMethod(fromPhone, providedContext = null) {
  try {
    console.log(`🔍 DEBUG: askPaymentMethod for ${fromPhone}`);
    // Use provided context or fetch if missing
    let context = providedContext || await getSessionContext(fromPhone);
    let total = Number(context.finalTotal || context.subtotal || 0);

    // If total is 0 but we have items, try to recalculate (Safety net)
    if (total <= 0 && context.cart && context.cart.length) {
      console.log("🔍 DEBUG: Total is 0 but cart exists. Recalculating...");
      let subtotal = 0;
      const orderItems = [];

      for (const item of context.cart) {
        const prodRows = await Product.getByCode(item.code);
        const prod = (prodRows && prodRows.length) ? prodRows[0] : null;
        if (prod) {
          const unitPrice = Number(prod.selling_price || 0);
          const lineTotal = unitPrice * item.qty;
          subtotal += lineTotal;
          orderItems.push({
            code: item.code,
            name: prod.product_name,
            qty: item.qty,
            unitPrice,
            lineTotal
          });
        }
      }

      if (subtotal > 0) {
        context.orderItems = orderItems;
        context.subtotal = subtotal;
        context.finalTotal = subtotal - (context.couponDiscount || 0);
        total = context.finalTotal;
        // Save updated context
        await setSessionContext(fromPhone, "CHECKOUT", context);
        console.log(`🔍 DEBUG: Recalculated Total: ${total}`);
      }
    }

    if (isNaN(total)) total = 0;

    const subtotal = context.subtotal || total;
    const discount = context.couponDiscount || 0;

    let bodyText = ``;
    if (discount > 0) {
      bodyText = `💰 Subtotal: ₹${Number(subtotal).toFixed(2)}\n🎫 Discount: -₹${Number(discount).toFixed(2)}\n📉 Final Total: ₹${total.toFixed(2)}\n\nHow would you like to pay?`;
    } else {
      bodyText = `Your order total is ₹${total.toFixed(2)}.\n\nHow would you like to pay?`;
    }

    console.log(`🔍 DEBUG: Asking payment method. Total: ${total}`);

    // Set strict state for payment method
    await WaSessions.upsertState(fromPhone, "CHECKOUT_PAYMENT_METHOD", context);

    return await sendWhatsAppButtons({
      to: fromPhone,
      body: bodyText,
      buttons: [
        { id: "PAY_COD", title: "Cash on Delivery" },
        { id: "PAY_ONLINE", title: "Online Payment" },
      ],
    });
  } catch (e) {
    console.error("Error asking payment method:", e);
    // Try sending a text message fallback if buttons fail
    try {
      await sendWhatsAppText({
        to: fromPhone,
        body: "Error loading payment options. Type 'COD' for Cash on Delivery or 'ONLINE' for Online Payment."
      });
    } catch (err) {
      console.error("Error sending fallback text:", err);
    }
    return null;
  }
}



// Proceed to payment
async function proceedToPayment(fromPhone, io) {
  try {
    const context = await getSessionContext(fromPhone);
    console.log("Payment context:", JSON.stringify(context, null, 2));

    // Recalculate totals if not present
    let subtotal = context.subtotal || 0;
    let orderItems = context.orderItems || [];

    // If orderItems is empty but cart exists, recalculate
    if (!orderItems.length && context.cart && context.cart.length) {
      console.log("Recalculating order items from cart...");
      orderItems = [];
      subtotal = 0;

      for (const item of context.cart) {
        console.log(`Looking up product: ${item.code}`);
        const prodRows = await Product.getByCode(item.code);
        console.log(`Product lookup result:`, prodRows);

        const prod =
          Array.isArray(prodRows) && prodRows.length ? prodRows[0] : null;
        if (!prod) {
          console.log(`Product ${item.code} not found in database`);
          continue;
        }

        const unitPrice = Number(prod.selling_price || 0);
        const lineTotal = unitPrice * item.qty;
        subtotal += lineTotal;

        console.log(
          `Product ${item.code}: ${prod.product_name}, Price: ₹${unitPrice}, Qty: ${item.qty}, Total: ₹${lineTotal}`
        );

        orderItems.push({
          code: item.code,
          name: prod.product_name,
          qty: item.qty,
          unitPrice,
          lineTotal,
        });
      }

      // Update context with recalculated data
      context.orderItems = orderItems;
      context.subtotal = subtotal;
      await setSessionContext(fromPhone, "CHECKOUT", context);
    }

    const discount = context.couponDiscount || 0;
    const total = context.finalTotal || subtotal - discount;

    console.log(
      `Payment calculation: subtotal=${subtotal}, discount=${discount}, total=${total}`
    );

    // Check if total is valid
    if (total <= 0 || !orderItems.length) {
      return sendWhatsAppText({
        to: fromPhone,
        body: "Invalid order amount. Please add items to your cart first. Send 'cart' to view your cart or 'ADD <CODE> x<qty>' to add items.",
      });
    }

    // Create Razorpay order
    const razorpayOrder = await createPaymentOrder(
      total,
      "INR",
      `order_${Date.now()}`
    );

    // Create order in database
    const cust = await findCustomerByPhone(fromPhone);
    const customerId = cust ? cust.customer_code : (context.bn_customer_code || null);

    let createdOrder;
    try {
      createdOrder = await Orders.createWithItems({
        waPhone: fromPhone,
        customerId: customerId,
        status: "PENDING",
        items: context.orderItems,
        paymentMethod: "RAZORPAY",
        shippingAddress: context.shippingAddress || null,
        couponCode: context.appliedCoupon?.code || null,
        couponDiscount: discount,
        razorpayOrderId: razorpayOrder.id,
        razorpayOrderId: razorpayOrder.id,
        meta: { source: "whatsapp_bot", razorpayOrder },
        referredBy: cust ? cust.refer_by : null,
        shopid: context.shop_id || null,
      });
    } catch (dbError) {
      console.error("Database error creating order:", dbError.message);
      if (dbError.message.includes("Unknown column")) {
        return sendWhatsAppText({
          to: fromPhone,
          body: "Database needs to be updated. Please run: node migrate-orders-table.js",
        });
      }
      throw dbError;
    }

    // Create notification for new order
    try {
      const orderWithDetails = await Orders.getWithItems(createdOrder.id);
      const customerName = orderWithDetails?.customer_name || cust?.person_name || cust?.name || fromPhone;

      const itemCount = context.orderItems?.length || 0;
      const paymentMethod = orderWithDetails?.payment_method;
      const paymentMethodText = paymentMethod === "COD" ? "Cash on Delivery" : "Online Payment";

      const notificationData = {
        title: "New Order Received",
        message: `Order ${createdOrder.order_uid} | ${customerName} | ${itemCount} item${itemCount > 1 ? 's' : ''} | ₹${Number(total).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} | ${paymentMethodText}`,
        type: "success",
        entity_id: createdOrder.id.toString(),
        entity_type: "order"
      };

      await Notification.create(notificationData);

      // Emit socket event for order delivery notifications
      if (io) {
        io.emit("new_order", notificationData);
        io.emit("new_notification", notificationData);
      }

      // Send device notification to the employee who referred the customer
      const referredByEmployeeId = createdOrder.referred_by || orderWithDetails?.referred_by || cust?.refer_by;
      if (referredByEmployeeId) {
        try {
          const deviceNotifData = {
            employee_id: referredByEmployeeId.toString(),
            title: "New Order from Your Customer",
            message: `Order ${createdOrder.order_uid} from ${customerName} | ${itemCount} item${itemCount > 1 ? 's' : ''} | ₹${Number(total).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
            type: "success",
            entity_id: createdOrder.id.toString(),
            entity_type: "order"
          };

          // Save device notification to database
          await Notification.createDeviceNotification(deviceNotifData);

          // Send Socket.IO notification (for app in foreground)
          if (io) {
            io.emit(`device_notification_${referredByEmployeeId}`, deviceNotifData);
          }

          // Send FCM push notification (works when app is closed/background)
          try {
            const fcmService = require("../services/fcmService");
            const fcmTokens = await Notification.getFCMTokens(referredByEmployeeId.toString());

            console.log(`📱 [ORDER] FCM Tokens for employee ${referredByEmployeeId}:`, fcmTokens?.length || 0);

            if (fcmTokens && fcmTokens.length > 0) {
              console.log(`📱 [ORDER] Sending FCM notification to ${fcmTokens.length} device(s)`);

              const fcmResult = await fcmService.sendMulticastNotification(
                fcmTokens,
                {
                  title: deviceNotifData.title,
                  body: deviceNotifData.message,
                },
                {
                  type: deviceNotifData.type,
                  entity_type: deviceNotifData.entity_type,
                  entity_id: deviceNotifData.entity_id,
                  notification_id: deviceNotifData.id?.toString() || "",
                }
              );

              if (fcmResult.success) {
                console.log(`✅ [ORDER] FCM notification sent successfully to ${fcmResult.successCount} device(s)`);
              } else {
                console.error(`❌ [ORDER] Failed to send FCM notification:`, fcmResult.error);
              }
            } else {
              console.log(`⚠️ [ORDER] No FCM tokens found for employee ${referredByEmployeeId}`);
            }
          } catch (fcmErr) {
            console.error("Error sending FCM notification for order:", fcmErr);
            // Don't fail the request if FCM fails
          }
        } catch (deviceNotifErr) {
          console.error("Error creating device notification for order:", deviceNotifErr);
          // Don't fail the request if device notification fails
        }
      } else {
        console.log(`⚠️ [ORDER] No referred_by employee found for order ${createdOrder.order_uid}`);
      }
    } catch (notifErr) {
      console.error("Error creating order notification:", notifErr);
      // Don't fail the request if notification fails
    }

    const baseUrl = process.env.SERVER_URL || "https://cecd-183-87-14-224.ngrok-free.app"; // Fallback to hardcoded if env missing (User should update env)
    const paymentLink = `${baseUrl}/api/payment/page?order_id=${razorpayOrder.id}&amount=${total}&phone=${fromPhone}`;

    const itemList = context.orderItems.map(item =>
      `• ${item.name} x${item.qty} - ₹${Number(item.lineTotal).toFixed(2)}`
    ).join("\n");

    const summary = `💳 Payment Summary:\n\n${itemList}\n\n🆔 Order ID: ${createdOrder.order_uid}\n\n💰 Subtotal: ₹${Number(
      subtotal
    ).toFixed(2)}${discount > 0 ? `\n🎫 Discount: -₹${Number(discount).toFixed(2)}` : ""
      }\n📉 Total: ₹${Number(total).toFixed(2)}\n\nComplete your payment securely via Razorpay.`;

    try {
      await sendWhatsAppCTAUrl({
        to: fromPhone,
        header: "Payment Request",
        body: summary,
        footer: "Vaata ERP",
        buttonText: "Pay Now",
        url: paymentLink
      });
    } catch (ctaError) {
      console.error("Failed to send CTA URL message, falling back to text:", ctaError.message);

      const textSummary = `💳 Payment Summary:\n
      \n🆔 Order ID: ${createdOrder.order_uid}\n\n💰 Subtotal: ₹${Number(
        subtotal
      ).toFixed(2)}${discount > 0 ? `\n🎫 Discount: -₹${Number(discount).toFixed(2)}` : ""
        }\n💳 Total: ₹${Number(total).toFixed(2)}\n\nClick the link below to complete payment:\n${paymentLink}\n\nAfter payment, you'll receive confirmation within 3-4 days.`;

      await sendWhatsAppText({
        to: fromPhone,
        body: textSummary,
      });
    }

    return;
  } catch (e) {
    console.error("Error proceeding to payment:", e?.message);

    // Check if it's a Razorpay amount error
    if (
      e?.error?.code === "BAD_REQUEST_ERROR" &&
      e?.error?.description?.includes("minimum amount")
    ) {
      return sendWhatsAppButtons({
        to: fromPhone,
        body: "Order amount is too small for online payment (minimum ₹1.00). Would you like to proceed with Cash on Delivery instead?",
        buttons: [
          { id: "PROCEED_COD", title: "Cash on Delivery" },
          { id: "ADD_MORE_ITEMS", title: "Add More Items" },
        ],
      });
    }

    return sendWhatsAppText({
      to: fromPhone,
      body: "Error creating payment link. Please try again or contact support.",
    });
  }
}

// Proceed with Cash on Delivery
async function proceedWithCOD(fromPhone, io) {
  try {
    const context = await getSessionContext(fromPhone);
    const subtotal = context.subtotal || 0;
    const discount = context.couponDiscount || 0;
    const total = context.finalTotal || subtotal;

    // Create order in database with COD
    const cust = await findCustomerByPhone(fromPhone);
    const customerId = cust ? cust.customer_code : (context.bn_customer_code || null);

    let createdOrder;
    try {
      createdOrder = await Orders.createWithItems({
        waPhone: fromPhone,
        customerId: customerId,
        status: "PENDING",
        items: context.orderItems,
        paymentMethod: "COD",
        shippingAddress: context.shippingAddress || null,
        couponCode: context.appliedCoupon?.code || null,
        couponDiscount: discount,
        couponDiscount: discount,
        meta: { source: "whatsapp_bot" },
        referredBy: cust ? cust.refer_by : null,
        shopid: context.shop_id || null,
      });
    } catch (dbError) {
      console.error("Database error creating COD order:", dbError.message);
      if (dbError.message.includes("Unknown column")) {
        return sendWhatsAppText({
          to: fromPhone,
          body: "Database needs to be updated. Please run: node migrate-orders-table.js",
        });
      }
      throw dbError;
    }

    // Create notification for new order
    try {
      const orderWithDetails = await Orders.getWithItems(createdOrder.id);
      const customerName = orderWithDetails?.customer_name || cust?.person_name || cust?.name || fromPhone;

      const itemCount = context.orderItems?.length || 0;

      const notificationData = {
        title: "New Order Received",
        message: `Order ${createdOrder.order_uid} | ${customerName} | ${itemCount} item${itemCount > 1 ? 's' : ''} | ₹${Number(total).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} | Cash on Delivery`,
        type: "success",
        entity_id: createdOrder.id.toString(),
        entity_type: "order"
      };

      await Notification.create(notificationData);

      // Emit socket event for order delivery notifications
      if (io) {
        io.emit("new_order", notificationData);
        io.emit("new_notification", notificationData);
      }

      // Send device notification to the employee who referred the customer
      const referredByEmployeeId = createdOrder.referred_by || orderWithDetails?.referred_by || cust?.refer_by;
      if (referredByEmployeeId) {
        try {
          const deviceNotifData = {
            employee_id: referredByEmployeeId.toString(),
            title: "New Order from Your Customer",
            message: `Order ${createdOrder.order_uid} from ${customerName} | ${itemCount} item${itemCount > 1 ? 's' : ''} | ₹${Number(total).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
            type: "success",
            entity_id: createdOrder.id.toString(),
            entity_type: "order"
          };

          // Save device notification to database
          await Notification.createDeviceNotification(deviceNotifData);

          // Send Socket.IO notification (for app in foreground)
          if (io) {
            io.emit(`device_notification_${referredByEmployeeId}`, deviceNotifData);
          }

          // Send FCM push notification (works when app is closed/background)
          try {
            const fcmService = require("../services/fcmService");
            const fcmTokens = await Notification.getFCMTokens(referredByEmployeeId.toString());

            console.log(`📱 [ORDER] FCM Tokens for employee ${referredByEmployeeId}:`, fcmTokens?.length || 0);

            if (fcmTokens && fcmTokens.length > 0) {
              console.log(`📱 [ORDER] Sending FCM notification to ${fcmTokens.length} device(s)`);

              const fcmResult = await fcmService.sendMulticastNotification(
                fcmTokens,
                {
                  title: deviceNotifData.title,
                  body: deviceNotifData.message,
                },
                {
                  type: deviceNotifData.type,
                  entity_type: deviceNotifData.entity_type,
                  entity_id: deviceNotifData.entity_id,
                  notification_id: deviceNotifData.id?.toString() || "",
                }
              );

              if (fcmResult.success) {
                console.log(`✅ [ORDER] FCM notification sent successfully to ${fcmResult.successCount} device(s)`);
              } else {
                console.error(`❌ [ORDER] Failed to send FCM notification:`, fcmResult.error);
              }
            } else {
              console.log(`⚠️ [ORDER] No FCM tokens found for employee ${referredByEmployeeId}`);
            }
          } catch (fcmErr) {
            console.error("Error sending FCM notification for order:", fcmErr);
            // Don't fail the request if FCM fails
          }
        } catch (deviceNotifErr) {
          console.error("Error creating device notification for order:", deviceNotifErr);
          // Don't fail the request if device notification fails
        }
      } else {
        console.log(`⚠️ [ORDER] No referred_by employee found for order ${createdOrder.order_uid}`);
      }
    } catch (notifErr) {
      console.error("Error creating order notification:", notifErr);
      // Don't fail the request if notification fails
    }

    const itemList = context.orderItems.map(item =>
      `• ${item.name} x${item.qty} - ₹${Number(item.lineTotal).toFixed(2)}`
    ).join("\n");

    const summary = `✅ Order Confirmed (Cash on Delivery)!\n\n${itemList}\n\n🆔 Order ID: ${createdOrder.order_uid}\n\n💰 Subtotal: ₹${Number(
      subtotal
    ).toFixed(2)}${discount > 0 ? `\n🎫 Discount: -₹${Number(discount).toFixed(2)}` : ""
      }\n💳 Total: ₹${Number(total).toFixed(2)}\n\nYour order will be delivered within 3-4 business days.\nPayment will be collected on delivery.\n\nThank you for your purchase! 🙏\n\n 
      Your Delivery Address: ${context.shippingAddress}`;

    await sendWhatsAppText({
      to: fromPhone,
      body: summary,
    });

    // --- Generate and Send Invoice PDF ---
    try {
      // Need to fetch the full order with items for the invoice generator
      const orderForInvoice = await Orders.getWithItems(createdOrder.id);

      // Generate Custom Invoice Number (VAATA + 7 random digits)
      const randomId = Math.floor(1000000 + Math.random() * 9000000); // 7 digit random
      const invoiceNumber = `VAATA${randomId}`;
      orderForInvoice.invoice_number = invoiceNumber; // Set for PDF generator

      const invoiceDir = path.join(__dirname, "..", "uploads", "invoices");
      if (!fs.existsSync(invoiceDir)) {
        fs.mkdirSync(invoiceDir, { recursive: true });
      }

      // Use invoice number in filename for better organization
      const filename = `${invoiceNumber}.pdf`;
      const filePath = path.join(invoiceDir, filename);

      console.log(`Generating invoice PDF for COD Order ${createdOrder.id} (${invoiceNumber})...`);
      await generateInvoicePDF(orderForInvoice, filePath);

      // Update Database with Invoice Details (Store relative path for potential public access)
      // Path relative to project root or uploads folder. Let's store "uploads/invoices/filename.pdf"
      const relativePath = `uploads/invoices/${filename}`;
      await Orders.updateInvoice(createdOrder.id, invoiceNumber, relativePath);
      console.log(`Invoice details updated in DB: ${invoiceNumber}, Path: ${relativePath}`);

      console.log(`Uploading invoice PDF to WhatsApp...`);
      const mediaId = await uploadWhatsAppMedia(filePath);

      console.log(`Sending invoice document to ${fromPhone}...`);
      await sendWhatsAppDocument({
        to: fromPhone,
        mediaId: mediaId,
        filename: filename,
        caption: `📄 Here is your Tax Invoice for Order #${createdOrder.order_uid}`,
      });

      // NO DELETION: fs.unlinkSync(filePath);
      console.log(`✅ Invoice sent and stored at ${filePath}`);
    } catch (pdfError) {
      console.error("Error generating/sending invoice PDF for COD:", pdfError.message);
      // Don't throw, as the main confirmation text was already sent
    }

    // Schedule feedback after 5 minutes
    setTimeout(async () => {
      try {
        const context = await getSessionContext(fromPhone);

        // Store feedback expectation in session
        context.awaiting_feedback = true;
        context.last_order_id = createdOrder.id;

        await WaSessions.upsertState(fromPhone, "WAITING_FOR_FEEDBACK", context);

        await sendWhatsAppText({
          to: fromPhone,
          body:
            "⭐ We'd love your feedback!\n\n" +
            "Please reply with a rating from 1 to 5, followed by an optional comment.\n\n" +
            "Example:\n" +
            "5 Excellent service\n" +
            "or simply:\n" +
            "4"
        });

        console.log(`📩 Feedback request sent to ${fromPhone}`);
      } catch (err) {
        console.error("Feedback scheduling error:", err.message);
      }
    }, 1 * 60 * 1000); // 1 minutes

    // -------------------------------------

    return;
  } catch (e) {
    console.error("Error proceeding with COD:", e?.message);
    return sendWhatsAppText({
      to: fromPhone,
      body: "Error creating COD order. Please try again or contact support.",
    });
  }
}

// Show previous orders for a phone number
async function showPreviousOrders(fromPhone) {
  try {
    console.log(`Fetching previous orders for phone: ${fromPhone}`);

    // Validate phone number format
    if (!fromPhone || fromPhone.length < 10) {
      console.error(`Invalid phone number: ${fromPhone}`);
      return sendWhatsAppText({
        to: fromPhone,
        body: "Invalid phone number format. Please contact support.",
      });
    }

    const orders = await Orders.getByPhone(fromPhone, 10);
    console.log(`Found ${orders.length} orders for phone: ${fromPhone}`);

    if (!orders || orders.length === 0) {
      return sendWhatsAppText({
        to: fromPhone,
        body: "You don't have any previous orders. Start a new order to get started!",
      });
    }

    // Create list rows for orders
    const orderRows = orders.slice(0, 10).map((order) => {
      const date = new Date(order.created_at).toLocaleDateString();
      const status = order.status || "PENDING";
      const total = order.total || 0;

      const displayId = order.order_uid || order.id;
      return {
        id: `ORDER_${displayId}`,
        title: `Order #${displayId}`,
        description: `₹${total} • ${status} • ${date}`,
      };
    });

    // Create sections for the list
    const sections = [
      {
        title: "Your Previous Orders",
        rows: orderRows,
      },
    ];

    try {
      return await sendWhatsAppList({
        to: fromPhone,
        body: "📋 Select an order to view details:",
        buttonText: "View Orders",
        sections: sections,
      });
    } catch (listError) {
      console.error("Error sending WhatsApp list:", listError);

      // Fallback to text message if list fails
      const orderList = orders
        .slice(0, 10)
        .map(
          (order) =>
            `• Order #${order.id} - ₹${order.total} (${order.status
            }) - ${new Date(order.created_at).toLocaleDateString()}`
        )
        .join("\n");

      return sendWhatsAppText({
        to: fromPhone,
        body: `📋 Your Previous Orders:\n\n${orderList}\n\nTo view details of a specific order, type: ORDER <order_number>\nExample: ORDER ${orders[0].order_uid || orders[0].id}`,
      });
    }
  } catch (e) {
    console.error("Error showing previous orders:", e?.message);
    return sendWhatsAppText({
      to: fromPhone,
      body: "Error fetching your orders. Please try again later.",
    });
  }
}

// Show order details with summary, payment status, and delivery status
async function showOrderDetails(fromPhone, orderId) {
  try {
    const order = await Orders.getByPhoneAndId(fromPhone, orderId);

    if (!order) {
      return sendWhatsAppText({
        to: fromPhone,
        body: "Order not found. Please try again.",
      });
    }

    const items = order.items || [];
    const itemList = items
      .map(
        (item) =>
          `• ${item.product_name} (${item.product_code}) × ${item.quantity} - ₹${item.line_total}`
      )
      .join("\n");

    const paymentStatus = order.payment_status || "PENDING";
    const deliveryStatus = order.delivery_status || "PENDING";
    const orderStatus = order.status || "PENDING";

    const displayId = order.order_uid || order.id;
    const summary = `📦 Order #${displayId
      } Details:\n\n${itemList}\n\n💰 Subtotal: ₹${order.subtotal
      }\n🎫 Discount: ₹${order.discount || 0}\n💳 Total: ₹${order.total
      }\n\n📊 Status:\n• Order: ${orderStatus}\n• Payment: ${paymentStatus}\n• Delivery: ${deliveryStatus}\n
      Delivery Address: ${order.shipping_address}\n\n📅 Ordered: ${new Date(
        order.created_at
      ).toLocaleString()}`;

    // Determine which buttons to show
    const buttons = [];

    // Always show ReOrder button
    buttons.push({
      id: `REORDER_${order.id}`, // Maintain internal ID for functionality if needed, but safer to use what we have. API logic supports both now.
      title: "ReOrder",
    });



    return sendWhatsAppButtons({
      to: fromPhone,
      body: summary,
      buttons,
    });
  } catch (e) {
    console.error("Error showing order details:", e?.message);
    return sendWhatsAppText({
      to: fromPhone,
      body: "Error fetching order details. Please try again later.",
    });
  }
}

// Reorder items from a previous order
async function reorderItems(fromPhone, orderId) {
  try {
    const order = await Orders.getByPhoneAndId(fromPhone, orderId);

    if (!order) {
      return sendWhatsAppText({
        to: fromPhone,
        body: "Order not found. Please try again.",
      });
    }

    const items = order.items || [];
    if (!items.length) {
      return sendWhatsAppText({
        to: fromPhone,
        body: "No items found in this order.",
      });
    }

    // Create new cart context with items from previous order
    const context = {
      cart: items.map((item) => ({
        code: item.product_code,
        qty: item.quantity,
      })),
      subtotal: 0,
      couponDiscount: 0,
      finalTotal: 0,
    };

    // Set session to NEW_ORDER state with the reordered items
    await setSessionContext(fromPhone, "NEW_ORDER", context);

    const itemList = items
      .map(
        (item) =>
          `• ${item.product_name} (${item.product_code}) × ${item.quantity}`
      )
      .join("\n");

    return sendWhatsAppButtons({
      to: fromPhone,
      body: `✅ Items added to cart from Order #${orderId}:\n\n${itemList}\n\nWhat would you like to do next?`,
      buttons: [
        { id: "CHECKOUT", title: "Checkout" },
        { id: "ADD_MORE_ITEMS", title: "Add More Items" },
      ],
    });
  } catch (e) {
    console.error("Error reordering items:", e?.message);
    return sendWhatsAppText({
      to: fromPhone,
      body: "Error adding items to cart. Please try again later.",
    });
  }
}




// Show Address Selection
async function showAddressSelection(fromPhone) {
  try {
    console.log(`🔍 DEBUG: showAddressSelection for ${fromPhone}`);

    // Update context context with latest totals to be sure
    const context = await getSessionContext(fromPhone);
    const appliedCoupon = context.appliedCoupon;
    const discount = context.couponDiscount || 0;
    const subtotal = context.subtotal || 0;
    const finalTotal = context.finalTotal || subtotal;


    let bodyText = "📍 Please select a delivery address:";
    if (appliedCoupon) {
      bodyText = `🎫 Coupon Applied: ${appliedCoupon.code}\n💰 Discount: -₹${Number(discount).toFixed(2)}\n📉 New Total: ₹${Number(finalTotal).toFixed(2)}\n\n📍 Please select a delivery address:`;
    }

    // 1. Check Main Customer Table, but first set strict state
    await WaSessions.upsertState(fromPhone, "CHECKOUT_ADDRESS_SELECTION", context);
    const cust = await findCustomerByPhone(fromPhone);
    const rows = [];

    if (cust) {
      // Existing flow for registered customers
      if (cust.address && cust.address.length > 5) {
        const personalAddrStr = `${cust.address}, ${cust.city || ''}, ${cust.state || ''}`.replace(/, ,/g, ',');
        rows.push({
          id: `ADDR_CUST_${cust.id}`,
          title: "Personal Address",
          description: personalAddrStr.substring(0, 60),
        });
      }

      // Add Shop addresses
      try {
        const shops = await Shop.getByCustomerId(cust.customer_code);
        shops.forEach(shop => {
          const shopAddrStr = `${shop.shop_address}, ${shop.shop_city || ''}`.replace(/, ,/g, ',');
          rows.push({
            id: `ADDR_SHOP_${shop.id}`,
            title: shop.shop_name || "Shop",
            description: shopAddrStr.substring(0, 60)
          });
        });
      } catch (err) {
        console.error("Error fetching shops:", err.message);
      }

      // Add "New Address" option for existing customers
      rows.push({
        id: "ADDR_NEW",
        title: "Add New Shop Address",
        description: "Add a new shop location",
      });

      return await sendWhatsAppList({
        to: fromPhone,
        body: bodyText,
        buttonText: "Select Address",
        sections: [
          {
            title: "Select Delivery Location",
            rows: rows.slice(0, 10),
          },
        ],
      });

    } else {
      // 2. Check Brand New Customer Table
      // ... (This block ends with sending list or starting new flow)
      // We need to set state for the list sending part above and below.

      // Note: logic is complex here. Let's find where we actually send the list for addresses and set state there.
      // The code above returns.

      // IMPORTANT: I missed setting state for the "cust" case above.
      // I need to intercept the return or set state before it.
      // Since I am already using multi_replace, I will target the end of showAddressSelection to ensure state is set.

      // 2. Check Brand New Customer Table
      console.log(`🔍 DEBUG: Not in Customer table, checking BrandNewCustomer...`);
      const brandNewCustRows = await BrandNewCustomer.getByPhone(fromPhone);
      const bnCust = brandNewCustRows && brandNewCustRows.length ? brandNewCustRows[0] : null;

      if (bnCust) {
        console.log(`✅ Found in BrandNewCustomer: ${bnCust.customer_code}`);
        const addrStr = `${bnCust.address}, ${bnCust.city}, ${bnCust.state}`;

        rows.push({
          id: `ADDR_BNC_${bnCust.id}`,
          title: bnCust.name || "My Address",
          description: addrStr.substring(0, 60)
        });

        return await sendWhatsAppList({
          to: fromPhone,
          body: `📍 Welcome back, ${bnCust.name}!\n${bodyText}`,
          buttonText: "Select Address",
          sections: [
            {
              title: "Your Address",
              rows: rows,
            },
          ],
        });

      } else {
        // 3. New User - Start Collection Flow
        console.log(`🔍 DEBUG: Brand new user. Starting data collection flow.`);

        // Start by asking Name
        await sendWhatsAppText({
          to: fromPhone,
          body: "Welcome! To place your order, we need a few details.\n\nPlease enter your *Full Name*:"
        });

        // Update Session
        const context = await getSessionContext(fromPhone);
        await WaSessions.upsertState(fromPhone, "WAITING_FOR_NC_NAME", context);
        return;
      }
    }
  } catch (e) {
    console.error("Error showing address selection:", e);
    await sendWhatsAppText({ to: fromPhone, body: `DEBUG Error: ${e.message}` });
  }
}

// Handle Address Selection
async function handleAddressSelection(fromPhone, addressId) {
  try {
    console.log(`🔍 DEBUG: handleAddressSelection ${addressId} for ${fromPhone}`);
    const context = await getSessionContext(fromPhone);
    let addrStr = "";

    if (addressId.startsWith("CUST_")) {
      // Fetch from Customer Table
      const cust = await findCustomerByPhone(fromPhone);
      if (cust) {
        addrStr = `${cust.address}, ${cust.city || ''}, ${cust.state || ''}`;
      }
    } else if (addressId.startsWith("SHOP_")) {
      // Fetch from Shop Table
      const shopId = addressId.replace("SHOP_", "");
      const shopRows = await Shop.getById(shopId);
      if (shopRows && shopRows.length > 0) {
        const s = shopRows[0];
        addrStr = `${s.shop_name}: ${s.shop_address}, ${s.shop_city || ''}, ${s.shop_state || ''}`;
        context.shop_id = shopId;
      }
    } else if (addressId.startsWith("BNC_")) {
      // Fetch from BrandNewCustomer Table
      const bncId = addressId.replace("BNC_", "");
      // Warning: We don't have GetByID in model, but we can query or use phone.
      // Let's assume user is same as phone owner for security?
      const brandNewCustRows = await BrandNewCustomer.getByPhone(fromPhone);
      const bnCust = brandNewCustRows && brandNewCustRows.length ? brandNewCustRows[0] : null;
      if (bnCust && String(bnCust.id) === String(bncId)) {
        addrStr = `${bnCust.address}, ${bnCust.city}, ${bnCust.state}`;
        // Also store BN code for order creation
        context.bn_customer_code = bnCust.customer_code;
      }
    } else {
      // Fallback or legacy Address ID
      const addrRows = await Address.getById(addressId);
      if (addrRows.length > 0) {
        const a = addrRows[0];
        addrStr = `[${a.address_type}] ${a.address_line1}, ${a.address_line2 || ''}, ${a.city}, ${a.state} ${a.postal_code}`;
      }
    }

    if (addrStr) {
      context.shippingAddress = addrStr;
      console.log(`🔍 DEBUG: Selected address: ${addrStr}`);
      await setSessionContext(fromPhone, "CHECKOUT", context);
      return askPaymentMethod(fromPhone, context);
    } else {
      console.log(`🔍 DEBUG: Address ID ${addressId} not found`);
      return sendWhatsAppText({ to: fromPhone, body: "Error selecting address. Please try again." });
    }

  } catch (e) {
    console.error("Error handling address selection:", e);
    await sendWhatsAppText({ to: fromPhone, body: `DEBUG Error handling addr: ${e.message}` });
    return proceedToPayment(fromPhone, io);
  }
}

// Handle New Address Request
async function handleNewAddressRequest(fromPhone) {
  try {
    console.log(`🔍 DEBUG: handleNewAddressRequest for ${fromPhone}`);

    // Ask user for Shop Name first
    await sendWhatsAppText({
      to: fromPhone,
      body: "Please enter the Name of your Shop:",
    });

    // Set state to waiting for shop name
    await WaSessions.upsertState(fromPhone, "WAITING_FOR_SHOP_NAME", await getSessionContext(fromPhone));

  } catch (e) {
    console.error("Error handling new address request:", e);
    await sendWhatsAppText({ to: fromPhone, body: "Error processing request. Please try 'Hi' to start over." });
  }
}

// Handle New Address Input
async function handleNewAddressInput(fromPhone, text) {
  try {
    console.log(`🔍 DEBUG: handleNewAddressInput for ${fromPhone}: ${text}`);
    if (!text || text.length < 5) {
      return sendWhatsAppText({
        to: fromPhone,
        body: "Address is too short. Please type your full address:",
      });
    }

    const cust = await findCustomerByPhone(fromPhone);
    let newAddressId = null;

    if (cust) {
      // Save address to DB
      const result = await Address.create({
        customer_id: cust.id,
        address_line1: text,
        city: "", // We put everything in line1 for now as it's unstructured text
        state: "",
        address_type: "other",
        is_default: 1
      });
      newAddressId = result.insertId;
      console.log(`✅ New address created with ID: ${newAddressId}`);
    } else {
      console.log("⚠️ No customer record found, cannot save address to DB yet.");
      // For guest users (not in DB), we might just store in session
    }

    // Send confirmation
    await sendWhatsAppText({
      to: fromPhone,
      body: "Our team will contact you for address verification.",
    });

    // Update context
    const context = await getSessionContext(fromPhone);
    context.shippingAddress = text; // or use structured if we had it
    if (newAddressId) {
      // Fetch to get formatted string if we want consistency, or just use text
      // const addrRows = await Address.getById(newAddressId);
      // if(addrRows[0]) ...
    }

    // Reset state to NEW_ORDER or directly to CHECKOUT flow
    // We are essentially in CHECKOUT flow
    await setSessionContext(fromPhone, "CHECKOUT", context);

    return askPaymentMethod(fromPhone, context);

  } catch (e) {
    console.error("Error handling address input:", e);
    await sendWhatsAppText({ to: fromPhone, body: "Error saving address. Please try again." });
  }
}

// Handle Shop Name Input
async function handleShopNameInput(fromPhone, text) {
  try {
    console.log(`🔍 DEBUG: handleShopNameInput for ${fromPhone}: ${text}`);
    if (!text || text.length < 2) {
      return sendWhatsAppText({
        to: fromPhone,
        body: "Shop name is too short. Please enter a valid Shop Name:",
      });
    }

    const context = await getSessionContext(fromPhone);
    context.temp_shop_name = text; // Store temporarily

    // Ask for Address next
    await sendWhatsAppText({
      to: fromPhone,
      body: `Thanks! Now please enter the Address for ${text}:`,
    });

    await WaSessions.upsertState(fromPhone, "WAITING_FOR_SHOP_ADDRESS", context);

  } catch (e) {
    console.error("Error handling shop name input:", e);
    return sendWhatsAppText({ to: fromPhone, body: "Error processing shop name. Please try again." });
  }
}

// Handle Shop Address Input
async function handleShopAddressInput(fromPhone, text) {
  try {
    console.log(`🔍 DEBUG: handleShopAddressInput for ${fromPhone}: ${text}`);
    if (!text || text.length < 5) {
      return sendWhatsAppText({
        to: fromPhone,
        body: "Address is too short. Please enter the full address:",
      });
    }

    const context = await getSessionContext(fromPhone);
    const shopName = context.temp_shop_name || "My Shop";
    const cust = await findCustomerByPhone(fromPhone);

    if (cust) {
      try {
        // Create new Shop entry
        const newShopId = await Shop.create({
          customer_id: cust.customer_code, // Linking by customer_code as per schema
          shop_name: shopName,
          shop_address: text,
          shop_city: "", // Can extend flow to ask for city if needed
          shop_state: "",
          owner_name: cust.name, // optional default
          phone: fromPhone // optional default
        });

        console.log(`✅ New Shop created with ID: ${newShopId}`);

        // Set as selected address
        context.shippingAddress = `${shopName}: ${text}`;
        context.shop_id = newShopId;
        delete context.temp_shop_name; // cleanup

        // Proceed to payment by setting state to checkout and calling payment method prompt
        await setSessionContext(fromPhone, "CHECKOUT", context);

        await sendWhatsAppText({
          to: fromPhone,
          body: `✅ New address saved for ${shopName}!`
        });

        return askPaymentMethod(fromPhone, context);

      } catch (dbErr) {
        console.error("Database error creating shop:", dbErr.message);
        return sendWhatsAppText({
          to: fromPhone,
          body: "Could not save the shop details. Please try again later."
        });
      }
    } else {
      console.log("⚠️ No customer record found, cannot save Shop to DB.");
      return sendWhatsAppText({
        to: fromPhone,
        body: "We could not identify your customer account. Please contact support."
      });
    }

    return sendWhatsAppText({ to: fromPhone, body: "Error processing address. Please try again." });
  } catch (e) {
    console.error("Error handling shop address input:", e);
    return sendWhatsAppText({ to: fromPhone, body: "Error processing address. Please try again." });
  }
}

// ---------------- NEW CUSTOMER FLOW HANDLERS ----------------

async function handleNCNameInput(fromPhone, text) {
  if (!text || text.length < 2) return sendWhatsAppText({ to: fromPhone, body: "Please enter a valid Name:" });

  const context = await getSessionContext(fromPhone);
  context.nc_name = text;

  await sendWhatsAppText({ to: fromPhone, body: `Thanks ${text}! Now, please enter your *Address*:` });
  await WaSessions.upsertState(fromPhone, "WAITING_FOR_NC_ADDRESS", context);
}

async function handleNCAddressInput(fromPhone, text) {
  if (!text || text.length < 5) return sendWhatsAppText({ to: fromPhone, body: "Address too short. Please enter full *Address*:" });

  const context = await getSessionContext(fromPhone);
  context.nc_address = text;

  await sendWhatsAppText({ to: fromPhone, body: `Got it. Now please enter your *City*:` });
  await WaSessions.upsertState(fromPhone, "WAITING_FOR_NC_CITY", context);
}

async function handleNCCityInput(fromPhone, text) {
  if (!text || text.length < 2) return sendWhatsAppText({ to: fromPhone, body: "Please enter a valid *City*:" });

  const context = await getSessionContext(fromPhone);
  context.nc_city = text;

  await sendWhatsAppText({ to: fromPhone, body: `Finally, please enter your *State*:` });
  await WaSessions.upsertState(fromPhone, "WAITING_FOR_NC_STATE", context);
}

async function handleNCStateInput(fromPhone, text) {
  if (!text || text.length < 2) return sendWhatsAppText({ to: fromPhone, body: "Please enter a valid *State*:" });

  const context = await getSessionContext(fromPhone);
  context.nc_state = text;

  await sendWhatsAppText({ to: fromPhone, body: `Please enter your *Pincode*:` });
  await WaSessions.upsertState(fromPhone, "WAITING_FOR_NC_PINCODE", context);
}

async function handleNCPincodeInput(fromPhone, text) {
  if (!text || text.length < 4) return sendWhatsAppText({ to: fromPhone, body: "Please enter a valid *Pincode*:" });

  const context = await getSessionContext(fromPhone);
  context.nc_pincode = text;

  await sendWhatsAppText({ to: fromPhone, body: `Almost done! Please enter your *Email Address* (or type 'skip'):` });
  await WaSessions.upsertState(fromPhone, "WAITING_FOR_NC_EMAIL", context);
}

async function handleNCEmailInput(fromPhone, text) {
  const context = await getSessionContext(fromPhone);

  // Basic validation or skip
  if (text.toLowerCase() === 'skip' || text.toLowerCase() === 'no') {
    context.nc_email = null;
  } else if (text.includes("@")) {
    context.nc_email = text;
  } else {
    context.nc_email = text; // Just store it even if not perfect, or ask again. strict validation might be annoying.
  }

  // -- Finalize Registration --
  try {
    const newCust = await BrandNewCustomer.create({
      name: context.nc_name,
      phone: fromPhone,
      address: context.nc_address,
      city: context.nc_city,
      state: context.nc_state,
      pincode: context.nc_pincode,
      email: context.nc_email
    });

    console.log(`✅ BrandNewCustomer created: ${newCust.customer_code}`);

    // Update Context
    context.bn_customer_code = newCust.customer_code;
    context.shippingAddress = `${context.nc_address}, ${context.nc_city}, ${context.nc_state} - ${context.nc_pincode}`;

    // Clean up temp data
    delete context.nc_name;
    delete context.nc_address;
    delete context.nc_city;
    delete context.nc_state;
    delete context.nc_pincode;
    delete context.nc_email;

    await setSessionContext(fromPhone, "CHECKOUT", context);

    await sendWhatsAppText({ to: fromPhone, body: `✅ Details saved! Your Customer ID is ${newCust.customer_code}.` });

    return askPaymentMethod(fromPhone, context);

  } catch (err) {
    console.error("Error creating BrandNewCustomer:", err);
    // If duplicate phone error (race condition), try fetching?
    if (err.message.includes("Duplicate entry")) {
      // Handle gracefully (not implemented fully here, just retry)
      await sendWhatsAppText({ to: fromPhone, body: "Partial Error: Account seems to exist. Proceeding..." });
      return askPaymentMethod(fromPhone, context);
    }

    return sendWhatsAppText({ to: fromPhone, body: "Error saving details. Please contact support." });
  }
}

// Helper to send state failure message
// Helper to send state failure message and resend active UI
async function sendMessageForStateFailure(phone, providedSession = null) {
  try {
    // Send the failure warning first
    await sendWhatsAppText({
      to: phone,
      body: "⚠️ *This option is no longer valid.* \n\nPlease continue with the latest message below 👇",
    });

    // Determine current state to resend UI
    const session = providedSession || await WaSessions.getByPhone(phone);
    if (!session || !session.current_state) return;

    console.log(`🔍 DEBUG: Resending UI for state: ${session.current_state}`);

    switch (session.current_state) {
      case "CHECKOUT_SUMMARY":
        return sendOrderSummary(phone);
      case "CHECKOUT_COUPON_SELECTION":
        return showAvailableCoupons(phone);
      case "CHECKOUT_ADDRESS_SELECTION":
        return showAddressSelection(phone);
      case "CHECKOUT_PAYMENT_METHOD":
        return askPaymentMethod(phone);
      case "PAYMENT_INITIATED":
        return sendWhatsAppText({
          to: phone,
          body: "Payment is already in progress. Please complete the payment using the link provided above."
        });
      case "WAITING_FOR_SHOP_NAME":
      case "WAITING_FOR_SHOP_ADDRESS":
        return handleNewAddressRequest(phone); // Partially correct, might restart flow a bit but better than nothing
      case "NEW_ORDER":
        // Optionally show cart or catalog
        return sendCartSummary(phone);
      default:
        // Do nothing for other states or if unsure
        break;
    }

  } catch (e) {
    console.error("Error sending state failure message:", e);
  }
}
// Feedback handler
async function handleFeedbackInput(fromPhone, text) {
  try {
    const context = await getSessionContext(fromPhone);

    if (!text) {
      return sendWhatsAppText({
        to: fromPhone,
        body: "Please send rating like: 5 Great service"
      });
    }

    // Parse rating + comment
    const match = text.trim().match(/^([1-5])(?:\s+(.*))?$/);

    if (!match) {
      return sendWhatsAppText({
        to: fromPhone,
        body:
          "❌ Invalid format.\n\n" +
          "Please reply like:\n" +
          "5 Excellent service\nor just:\n4"
      });
    }

    const rating = parseInt(match[1]);
    const comment = match[2] || null;

    // Identify customer
    const cust = await findCustomerByPhone(fromPhone);

    let clientId;
    let agentId = null;

    if (cust) {
      clientId = cust.customer_code;
      agentId = cust.created_by || null;
    } else {
      clientId = context.bn_customer_code;
    }

    await Feedback.create({
      clientId,
      agentId,
      orderId: context.last_order_id,
      rating,
      comment
    });

    // Clear state
    delete context.awaiting_feedback;
    delete context.last_order_id;
    await WaSessions.upsertState(fromPhone, null, context);

    await sendWhatsAppText({
      to: fromPhone,
      body: "🙏 Thank you for your feedback! It really helps us improve."
    });

    console.log(`⭐ Feedback saved for ${fromPhone}: ${rating}`);

  } catch (err) {
    console.error("Feedback error:", err);
    await sendWhatsAppText({
      to: fromPhone,
      body: "Error saving feedback. Please try again."
    });
  }
}

exports.getSessionContext = getSessionContext;
