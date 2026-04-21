const pool = require("../config/db");

// --- Helper Functions ---

const getRange = (timeframe, month, year) => {
    const now = new Date();
    const selectedYear = parseInt(year) || now.getFullYear();
    const selectedMonth = parseInt(month) || (now.getMonth() + 1);

    let startDate = new Date();
    let endDate = new Date();

    if (timeframe === 'week') {
        const day = now.getDay();
        const diff = (day === 0 ? -6 : 1) - day;

        startDate = new Date(now);
        startDate.setDate(now.getDate() + diff);
        startDate.setHours(0, 0, 0, 0);

        endDate = new Date(startDate);
        endDate.setDate(startDate.getDate() + 6);
        endDate.setHours(23, 59, 59, 999);

    } else if (timeframe === 'quarter') {
        const q = Math.ceil(selectedMonth / 3);
        const startMonth = (q - 1) * 3 + 1;

        startDate = new Date(selectedYear, startMonth - 1, 1, 0, 0, 0);
        endDate = new Date(selectedYear, startMonth + 2, 0, 23, 59, 59, 999);

    } else if (timeframe === 'year') {
        startDate = new Date(selectedYear, 0, 1, 0, 0, 0);
        endDate = new Date(selectedYear, 11, 31, 23, 59, 59, 999);

    } else {
        // Month
        startDate = new Date(selectedYear, selectedMonth - 1, 1, 0, 0, 0);
        endDate = new Date(selectedYear, selectedMonth, 0, 23, 59, 59, 999);
    }

    const fmt = (d) => {
        const p = (n) => n.toString().padStart(2, '0');
        return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
    };

    return {
        startDate,
        endDate,
        startStr: fmt(startDate),
        endStr: fmt(endDate)
    };
};

const getWorkingDays = (startDate, endDate) => {
    let count = 0;
    let cur = new Date(startDate);
    const end = new Date(endDate);
    let safety = 0;
    while (cur <= end && safety < 400) {
        if (cur.getDay() !== 0) count++;
        cur.setDate(cur.getDate() + 1);
        safety++;
    }
    return Math.max(1, count);
};

// --- Main Controller ---

