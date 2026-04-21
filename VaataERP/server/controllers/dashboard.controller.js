// /controllers/dashboard.controller.js
// Comprehensive controller for dashboard stats - does NOT affect existing code
const db = require("../config/db.js");

/**
 * Get aggregated stats for Employee Reports page
 * Endpoint: GET /api/dashboard/employee-report-stats
 */
const getEmployeeReportStats = async (req, res) => {
    try {
        const today = new Date().toISOString().split('T')[0];
        const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM
        const firstDayOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
            .toISOString().split('T')[0];

        // ========== EMPLOYEE STATS ==========
        // 1. Total Employees (Active only)
        const [employeesResult] = await db.query(
            `SELECT COUNT(*) as total FROM employees WHERE status = 1 AND is_deleted = 0`
        );
        const totalEmployees = employeesResult[0]?.total || 0;

        // 2. Employees by Role
        const [employeesByRoleResult] = await db.query(
            `SELECT role, COUNT(*) as count FROM employees WHERE status = 1 AND is_deleted = 0 GROUP BY role ORDER BY count DESC`
        );
        const employeesByRole = employeesByRoleResult || [];

        // ========== ATTENDANCE STATS ==========
        // 3. Present Today
        const [presentResult] = await db.query(
            `SELECT COUNT(DISTINCT employee_id) as count FROM attendance 
             WHERE DATE(date) = ? AND status = 'Present'`, [today]
        );
        const presentToday = presentResult[0]?.count || 0;

        // 4. On Leave Today
        const [leaveResult] = await db.query(
            `SELECT COUNT(DISTINCT employee_id) as count FROM leaves 
             WHERE status = 'Approved' AND ? BETWEEN start_date AND end_date`, [today]
        );
        const onLeaveToday = leaveResult[0]?.count || 0;

        // 5. Absent Today (calculated)
        const absentToday = Math.max(0, totalEmployees - presentToday - onLeaveToday);

        // 6. Late Check-ins (after 10:00 AM)
        const [lateCheckinsResult] = await db.query(
            `SELECT COUNT(*) as count FROM attendance 
             WHERE DATE(date) = ? AND check_in_time > '10:00:00' AND status = 'Present'`, [today]
        );
        const lateCheckins = lateCheckinsResult[0]?.count || 0;

        // 7. Pending Leaves
        const [pendingLeavesResult] = await db.query(
            `SELECT COUNT(*) as count FROM leaves WHERE status = 'Pending'`
        );
        const pendingLeaves = pendingLeavesResult[0]?.count || 0;

        // 8. Monthly Attendance Summary
        const [monthlyAttendanceResult] = await db.query(
            `SELECT status, COUNT(*) as count FROM attendance 
             WHERE DATE(date) >= ? GROUP BY status`, [firstDayOfMonth]
        );
        const monthlyAttendance = monthlyAttendanceResult || [];

        // ========== TARGET & PERFORMANCE STATS ==========
        // 9. Total Targets This Month
        const [targetsResult] = await db.query(
            `SELECT SUM(target_visits) as total_target, COUNT(*) as employee_count 
             FROM targets WHERE month = ? AND is_deleted = 0`, [currentMonth]
        );
        const monthlyTargets = {
            totalTarget: targetsResult[0]?.total_target || 0,
            employeeCount: targetsResult[0]?.employee_count || 0
        };

        // 10. Targets by Employee (Top 10)
        const [targetsByEmployeeResult] = await db.query(
            `SELECT t.employee_id, e.name as employee_name, t.target_visits, t.month
             FROM targets t
             LEFT JOIN employees e ON e.id = t.employee_id
             WHERE t.month = ? AND t.is_deleted = 0
             ORDER BY t.target_visits DESC LIMIT 10`, [currentMonth]
        );
        const targetsByEmployee = targetsByEmployeeResult || [];

        // ========== ORDER STATS ==========
        // 11. Total Orders This Month
        const [ordersResult] = await db.query(
            `SELECT COUNT(*) as count FROM orders WHERE DATE(created_at) >= ?`, [firstDayOfMonth]
        );
        const totalOrdersThisMonth = ordersResult[0]?.count || 0;

        // 11b. Monthly Revenue from order_items
        const [revenueResult] = await db.query(
            `SELECT COALESCE(SUM(oi.line_total), 0) as revenue 
             FROM order_items oi 
             INNER JOIN orders o ON oi.order_id = o.id 
             WHERE DATE(o.created_at) >= ?`, [firstDayOfMonth]
        );
        const monthlyRevenue = revenueResult[0]?.revenue || 0;

        // 12. Orders by Status
        const [ordersByStatusResult] = await db.query(
            `SELECT status, COUNT(*) as count FROM orders 
             WHERE DATE(created_at) >= ? GROUP BY status`, [firstDayOfMonth]
        );
        const ordersByStatus = ordersByStatusResult || [];

        // ========== EXPENSE STATS ==========
        // 13. Expense Claims This Month
        const [expensesResult] = await db.query(
            `SELECT status, COUNT(*) as count, SUM(amount) as total 
             FROM expenses WHERE DATE(expense_date) >= ? GROUP BY status`, [firstDayOfMonth]
        );
        const expensesByStatus = expensesResult || [];

        // 14. Total Pending Expenses
        const [pendingExpensesResult] = await db.query(
            `SELECT COUNT(*) as count, SUM(amount) as total 
             FROM expenses WHERE status = 'pending'`
        );
        const pendingExpenses = {
            count: pendingExpensesResult[0]?.count || 0,
            amount: pendingExpensesResult[0]?.total || 0
        };

        // ========== SHOP VISITS STATS ==========
        // 15. Shop Visits Today
        const [shopVisitsResult] = await db.query(
            `SELECT COUNT(*) as count FROM shop_visits WHERE DATE(check_in_time) = ?`, [today]
        );
        const shopVisitsToday = shopVisitsResult[0]?.count || 0;

        // 16. Shop Visits This Month
        const [monthlyShopVisitsResult] = await db.query(
            `SELECT COUNT(*) as count FROM shop_visits WHERE DATE(check_in_time) >= ?`, [firstDayOfMonth]
        );
        const shopVisitsThisMonth = monthlyShopVisitsResult[0]?.count || 0;

        // 17. Top Visiting Employees (This Month)
        const [topVisitorsResult] = await db.query(
            `SELECT sv.employee_id, e.name as employee_name, COUNT(*) as visit_count
             FROM shop_visits sv
             LEFT JOIN employees e ON e.id = sv.employee_id
             WHERE DATE(sv.check_in_time) >= ?
             GROUP BY sv.employee_id, e.name
             ORDER BY visit_count DESC LIMIT 10`, [firstDayOfMonth]
        );
        const topVisitors = topVisitorsResult || [];

        // 18. All Delivery Agents with Shop Visits count
        const [deliveryAgentsResult] = await db.query(
            `SELECT e.id as employee_id, e.name as employee_name, e.role, e.mobile,
                    COALESCE(COUNT(sv.id), 0) as visit_count
             FROM employees e
             LEFT JOIN shop_visits sv ON e.id = sv.employee_id AND DATE(sv.check_in_time) >= ?
             WHERE e.role = 'Delivery Agent' AND e.status = 1 AND e.is_deleted = 0
             GROUP BY e.id, e.name, e.role, e.mobile
             ORDER BY visit_count DESC`, [firstDayOfMonth]
        );
        const deliveryAgentVisits = deliveryAgentsResult || [];

        // 19. All Sales Agents with Shop Visits count
        const [salesAgentsResult] = await db.query(
            `SELECT e.id as employee_id, e.name as employee_name, e.role, e.mobile,
                    COALESCE(COUNT(sv.id), 0) as visit_count
             FROM employees e
             LEFT JOIN shop_visits sv ON e.id = sv.employee_id AND DATE(sv.check_in_time) >= ?
             WHERE e.role = 'Sales Agent' AND e.status = 1 AND e.is_deleted = 0
             GROUP BY e.id, e.name, e.role, e.mobile
             ORDER BY visit_count DESC`, [firstDayOfMonth]
        );
        const salesAgentVisits = salesAgentsResult || [];

        // ========== LEADS STATS ==========
        // 20. Leads This Month
        const [leadsResult] = await db.query(
            `SELECT status, COUNT(*) as count FROM leads 
             WHERE DATE(created_at) >= ? GROUP BY status`, [firstDayOfMonth]
        );
        const leadsByStatus = leadsResult || [];

        res.json({
            success: true,
            data: {
                // Employee Stats
                totalEmployees,
                employeesByRole,

                // Attendance Stats
                presentToday,
                onLeaveToday,
                absentToday,
                lateCheckins,
                pendingLeaves,
                monthlyAttendance,

                // Target & Performance
                monthlyTargets,
                targetsByEmployee,

                // Order Stats
                totalOrdersThisMonth,
                monthlyRevenue,
                ordersByStatus,

                // Expense Stats
                expensesByStatus,
                pendingExpenses,

                // Shop Visit Stats
                shopVisitsToday,
                shopVisitsThisMonth,
                topVisitors,
                deliveryAgentVisits,
                salesAgentVisits,

                // Leads Stats
                leadsByStatus,

                generatedAt: new Date().toISOString()
            }
        });

    } catch (error) {
        console.error("Error in getEmployeeReportStats:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch employee report stats",
            error: error.message
        });
    }
};

