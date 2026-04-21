const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const path = require("path");
const multer = require("multer");
const roleRoutes = require("./routes/roles.routes.js");
const employeeRoutes = require("./routes/employees.routes.js");
const employeeDetailsRoutes = require("./routes/employees_details.routes.js");
const categoryRoutes = require("./routes/category.routes.js");
const productRoutes = require("./routes/product.routes.js");
const customerRoutes = require("./routes/customer.routes.js");
const customerDetailsRoutes = require("./routes/customer_details.routes.js");
const inventoryRoutes = require("./routes/inventory.routes.js");
const addressRoutes = require("./routes/address.routes.js");
const shopRoutes = require("./routes/shop.routes.js");
const attendanceRoutes = require("./routes/attendance.routes.js");
const leaveRoutes = require("./routes/leave.routes.js");
const leadRoutes = require("./routes/leads.routes.js");
const permissionRoutes = require("./routes/permissions.routes.js");
const rolePermissionRoutes = require("./routes/role_permissions.routes.js");
const employeeRoleRoutes = require("./routes/employee_roles.routes.js");
const vehiclesRoutes = require("./routes/vehicles.routes.js");
const expenseRoutes = require("./routes/expense.routes.js");
const productHistoryRoutes = require("./routes/product_history.routes.js");
const offersRoutes = require("./routes/offers.routes.js");
const couponsRoutes = require("./routes/coupons.routes.js");
const cartRoutes = require("./routes/cart.routes.js");
const shopVisitRoutes = require("./routes/shop_visits.routes");
const whatsappRoutes = require("./routes/whatsapp.routes.js");
const paymentRoutes = require("./routes/payment.routes.js");
const ordersRoutes = require("./routes/orders.routes.js");
const DayPlan = require("./routes/day_plan.routes.js");
const holidayRoutes = require("./routes/holiday.routes.js");
const deliveryplans = require("./routes/deliveryplans.routes.js");
const deliveryPlanVisits = require("./routes/delivery_plan_visits.routes.js");
const orderReturnsRoutes = require("./routes/order_returns.routes.js");

const marketingCollateralsRoutes = require("./routes/marketingcollaterals.routes.js");
const collaterals_inventory = require("./routes/collaterals_inventory.routes.js");
const CollateralInventoryRequest = require("./routes/collateral_inventory_requests.routes.js");

const stocksRoutes = require("./routes/stocks.routes.js");
const proofRoutes = require("./routes/verifyProof.routes.js");
const reportAnIssueRoutes = require("./routes/reportAnIssue.routes.js");

const targetRoutes = require("./routes/targets.routes.js");
const dashboardRoutes = require("./routes/dashboard.routes.js"); // NEW: Dashboard stats
const notificationRoutes = require("./routes/notification.routes.js");
const brandNewCustomerRoutes = require("./routes/brandNewCustomer.routes.js");
const paymentCollectionRoutes = require("./routes/payment_collection.routes.js");
const paymentRequestRoutes = require("./routes/payment_request.routes.js");
const midDayPlanRequestRoutes = require("./routes/mid_day_plan_request.routes.js");
const liveLocationRoutes = require("./routes/live_location.routes.js");
const activityLogsRoutes = require("./routes/activity_logs.routes.js");
const shopFeedbackRoutes = require("./routes/shop_feedback.routes.js");
const feedbackRoutes = require("./routes/feedback.routes.js");
const salesPerformanceRoutes = require("./routes/salesPerformance.routes.js");
const demoProductHandoverRoutes = require("./routes/demo_product_handover.routes.js");
require("./models/feedback.model.js"); // Ensure Feedback table is created
require("./models/shop_feedback.model.js"); // Ensure Sales Agent Feedback table is created
require("./models/mid_day_plan_request.model.js"); // Ensure Mid-Day Plan Request table is created
require("./models/demo_product_handover.model.js"); // Ensure Demo Product Handover table is created

dotenv.config();

const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
    cors: {
        origin: [
            "http://localhost:5173",
            "http://localhost:3000",
            "https://crm-frontend.geektheo.in",
            "https://crm.vaatasmart.com",
            "http://crm-main.b-u-ac.in",
            "https://crm-main.b-u-ac.in",
            "http://crm-frontend.geektheo.in",
        ],
        methods: ["GET", "POST"],
        credentials: true
    }
});

const PORT = process.env.PORT || 7000;

app.use(cookieParser());
app.use(express.json());


