import React, { useState, useEffect, useMemo } from "react";
import axios from "axios";
import { useLocation } from "react-router-dom";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { showSuccessToast, showErrorToast } from "../../../utils/customToast";

import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";
import listPlugin from "@fullcalendar/list";
import { io } from "socket.io-client";

const ViewAttendance = () => {
  const location = useLocation();
  const [user, setUser] = useState({});
  const [attendanceSummary, setAttendanceSummary] = useState({
    workingDays: 0,
    totalPresent: 0,
    halfDays: 0,
    totalAbsent: 0,
    approvedLeaves: 0,
    rejectedLeaves: 0,
    totalHolidays: 0,
  });
  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [currentMonth, setCurrentMonth] = useState({
    year: new Date().getFullYear(),
    month: new Date().getMonth() + 1,
  });

  // ✅ Leave Data from API
  const [approvedLeaves, setApprovedLeaves] = useState([]);
  const [rejectedLeaves, setRejectedLeaves] = useState([]);

  // ✅ Holidays Data from API
  const [holidays, setHolidays] = useState([]);

  // Fetch holidays from API for a specific year/month
  const fetchHolidays = async (year, month) => {
    try {
      const params = {};
      if (year) params.year = year;
      if (month) params.month = month;
      const res = await axios.get("http://localhost:7000/api/holidays/get", {
        params,
        withCredentials: true,
      });
      return res.data || [];
    } catch (err) {
      console.error("Error fetching holidays:", err);
      return [];
    }
  };

  // Function to highlight Sunday and Holiday cells
  const highlightCalendarCells = () => {
    try {
      const dayCells = document.querySelectorAll(".fc-daygrid-day");
      const holidayDates = new Set(
        holidays.map((h) => {
          const date = h.date.split("T")[0];
          return date;
        })
      );

      dayCells.forEach((cell) => {
        // Remove previous classes and styles
        cell.classList.remove("fc-sunday-cell", "fc-holiday-cell");
        cell.style.backgroundColor = "";

        // Get date from cell - try multiple methods
        let dateStr = cell.getAttribute("data-date");
        if (!dateStr) {
          const dateEl = cell.querySelector("[data-date]");
          dateStr = dateEl?.getAttribute("data-date");
        }
        if (!dateStr) {
          const ariaLabel = cell.getAttribute("aria-label");
          if (ariaLabel) {
            const match = ariaLabel.match(/(\d{4}-\d{2}-\d{2})/);
            if (match) dateStr = match[1];
          }
        }

        if (!dateStr) return;

        // Parse date using local timezone to avoid timezone shift issues
        // Split YYYY-MM-DD and create date in local timezone
        const [year, month, day] = dateStr.split("-").map(Number);
        const cellDate = new Date(year, month - 1, day);

        if (isNaN(cellDate.getTime())) return;

        const formattedDate = dateStr.split("T")[0];
        const isSunday = cellDate.getDay() === 0;
        const isHoliday = holidayDates.has(formattedDate);

        // Highlight Sunday with red background
        if (isSunday) {
          cell.classList.add("fc-sunday-cell");
          const dayFrame = cell.querySelector(".fc-daygrid-day-frame");
          if (dayFrame) {
            dayFrame.style.backgroundColor = "#ffcccc";
          }
          cell.style.backgroundColor = "#ffcccc";

          const dayNumber = cell.querySelector(".fc-daygrid-day-number");
          if (dayNumber) {
            dayNumber.style.color = "#dc3545";
            dayNumber.style.fontWeight = "600";
          }
        }

        // Highlight Holiday with white background (only if not Sunday)
        if (isHoliday && !isSunday) {
          cell.classList.add("fc-holiday-cell");
          const dayFrame = cell.querySelector(".fc-daygrid-day-frame");
          if (dayFrame) {
            dayFrame.style.backgroundColor = "#ffffff";
          }
          cell.style.backgroundColor = "#ffffff";

          const dayNumber = cell.querySelector(".fc-daygrid-day-number");
          if (dayNumber) {
            dayNumber.style.color = "#dc3545";
            dayNumber.style.fontWeight = "600";
          }
        }
      });
    } catch (e) {
      console.warn("Error highlighting calendar cells:", e);
    }
  };

  // Calculate working days for a given month (total days - Sundays - holidays)
  const calculateWorkingDays = (year, month) => {
    const totalDays = new Date(year, month, 0).getDate(); // Last day of month
    let sundayCount = 0;
    let holidayCount = 0;

    // Count Sundays in the month
    for (let day = 1; day <= totalDays; day++) {
      const date = new Date(year, month - 1, day);
      if (date.getDay() === 0) {
        sundayCount++;
      }
    }

    // Count holidays in the month (excluding Sundays)
    const monthStr = `${year}-${month.toString().padStart(2, "0")}`;
    holidays.forEach((h) => {
      const [hYear, hMonth, hDay] = h.date.split("-").map(Number);
      if (hYear === year && hMonth === month) {
        const holidayDate = new Date(hYear, hMonth - 1, hDay);
        if (holidayDate.getDay() !== 0) {
          // Don't count if it's Sunday
          holidayCount++;
        }
      }
    });

    return totalDays - sundayCount - holidayCount;
  };

  // When calendar view changes (month navigation), fetch holidays and leaves for visible month
  const handleDatesSet = (info) => {
    const start =
      info.start instanceof Date ? info.start : new Date(info.start);
    const end = info.end instanceof Date ? info.end : new Date(info.end);

    // Update current month
    const viewMonth = start.getMonth() + 1;
    const viewYear = start.getFullYear();
    setCurrentMonth({ year: viewYear, month: viewMonth });

    // collect all year/month pairs between start (inclusive) and end (exclusive)
    const months = [];
    const cur = new Date(start.getFullYear(), start.getMonth(), 1);
    while (cur < end) {
      months.push({ year: cur.getFullYear(), month: cur.getMonth() + 1 });
      cur.setMonth(cur.getMonth() + 1);
    }

    // fetch all months in parallel and combine results
    Promise.all(months.map((m) => fetchHolidays(m.year, m.month))).then(
      (arrays) => {
        const combined = arrays.flat();
        // remove duplicates by date
        const seen = new Set();
        const unique = [];
        for (const h of combined) {
          if (!seen.has(h.date)) {
            seen.add(h.date);
            unique.push(h);
          }
        }
        setHolidays(unique);
      }
    );

    // ✅ Also refetch leave data when calendar view changes
    const { id } = location.state || {};
    if (id) {
      // Fetch leave data for all visible months
      Promise.all(
        months.map((m) => fetchLeaveData(m.year, m.month, id))
      ).then((results) => {
        // Combine all approved and rejected leaves from all months
        const allApproved = results.flatMap((r) => r.approved);
        const allRejected = results.flatMap((r) => r.rejected);

        // Remove duplicates by leave ID
        const approvedMap = new Map();
        allApproved.forEach((l) => {
          if (!approvedMap.has(l.id)) {
            approvedMap.set(l.id, l);
          }
        });

        const rejectedMap = new Map();
        allRejected.forEach((l) => {
          if (!rejectedMap.has(l.id)) {
            rejectedMap.set(l.id, l);
          }
        });

        setApprovedLeaves(Array.from(approvedMap.values()));
        setRejectedLeaves(Array.from(rejectedMap.values()));
      });
    } else {
      // If no employee ID, still fetch all leaves
      Promise.all(
        months.map((m) => fetchLeaveData(m.year, m.month))
      ).then((results) => {
        const allApproved = results.flatMap((r) => r.approved);
        const allRejected = results.flatMap((r) => r.rejected);

        const approvedMap = new Map();
        allApproved.forEach((l) => {
          if (!approvedMap.has(l.id)) {
            approvedMap.set(l.id, l);
          }
        });

        const rejectedMap = new Map();
        allRejected.forEach((l) => {
          if (!rejectedMap.has(l.id)) {
            rejectedMap.set(l.id, l);
          }
        });

        setApprovedLeaves(Array.from(approvedMap.values()));
        setRejectedLeaves(Array.from(rejectedMap.values()));
      });
    }
  };

  useEffect(() => {
    const { id } = location.state || {};
    if (id) {
      fetchEmployeeDetails(id);
    }
    // Initial fetch for current month
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    handleDatesSet({ start, end });

    const socket = io(`http://localhost:7000`);

    socket.on("connect", () => {
      console.log("Socket connected for ViewAttendance");
    });

    socket.on("new_attendance", (data) => {
      if (id) {
        fetchEmployeeDetails(id);
      }
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  // Recalculate summary when month, holidays, or attendance records change
  useEffect(() => {
    const { id } = location.state || {};
    if (id && attendanceRecords.length >= 0) {
      fetchLeaveData(currentMonth.year, currentMonth.month, id).then(
        ({ approved, rejected }) => {
          // Use the returned leaves directly
          calculateSummary(
            attendanceRecords,
            currentMonth.year,
            currentMonth.month,
            approved,
            rejected
          );
        }
      );
    } else if (attendanceRecords.length >= 0) {
      calculateSummary(
        attendanceRecords,
        currentMonth.year,
        currentMonth.month
      );
    }
  }, [currentMonth, holidays, attendanceRecords]);

  // Run highlighting whenever holidays change or calendar renders
  useEffect(() => {
    const timer = setTimeout(() => {
      highlightCalendarCells();
    }, 200);
    return () => clearTimeout(timer);
  }, [holidays]);

  useEffect(() => {
    if (selectedEvent) document.body.style.overflow = "hidden";
    else document.body.style.overflow = "auto";
  }, [selectedEvent]);

  const fetchEmployeeDetails = async (id) => {
    try {
      const res = await axios.get(
        `http://localhost:7000/api/employees/details/employeealldetails/${id}`
        , { withCredentials: true });
      const data = res.data;
      if (data) setUser(data.details || data);

      const attRes = await axios.get(`http://localhost:7000/api/attendance/employee/${id}`, { withCredentials: true });
      if (attRes.data) {
        setAttendanceRecords(attRes.data);
        // Calculate summary will be called after leaves and holidays are loaded
      }
    } catch (err) {
      console.error("Error fetching data:", err);
    }
  };

  // Helper function to parse DD-MM-YYYY to Date
  const parseLeaveDate = (dateStr) => {
    const [day, month, year] = dateStr.split("-").map(Number);
    return new Date(year, month - 1, day);
  };

  const fetchLeaveData = async (year, month, employeeId) => {
    try {
      const approvedRes = await axios.get("http://localhost:7000/api/leaves/status/Approved", {
        withCredentials: true,
      });
      const rejectedRes = await axios.get("http://localhost:7000/api/leaves/status/Rejected", {
        withCredentials: true,
      });

      let approved = approvedRes.data || [];
      let rejected = rejectedRes.data || [];

      // Filter by employee if provided
      if (employeeId) {
        approved = approved.filter((l) => l.employee_id === employeeId);
        rejected = rejected.filter((l) => l.employee_id === employeeId);
      }

      // Filter by month if provided (leaves are in DD-MM-YYYY format)
      if (year && month) {
        approved = approved.filter((l) => {
          const leaveStart = parseLeaveDate(l.startDate);
          const leaveEnd = parseLeaveDate(l.endDate);
          const targetStart = new Date(year, month - 1, 1);
          const targetEnd = new Date(year, month, 0);

          // Check if leave range overlaps with target month
          return leaveStart <= targetEnd && leaveEnd >= targetStart;
        });

        rejected = rejected.filter((l) => {
          const leaveStart = parseLeaveDate(l.startDate);
          const leaveEnd = parseLeaveDate(l.endDate);
          const targetStart = new Date(year, month - 1, 1);
          const targetEnd = new Date(year, month, 0);

          // Check if leave range overlaps with target month
          return leaveStart <= targetEnd && leaveEnd >= targetStart;
        });
      }

      setApprovedLeaves(approved);
      setRejectedLeaves(rejected);
      return { approved, rejected };
    } catch (error) {
      console.error("Error fetching leave data:", error);
      return { approved: [], rejected: [] };
    }
  };

  const calculateSummary = (
    records,
    year,
    month,
    approvedLeavesList = approvedLeaves,
    rejectedLeavesList = rejectedLeaves
  ) => {
    // Filter records for the current month
    const monthRecords = records.filter((r) => {
      const [rYear, rMonth] = r.date.split("-").map(Number);
      return rYear === year && rMonth === month;
    });

    // Count total holidays for the month (excluding Sundays)
    let totalHolidaysCount = 0;
    holidays.forEach((h) => {
      const [hYear, hMonth, hDay] = h.date.split("-").map(Number);
      if (hYear === year && hMonth === month) {
        const holidayDate = new Date(hYear, hMonth - 1, hDay);
        if (holidayDate.getDay() !== 0) {
          // Don't count if it's Sunday
          totalHolidaysCount++;
        }
      }
    });

    const summary = {
      workingDays: calculateWorkingDays(year, month),
      totalPresent: 0,
      halfDays: 0,

      totalAbsent: 0,
      approvedLeaves: 0,
      rejectedLeaves: 0,
      totalHolidays: totalHolidaysCount,
    };

    monthRecords.forEach((r) => {
      const status = r.status.toLowerCase();
      if (status === "present") summary.totalPresent++;
      else if (status === "half-day") summary.halfDays++;
      else if (status === "absent") summary.totalAbsent++;
    });

    // Count approved leaves for the month (excluding Sundays and holidays)
    approvedLeavesList.forEach((l) => {
      const leaveStart = parseLeaveDate(l.startDate);
      const leaveEnd = parseLeaveDate(l.endDate);

      // ✅ Check if this is a half day leave
      const isHalfDayLeave = (l.type === "Half Day" || l.type === "Half_Day") &&
        (l.half_day === "First" || l.half_day === "Second");

      // Count days in this month that fall within leave range
      for (let day = 1; day <= new Date(year, month, 0).getDate(); day++) {
        const checkDate = new Date(year, month - 1, day);

        if (checkDate >= leaveStart && checkDate <= leaveEnd) {
          // Check if it's not a Sunday or holiday
          if (checkDate.getDay() !== 0) {
            const checkDateStr = `${year}-${month
              .toString()
              .padStart(2, "0")}-${day.toString().padStart(2, "0")}`;
            const isHoliday = holidays.some((h) => {
              const holidayDate = h.date.split("T")[0];
              return holidayDate === checkDateStr;
            });
            if (!isHoliday) {
              // ✅ If it's a half day leave, count in halfDays, approvedLeaves, and totalPresent
              if (isHalfDayLeave) {
                summary.halfDays++;
                summary.approvedLeaves++;
                summary.totalPresent++; // Half day = Present (by default)
              } else {
                summary.approvedLeaves++;
              }
            }
          }
        }
      }
    });

    // Count rejected leaves for the month (excluding Sundays and holidays)
    rejectedLeavesList.forEach((l) => {
      const leaveStart = parseLeaveDate(l.startDate);
      const leaveEnd = parseLeaveDate(l.endDate);

      // ✅ Check if this is a rejected half day leave
      const isHalfDayLeave = (l.type === "Half Day" || l.type === "Half_Day") &&
        (l.half_day === "First" || l.half_day === "Second");

      // Count days in this month that fall within leave range
      for (let day = 1; day <= new Date(year, month, 0).getDate(); day++) {
        const checkDate = new Date(year, month - 1, day);

        if (checkDate >= leaveStart && checkDate <= leaveEnd) {
          // Check if it's not a Sunday or holiday
          if (checkDate.getDay() !== 0) {
            const checkDateStr = `${year}-${month
              .toString()
              .padStart(2, "0")}-${day.toString().padStart(2, "0")}`;
            const isHoliday = holidays.some((h) => {
              const holidayDate = h.date.split("T")[0];
              return holidayDate === checkDateStr;
            });
            if (!isHoliday) {
              // ✅ Check if attendance record exists for this date with check in/out
              const attendanceRecord = records.find((r) => {
                const [rYear, rMonth, rDay] = r.date.split("-").map(Number);
                return rYear === year && rMonth === month && rDay === day;
              });

              // Check if employee has check in and check out for this date
              const hasCheckInOut = attendanceRecord?.check_in_time &&
                attendanceRecord?.check_out_time &&
                String(attendanceRecord.check_in_time).trim() !== "" &&
                String(attendanceRecord.check_out_time).trim() !== "";

              // ✅ If it's a rejected half day leave
              if (isHalfDayLeave) {
                summary.rejectedLeaves++;
                if (hasCheckInOut) {
                  // Has check in/out = Present
                  summary.totalPresent++;
                } else {
                  // No check in/out = Absent
                  summary.totalAbsent++;
                }
              } else {
                // Regular rejected leave
                summary.rejectedLeaves++;
                if (hasCheckInOut) {
                  // Has check in/out = Present
                  summary.totalPresent++;
                } else {
                  // No check in/out = Absent
                  summary.totalAbsent++;
                }
              }
            }
          }
        }
      }
    });

    setAttendanceSummary(summary);
  };

  const exportPDF = () => {
    try {
      const doc = new jsPDF();
      doc.text("Employee Attendance Report", 14, 10);
      autoTable(doc, {
        head: [["Summary", "Count"]],
        body: [
          ["Total Present", attendanceSummary.totalPresent],
          ["Total Absent", attendanceSummary.totalAbsent],
          ["Total Leave", attendanceSummary.totalLeave],
        ],
        startY: 20,
      });
      autoTable(doc, {
        head: [["Date", "Status"]],
        body: attendanceRecords.map((r) => [r.date, r.status]),
        startY: doc.lastAutoTable.finalY + 10,
      });
      doc.save("attendance_report.pdf");
      showSuccessToast("PDF exported successfully!");
    } catch (error) {
      console.error("Export PDF error:", error);
      showErrorToast("Failed to export PDF. Please try again.");
    }
  };

  const exportExcel = () => {
    try {
      const worksheet = XLSX.utils.json_to_sheet(attendanceRecords);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Attendance");
      XLSX.writeFile(workbook, "attendance_report.xlsx");
      showSuccessToast("Excel exported successfully!");
    } catch (error) {
      console.error("Export Excel error:", error);
      showErrorToast("Failed to export Excel. Please try again.");
    }
  };

  // ✅ Refresh leave data for current month
  const refreshLeaveData = async () => {
    const { id } = location.state || {};
    try {
      const { approved, rejected } = await fetchLeaveData(
        currentMonth.year,
        currentMonth.month,
        id
      );
      setApprovedLeaves(approved);
      setRejectedLeaves(rejected);
      showSuccessToast("Leave data refreshed!");
    } catch (error) {
      console.error("Error refreshing leave data:", error);
      showErrorToast("Failed to refresh leave data");
    }
  };

  function isDateInRange(target, start, end) {
    // Parse target date (YYYY-MM-DD format)
    const [tYear, tMonth, tDay] = target.split("-").map(Number);
    const t = new Date(tYear, tMonth - 1, tDay);

    // Parse start and end dates - check if they're in DD-MM-YYYY or YYYY-MM-DD format
    const parseDate = (dateStr) => {
      const parts = dateStr.split("-").map(Number);
      // If first part is > 31, it's YYYY-MM-DD format
      if (parts[0] > 31) {
        return new Date(parts[0], parts[1] - 1, parts[2]);
      } else {
        // DD-MM-YYYY format
        return new Date(parts[2], parts[1] - 1, parts[0]);
      }
    };
    const s = parseDate(start);
    const e = parseDate(end);
    return t >= s && t <= e;
  }

  // ✅ Create events from attendance records - recalculate when leaves or records change
  const attendanceEvents = useMemo(() => {
    return attendanceRecords.map((r) => {
      let status = r.status.toLowerCase();
      let color = "";
      let title = "";

      // ✅ Check for approved leave first (priority over rejected)
      const approvedLeave = approvedLeaves.find((l) =>
        isDateInRange(r.date, l.startDate, l.endDate)
      );

      // ✅ Then check for rejected leave (only if not approved)
      const rejectedLeave = !approvedLeave
        ? rejectedLeaves.find((l) =>
          isDateInRange(r.date, l.startDate, l.endDate)
        )
        : null;

      // ✅ Check if approved leave is half day (type is "Half Day" or "Half_Day" and half_day is "First" or "Second")
      const isHalfDayLeave = approvedLeave &&
        (approvedLeave.type === "Half Day" || approvedLeave.type === "Half_Day") &&
        (approvedLeave.half_day === "First" || approvedLeave.half_day === "Second");

      // ✅ Check if rejected leave is half day
      const isRejectedHalfDayLeave = rejectedLeave &&
        (rejectedLeave.type === "Half Day" || rejectedLeave.type === "Half_Day") &&
        (rejectedLeave.half_day === "First" || rejectedLeave.half_day === "Second");

      if (isHalfDayLeave) {
        // If it's a half day leave, show as "Half Day"
        status = "half-day-leave";
        color = "blue";
        title = "Half Day";
      } else if (approvedLeave) {
        // If there's an approved leave, show as "On Leave"
        status = "leave";
        color = "orange";
        title = "On Leave";
      } else if (isRejectedHalfDayLeave) {
        // If it's a rejected half day leave, check if has check in/out
        const hasCheckInOut = r.check_in_time && r.check_out_time &&
          String(r.check_in_time).trim() !== "" && String(r.check_out_time).trim() !== "";

        if (hasCheckInOut) {
          // Has check in/out = Present but rejected leave
          status = "rejected-half-day-leave-present";
          color = "green";
          const halfDayText = rejectedLeave.half_day === "First" ? "1st" : "2nd";
          title = `Rejected Half Day ${halfDayText} Half`;
        } else {
          // No check in/out = Absent
          status = "rejected-half-day-leave-absent";
          color = "gray";
          const halfDayText = rejectedLeave.half_day === "First" ? "1st" : "2nd";
          title = `Rejected Half Day ${halfDayText} Half`;
        }
      } else if (rejectedLeave) {
        // Check if rejected leave has check in/out
        const hasCheckInOut = r.check_in_time && r.check_out_time &&
          String(r.check_in_time).trim() !== "" && String(r.check_out_time).trim() !== "";

        if (hasCheckInOut) {
          // Has check in/out = Present but rejected leave
          status = "rejected-leave-present";
          color = "green";
          title = "Rejected Leave";
        } else {
          // No check in/out = Absent
          status = "rejected-leave-absent";
          color = "gray";
          title = "Rejected Leave";
        }
      } else if (status === "present") {
        color = "green";
        title = `Present`;
      } else if (status === "leave") {
        color = "orange";
        title = "On Leave";
      } else if (status === "absent") {
        color = "gray";
        title = "Absent";
      } else if (status === "half-day") {
        color = "blue";
        title = "Half Day";
      }

      return {
        id: r.id,
        title,
        start: r.date,
        end: r.date,
        backgroundColor: color,
        extendedProps: {
          status,
          reason: r.reason,
          approvedBy: r.approvedBy,
          check_in_time: r.check_in_time,
          check_out_time: r.check_out_time,
          date: r.date,
          approvedLeave: approvedLeave || null,
          rejectedLeave: rejectedLeave || null,
          selfi_pic: r.selfi_pic,
          latitude: r.latitude,
          longitude: r.longitude,
          battery_percentage: r.battery_percentage,
        },
      };
    });
  }, [attendanceRecords, approvedLeaves, rejectedLeaves]);

  // ✅ Create events from holidays - exclude Sundays (they should only show red highlight)
  const holidayEvents = useMemo(() => {
    return holidays
      .map((h) => {
        // Parse date using local timezone to check if it's Sunday
        const [year, month, day] = h.date.split("-").map(Number);
        const date = new Date(year, month - 1, day);
        const isSunday = date.getDay() === 0; // 0 = Sunday

        // Don't display Sunday holidays as events - only show red highlight
        if (isSunday) {
          return null;
        }

        return {
          id: `holiday-${h.id}`,
          title: h.reason || h.type || "Holiday",
          start: h.date,
          backgroundColor: "#dc3545",
          borderColor: "#dc3545", // Dark red border
          textColor: "#ffffff", // White text for better contrast
          classNames: ["holiday-event"], // Add class for styling
          extendedProps: {
            ...h,
            isHoliday: true,
            status: h.type,
          },
        };
      })
      .filter(Boolean); // Remove null entries
  }, [holidays]);

  // ✅ Combine attendance events and holiday events
  const events = useMemo(() => {
    return [...attendanceEvents, ...holidayEvents];
  }, [attendanceEvents, holidayEvents]);

  const getLeaveDetailsForDate = (date) => {
    const approved = approvedLeaves.find((l) =>
      isDateInRange(date, l.startDate, l.endDate)
    );
    const rejected = rejectedLeaves.find((l) =>
      isDateInRange(date, l.startDate, l.endDate)
    );
    if (approved) {
      return {
        status: "Approved",
        reason: approved.reason,
        by: approved.approver_name || approved.approved_by,
      };
    } else if (rejected) {
      return {
        status: "Rejected",
        reason: rejected.remarks || rejected.reason,
        by: rejected.rejecter_name || rejected.rejected_by,
      };
    } else return null;
  };

  const leaveDetails =
    selectedEvent?.extendedProps.status === "leave"
      ? getLeaveDetailsForDate(selectedEvent?.extendedProps.date)
      : null;

  return (
    <div className="page-wrapper">
      <div className="content content-two">
        <div className="d-flex gap-2 mb-3 justify-content-end">
          <button
            onClick={refreshLeaveData}
            className="btn btn-outline-primary d-flex align-items-center"
            title="Refresh leave data"
          >
            <i className="isax isax-refresh me-2"></i> Refresh
          </button>
          <button
            onClick={exportPDF}
            className="btn btn-outline-danger d-flex align-items-center"
          >
            <i className="isax isax-document me-2"></i> Export PDF
          </button>
          <button
            onClick={exportExcel}
            className="btn btn-outline-success d-flex align-items-center"
          >
            <i className="isax isax-document-text me-2"></i> Export Excel
          </button>
        </div>
        <div className="row">
          <div className="col-md-6">
            <div className="card shadow-sm mb-3">
              <div className="card-header bg-cust-vaata text-white fw-semibold">
                Employee Details
              </div>
              <div className="card-body">
                <div className="row gy-3">
                  <div className="col-md-4 d-flex align-items-center">
                    <i className="isax isax-security-user text-danger me-2"></i>
                    <div>
                      <small className="text-muted d-block">Employee ID</small>
                      <span className="fw-semibold text-black">
                        {user.employee_id || "-"}
                      </span>
                    </div>

                  </div>
                  <div className="col-md-4 d-flex align-items-center">
                    <i className="isax isax-user text-primary me-2"></i>
                    <div>
                      <small className="text-muted d-block">Name</small>
                      <span className="fw-semibold text-black">
                        {user.name || "-"}
                      </span>
                    </div>
                  </div>
                  <div className="col-md-4 d-flex align-items-center">
                    <i className="isax isax-security-user text-info me-2"></i>
                    <div>
                      <small className="text-muted d-block">Role</small>
                      <span className="fw-semibold text-black">
                        {user.role || "-"}
                      </span>
                    </div>
                  </div>
                  <div className="col-md-4 d-flex align-items-center">
                    <i className="isax isax-mobile text-green me-2"></i>
                    <div>
                      <small className="text-muted d-block">Phone No.</small>
                      <span className="fw-semibold text-black">
                        {user.mobile || "-"}
                      </span>
                    </div>
                  </div>
                  <div className="col-md-8 d-flex align-items-center">
                    <i className="isax isax-sms text-danger me-2"></i>
                    <div>
                      <small className="text-muted d-block">Email</small>
                      <span className="fw-semibold text-black text-break">
                        {user.email || "-"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="col-md-6">
            <div className="card shadow-sm mb-3">
              <div className="card-header bg-cust-vaata text-white fw-semibold">
                Attendance Summary
              </div>
              <div className="card-body">
                <div className="row gy-3">
                  <div className="col-md-3 d-flex align-items-center">
                    <i className="isax isax-calendar text-info me-2"></i>
                    <div>
                      <small className="text-muted d-block">Working Days</small>
                      <span className="fw-semibold">
                        {attendanceSummary.workingDays}
                      </span>
                    </div>
                  </div>
                  <div className="col-md-3 d-flex align-items-center">
                    <i className="isax isax-tick-circle text-success me-2"></i>
                    <div>
                      <small className="text-muted d-block">Present</small>
                      <span className="fw-semibold">
                        {attendanceSummary.totalPresent}
                      </span>
                    </div>
                  </div>
                  <div className="col-md-3 d-flex align-items-center">
                    <i className="isax isax-clock text-warning me-2"></i>
                    <div>
                      <small className="text-muted d-block">Half Days</small>
                      <span className="fw-semibold">
                        {attendanceSummary.halfDays}
                      </span>
                    </div>
                  </div>
                  <div className="col-md-3 d-flex align-items-center">
                    <i className="isax isax-close-circle text-danger me-2"></i>
                    <div>
                      <small className="text-muted d-block">Absent</small>
                      <span className="fw-semibold">
                        {attendanceSummary.totalAbsent}
                      </span>
                    </div>
                  </div>
                  <div className="col-md-3 d-flex align-items-center">
                    <i className="isax isax-briefcase text-success me-2"></i>
                    <div>
                      <small className="text-muted d-block">
                        Approved Leaves
                      </small>
                      <span className="fw-semibold">
                        {attendanceSummary.approvedLeaves}
                      </span>
                    </div>
                  </div>
                  <div className="col-md-3 d-flex align-items-center">
                    <i className="isax isax-briefcase text-danger me-2"></i>
                    <div>
                      <small className="text-muted d-block">
                        Rejected Leaves
                      </small>
                      <span className="fw-semibold">
                        {attendanceSummary.rejectedLeaves}
                      </span>
                    </div>
                  </div>
                  <div className="col-md-3 d-flex align-items-center">
                    <i className="isax isax-calendar-1 text-primary me-2"></i>
                    <div>
                      <small className="text-muted d-block">
                        Total Holidays
                      </small>
                      <span className="fw-semibold">
                        {attendanceSummary.totalHolidays}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="card shadow mb-3">
          <div className="card-header">
            <h6 className="fw-bold mb-0">Attendance Calendar</h6>
          </div>
          <div className="card-body">
            <FullCalendar
              plugins={[
                dayGridPlugin,
                timeGridPlugin,
                interactionPlugin,
                listPlugin,
              ]}
              initialView="dayGridMonth"
              headerToolbar={{
                left: "prev,next today",
                center: "title",
                right: "dayGridMonth,timeGridWeek,timeGridDay,listWeek",
              }}
              events={events}
              eventClick={(info) => setSelectedEvent(info.event)}
              datesSet={(info) => {
                handleDatesSet(info);
              }}
              height="auto"
            />

            {/* Professional Calendar Styles - Same as Holidays.jsx */}
            <style>{`
/* Professional Calendar Styling */
.fc {
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}

.fc-header-toolbar {
  margin-bottom: 1.5rem !important;
}

.fc-button {
  background-color: #6c757d !important;
  border-color: #6c757d !important;
  font-weight: 500;
  padding: 0.375rem 0.75rem;
  border-radius: 0.375rem;
}

.fc-button:hover {
  background-color: #5a6268 !important;
  border-color: #545b62 !important;
}

.fc-button-primary:not(:disabled):active {
  background-color: #545b62 !important;
  border-color: #4e555b !important;
}

.fc-today-button {
  background-color: #0d6efd !important;
  border-color: #0d6efd !important;
}

.fc-today-button:hover {
  background-color: #0b5ed7 !important;
  border-color: #0a58ca !important;
}

/* Sunday cell styles - Red background for Sundays */
.fc-daygrid-day.fc-sunday-cell {
  background-color: #ffcccc !important; /* red background for Sunday */
}

.fc-daygrid-day.fc-sunday-cell .fc-daygrid-day-number,
.fc-daygrid-day.fc-sunday-cell a.fc-daygrid-day-number {
  color: #dc3545 !important;
  font-weight: 600;
}

.fc-daygrid-day.fc-sunday-cell .fc-daygrid-day-frame {
  background-color: #ffcccc !important;
}

/* Holiday cell styles - White background for holidays */
.fc-daygrid-day.fc-holiday-cell {
  background-color: #ffffff !important; /* white background for holidays */
}

.fc-daygrid-day.fc-holiday-cell .fc-daygrid-day-number,
.fc-daygrid-day.fc-holiday-cell a.fc-daygrid-day-number {
  color: #dc3545 !important;
  font-weight: 600;
}

.fc-daygrid-day.fc-holiday-cell .fc-daygrid-day-frame {
  background-color: #ffffff !important;
}

/* Holiday event text styling for better visibility */
.fc-event.holiday-event {
  font-weight: 600 !important;
  font-size: 0.875rem !important;
  padding: 4px 6px !important;
  border-radius: 4px !important;
}

.fc-event.holiday-event .fc-event-title {
  font-weight: 600 !important;
  color: #ffffff !important;
  font-size: 0.875rem !important;
  line-height: 1.4 !important;
}

.fc-event.holiday-event .fc-event-title-container {
  color: #ffffff !important;
}

/* Event styling */
.fc-event {
  border-radius: 0.25rem !important;
  font-size: 0.875rem !important;
  font-weight: 500 !important;
}

.holiday-event { 
  background-color: #dc3545 !important; 
  border-color: #dc3545 !important;
}

.leave-event { 
  background-color: #fd7e14 !important; 
  border-color: #fd7e14 !important;
  color: #fff !important; 
}

/* Calendar grid styling */
.fc-daygrid-day-frame {
  min-height: 100px;
}

.fc-daygrid-day-number {
  font-weight: 500;
  color: #495057;
}

.fc-day-today {
  background-color: #e3f2fd !important;
}

.fc-day-today .fc-daygrid-day-number {
  color: rgb(255, 255, 255) !important;
  font-weight: 600;
}

/* Blue color for half day leaves */
.wuar-blue {
    font-weight: 700;
    font-size: 18px;
    color: #0d6efd;
}
`}</style>

            <div
              className={`modal fade ${selectedEvent ? "show" : ""}`}
              style={{ display: selectedEvent ? "block" : "none" }}
              tabIndex="-1"
            >
              <div className="modal-dialog  modal-dialog-centered">
                <div className="modal-content">
                  <div className="modal-header">
                    <h5 className="modal-title">
                      {selectedEvent?.extendedProps?.isHoliday
                        ? " " +
                        (selectedEvent?.extendedProps.type
                          ?.charAt(0)
                          .toUpperCase() +
                          selectedEvent?.extendedProps.type?.slice(1) ||
                          "Holiday")
                        : selectedEvent?.extendedProps.status === "half-day-leave"
                          ? "Half Day"
                          : selectedEvent?.extendedProps.status === "rejected-half-day-leave-present" ||
                            selectedEvent?.extendedProps.status === "rejected-half-day-leave-absent"
                            ? selectedEvent?.title || "Rejected Half Day"
                            : selectedEvent?.extendedProps.status === "rejected-leave-present" ||
                              selectedEvent?.extendedProps.status === "rejected-leave-absent"
                              ? selectedEvent?.title || "Rejected Leave"
                              : selectedEvent?.extendedProps.status
                                ?.charAt(0)
                                .toUpperCase() +
                              selectedEvent?.extendedProps.status?.slice(1) ||
                              "Event"}
                    </h5>

                    <button
                      type="button"
                      className="btn-close"
                      onClick={() => setSelectedEvent(null)}
                    ></button>
                  </div>
                  <div className="modal-body">
                    <div className="row gx-3">
                      <h3
                        className={`text-center m-0 mb-3 ${selectedEvent?.extendedProps?.isHoliday
                          ? "wuar-red"
                          : selectedEvent?.extendedProps?.status === "rejected-leave-absent" ||
                            selectedEvent?.extendedProps?.status === "rejected-half-day-leave-absent"
                            ? "wuar-red"
                            : selectedEvent?.extendedProps?.status === "rejected-leave-present" ||
                              selectedEvent?.extendedProps?.status === "rejected-half-day-leave-present"
                              ? "wuar-green"
                              : selectedEvent?.extendedProps?.status === "leave"
                                ? "wuar-orange"
                                : selectedEvent?.extendedProps?.status === "half-day-leave"
                                  ? "wuar-blue"
                                  : "wuar-green"
                          }`}
                      >
                        {selectedEvent?.extendedProps.date
                          ? new Date(selectedEvent.extendedProps.date).toLocaleDateString("en-US", {
                            day: "numeric",
                            month: "short", // shows Jan, Feb, Mar...
                            year: "numeric",
                          })
                          : selectedEvent?.start
                            ? new Date(selectedEvent.start).toLocaleDateString("en-US", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })
                            : "N/A"}
                      </h3>

                      {/* Holiday/Leave Event Details */}
                      {selectedEvent?.extendedProps?.isHoliday && (
                        <>
                          <div className="">
                            <div className="border-holiday position-relative mb-3">
                              <span className="check-no badge-dang">Type</span>
                              <h3 className="wuar-head text-black">
                                {selectedEvent?.extendedProps.type || "N/A"}
                              </h3>
                            </div>
                          </div>



                          <div className="">
                            <div className="border-holiday position-relative mb-3">
                              <span className="check-no badge-dang">
                                Reason
                              </span>
                              <h3 className="wuar-head text-black">
                                {selectedEvent?.extendedProps.reason ||
                                  "Not Provided"}
                              </h3>
                            </div>
                          </div>
                        </>
                      )}
                      {/*Check In/Out for Present Status */}
                      {selectedEvent?.extendedProps.status === "present" && (
                        <>
                          {selectedEvent?.extendedProps.check_in_time && (
                            <div className="border-qot mb-3 position-relative">
                              <span className="check-no badge-right">
                                Check In
                              </span>
                              <h3 className="wuar-head">
                                {selectedEvent?.extendedProps.check_in_time}
                              </h3>
                            </div>
                          )}

                          {selectedEvent?.extendedProps.check_out_time && (
                            <div className="border-qot mb-3 position-relative">
                              <span className="check-no badge-right">
                                Check Out
                              </span>
                              <h3 className="wuar-head">
                                {selectedEvent?.extendedProps.check_out_time}
                              </h3>
                            </div>
                          )}

                          {(selectedEvent?.extendedProps.latitude || selectedEvent?.extendedProps.longitude) && (
                            <div className="border-qot mb-3 position-relative">
                              <span className="check-no badge-right">Location</span>
                              <h3 className="wuar-head">
                                {selectedEvent?.extendedProps.latitude || "-"}, {selectedEvent?.extendedProps.longitude || "-"}
                              </h3>
                            </div>
                          )}

                          {selectedEvent?.extendedProps.battery_percentage && (
                            <div className="border-qot mb-3 position-relative">
                              <span className="check-no badge-right">Battery</span>
                              <h3 className="wuar-head">
                                {selectedEvent?.extendedProps.battery_percentage}%
                              </h3>
                            </div>
                          )}

                          {selectedEvent?.extendedProps.selfi_pic && (
                            <div className="border-qot position-relative" style={{ textAlign: "center" }}>
                              <span className="check-no badge-right">Selfie</span>
                              <div className="mt-3">
                                <img
                                  src={`/uploads/attendance_selfi/${selectedEvent.extendedProps.selfi_pic}`}
                                  alt="Attendance Selfie"
                                  style={{ maxWidth: "100%", maxHeight: "200px", borderRadius: "8px" }}
                                />
                              </div>
                            </div>
                          )}
                        </>
                      )}

                      {/* ✅ Half Day Leave Modal */}
                      {selectedEvent?.extendedProps.status === "half-day-leave" &&
                        selectedEvent?.extendedProps.approvedLeave && (
                          <>
                            {selectedEvent?.extendedProps.check_in_time && (
                              <div className="border-qot mb-3 position-relative">
                                <span className="check-no badge-right">
                                  Check In
                                </span>
                                <h3 className="wuar-head">
                                  {selectedEvent?.extendedProps.check_in_time}
                                </h3>
                              </div>
                            )}

                            {selectedEvent?.extendedProps.check_out_time && (
                              <div className="border-qot mb-3 position-relative">
                                <span className="check-no badge-right">
                                  Check Out
                                </span>
                                <h3 className="wuar-head">
                                  {selectedEvent?.extendedProps.check_out_time}
                                </h3>
                              </div>
                            )}

                            {(selectedEvent?.extendedProps.latitude || selectedEvent?.extendedProps.longitude) && (
                              <div className="border-qot mb-3 position-relative">
                                <span className="check-no badge-right">Location</span>
                                <h3 className="wuar-head">
                                  {selectedEvent?.extendedProps.latitude || "-"}, {selectedEvent?.extendedProps.longitude || "-"}
                                </h3>
                              </div>
                            )}

                            {selectedEvent?.extendedProps.battery_percentage && (
                              <div className="border-qot mb-3 position-relative">
                                <span className="check-no badge-right">Battery</span>
                                <h3 className="wuar-head">
                                  {selectedEvent?.extendedProps.battery_percentage}%
                                </h3>
                              </div>
                            )}

                            {selectedEvent?.extendedProps.selfi_pic && (
                              <div className="border-qot mb-3 position-relative" style={{ textAlign: "center" }}>
                                <span className="check-no badge-right">Selfie</span>
                                <div className="mt-3">
                                  <img
                                    src={`/uploads/attendance_selfi/${selectedEvent.extendedProps.selfi_pic}`}
                                    alt="Attendance Selfie"
                                    style={{ maxWidth: "100%", maxHeight: "200px", borderRadius: "8px" }}
                                  />
                                </div>
                              </div>
                            )}

                            <div className="border-qot position-relative">
                              <span className="check-no badge-right">
                                Half Day
                              </span>
                              <h3 className="wuar-head">
                                {selectedEvent?.extendedProps.approvedLeave
                                  .half_day === "First"
                                  ? "First Half"
                                  : selectedEvent?.extendedProps.approvedLeave
                                    .half_day === "Second"
                                    ? "Second Half"
                                    : "N/A"}
                              </h3>
                            </div>
                          </>
                        )}

                      {/* ✅ Rejected Half Day Leave Modal - With Check In/Out (Present) */}
                      {selectedEvent?.extendedProps.status ===
                        "rejected-half-day-leave-present" &&
                        selectedEvent?.extendedProps.rejectedLeave && (
                          <>
                            {selectedEvent?.extendedProps.check_in_time && (
                              <div className="border-qot mb-3 position-relative">
                                <span className="check-no badge-right">
                                  Check In
                                </span>
                                <h3 className="wuar-head">
                                  {selectedEvent?.extendedProps.check_in_time}
                                </h3>
                              </div>
                            )}

                            {selectedEvent?.extendedProps.check_out_time && (
                              <div className="border-qot mb-3 position-relative">
                                <span className="check-no badge-right">
                                  Check Out
                                </span>
                                <h3 className="wuar-head">
                                  {selectedEvent?.extendedProps.check_out_time}
                                </h3>
                              </div>
                            )}

                            {(selectedEvent?.extendedProps.latitude || selectedEvent?.extendedProps.longitude) && (
                              <div className="border-qot mb-3 position-relative">
                                <span className="check-no badge-right">Location</span>
                                <h3 className="wuar-head">
                                  {selectedEvent?.extendedProps.latitude || "-"}, {selectedEvent?.extendedProps.longitude || "-"}
                                </h3>
                              </div>
                            )}

                            {selectedEvent?.extendedProps.battery_percentage && (
                              <div className="border-qot mb-3 position-relative">
                                <span className="check-no badge-right">Battery</span>
                                <h3 className="wuar-head">
                                  {selectedEvent?.extendedProps.battery_percentage}%
                                </h3>
                              </div>
                            )}

                            {selectedEvent?.extendedProps.selfi_pic && (
                              <div className="border-qot mb-3 position-relative" style={{ textAlign: "center" }}>
                                <span className="check-no badge-right">Selfie</span>
                                <div className="mt-3">
                                  <img
                                    src={`/uploads/attendance_selfi/${selectedEvent.extendedProps.selfi_pic}`}
                                    alt="Attendance Selfie"
                                    style={{ maxWidth: "100%", maxHeight: "200px", borderRadius: "8px" }}
                                  />
                                </div>
                              </div>
                            )}

                            <div className="border-holiday mb-3 position-relative">
                              <span className="check-no badge-dang">
                                Half Day
                              </span>
                              <h3 className="wuar-head text-black">
                                {selectedEvent?.extendedProps.rejectedLeave
                                  .half_day === "First"
                                  ? "1st Half"
                                  : selectedEvent?.extendedProps.rejectedLeave
                                    .half_day === "Second"
                                    ? "2nd Half"
                                    : "N/A"}
                              </h3>
                            </div>

                            <div className="">
                              <div className="border-holiday position-relative mb-3">
                                <span className="check-no badge-dang">
                                  Reason of Leave
                                </span>
                                <h3 className="wuar-head text-black">
                                  {selectedEvent.extendedProps.rejectedLeave
                                    .reason ||
                                    selectedEvent.extendedProps.rejectedLeave
                                      .remarks ||
                                    "Not Provided"}
                                </h3>
                              </div>
                            </div>

                            <div className="">
                              <div className="border-holiday position-relative mb-3">
                                <span className="check-no badge-dang">
                                  Rejected By
                                </span>
                                <h3 className="wuar-head text-black">
                                  {selectedEvent.extendedProps.rejectedLeave
                                    .rejecter_name ||
                                    selectedEvent.extendedProps.rejectedLeave
                                      .rejected_by ||
                                    "Admin"}
                                </h3>
                              </div>
                            </div>

                            {selectedEvent.extendedProps.rejectedLeave
                              .remarks && (
                                <div className="">
                                  <div className="border-holiday position-relative mb-3">
                                    <span className="check-no badge-dang">
                                      Rejected Reason
                                    </span>
                                    <h3 className="wuar-head text-black">
                                      {selectedEvent.extendedProps.rejectedLeave
                                        .remarks || "Not Provided"}
                                    </h3>
                                  </div>
                                </div>
                              )}
                          </>
                        )}

                      {/* ✅ Rejected Half Day Leave Modal - Without Check In/Out (Absent) */}
                      {selectedEvent?.extendedProps.status ===
                        "rejected-half-day-leave-absent" &&
                        selectedEvent?.extendedProps.rejectedLeave && (
                          <>
                            <div className="border-holiday mb-3 position-relative">
                              <span className="check-no badge-dang">
                                Half Day
                              </span>
                              <h3 className="wuar-head text-black">
                                {selectedEvent?.extendedProps.rejectedLeave
                                  .half_day === "First"
                                  ? "1st Half"
                                  : selectedEvent?.extendedProps.rejectedLeave
                                    .half_day === "Second"
                                    ? "2nd Half"
                                    : "N/A"}
                              </h3>
                            </div>

                            <div className="">
                              <div className="border-holiday position-relative mb-3">
                                <span className="check-no badge-dang">
                                  Reason of Leave
                                </span>
                                <h3 className="wuar-head text-black">
                                  {selectedEvent.extendedProps.rejectedLeave
                                    .reason ||
                                    selectedEvent.extendedProps.rejectedLeave
                                      .remarks ||
                                    "Not Provided"}
                                </h3>
                              </div>
                            </div>

                            <div className="">
                              <div className="border-holiday position-relative mb-3">
                                <span className="check-no badge-dang">
                                  Rejected By
                                </span>
                                <h3 className="wuar-head text-black">
                                  {selectedEvent.extendedProps.rejectedLeave
                                    .rejecter_name ||
                                    selectedEvent.extendedProps.rejectedLeave
                                      .rejected_by ||
                                    "Admin"}
                                </h3>
                              </div>
                            </div>

                            {selectedEvent.extendedProps.rejectedLeave
                              .remarks && (
                                <div className="">
                                  <div className="border-holiday position-relative mb-3">
                                    <span className="check-no badge-dang">
                                      Rejected Reason
                                    </span>
                                    <h3 className="wuar-head text-black">
                                      {selectedEvent.extendedProps.rejectedLeave
                                        .remarks || "Not Provided"}
                                    </h3>
                                  </div>
                                </div>
                              )}
                          </>
                        )}

                      {/* ✅ Rejected Leave Modal - With Check In/Out (Present) */}
                      {selectedEvent?.extendedProps.status ===
                        "rejected-leave-present" &&
                        selectedEvent?.extendedProps.rejectedLeave &&
                        !(selectedEvent?.extendedProps.rejectedLeave.type === "Half Day" ||
                          selectedEvent?.extendedProps.rejectedLeave.type === "Half_Day") && (
                          <>
                            {selectedEvent?.extendedProps.check_in_time && (
                              <div className="border-qot mb-3 position-relative">
                                <span className="check-no badge-right">
                                  Check In
                                </span>
                                <h3 className="wuar-head">
                                  {selectedEvent?.extendedProps.check_in_time}
                                </h3>
                              </div>
                            )}

                            {selectedEvent?.extendedProps.check_out_time && (
                              <div className="border-qot mb-3 position-relative">
                                <span className="check-no badge-right">
                                  Check Out
                                </span>
                                <h3 className="wuar-head">
                                  {selectedEvent?.extendedProps.check_out_time}
                                </h3>
                              </div>
                            )}

                            {(selectedEvent?.extendedProps.latitude || selectedEvent?.extendedProps.longitude) && (
                              <div className="border-qot mb-3 position-relative">
                                <span className="check-no badge-right">Location</span>
                                <h3 className="wuar-head">
                                  {selectedEvent?.extendedProps.latitude || "-"}, {selectedEvent?.extendedProps.longitude || "-"}
                                </h3>
                              </div>
                            )}

                            {selectedEvent?.extendedProps.battery_percentage && (
                              <div className="border-qot mb-3 position-relative">
                                <span className="check-no badge-right">Battery</span>
                                <h3 className="wuar-head">
                                  {selectedEvent?.extendedProps.battery_percentage}%
                                </h3>
                              </div>
                            )}

                            {selectedEvent?.extendedProps.selfi_pic && (
                              <div className="border-qot mb-3 position-relative" style={{ textAlign: "center" }}>
                                <span className="check-no badge-right">Selfie</span>
                                <div className="mt-3">
                                  <img
                                    src={`/uploads/attendance_selfi/${selectedEvent.extendedProps.selfi_pic}`}
                                    alt="Attendance Selfie"
                                    style={{ maxWidth: "100%", maxHeight: "200px", borderRadius: "8px" }}
                                  />
                                </div>
                              </div>
                            )}

                            <div className="">
                              <div className="border-holiday position-relative mb-3">
                                <span className="check-no badge-dang">
                                  Reason of Leave
                                </span>
                                <h3 className="wuar-head text-black">
                                  {selectedEvent.extendedProps.rejectedLeave
                                    .reason ||
                                    selectedEvent.extendedProps.rejectedLeave
                                      .remarks ||
                                    "Not Provided"}
                                </h3>
                              </div>
                            </div>

                            <div className="">
                              <div className="border-holiday position-relative mb-3">
                                <span className="check-no badge-dang">
                                  Rejected By
                                </span>
                                <h3 className="wuar-head text-black">
                                  {selectedEvent.extendedProps.rejectedLeave
                                    .rejecter_name ||
                                    selectedEvent.extendedProps.rejectedLeave
                                      .rejected_by ||
                                    "Admin"}
                                </h3>
                              </div>
                            </div>

                            {selectedEvent.extendedProps.rejectedLeave
                              .remarks && (
                                <div className="">
                                  <div className="border-holiday position-relative mb-3">
                                    <span className="check-no badge-dang">
                                      Rejected Reason
                                    </span>
                                    <h3 className="wuar-head text-black">
                                      {selectedEvent.extendedProps.rejectedLeave
                                        .remarks || "Not Provided"}
                                    </h3>
                                  </div>
                                </div>
                              )}
                          </>
                        )}

                      {/* ✅ Rejected Leave Modal - Without Check In/Out (Absent) */}
                      {selectedEvent?.extendedProps.status ===
                        "rejected-leave-absent" &&
                        selectedEvent?.extendedProps.rejectedLeave &&
                        !(selectedEvent?.extendedProps.rejectedLeave.type === "Half Day" ||
                          selectedEvent?.extendedProps.rejectedLeave.type === "Half_Day") && (
                          <>
                            <div className="">
                              <div className="border-holiday position-relative mb-3">
                                <span className="check-no badge-dang">
                                  Reason of Leave
                                </span>
                                <h3 className="wuar-head text-black">
                                  {selectedEvent.extendedProps.rejectedLeave
                                    .reason ||
                                    selectedEvent.extendedProps.rejectedLeave
                                      .remarks ||
                                    "Not Provided"}
                                </h3>
                              </div>
                            </div>

                            <div className="">
                              <div className="border-holiday position-relative mb-3">
                                <span className="check-no badge-dang">
                                  Rejected By
                                </span>
                                <h3 className="wuar-head text-black">
                                  {selectedEvent.extendedProps.rejectedLeave
                                    .rejecter_name ||
                                    selectedEvent.extendedProps.rejectedLeave
                                      .rejected_by ||
                                    "Admin"}
                                </h3>
                              </div>
                            </div>

                            {selectedEvent.extendedProps.rejectedLeave
                              .remarks && (
                                <div className="">
                                  <div className="border-holiday position-relative mb-3">
                                    <span className="check-no badge-dang">
                                      Rejected Reason
                                    </span>
                                    <h3 className="wuar-head text-black">
                                      {selectedEvent.extendedProps.rejectedLeave
                                        .remarks || "Not Provided"}
                                    </h3>
                                  </div>
                                </div>
                              )}
                          </>
                        )}

                      {selectedEvent?.extendedProps.status === "leave" &&
                        (leaveDetails || selectedEvent?.extendedProps.approvedLeave) && (
                          <>
                            <div className="">
                              <div className="border-leave mb-3 position-relative">
                                <span className="check-no badge-warning">
                                  Reason
                                </span>
                                <h3 className="wuar-head text-black">
                                  {selectedEvent?.extendedProps.approvedLeave?.reason ||
                                    leaveDetails?.reason ||
                                    "Not Provided"}
                                </h3>
                              </div>
                            </div>

                            <div className="">
                              <div className="border-leave position-relative">
                                <span className="check-no badge-warning">
                                  {leaveDetails?.status === "Approved" || selectedEvent?.extendedProps.approvedLeave
                                    ? "Approved By"
                                    : "Rejected By"}
                                </span>
                                <h3 className="wuar-head text-black">
                                  {selectedEvent?.extendedProps.approvedLeave?.approver_name ||
                                    selectedEvent?.extendedProps.approvedLeave?.approved_by ||
                                    leaveDetails?.by ||
                                    "Admin"}
                                </h3>
                              </div>
                            </div>
                          </>
                        )}
                    </div>
                  </div>
                  <div className="modal-footer">
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      onClick={() => setSelectedEvent(null)}
                    >
                      Close
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {selectedEvent && <div className="modal-backdrop fade show"></div>}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ViewAttendance;
