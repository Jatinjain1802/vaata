const db = require('../config/db');

/**
 * Middleware to check if the employee is on approved leave for the current day.
 * If on leave, denies state-changing requests (POST, PUT, DELETE, PATCH).
 */
const checkLeave = async (req, res, next) => {
    // 1. Skip check for GET and other read-only methods
    if (req.method === 'GET' || req.method === 'OPTIONS' || req.method === 'HEAD') {
        return next();
    }

    // 2. Identify the employee
    const employeeId = req.user?.id || req.user?.employee_id;

    if (!employeeId) {
        return next();
    }

    try {
        // 3. Check for any 'Approved' leave that covers the current date
        const [rows] = await db.query(
            `SELECT * FROM leaves 
       WHERE employee_id = ? 
       AND status = 'Approved' 
       AND CURDATE() BETWEEN start_date AND end_date`,
            [employeeId]
        );

        // 4. Condition: If a record exists, check if it's a full-day leave
        if (rows.length > 0) {
            // A user on half-day leave (first or second half) is allowed to perform actions.
            // Only a full-day leave (where half_day is null) blocks access.
            const hasFullDayLeave = rows.some(leave => leave.half_day === null);

            if (hasFullDayLeave) {
                return res.status(403).json({
                    success: false,
                    message: "Action denied. You are on approved full-day leave today.",
                    error_code: "ON_LEAVE"
                });
            }
        }

        // Pass control to the next middleware
        next();

    } catch (error) {
        console.error("❌ [Leave Check Middleware] Error:", error.message);
        return res.status(500).json({ message: "Server error while verifying leave status" });
    }
};

module.exports = checkLeave;
