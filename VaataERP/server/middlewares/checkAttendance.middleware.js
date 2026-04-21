const db = require('../config/db');

/**
 * Middleware to check if the employee has already checked out for the day.
 * If checked out, denies state-changing requests (POST, PUT, DELETE, PATCH).
 */
const checkAttendance = async (req, res, next) => {
    // 1. Skip check for GET and other read-only methods
    if (req.method === 'GET' || req.method === 'OPTIONS' || req.method === 'HEAD') {
        return next();
    }

    // 2. Identify the employee
    // Assuming authentication middleware (verifyToken) has already run and populated req.user
    const employeeId = req.user?.id || req.user?.employee_id;

    // If no user is identified, we can't check attendance. 
    // Should we block? Usually, if auth passed but no user, it might be a public route or internal.
    // We'll proceed safely.
    if (!employeeId) {
        return next();
    }

    try {
        // Check if today is Sunday (1 = Sunday in MySQL)
        const [dayCheck] = await db.query(`SELECT DAYOFWEEK(CURDATE()) as dow`);
        if (dayCheck[0] && dayCheck[0].dow === 1) {
            return res.status(403).json({
                success: false,
                message: "Action denied. It is Sunday.",
                error_code: "HOLIDAY_RESTRICTION"
            });
        }

        // Check if today is a company holiday
        const [holidays] = await db.query(`SELECT * FROM holidays WHERE date = CURDATE()`);
        if (holidays.length > 0) {
            return res.status(403).json({
                success: false,
                message: `Action denied. Today is a holiday: ${holidays[0].reason || 'Holiday'}`,
                error_code: "HOLIDAY_RESTRICTION"
            });
        }
        // 3. Check today's attendance record
        const [rows] = await db.query(
            `SELECT * FROM attendance WHERE employee_id = ? AND date = CURDATE()`,
            [employeeId]
        );

        const todayAttendance = rows[0];

        // 4. Condition: If record exists AND check_out_time is present, they have checked out.
        // The user requirement: "if employee checkout krde to usko create or update and delete ki na kr skte"
        if (todayAttendance && todayAttendance.check_out_time) {
            return res.status(403).json({
                success: false,
                message: "Action denied. You have already checked out for the day. Please check in again to perform actions.",
                error_code: "CHECKED_OUT"
            });
        }

        // Pass control to the next middleware
        next();

    } catch (error) {
        console.error("❌ [Attendance Check Middleware] Error:", error.message);
        // In case of DB error, we probably shouldn't block the user, but logging is essential.
        // Alternatively, send 500 if strict.
        return res.status(500).json({ message: "Server error while verifying attendance status" });
    }
};

module.exports = checkAttendance;