exports.getSalesPerformance = async (req, res) => {
    try {
        const { agentId, timeframe = 'month', month, year } = req.query;

        const { startStr, endStr, startDate, endDate } = getRange(timeframe, month, year);
        const workingDays = getWorkingDays(startDate, endDate);

        const [agents] = await pool.query(
            `SELECT id, name, role FROM employees WHERE role = 'Sales Agent' AND status = 1 AND is_deleted = 0`
        );

        const getAgentStats = async (currentAgentId) => {
            const queries = [];
            const startDayStr = startStr.split(' ')[0];
            const endDayStr = endStr.split(' ')[0];

            // Q1: Attendance
            queries.push(pool.query(`
                SELECT date, status, check_in_time, check_out_time
                FROM attendance 
                WHERE employee_id = ? AND date >= ? AND date <= ?
                ORDER BY date DESC
            `, [currentAgentId, startDayStr, endDayStr]));

            // Q2: Targets
            let targetQuery = '';
            let targetParams = [];

            if (timeframe === 'year') {
                targetQuery = `SELECT SUM(target_visits) as total FROM targets WHERE employee_id = ? AND month LIKE ? AND is_deleted = 0`;
                targetParams = [currentAgentId, `${startDate.getFullYear()}-%`];
            } else if (timeframe === 'quarter') {
                const m1 = new Date(startDate);
                const m2 = new Date(startDate); m2.setMonth(m1.getMonth() + 1);
                const m3 = new Date(startDate); m3.setMonth(m1.getMonth() + 2);
                const fmtM = d => `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}`;
                targetQuery = `SELECT SUM(target_visits) as total FROM targets WHERE employee_id = ? AND month IN (?, ?, ?) AND is_deleted = 0`;
                targetParams = [currentAgentId, fmtM(m1), fmtM(m2), fmtM(m3)];
            } else {
                const targetMonth = `${startDate.getFullYear()}-${(startDate.getMonth() + 1).toString().padStart(2, '0')}`;
                targetQuery = `SELECT target_visits as total FROM targets WHERE employee_id = ? AND month = ? AND is_deleted = 0`;
                targetParams = [currentAgentId, targetMonth];
            }
            queries.push(pool.query(targetQuery, targetParams));

            // Q3: Shop Visits - Group by Date
            queries.push(pool.query(`
                SELECT DATE(check_in_time) as date, COUNT(DISTINCT shop_id) as count
                FROM shop_visits 
                WHERE employee_id = ? AND check_in_time >= ? AND check_in_time <= ?
                GROUP BY DATE(check_in_time)
            `, [currentAgentId, startStr, endStr]));

            // Q4: Leads (Not used for overall score, but good to have correct count)
            queries.push(pool.query(`
                SELECT COUNT(id) as count FROM leads 
                WHERE created_by = ? AND created_at >= ? AND created_at <= ? AND is_deleted = 0
            `, [currentAgentId, startStr, endStr]));

            // Q5: Customers
            queries.push(pool.query(`
                SELECT COUNT(id) as count FROM customers 
                WHERE created_by = ? AND created_at >= ? AND created_at <= ? AND is_deleted = 0
            `, [currentAgentId, startStr, endStr]));

            // Q6: Orders
            queries.push(pool.query(`
                SELECT COUNT(id) as count FROM orders 
                WHERE referred_by = ? AND created_at >= ? AND created_at <= ?
            `, [currentAgentId, startStr, endStr]));

            // Q7: Feedback (Satisfaction) - Group by Date
            queries.push(pool.query(`
                SELECT DATE(created_at) as date, COUNT(id) as total, SUM(rating) as sum_rating 
                FROM feedback 
                WHERE agent_id = ? AND created_at >= ? AND created_at <= ?
                GROUP BY DATE(created_at)
            `, [currentAgentId, startStr, endStr]));

            // Q8: Market Eval - Group by Date
            queries.push(pool.query(`
                SELECT DATE(created_at) as date, COUNT(id) as total_entries, SUM(purchase_frequency_score + marketing_upkeep_score + sales_effort_score) as total_points
                FROM sales_agent_feedback_to_customer_shop
                WHERE employee_id = ? AND created_at >= ? AND created_at <= ?
                GROUP BY DATE(created_at)
            `, [currentAgentId, startStr, endStr]));

            const results = await Promise.all(queries);

            // -- Processing --

            // 1. Attendance
            const [attRows] = results[0];
            const attendanceLogs = attRows;
            const presentDays = attRows.filter(r => r.status === 'Present').length;
            const halfDays = attRows.filter(r => r.status === 'Half day').length;
            const earnedAttDays = presentDays + (halfDays * 0.5);

            let attScore = 0;
            if (workingDays > 0) {
                attScore = (earnedAttDays / workingDays) * 100;
                attScore = Math.min(100, parseFloat(attScore.toFixed(1)));
            }

            // 2. Visits
            const [targetResult] = results[1];
            let rawTarget = parseFloat(targetResult[0]?.total || 0);
            if (timeframe === 'week') rawTarget = Math.ceil(rawTarget / 4);
            const targetVisits = Math.max(0, rawTarget);

            // Daily Target (approx) for Trend Calc
            const dailyTarget = workingDays > 0 ? targetVisits / workingDays : 1;

            const [visitRows] = results[2];
            // Sum counts for total
            const actualVisits = visitRows.reduce((sum, row) => sum + (row.count || 0), 0);

            let visitScore = 0;
            if (targetVisits > 0) {
                visitScore = (actualVisits / targetVisits) * 100;
                visitScore = Math.min(100, parseFloat(visitScore.toFixed(1)));
            } else {
                visitScore = 0;
            }

            // 3. Leads, Cust, Orders
            const leadCount = results[3][0].count || 0;
            const customerCount = results[4][0].count || 0;
            const orderCount = results[5][0].count || 0;

            // 4. Satisfaction
            const [satRows] = results[6];
            let satTotal = 0;
            let satSumRating = 0;
            satRows.forEach(row => {
                satTotal += row.total || 0;
                satSumRating += parseFloat(row.sum_rating || 0);
            });

            let satScore = 0;
            if (satTotal > 0) {
                satScore = (satSumRating / (satTotal * 5)) * 100;
                satScore = parseFloat(satScore.toFixed(1));
            }

            // 5. Market Eval
            const [markRows] = results[7];
            let markEntries = 0;
            let markTotalPoints = 0;
            markRows.forEach(row => {
                markEntries += row.total_entries || 0;
                markTotalPoints += parseFloat(row.total_points || 0);
            });

            let marketScore = 0;
            if (markEntries > 0) {
                marketScore = (markTotalPoints / (markEntries * 15)) * 100;
                marketScore = parseFloat(marketScore.toFixed(1));
            }

            let overall = (attScore + visitScore + satScore + marketScore) / 4;
            overall = parseFloat(overall.toFixed(1));

            // -- TREND GENERATION --
            const trendData = [];

            // Maps for O(1) Access
            const fmtDate = (d) => { try { return d.toISOString().split('T')[0]; } catch (e) { return String(d); } };

            const attMap = {};
            attRows.forEach(r => attMap[fmtDate(r.date)] = r.status);

            const visitMap = {};
            visitRows.forEach(r => visitMap[fmtDate(r.date)] = r.count);

            const satMap = {};
            satRows.forEach(r => satMap[fmtDate(r.date)] = { sum: r.sum_rating, count: r.total });

            const markMap = {};
            markRows.forEach(r => markMap[fmtDate(r.date)] = { points: r.total_points, entries: r.total_entries });

            // Standard Daily Loop for Week/Quarter/Month
            let cur = new Date(startDate);
            const end = new Date(endDate);

            // SafeLoop
            let safe = 0;
            while (cur <= end && safe < 400) {
                safe++;
                const dStr = fmtDate(cur);
                const dayLabel = cur.getDate() + '/' + (cur.getMonth() + 1);

                let dAtt = 0;
                const status = attMap[dStr];
                if (status === 'Present') dAtt = 100;
                if (status === 'Half day') dAtt = 50;

                let dVisit = 0;
                const vCount = visitMap[dStr] || 0;
                if (dailyTarget > 0) dVisit = Math.min(100, (vCount / dailyTarget) * 100);

                let dSat = 0;
                if (satMap[dStr]) dSat = (satMap[dStr].sum / (satMap[dStr].count * 5)) * 100;

                let dMark = 0;
                if (markMap[dStr]) dMark = (markMap[dStr].points / (markMap[dStr].entries * 15)) * 100;

                let dOverall = (dAtt + dVisit + dSat + dMark) / 4;
                if (cur.getDay() === 0) dOverall = 0; // Sunday flat

                // If timeframe is YEAR, we should aggregate by month, but keeping it daily for now is simpler for the first iteration. 
                // Or maybe just skip? No, 365 points is too much.
                // Hack for Year: Only push if day is 1st or 15th?
                if (timeframe === 'year') {
                    if (cur.getDate() === 1 || cur.getDate() === 15) {
                        trendData.push({
                            name: dayLabel,
                            score: parseFloat(dOverall.toFixed(1))
                        });
                    }
                } else {
                    trendData.push({
                        name: dayLabel,
                        score: parseFloat(dOverall.toFixed(1))
                    });
                }

                cur.setDate(cur.getDate() + 1);
            }

            return {
                attScore, visitScore, satScore, marketScore, overall,
                attendanceLogs, leadCount, customerCount, orderCount,
                actualVisits, targetVisits,
                presentDays, workingDays,
                trendData
            };
        };

        let performanceData = {
            overallScore: 0,
            insight: "",
            trendData: [],
            metrics: [],
            agents: [],
            topCustomers: [],
            activities: []
        };

        if (agentId) {
            // Single Agent View
            const stats = await getAgentStats(agentId);
            const agentProfile = agents.find(a => String(a.id) === String(agentId)) || { name: 'Agent' };

            performanceData.overallScore = stats.overall;
            performanceData.insight = getInsight(stats.overall, agentProfile.name);

            performanceData.metrics = [
                {
                    label: "Attendance",
                    value: stats.attScore,
                    isPercent: true,
                    color: "#e6fcf5", iconColor: "#20c997",
                    context: `${stats.presentDays}/${stats.workingDays} Days`
                },
                {
                    label: "Shop Visits",
                    value: stats.visitScore,
                    isPercent: true,
                    color: "#edf2ff", iconColor: "#4263eb",
                    context: `${stats.actualVisits} / ${stats.targetVisits || '-'} `
                },
                {
                    label: "Lead Generation",
                    value: stats.leadCount,
                    isPercent: false,
                    color: "#fff4e6", iconColor: "#ff922b",
                    context: "New Leads"
                },
                {
                    label: "Customer Acquisition",
                    value: stats.customerCount,
                    isPercent: false,
                    color: "#dcfce7", iconColor: "#22c55e",
                    context: "New Customers"
                },
                {
                    label: "Total Orders",
                    value: stats.orderCount,
                    isPercent: false,
                    color: "#f0f9ff", iconColor: "#0ea5e9",
                    context: "Orders"
                },
                {
                    label: "Market Evaluation",
                    value: stats.marketScore,
                    isPercent: true,
                    color: "#fff5f5", iconColor: "#ff6b6b",
                    context: "Avg Score"
                },
                {
                    label: "Satisfaction",
                    value: stats.satScore,
                    isPercent: true,
                    color: "#f3f0ff", iconColor: "#7950f2",
                    context: "Rating"
                },
            ];

            performanceData.activities = await getRecentActivities(agentId);
            performanceData.topCustomers = await getTopCustomers(agentId, startStr, endStr);
            performanceData.trendData = stats.trendData;

        } else {
            // Manager View (All Agents)
            const agentPromises = agents.map(async (agent) => {
                const s = await getAgentStats(agent.id);
                return {
                    id: agent.id,
                    name: agent.name,
                    role: agent.role,
                    avatar: getInitials(agent.name),
                    performance: s.overall,
                    leads: s.leadCount,
                    customers: s.customerCount,
                    orders: s.orderCount,
                    stats: s
                };
            });

            const agentResults = await Promise.all(agentPromises);

            const count = agentResults.length || 1;
            const totals = agentResults.reduce((acc, curr) => ({
                att: acc.att + curr.stats.attScore,
                visit: acc.visit + curr.stats.visitScore,
                sat: acc.sat + curr.stats.satScore,
                market: acc.market + curr.stats.marketScore,
                overall: acc.overall + curr.stats.overall,
                leads: acc.leads + curr.stats.leadCount,
                cust: acc.cust + curr.stats.customerCount,
                ord: acc.ord + curr.stats.orderCount
            }), { att: 0, visit: 0, sat: 0, market: 0, overall: 0, leads: 0, cust: 0, ord: 0 });

            const avg = {
                att: parseFloat((totals.att / count).toFixed(1)),
                visit: parseFloat((totals.visit / count).toFixed(1)),
                sat: parseFloat((totals.sat / count).toFixed(1)),
                market: parseFloat((totals.market / count).toFixed(1)),
                overall: parseFloat((totals.overall / count).toFixed(1))
            };

            performanceData.overallScore = avg.overall;
            performanceData.insight = "Team Performance Overview";
            performanceData.metrics = [
                { label: "Attendance", value: avg.att, isPercent: true, color: "#e6fcf5", iconColor: "#20c997", context: "Avg Att." },
                { label: "Shop Visits", value: avg.visit, isPercent: true, color: "#edf2ff", iconColor: "#4263eb", context: "Avg Target" },
                { label: "Lead Generation", value: totals.leads, isPercent: false, color: "#fff4e6", iconColor: "#ff922b", context: "Total Leads" },
                { label: "Customer Acquisition", value: totals.cust, isPercent: false, color: "#dcfce7", iconColor: "#22c55e", context: "Total Customers" },
                { label: "Total Orders", value: totals.ord, isPercent: false, color: "#f0f9ff", iconColor: "#0ea5e9", context: "Total Orders" },
                { label: "Market Evaluation", value: avg.market, isPercent: true, color: "#fff5f5", iconColor: "#ff6b6b", context: "Avg Score" },
                { label: "Satisfaction", value: avg.sat, isPercent: true, color: "#f3f0ff", iconColor: "#7950f2", context: "Avg Rating" },
            ];

            performanceData.agents = agentResults.map(({ stats, ...rest }) => rest);
            performanceData.topCustomers = await getTopCustomers(null, startStr, endStr);
            performanceData.activities = await getRecentTeamActivities();
            if (agentResults.length > 0 && agentResults[0].stats.trendData) {
                const len = agentResults[0].stats.trendData.length;
                const aggTrend = [];
                for (let i = 0; i < len; i++) {
                    let sum = 0;
                    let count = 0;
                    agentResults.forEach(a => {
                        if (a.stats.trendData[i]) {
                            sum += a.stats.trendData[i].score;
                            count++;
                        }
                    });
                    const avgScore = count > 0 ? sum / count : 0;
                    aggTrend.push({
                        name: agentResults[0].stats.trendData[i].name,
                        score: parseFloat(avgScore.toFixed(1))
                    });
                }
                performanceData.trendData = aggTrend;
            } else {
                performanceData.trendData = [];
            }
        }

        res.status(200).json({ success: true, data: performanceData });

    } catch (error) {
        console.error("Error in getSalesPerformance:", error);
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};

function getInsight(score, name) {
    if (score >= 80) return `Excellent work, ${name}! You are on track.`;
    if (score >= 50) return `Good effort. Focus on increasing activity.`;
    return `Performance needs attention. Please review your targets.`;
}

function getInitials(name) {
    if (!name) return 'AG';
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
}

// function generateTrendData(currentScore) { ... } // Removed

async function getRecentActivities(agentId) {
    try {
        const [visits] = await pool.query(`
            SELECT sv.id, sv.check_in_time, s.shop_name 
            FROM shop_visits sv
            JOIN shops s ON sv.shop_id = s.id
            WHERE sv.employee_id = ? 
            ORDER BY sv.check_in_time DESC LIMIT 10
        `, [agentId]);

        const [orders] = await pool.query(`
            SELECT o.id, o.created_at, o.total, c.name as customer_name
            FROM orders o
            JOIN customers c ON o.customer_id = c.id
            WHERE o.referred_by = ? 
            ORDER BY o.created_at DESC LIMIT 10
        `, [agentId]);

        let activities = [];
        visits.forEach(v => activities.push({
            id: `visit-${v.id}`, type: 'Shop Visit', detail: `Visited ${v.shop_name}`,
            time: v.check_in_time, color: '#edf2ff', icon: 'map-pin', iconColor: '#4263eb',
            rawTime: new Date(v.check_in_time)
        }));

        orders.forEach(o => activities.push({
            id: `order-${o.id}`, type: 'New Order', detail: `Order ₹${o.total} - ${o.customer_name}`,
            time: o.created_at, color: '#f0f9ff', icon: 'shopping-cart', iconColor: '#0ea5e9',
            rawTime: new Date(o.created_at)
        }));

        activities.sort((a, b) => b.rawTime - a.rawTime);
        return activities.slice(0, 10);
    } catch (e) {
        return [];
    }
}

async function getRecentTeamActivities() {
    try {
        const [orders] = await pool.query(`
            SELECT o.id, o.created_at, o.total, c.name as customer_name
            FROM orders o
            JOIN customers c ON o.customer_id = c.id
            ORDER BY o.created_at DESC LIMIT 10
        `);
        return orders.map(o => ({
            id: `order-${o.id}`, type: 'New Order', detail: `Order ₹${o.total} - ${o.customer_name}`,
            time: o.created_at, color: '#f0f9ff', icon: 'shopping-cart', iconColor: '#0ea5e9'
        }));
    } catch (e) { return []; }
}

async function getTopCustomers(agentId, startStr, endStr) {
    try {
        let sql = `
            SELECT c.id, c.name, COUNT(o.id) as total_orders, COALESCE(SUM(o.total), 0) as total_spent
            FROM customers c 
            JOIN orders o ON c.id = o.customer_id
            WHERE o.status = 'completed' AND o.created_at BETWEEN ? AND ?
        `;
        const params = [startStr, endStr];

        if (agentId) {
            sql += ` AND o.referred_by = ? `;
            params.push(agentId);
        }

        sql += ` GROUP BY c.id ORDER BY total_spent DESC LIMIT 5`;

        const [rows] = await pool.query(sql, params);
        return rows;
    } catch (e) {
        return [];
    }
}