/**
 * Get detailed performance stats for a specific employee
 * Endpoint: GET /api/dashboard/employee-performance/:employeeId
 */
const getEmployeeDetailedPerformance = async (req, res) => {
    try {
        const { employeeId } = req.params;
        const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM
        const firstDayOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
            .toISOString().split('T')[0];

        // 1. Employee Basic Info
        let employee = {};
        try {
            const [employeeResult] = await db.query(
                `SELECT id, name, email, mobile, role FROM employees WHERE id = ? AND is_deleted = 0`, [employeeId]
            );
            employee = employeeResult[0] || {};
        } catch (e) { console.log("Employee query error:", e.message); }

        // 2. Attendance Stats This Month
        let attendanceStats = {};
        try {
            const [attendanceStatsResult] = await db.query(`
                SELECT 
                    COUNT(*) as total_days,
                    SUM(CASE WHEN status = 'Present' THEN 1 ELSE 0 END) as present_count,
                    SUM(CASE WHEN status = 'Absent' THEN 1 ELSE 0 END) as absent_count,
                    SUM(CASE WHEN status = 'Leave' THEN 1 ELSE 0 END) as leave_count,
                    SUM(CASE WHEN status = 'Half day' THEN 1 ELSE 0 END) as halfday_count,
                    SUM(CASE WHEN check_in_time > '10:00:00' AND status = 'Present' THEN 1 ELSE 0 END) as late_checkins,
                    SUM(CASE WHEN check_out_time < '18:00:00' AND check_out_time IS NOT NULL AND status = 'Present' THEN 1 ELSE 0 END) as early_checkouts,
                    SUM(CASE WHEN check_out_time IS NULL AND status = 'Present' THEN 1 ELSE 0 END) as no_checkout
                FROM attendance 
                WHERE employee_id = ? AND DATE(date) >= ?
            `, [employeeId, firstDayOfMonth]);
            attendanceStats = attendanceStatsResult[0] || {};
        } catch (e) { console.log("Attendance stats error:", e.message); }

        // 3. Shop Visits This Month
        let shopVisits = { total_visits: 0, unique_shops: 0 };
        try {
            const [shopVisitsResult] = await db.query(`
                SELECT COUNT(*) as total_visits,
                       COUNT(DISTINCT shop_id) as unique_shops
                FROM shop_visits 
                WHERE employee_id = ? AND DATE(check_in_time) >= ?
            `, [employeeId, firstDayOfMonth]);
            shopVisits = shopVisitsResult[0] || { total_visits: 0, unique_shops: 0 };
        } catch (e) { console.log("Shop visits error:", e.message); }

        // 4. Expense Summary
        let expenseSummary = { total_claims: 0, total_amount: 0 };
        try {
            const [expenseResult] = await db.query(`
                SELECT 
                    COUNT(*) as total_claims,
                    COALESCE(SUM(amount), 0) as total_amount,
                    COALESCE(SUM(CASE WHEN status = 'approved' THEN amount ELSE 0 END), 0) as approved_amount,
                    SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending_count
                FROM expenses 
                WHERE agent_id = ? AND DATE(expense_date) >= ?
            `, [employeeId, firstDayOfMonth]);
            expenseSummary = expenseResult[0] || { total_claims: 0, total_amount: 0 };
        } catch (e) { console.log("Expense summary error:", e.message); }

        // 5. Target Info
        let target = { target_visits: 0 };
        try {
            const [targetResult] = await db.query(
                `SELECT target_visits, month FROM targets WHERE employee_id = ? AND month = ? AND is_deleted = 0`,
                [employeeId, currentMonth]
            );
            target = targetResult[0] || { target_visits: 0 };
        } catch (e) { console.log("Target error:", e.message); }

        // 6. Recent Attendance Records (Last 10)
        let recentAttendance = [];
        try {
            const [recentAttendanceResult] = await db.query(`
                SELECT date, status, work_type, check_in_time, check_out_time, day_remarks
                FROM attendance 
                WHERE employee_id = ? 
                ORDER BY date DESC 
                LIMIT 10
            `, [employeeId]);
            recentAttendance = recentAttendanceResult || [];
        } catch (e) { console.log("Recent attendance error:", e.message); }

        // 7. Leaves
        let leaves = [];
        try {
            const [leavesResult] = await db.query(`
                SELECT start_date, end_date, status, reason
                FROM leaves 
                WHERE employee_id = ? 
                ORDER BY created_at DESC
            `, [employeeId]);
            leaves = leavesResult || [];
        } catch (e) { console.log("Leaves error:", e.message); }

        // 8. Expenses List
        let expenses = [];
        try {
            const [expensesListResult] = await db.query(`
                SELECT expense_date, category, amount, status, description
                FROM expenses 
                WHERE agent_id = ? 
                ORDER BY expense_date DESC 
                LIMIT 20
            `, [employeeId]);
            expenses = expensesListResult || [];
        } catch (e) { console.log("Expenses list error:", e.message); }

        // 9. Recent Shop Visits (Latest 10)
        let recentShopVisits = [];
        try {
            const [recentVisitsResult] = await db.query(`
                SELECT 
                    sv.id,
                    sv.check_in_time,
                    sv.check_out_time,
                    s.shop_name,
                    s.shop_address
                FROM shop_visits sv
                LEFT JOIN shops s ON sv.shop_id = s.id
                WHERE sv.employee_id = ?
                ORDER BY sv.check_in_time DESC
                LIMIT 10
            `, [employeeId]);
            recentShopVisits = recentVisitsResult || [];
        } catch (e) { console.log("Recent shop visits error:", e.message); }

        // 10. Leads Added By Agent
        let leads = [];
        try {
            const [leadsResult] = await db.query(`
                SELECT shop_name, person_name, phone, email, status, created_at
                FROM leads
                WHERE created_by = ? AND is_deleted = 0
                ORDER BY created_at DESC
                LIMIT 50
            `, [employeeId]);
            leads = leadsResult || [];
        } catch (e) { console.log("Leads query error:", e.message); }

        // 11. Customers Added By Agent
        let customers = [];
        try {
            const [customersResult] = await db.query(`
                SELECT name, email, phone, city, state, created_at
                FROM customers
                WHERE created_by = ? AND is_deleted = 0
                ORDER BY created_at DESC
                LIMIT 50
            `, [employeeId]);
            customers = customersResult || [];
        } catch (e) { console.log("Customers query error:", e.message); }

        res.json({
            success: true,
            data: {
                employee,
                attendanceStats,
                shopVisits,
                expenseSummary,
                target,
                recentAttendance,
                leaves,
                expenses,
                recentShopVisits,
                leads,
                customers,
                generatedAt: new Date().toISOString()
            }
        });

    } catch (error) {
        console.error("Error in getEmployeeDetailedPerformance:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch employee performance",
            error: error.message
        });
    }
};