const allowedOrigins = [
    "http://localhost:5173",
    "http://localhost:3000",
    "https://crm-frontend.geektheo.in",
    "https://crm.vaatasmart.com",
    "http://crm-main.b-u-ac.in",
    "https://crm-main.b-u-ac.in",
    "http://crm-frontend.geektheo.in",
];

app.use(cors({
    origin: function (origin, callback) {
        // Allow all origins for now to prevent payment page blocking
        callback(null, true);
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "x-device-id", "x-rtb-fingerprint-id"]
}));

// Attach io to req for use in controllers
app.use((req, res, next) => {
    req.io = io;
    next();
});

// Rate limiting for location updates (per employee)
const locationUpdateRateLimit = new Map(); // employee_id -> { count, resetTime }
const RATE_LIMIT_WINDOW = 60000; // 1 minute
const RATE_LIMIT_MAX_UPDATES = 60; // Max 60 updates per minute (1 per second average)

// Clean up old rate limit entries periodically
setInterval(() => {
    const now = Date.now();
    for (const [employeeId, data] of locationUpdateRateLimit.entries()) {
        if (now > data.resetTime) {
            locationUpdateRateLimit.delete(employeeId);
        }
    }
}, 60000); // Clean every minute

// Clean up location history older than 30 minutes every 30 minutes
setInterval(async () => {
    try {
        const LocationHistory = require("./models/location_history.model");
        // console.log("🧹 [CLEANUP] Removing old location history...");
        const result = await LocationHistory.cleanupOldHistoryMinutes(30);
        if (result && result.affectedRows > 0) {
            console.log(`✅ [CLEANUP] Deleted ${result.affectedRows} old location records.`);
        }
    } catch (err) {
        console.error("❌ [CLEANUP] Error removing old location history:", err.message);
    }
}, 30 * 60 * 1000); // Run every 30 minutes

// Location history storage (in-memory cache, last 100 locations per employee)
const locationHistoryCache = new Map(); // employee_id -> Array of locations