/**
 * Get Agent Performance (Sales & Delivery Agents only)
 * Uses shop_visits to infer sales performance
 * Endpoint: GET /api/dashboard/agent-performance
 */
const getAgentPerformance = async (req, res) => {
    try {
        const { dateFrom, dateTo, role } = req.query;
        const today = new Date().toISOString().split('T')[0];

        // Default to today if no date filter provided
        const startDate = dateFrom || today;
        const endDate = dateTo || today;
        const currentMonth = new Date().toISOString().slice(0, 7);

        // 1. Get all Sales/Delivery Agents
        let roleFilter = '';
        if (role) {
            roleFilter = `AND e.role = '${role}'`;
        } else {
            roleFilter = `AND (e.role = 'Sales Agent' OR e.role = 'Delivery Agent')`;
        }

        const [agentsResult] = await db.query(`
            SELECT e.id, e.name, e.email, e.mobile, e.role
            FROM employees e
            WHERE e.status = 1 AND e.is_deleted = 0 ${roleFilter}
            ORDER BY e.name
        `);

        // 2. For each agent, get their performance metrics
        const agentPerformance = [];

        for (const agent of agentsResult) {
            // Shop Visits Count (for date range)
            const [visitsResult] = await db.query(`
                SELECT COUNT(*) as visit_count
                FROM shop_visits
                WHERE employee_id = ? AND DATE(check_in_time) BETWEEN ? AND ?
                AND (is_deleted = 0 OR is_deleted IS NULL)
            `, [agent.id, startDate, endDate]);
            const visitCount = visitsResult[0]?.visit_count || 0;

            // Calculate target and completed visits for the specific date range
            let targetVisits = 0;
            let completedVisits = 0;

            const start = new Date(startDate);
            const end = new Date(endDate);
            const diffDays = Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1;

            if (diffDays <= 7) {
                // Week - take month target / 4
                const month = startDate.slice(0, 7);
                const [targetRows] = await db.query(
                    `SELECT target_visits FROM targets WHERE employee_id = ? AND month = ? AND is_deleted = 0`,
                    [agent.id, month]
                );
                targetVisits = Math.round((parseInt(targetRows[0]?.target_visits) || 0) / 4);
            } else if (diffDays > 30) {
                // Year or large range
                const startYear = start.getFullYear();
                const [targetRows] = await db.query(
                    `SELECT SUM(target_visits) as total FROM targets WHERE employee_id = ? AND month LIKE ? AND is_deleted = 0`,
                    [agent.id, `${startYear}-%`]
                );
                targetVisits = parseInt(targetRows[0]?.total) || 0;
            } else {
                // Default to month
                const month = startDate.slice(0, 7);
                const [targetRows] = await db.query(
                    `SELECT target_visits FROM targets WHERE employee_id = ? AND month = ? AND is_deleted = 0`,
                    [agent.id, month]
                );
                targetVisits = parseInt(targetRows[0]?.target_visits) || 0;
            }

            // Completed visits (with checkout) in the date range
            const [completedResult] = await db.query(`
                SELECT COUNT(*) as completed_count
                FROM shop_visits
                WHERE employee_id = ? AND DATE(check_in_time) BETWEEN ? AND ?
                AND check_out_time IS NOT NULL
                AND (is_deleted = 0 OR is_deleted IS NULL OR is_deleted = false)
            `, [agent.id, startDate, endDate]);
            completedVisits = completedResult[0]?.completed_count || 0;

            // Leads Generated in the date range
            const [leadsResult] = await db.query(`
                SELECT COUNT(*) as lead_count
                FROM leads
                WHERE created_by = ? AND DATE(created_at) BETWEEN ? AND ?
                AND is_deleted = 0
            `, [agent.id, startDate, endDate]);
            const leadsCount = leadsResult[0]?.lead_count || 0;

            // Customers Added by Agent in the date range
            const [customersResult] = await db.query(`
                SELECT COUNT(*) as customer_count
                FROM customers
                WHERE created_by = ? AND DATE(created_at) BETWEEN ? AND ?
                AND is_deleted = 0
            `, [agent.id, startDate, endDate]);
            const customersCount = customersResult[0]?.customer_count || 0;

            // Orders delivered (for Delivery Agents) (previous logic remains below)

            // Orders delivered (for Delivery Agents)
            let ordersDelivered = 0;
            let ordersRevenue = 0;
            if (agent.role === 'Delivery Agent') {
                const [ordersResult] = await db.query(`
                    SELECT COUNT(*) as order_count, COALESCE(SUM(total), 0) as revenue
                    FROM orders
                    WHERE delivery_agent_id = ? AND DATE(created_at) BETWEEN ? AND ?
                    AND delivery_status = 'Delivered'
                `, [agent.id, startDate, endDate]);
                ordersDelivered = ordersResult[0]?.order_count || 0;
                ordersRevenue = ordersResult[0]?.revenue || 0;
            }

            // Products from order_items (for Delivery Agents)
            let productsDelivered = 0;
            if (agent.role === 'Delivery Agent') {
                const [productsResult] = await db.query(`
                    SELECT COALESCE(SUM(oi.quantity), 0) as total_qty
                    FROM order_items oi
                    INNER JOIN orders o ON oi.order_id = o.id
                    WHERE o.delivery_agent_id = ? AND DATE(o.created_at) BETWEEN ? AND ?
                `, [agent.id, startDate, endDate]);
                productsDelivered = productsResult[0]?.total_qty || 0;
            }

            // Calculate achievement percentage
            const achievementPercent = targetVisits > 0
                ? Math.round((completedVisits / targetVisits) * 100)
                : 0;

            agentPerformance.push({
                id: agent.id,
                name: agent.name,
                email: agent.email,
                mobile: agent.mobile,
                role: agent.role,
                visitCount,
                targetVisits,
                completedVisits,
                achievementPercent,
                leadsCount,
                customersCount,
                ordersDelivered,
                ordersRevenue,
                productsDelivered
            });
        }

        // 3. Check for holidays in the date range
        const [holidaysResult] = await db.query(`
            SELECT date, reason 
            FROM holidays 
            WHERE date BETWEEN ? AND ?
        `, [startDate, endDate]);

        res.json({
            success: true,
            data: {
                agents: agentPerformance,
                dateRange: { from: startDate, to: endDate },
                holidays: holidaysResult || [],
                isHoliday: holidaysResult.length > 0,
                generatedAt: new Date().toISOString()
            }
        });

    } catch (error) {
        console.error("Error in getAgentPerformance:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch agent performance",
            error: error.message
        });
    }
};