// Socket.io Connection Logic - Industry-Level Implementation
io.on("connection", (socket) => {
    console.log("🔌 [SOCKET] New client connected:", socket.id);

    // Store employee_id for this socket
    socket.employeeId = null;

    // Handle agent location updates with enhanced validation and rate limiting
    socket.on("agent_location_update", async (data) => {
        try {
            const { employee_id, latitude, longitude, battery_percentage, agent_name, role, accuracy, speed } = data;

            // Comprehensive validation
            if (!employee_id) {
                console.warn(" [LOCATION] Missing employee_id");
                socket.emit("location_error", { error: "Missing employee_id" });
                return;
            }

            // Store employee_id for this socket
            socket.employeeId = employee_id;

            // Rate limiting check
            const now = Date.now();
            const rateLimitData = locationUpdateRateLimit.get(employee_id);

            if (rateLimitData) {
                if (now < rateLimitData.resetTime) {
                    rateLimitData.count++;
                    if (rateLimitData.count > RATE_LIMIT_MAX_UPDATES) {
                        console.warn(` [RATE LIMIT] Too many updates from ${employee_id} (${rateLimitData.count} in window)`);
                        socket.emit("location_error", {
                            error: "Rate limit exceeded. Please reduce update frequency.",
                            retryAfter: Math.ceil((rateLimitData.resetTime - now) / 1000)
                        });
                        return;
                    }
                } else {
                    // Reset window
                    rateLimitData.count = 1;
                    rateLimitData.resetTime = now + RATE_LIMIT_WINDOW;
                }
            } else {
                // Initialize rate limit
                locationUpdateRateLimit.set(employee_id, {
                    count: 1,
                    resetTime: now + RATE_LIMIT_WINDOW
                });
            }

            // Re-fetch rateLimitData to ensure we have the latest value
            const currentRateLimitData = locationUpdateRateLimit.get(employee_id);

            if (!latitude || !longitude) {
                console.warn(" [LOCATION] Missing coordinates for employee:", employee_id);
                socket.emit("location_error", { error: "Missing coordinates" });
                return;
            }

            // Parse and validate coordinates
            const lat = parseFloat(latitude);
            const lng = parseFloat(longitude);

            if (isNaN(lat) || isNaN(lng)) {
                console.warn(" [LOCATION] Invalid coordinates format:", { latitude, longitude });
                socket.emit("location_error", { error: "Invalid coordinates format" });
                return;
            }

            if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
                console.warn(" [LOCATION] Coordinates out of range:", { lat, lng });
                socket.emit("location_error", { error: "Coordinates out of valid range" });
                return;
            }

            // Validate accuracy if provided
            const acc = accuracy ? parseFloat(accuracy) : null;
            if (acc !== null && (isNaN(acc) || acc < 0 || acc > 10000)) {
                console.warn(" [LOCATION] Invalid accuracy value:", accuracy);
            }

            // Validate battery percentage
            const battery = battery_percentage !== undefined ? parseInt(battery_percentage) : null;
            if (battery !== null && (isNaN(battery) || battery < 0 || battery > 100)) {
                console.warn(" [LOCATION] Invalid battery percentage:", battery_percentage);
            }

            // Validate speed if provided
            const speedValue = speed ? parseFloat(speed) : null;
            if (speedValue !== null && (isNaN(speedValue) || speedValue < 0 || speedValue > 200)) {
                console.warn(" [LOCATION] Invalid speed value:", speed);
            }

            // Store in location history cache
            if (!locationHistoryCache.has(employee_id)) {
                locationHistoryCache.set(employee_id, []);
            }
            const history = locationHistoryCache.get(employee_id);
            history.push({
                latitude: lat,
                longitude: lng,
                accuracy: acc,
                speed: speedValue,
                battery_percentage: battery,
                timestamp: new Date().toISOString(),
            });

            // Keep only last 100 locations per employee
            if (history.length > 100) {
                history.shift();
            }

            // Log successful update (reduced verbosity for production)
            if (currentRateLimitData && currentRateLimitData.count % 10 === 0) { // Log every 10th update
                console.log("✅ [LOCATION] Update received:", {
                    agent: agent_name || employee_id,
                    coords: `${lat.toFixed(6)}, ${lng.toFixed(6)}`,
                    accuracy: acc ? `${acc.toFixed(1)}m` : 'N/A',
                    battery: battery !== null ? `${battery}%` : 'N/A',
                    speed: speedValue ? `${speedValue.toFixed(1)}m/s` : 'N/A',
                    socket: socket.id,
                    updateCount: currentRateLimitData.count
                });
            }

            // Prepare location data
            const locationData = {
                agent_id: employee_id,
                employee_id: employee_id, // Support both field names
                agent_name: agent_name || "Unknown Agent",
                role: role || "Agent",
                lat: lat,
                lng: lng,
                latitude: lat.toString(),
                longitude: lng.toString(),
                battery_percentage: battery,
                accuracy: acc,
                speed: speedValue,
                timestamp: new Date().toISOString(),
                status: "Active",
                last_updated: new Date().toISOString()
            };

            // Broadcast to all clients (especially the CRM Live Tracking page)
            io.emit("location_updated", locationData);

            // Update database (LiveLocation table, decoupled from attendance)
            const LiveLocation = require("./models/live_location.model");
            await LiveLocation.updateLocation({
                employee_id,
                latitude: lat.toString(),
                longitude: lng.toString(),
                battery_percentage: battery
            });

            // Save to location history table (async, don't wait)
            const LocationHistory = require("./models/location_history.model");
            LocationHistory.addHistory({
                employee_id,
                latitude: lat.toString(),
                longitude: lng.toString(),
                accuracy: acc,
                speed: speedValue,
                battery_percentage: battery
            }).catch(err => {
                console.error("❌ [HISTORY] Error saving location history:", err.message);
            });

            // Send acknowledgment back to client
            socket.emit("location_received", {
                success: true,
                timestamp: locationData.timestamp
            });

        } catch (error) {
            console.error("❌ [LOCATION] Error handling location update:", error);
            socket.emit("location_error", {
                error: error.message || "Internal server error"
            });
        }
    });

    // Handle heartbeat
    socket.on("heartbeat", (data) => {
        if (data && data.employee_id) {
            socket.employeeId = data.employee_id;
            socket.emit("heartbeat_ack", {
                timestamp: new Date().toISOString()
            });
        }
    });

    // Handle client disconnection
    socket.on("disconnect", async (reason) => {
        console.log("❌ [SOCKET] Client disconnected:", socket.id, "Reason:", reason);

        // Mark employee as offline if they were tracking
        if (socket.employeeId) {
            const employeeId = socket.employeeId;
            console.log(`🔴 [SOCKET] Marking employee ${employeeId} as offline due to disconnect`);

            try {
                const LiveLocation = require("./models/live_location.model");
                await LiveLocation.markOffline(employeeId);

                // Get employee details for broadcast
                const db = require("./config/db");
                const [employees] = await db.query(
                    "SELECT id, name as agent_name, role FROM employees WHERE id = ?",
                    [employeeId]
                );

                const employee = employees[0];

                // Broadcast status change to all clients (especially CRM Live Tracking page)
                const statusUpdateData = {
                    employee_id: employeeId,
                    agent_id: employeeId,
                    agent_name: employee ? employee.agent_name : "Unknown",
                    role: employee ? employee.role : "Agent",
                    status: "Offline",
                    last_updated: new Date().toISOString(),
                    timestamp: new Date().toISOString()
                };

                // Emit to all clients that this employee went offline
                io.emit("location_updated", statusUpdateData);
                console.log(`✅ [SOCKET] Broadcasted offline status for employee ${employeeId}`);

            } catch (err) {
                console.error("❌ [LOCATION] Error marking offline:", err.message);
            }
        }
    });

    // Handle connection errors
    socket.on("error", (error) => {
        console.error("❌ [SOCKET] Error:", error);
    });
});