/**
 * Get Product Performance by Employee (which products each agent sells/delivers most)
 * Endpoint: GET /api/dashboard/product-performance-by-employee
 */
const getProductPerformanceByEmployee = async (req, res) => {
    try {
        const { dateFrom, dateTo, role, employeeId } = req.query;
        const today = new Date().toISOString().split('T')[0];

        const startDate = dateFrom || today;
        const endDate = dateTo || today;

        let whereClause = `WHERE DATE(o.created_at) BETWEEN ? AND ?`;
        const params = [startDate, endDate];

        // Filter by role (Delivery Agent)
        if (role === 'Delivery Agent') {
            whereClause += ` AND e.role = 'Delivery Agent'`;
        }

        // Filter by specific employee
        if (employeeId) {
            whereClause += ` AND o.delivery_agent_id = ?`;
            params.push(employeeId);
        }

        // Get products grouped by employee with quantities
        const [productsResult] = await db.query(`
            SELECT 
                o.delivery_agent_id as employee_id,
                e.name as employee_name,
                e.role,
                oi.product_code,
                oi.product_name,
                SUM(oi.quantity) as total_quantity,
                SUM(oi.line_total) as total_revenue,
                COUNT(DISTINCT o.id) as order_count
            FROM order_items oi
            INNER JOIN orders o ON oi.order_id = o.id
            LEFT JOIN employees e ON o.delivery_agent_id = e.id
            ${whereClause}
            AND o.delivery_agent_id IS NOT NULL
            GROUP BY o.delivery_agent_id, oi.product_code
            ORDER BY total_quantity DESC
        `, params);

        // Also get top products overall
        const [topProductsResult] = await db.query(`
            SELECT 
                oi.product_code,
                oi.product_name,
                SUM(oi.quantity) as total_quantity,
                SUM(oi.line_total) as total_revenue,
                COUNT(DISTINCT o.id) as order_count
            FROM order_items oi
            INNER JOIN orders o ON oi.order_id = o.id
            WHERE DATE(o.created_at) BETWEEN ? AND ?
            GROUP BY oi.product_code
            ORDER BY total_quantity DESC
            LIMIT 10
        `, [startDate, endDate]);

        res.json({
            success: true,
            data: {
                productsByEmployee: productsResult || [],
                topProducts: topProductsResult || [],
                dateRange: { from: startDate, to: endDate },
                generatedAt: new Date().toISOString()
            }
        });

    } catch (error) {
        console.error("Error in getProductPerformanceByEmployee:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch product performance",
            error: error.message
        });
    }
};

module.exports = {
    getEmployeeReportStats,
    getEmployeeDetailedPerformance,
    getAgentPerformance,
    getProductPerformanceByEmployee
};