// DEBUG: Log all incoming requests
app.use((req, res, next) => {
    console.log(`🌍 INCOMING REQUEST: ${req.method} ${req.url}`);
    if (req.method === 'POST') {
        console.log('📦 BODY:', JSON.stringify(req.body, null, 2));
    }
    next();
});

// Error handling middleware
app.use((err, req, res, next) => {
    if (err instanceof multer.MulterError) {
        return res.status(400).json({ error: err.message });
    } else if (err) {
        return res.status(500).json({ error: err.message });
    }
    next();
});

app.use("/uploads", express.static(path.join(__dirname, "uploads")));
app.use("/public", express.static(path.join(__dirname, "public")));

app.get("/", (req, res) => {
    res.send(`<center><h1>Vaata ERP Server is Running</h1> <center/>`);
});

//Routes 
app.use("/api/roles", roleRoutes);
app.use("/api/employees", employeeRoutes);
app.use("/api/employees/details", employeeDetailsRoutes);
app.use("/api/customers", customerRoutes);
app.use("/api/customers/details", customerDetailsRoutes);
app.use("/api/address", addressRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/products", productRoutes);
app.use("/api/inventory", inventoryRoutes);
app.use("/api/shops", shopRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/leaves", leaveRoutes);
app.use("/api/leads", leadRoutes);
app.use("/api/permissions", permissionRoutes);
app.use("/api/role/permissions", rolePermissionRoutes);
app.use("/api/employee/role", employeeRoleRoutes);
app.use("/api/vehicles", vehiclesRoutes);
app.use("/api/expenses", expenseRoutes);
app.use("/api/products/history", productHistoryRoutes);
app.use("/api/offers", offersRoutes);
app.use("/api/coupons", couponsRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/shop_visits", shopVisitRoutes);
app.use("/api/whatsapp", whatsappRoutes);
app.use("/api/payment", paymentRoutes);
app.use("/api/payments", paymentCollectionRoutes);
app.use("/api/orders", ordersRoutes);
app.use("/api/dayPlan", DayPlan);
app.use("/api/holidays", holidayRoutes);
app.use("/api/verifyProof", proofRoutes);
app.use("/api/deliveryplans", deliveryplans);
app.use("/api/delivery-plan-visits", deliveryPlanVisits);

app.use("/api/marketingcollaterals", marketingCollateralsRoutes);
app.use("/api/collaterals_inventory", collaterals_inventory);
app.use("/api/collateral_inventory_requests", CollateralInventoryRequest);

app.use("/api/stocks", stocksRoutes);
app.use("/api/report-issues", reportAnIssueRoutes);

app.use("/api/targets", targetRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/brand-new-customers", brandNewCustomerRoutes); // Brand New Customers
app.use("/api/live-locations", liveLocationRoutes); // Live Location Tracking
app.use("/api/activity-logs", activityLogsRoutes); // Activity Logs

app.use("/api/payment-requests", paymentRequestRoutes);
app.use("/api/mid-day-plan-requests", midDayPlanRequestRoutes);
app.use("/api/shop-feedback", shopFeedbackRoutes);
app.use("/api/feedback", feedbackRoutes);
app.use("/api/sales-performance", salesPerformanceRoutes);
app.use("/api/demo-product-handovers", demoProductHandoverRoutes);
app.use("/api/order-returns", orderReturnsRoutes);

server.listen(PORT, () =>
    console.log(`Server running on http://localhost:${PORT}`)
);
