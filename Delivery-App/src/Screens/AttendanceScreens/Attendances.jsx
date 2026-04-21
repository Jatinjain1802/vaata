import React, { useState, useMemo } from 'react';
import {
  ScrollView,
  View,
  TouchableOpacity,
  Text,
  StyleSheet,
  Dimensions,
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { PieChart } from 'react-native-chart-kit';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTranslation } from 'react-i18next';
import { useQuery, useIsFetching, useQueryClient } from '@tanstack/react-query';
import { API } from '../../Config/api';

import ToggleTabs from '../../Components/Attendance/ToggleTabs';
import ToggleRecords from '../../Components/Attendance/ToggleRecords';
import LeaveHistory from '../../Components/Attendance/LeaveHistory';
import SummaryDetails from '../../Components/Attendance/SummaryDetails';
import StatusFilters from '../../Components/Attendance/StatusFilters';
import RecordCard from '../../Components/Attendance/RecordCard';
import LeaveForm from '../../Components/Attendance/LeaveForm';
import ManageHolidaysCalendar from '../../Components/Attendance/ManageHolidaysCalendar';


// ADD PENDING
const statuses = ['All', 'Present', 'Absent', 'Leave', 'Half_Day', 'Pending'];

const fetchAttendance = async () => {
  const userId = await AsyncStorage.getItem('userId');
  if (!userId) throw new Error('User ID not found');

  const response = await fetch(API.ATTENDANCE_BY_EMPLOYEE(userId));
  const data = await response.json();
  console.log('--- FETCH ATTENDANCE API RESPONSE ---');
  console.log(JSON.stringify(data, null, 2));

  if (!Array.isArray(data)) throw new Error('Invalid API response');

  // Normalize data to ensure consistency
  return data.map(item => {
    let normalizedStatus = item.status;
    if (['Half Day', 'half day', 'Half-Day', 'half-day'].includes(item.status)) {
      normalizedStatus = 'Half_Day';
    }
    return { ...item, status: normalizedStatus };
  });
};

const fetchSummary = async (month) => {
  const userId = await AsyncStorage.getItem('userId');
  const response = await fetch(API.ATTENDANCE_SUMMARY(userId, month));
  if (!response.ok) throw new Error('Failed to fetch summary');
  const data = await response.json();
  console.log('--- FETCH SUMMARY API RESPONSE ---');
  console.log(JSON.stringify(data, null, 2));
  console.log(JSON.stringify(data, null, 2));
  return data;
};

const fetchHolidays = async () => {
  try {
    const response = await fetch(API.HOLIDAYS_GET_ALL);
    const data = await response.json();
    console.log('--- FETCH HOLIDAYS API RESPONSE ---', data);
    return Array.isArray(data) ? data : (data.holidays || []);
  } catch (error) {
    console.error('Error fetching holidays:', error);
    return [];
  }
};

export default function Attendances() {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();
  const [toggleTab, setToggleTab] = useState('Summary');
  const [toggleRecord, setToggleRecord] = useState('Calender_View');
  const [activeStatus, setActiveStatus] = useState('All');
  const [expandedIndex, setExpandedIndex] = useState(null);
  const [updateModalVisible, setUpdateModalVisible] = useState(false);
  const [showTooltip, setShowTooltip] = useState(false); // NEW STATE

  const [refreshKey, setRefreshKey] = useState(0);

  // Month Selector State - Initialize with current month dynamically
  const getCurrentMonthString = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    return `${year}-${month}`;
  };

  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthString()); // YYYY-MM format
  const [isMonthPickerVisible, setMonthPickerVisible] = useState(false);
  const [pickerYear, setPickerYear] = useState(new Date().getFullYear());

  // Helper functions for month picker
  const getMonthLabel = (monthKey) => {
    const [year, monthIndex] = monthKey.split('-');
    const date = new Date(year, monthIndex - 1);
    return date.toLocaleString(i18n.language, {
      month: 'long',
      year: 'numeric',
    });
  };

  const handleMonthSelect = (month) => {
    setSelectedMonth(month);
    setMonthPickerVisible(false);
  };

  const { data: apiData, isLoading } = useQuery({
    queryKey: ['attendanceSummary'],
    queryFn: fetchAttendance,
    staleTime: 1000 * 60 * 2,
  });

  const fetchLeaves = async () => {
    const userId = await AsyncStorage.getItem('userId');
    if (!userId) return [];
    const response = await fetch(API.LEAVE_BY_EMPLOYEE(userId));
    const data = await response.json();
    console.log('--- FETCH LEAVES API RESPONSE ---');
    console.log(JSON.stringify(data, null, 2));
    return Array.isArray(data) ? data : (data.leaves || []);
  };



  const {
    data: leaveData,
    isLoading: loadingLeave,
  } = useQuery({
    queryKey: ['leaveDataList'],
    queryFn: fetchLeaves,
    staleTime: 1000 * 60 * 5,
  });

  const {
    data: summaryData,
    isLoading: loadingSummary,
  } = useQuery({
    queryKey: ['attendanceSummaryData', selectedMonth],
    queryFn: () => fetchSummary(selectedMonth),
    staleTime: 1000 * 60 * 2,
  });

  const { data: holidays } = useQuery({
    queryKey: ['holidaysList'],
    queryFn: fetchHolidays,
    staleTime: 1000 * 60 * 60 * 24, // 24 hours
  });

  const isFetching = useIsFetching(); // Get total active queries

  const getStatusColor = status => {
    switch (status) {
      case 'Present':
        return '#10B981';
      case 'Absent':
        return '#af1a1aff'; // Dark Red
      case 'Late':
        return '#F59E0B';
      case 'Leave':
        return '#8B5CF6';
      case 'Half_Day':
        return '#3B82F6';
      case 'Pending':
        return '#F59E0B';
      case 'Rejected':
        return '#EA580C';
      default:
        return '#6B7280';
    }
  };

  const getStatusBgColor = status => {
    switch (status) {
      case 'Present':
        return '#D1FAE5';
      case 'Absent':
        return '#FEE2E2';
      case 'Late':
        return '#FEF3C7';
      case 'Leave':
        return '#EDE9FE';
      case 'Half_Day':
        return '#DBEAFE';
      case 'Pending': // NEW
        return '#FEF3C7';
      default:
        return '#F3F4F6';
    }
  };

  // ============================================================
  // CORE DATA PROCESSING (Memoized)
  // ============================================================

  // 1. Merge API Attendance + Leaves (Full History)
  const processedHistory = useMemo(() => {
    const attendanceMap = new Map();
    // 1. Base Attendance
    if (apiData) {
      apiData.forEach(item => attendanceMap.set(item.date, item));
    }

    // Prepare Holiday Set
    const holidaySet = new Set();
    if (holidays) {
      holidays.forEach(h => {
        // Ensure consistent YYYY-MM-DD
        const d = typeof h.date === 'string' ? h.date.split('T')[0] : new Date(h.date).toISOString().split('T')[0];
        holidaySet.add(d);
      });
    }

    // 2. Overlay Leaves
    if (leaveData) {
      leaveData.forEach(leave => {
        if (leave.status !== 'Approved' && leave.status !== 'Pending') return;

        const start = new Date(leave.start_date);
        const end = new Date(leave.end_date);

        // ROBUST HALF DAY CHECK
        const isHalfDay = leave.half_day &&
          leave.half_day !== 'None' &&
          leave.half_day !== '';

        let leaveStatus = 'Leave';
        if (leave.status === 'Pending') leaveStatus = 'Pending';
        else if (isHalfDay) leaveStatus = 'Half_Day';

        for (let dt = new Date(start); dt <= end; dt.setDate(dt.getDate() + 1)) {
          // 2.1 SKIP SUNDAYS
          if (dt.getDay() === 0) continue;

          const dateStr = dt.toISOString().split('T')[0];

          // 2.2 SKIP HOLIDAYS
          if (holidaySet.has(dateStr)) continue;

          if (attendanceMap.has(dateStr)) {
            const existing = attendanceMap.get(dateStr);
            // MERGE LOGIC: Present + Half Day Leave = Half_Day status
            if (existing.status === 'Present' && leaveStatus === 'Half_Day') {
              attendanceMap.set(dateStr, {
                ...existing,
                status: 'Half_Day',
                leaveDetails: leave
              });
              continue;
            }
            // Don't overwrite existing Present/Half_Day with full Leave
            if (existing.status === 'Present' || existing.status === 'Half_Day') continue;
          }

          // Virtual Record
          const virtualRecord = {
            id: `virtual-leave-${leave.id}-${dateStr}`,
            date: dateStr,
            status: leaveStatus,
            check_in_time: 'N/A',
            check_out_time: 'N/A',
            isVirtual: true,
            halfDayType: isHalfDay ? leave.half_day : null
          };

          if (!attendanceMap.has(dateStr)) {
            attendanceMap.set(dateStr, virtualRecord);
          } else {
            const existing = attendanceMap.get(dateStr);
            if (existing.status !== 'Present' && existing.status !== 'Half_Day') {
              attendanceMap.set(dateStr, virtualRecord);
            }
          }
        }
      });
    }

    // Sort descending
    return Array.from(attendanceMap.values()).sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [apiData, leaveData, holidays]);

  // 2. Calculate Statistics for Selected Month
  const monthlyStats = useMemo(() => {
    const stats = {
      presentCount: 0,
      absentCount: 0,
      leaveCount: 0,
      halfDayCount: 0,
      pendingCount: 0,
      rejectedCount: 0,
    };

    if (!selectedMonth) return stats;

    const rangeItems = processedHistory.filter(item => {
      return item.date.startsWith(selectedMonth);
    });

    rangeItems.forEach(item => {
      if (item.status === 'Present') stats.presentCount++;
      else if (item.status === 'Absent') stats.absentCount++;
      else if (item.status === 'Leave') stats.leaveCount++;
      else if (item.status === 'Half_Day') stats.halfDayCount++;
      else if (item.status === 'Pending') stats.pendingCount++;
    });

    // Calculate Rejected safely (not merged in history usually)
    const [yearStr, monthStr] = selectedMonth.split('-');
    const targetMonth = parseInt(monthStr, 10) - 1;
    const targetYear = parseInt(yearStr, 10);

    if (leaveData) {
      stats.rejectedCount = leaveData.filter(i => {
        if (i.status !== 'Rejected') return false;
        const start = new Date(i.start_date);
        const end = new Date(i.end_date);
        return (start.getMonth() === targetMonth && start.getFullYear() === targetYear) ||
          (end.getMonth() === targetMonth && end.getFullYear() === targetYear);
      }).length;
    }

    return stats;
  }, [processedHistory, selectedMonth, leaveData]);

  // 3. Prepare Chart Data
  // 3. Prepare Chart Data
  const chartData = useMemo(() => {
    const { presentCount, absentCount, leaveCount, halfDayCount, pendingCount, rejectedCount } = monthlyStats;

    if (presentCount === 0 && absentCount === 0 && leaveCount === 0 && halfDayCount === 0 && rejectedCount === 0 && pendingCount === 0) {
      return [{
        name: 'No Data',
        population: 1,
        color: '#E5E7EB',
        legendFontColor: '#333',
        legendFontSize: 13,
      }];
    }

    // Return ALL categories regardless of count, as requested
    return [
      { name: t('attendance.status.present'), population: presentCount, color: getStatusColor('Present'), legendFontColor: '#333', legendFontSize: 13 },
      { name: t('attendance.status.absent'), population: absentCount, color: getStatusColor('Absent'), legendFontColor: '#333', legendFontSize: 13 },
      { name: t('attendance.status.leave'), population: leaveCount, color: getStatusColor('Leave'), legendFontColor: '#333', legendFontSize: 13 },
      { name: t('attendance.status.halfDay'), population: halfDayCount, color: getStatusColor('Half_Day'), legendFontColor: '#333', legendFontSize: 13 },
      { name: t('attendance.status.rejected'), population: rejectedCount, color: getStatusColor('Rejected'), legendFontColor: '#333', legendFontSize: 13 },
      { name: t('attendance.status.pending'), population: pendingCount, color: getStatusColor('Pending'), legendFontColor: '#333', legendFontSize: 13 },
    ];
  }, [monthlyStats, t]);


  // 4. Augmented Summary Data
  const augmentedSummaryData = useMemo(() => ({
    ...summaryData,
    presentCount: monthlyStats.presentCount + monthlyStats.halfDayCount, // Include Half Days in Present Count
    absentCount: monthlyStats.absentCount,
    leaveCount: monthlyStats.leaveCount + monthlyStats.halfDayCount, // Include Half Days in Total Leave Count
    halfDayCount: monthlyStats.halfDayCount,
    pendingLeaveCount: monthlyStats.pendingCount,
  }), [summaryData, monthlyStats]);

  // --- Helpers for Data Transformation ---
  const formatTime12Hour = time24 => {
    if (!time24 || time24 === 'N/A') return 'N/A';
    const [hours, minutes] = time24.split(':').map(Number);
    const period = hours >= 12 ? 'PM' : 'AM';
    const hours12 = hours % 12 || 12;
    return `${hours12}:${String(minutes).padStart(2, '0')} ${period}`;
  };

  const formatDateForDisplay = dateStr => {
    const date = new Date(dateStr);
    return date.toLocaleDateString(i18n.language, { month: 'short', day: '2-digit', year: 'numeric' });
  };

  const getDayName = dateStr => {
    return new Date(dateStr).toLocaleDateString(i18n.language, { weekday: 'long' });
  };

  const calculateHours = (checkIn, checkOut) => {
    if (!checkIn || !checkOut) return 'N/A';
    try {
      const [inH, inM] = checkIn.split(':').map(Number);
      const [outH, outM] = checkOut.split(':').map(Number);

      const now = new Date(); // Use today as base
      const inDate = new Date(now);
      inDate.setHours(inH, inM, 0, 0);

      const outDate = new Date(now);
      outDate.setHours(outH, outM, 0, 0);

      // If check-out is before check-in, assume next day
      if (outDate <= inDate) {
        outDate.setDate(outDate.getDate() + 1);
      }

      const diffMs = outDate - inDate;
      const diffMins = Math.floor(diffMs / 60000);
      const hours = Math.floor(diffMins / 60);
      const mins = diffMins % 60;
      return `${hours}h ${mins}m`;
    } catch (err) {
      return 'N/A';
    }
  };

  const getFilteredListData = () => {
    // 1. Convert apiData (Availability) to a Map for easy lookup by date
    const attendanceMap = new Map();
    if (apiData) {
      apiData.forEach(item => {
        attendanceMap.set(item.date, item);
      });
    }

    // 2. Process Leave Data into "virtual" attendance records
    const virtualAttendanceFromLeaves = [];
    if (leaveData) {
      leaveData.forEach(leave => {
        // Only process Approved or Pending leaves
        if (leave.status !== 'Approved' && leave.status !== 'Pending') return;

        const start = new Date(leave.start_date);
        const end = new Date(leave.end_date);

        // Determine status based on leave
        let leaveStatus = 'Leave';

        // ROBUST HALF DAY CHECK:
        // We ignore the 'type' field (even if it says 'Other') and check 'half_day'.
        // If 'half_day' is present and not 'None', we treat it as a Half Day.
        const isHalfDay = leave.half_day &&
          leave.half_day !== 'None' &&
          leave.half_day !== '';
        console.log('isHalfDay', isHalfDay);
        if (leave.status === 'Pending') {
          leaveStatus = 'Pending';
        } else if (isHalfDay) {
          leaveStatus = 'Half_Day';
        }

        for (let dt = new Date(start); dt <= end; dt.setDate(dt.getDate() + 1)) {
          const dateStr = dt.toISOString().split('T')[0];

          if (attendanceMap.has(dateStr)) {
            const existing = attendanceMap.get(dateStr);

            // LOGIC: Handle Merge of Real Attendance + Leave

            // 1. If currently 'Present' but we have a 'Half_Day' leave, update status to 'Half_Day'
            //    This allows showing punch times while acknowledging the half day.
            if (existing.status === 'Present' && leaveStatus === 'Half_Day') {
              attendanceMap.set(dateStr, {
                ...existing,
                status: 'Half_Day',
                leaveDetails: leave // Attach leave info here or let the finalized mapper do it
              });
              continue;
            }

            // 2. If already properly marked as Present or Half_Day (from backend), don't overwrite with a full 'Leave'
            if (existing.status === 'Present' || existing.status === 'Half_Day') continue;
          }

          // Create virtual record for days with no punch data (pure leave)
          const virtualRecord = {
            id: `virtual-leave-${leave.id}-${dateStr}`,
            date: dateStr,
            status: leaveStatus,
            check_in_time: 'N/A',
            check_out_time: 'N/A',
            isVirtual: true,
          };

          // Store if not present, or overwrite 'Absent'
          if (!attendanceMap.has(dateStr)) {
            attendanceMap.set(dateStr, virtualRecord);
          } else {
            const existing = attendanceMap.get(dateStr);
            if (existing.status !== 'Present' && existing.status !== 'Half_Day') {
              attendanceMap.set(dateStr, virtualRecord);
            }
          }
        }
      });
    }

    // 3. Convert Map back to Array
    const combinedData = Array.from(attendanceMap.values());

    // 4. Sort by date descending
    const sortedData = combinedData.sort((a, b) => new Date(b.date) - new Date(a.date));

    // 5. Filter based on activeStatus tab
    const filtered = activeStatus === 'All'
      ? sortedData
      : sortedData.filter(item => {
        if (activeStatus === 'Present') return item.status === 'Present';
        if (activeStatus === 'Absent') return item.status === 'Absent';
        if (activeStatus === 'Leave') return item.status === 'Leave' || item.status === 'Pending'; // Group Pending with Leave tab or separate? 
        // User asked for 'Pending' in list? statuses array has 'Pending'.
        if (activeStatus === 'Pending') return item.status === 'Pending';
        if (activeStatus === 'Half_Day') return item.status === 'Half_Day';
        return item.status === activeStatus; // Fallback
      });

    // 6. Transform for UI (RecordCard)
    return filtered.map(item => {
      // Find matching leave details for context (reason, etc)
      let leaveDetails = null;
      if (leaveData) {
        leaveDetails = leaveData.find(l => item.date >= l.start_date && item.date <= l.end_date);
      }

      return {
        ...item,
        date: formatDateForDisplay(item.date),
        day: getDayName(item.date),
        checkIn: formatTime12Hour(item.check_in_time),
        checkOut: formatTime12Hour(item.check_out_time),
        hours: calculateHours(item.check_in_time, item.check_out_time),
        leaveDetails: leaveDetails // Attach leave info
      };
    });
  };

  // 4. Prepare List Data for UI (Filtering & Formatting)
  const listData = useMemo(() => {
    const filtered = activeStatus === 'All'
      ? processedHistory
      : processedHistory.filter(item => {
        if (activeStatus === 'Present') return item.status === 'Present';
        if (activeStatus === 'Absent') return item.status === 'Absent';
        if (activeStatus === 'Leave') return item.status === 'Leave' || item.status === 'Pending';
        if (activeStatus === 'Pending') return item.status === 'Pending';
        if (activeStatus === 'Half_Day') return item.status === 'Half_Day';
        return item.status === activeStatus;
      });

    return filtered.map(item => {
      let leaveDetails = null;
      if (leaveData) {
        leaveDetails = leaveData.find(l => item.date >= l.start_date && item.date <= l.end_date);
      }
      return {
        ...item,
        date: formatDateForDisplay(item.date),
        day: getDayName(item.date),
        checkIn: formatTime12Hour(item.check_in_time),
        checkOut: formatTime12Hour(item.check_out_time),
        hours: calculateHours(item.check_in_time, item.check_out_time),
        leaveDetails: leaveDetails
      };
    });
  }, [processedHistory, activeStatus, leaveData]);

  // ==============================
  // UI RENDER
  // ==============================
  if (isLoading || loadingLeave || loadingSummary) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#E06C0E" />
        <Text style={{ marginTop: 10, color: '#666', fontWeight: '500' }}>
          {t('attendance.loading')}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.mainContainer}>
      {/* ... existing render code up to LeaveForm ... */}
      <View style={{ paddingHorizontal: 16, paddingTop: 16 }}>
        <ToggleTabs toggleTab={toggleTab} setToggleTab={setToggleTab} />
      </View>

      {/* Summary Tab */}
      {toggleTab === 'Summary' && (
        <ScrollView
          style={styles.scrollContainer}
          contentContainerStyle={{ paddingBottom: 100 }}
          refreshControl={
            <RefreshControl
              refreshing={isLoading || loadingLeave || loadingSummary}
              onRefresh={() => {
                queryClient.invalidateQueries({ queryKey: ['attendanceSummary'] });
                queryClient.invalidateQueries({ queryKey: ['leaveDataList'] });
                queryClient.invalidateQueries({ queryKey: ['attendanceSummaryData'] });
                queryClient.invalidateQueries({ queryKey: ['holidaysList'] });
              }}
              colors={['#E06C0E']}
              tintColor="#E06C0E"
            />
          }
        >
          {/* ... existing summary content ... */}
          <View style={styles.monthSelectorContainer}>
            <Text style={styles.monthSelectorLabel}>{t('attendance.selectMonth')}</Text>
            <TouchableOpacity
              style={styles.monthSelectorInput}
              onPress={() => {
                const currentYear = parseInt(selectedMonth.split('-')[0], 10);
                setPickerYear(currentYear);
                setMonthPickerVisible(true);
              }}>
              <View>
                <Text style={styles.monthSelectorValue}>
                  {getMonthLabel(selectedMonth)}
                </Text>
                <Text style={styles.monthSelectorHint}>{t('attendance.tapToChange')}</Text>
              </View>
              <Ionicons name="chevron-down" size={20} color="#111827" />
            </TouchableOpacity>
          </View>

          {/* Chart Section with Tooltip */}
          <View style={styles.chartContainer}>
            <View style={styles.chartHeaderRow}>
              <Text style={styles.chartTitle}>{t('attendance.breakdown')}</Text>
              <TouchableOpacity
                style={styles.tooltipTrigger}
                onPress={() => setShowTooltip(prev => !prev)}>
                <Ionicons
                  name={showTooltip ? "close-circle" : "information-circle-outline"}
                  size={20}
                  color="#6B7280"
                />
              </TouchableOpacity>
            </View>

            {/* Tooltip Overlay and Bubble */}
            {showTooltip && (
              <>
                {/* Transparent Overlay for "Click Outside" */}
                {/* We use specific dimensions to attempt to cover the screen relative to this container */}
                <Pressable
                  style={{
                    position: 'absolute',
                    top: -1500,
                    bottom: -1500,
                    left: -1000,
                    right: -1000,
                    zIndex: 90,
                    backgroundColor: 'transparent'
                  }}
                  onPress={() => setShowTooltip(false)}
                />

                <View style={styles.tooltipContainer}>
                  <View style={styles.tooltipArrow} />
                  <Text style={styles.tooltipTitle}>{t('attendance.tooltip.title')}</Text>
                  {['present', 'absent', 'leave', 'halfDay', 'rejected', 'pending'].map(key => (
                    <Text key={key} style={styles.tooltipText}>
                      • <Text style={{ fontWeight: '700' }}>{t(`attendance.status.${key}`)}:</Text> {t(`attendance.tooltip.${key}`)}
                    </Text>
                  ))}
                </View>
              </>
            )}

            {loadingSummary ? (
              <ActivityIndicator size="large" color="#E06C0E" style={{ marginVertical: 80 }} />
            ) : chartData.length === 1 && chartData[0].name === "No Data" ? (
              <View
                style={{
                  height: 220,
                  justifyContent: 'center',
                  alignItems: 'center',
                }}>
                <Ionicons name="pie-chart-outline" size={48} color="#D1D5DB" />
                <Text
                  style={{
                    marginTop: 12,
                    fontSize: 16,
                    color: '#6B7280',
                    fontWeight: '500',
                  }}>
                  {t('attendance.noData')}
                </Text>
              </View>
            ) : (
              <PieChart
                data={chartData}
                width={Dimensions.get('window').width - 16}
                height={220}
                chartConfig={{
                  backgroundColor: '#ffffff',
                  backgroundGradientFrom: '#ffffff',
                  backgroundGradientTo: '#ffffff',
                  color: opacity => `rgba(0, 0, 0, ${opacity})`,
                  labelColor: opacity => `rgba(0, 0, 0, ${opacity})`,
                }}
                accessor={'population'}
                backgroundColor={'transparent'}
                paddingLeft={'15'}
                absolute // Shows absolute numbers
                hasLegend={true}
              />
            )}
          </View>
          <SummaryDetails
            summaryData={augmentedSummaryData}
            leaveData={leaveData}
            attendanceData={apiData}
            currentDate={new Date()}
            selectedMonth={selectedMonth}
          />
        </ScrollView>
      )}

      {/* Records Tab */}
      {toggleTab === 'Records' && (
        <View style={{ flex: 1, paddingHorizontal: 16 }}>
          <ToggleRecords
            toggleRecord={toggleRecord}
            setToggleRecord={setToggleRecord}
          />

          {/* Calendar View */}
          {toggleRecord === 'Calender_View' && (
            <ScrollView contentContainerStyle={{ paddingBottom: 100 }} showsHorizontalScrollIndicator={false}>
              <ManageHolidaysCalendar
                attendanceData={processedHistory}
                leaveData={leaveData}
              />
            </ScrollView>
          )}

          {/* List View */}
          {toggleRecord === 'List_View' && (
            <ScrollView contentContainerStyle={{ marginTop: 6, paddingBottom: 100 }}>
              <StatusFilters
                statuses={statuses}
                activeStatus={activeStatus}
                setActiveStatus={setActiveStatus}
                setExpandedIndex={setExpandedIndex}
              />
              {isLoading ? (
                <ActivityIndicator size="large" color="#E06C0E" style={{ marginTop: 20 }} />
              ) : listData.length === 0 ? (
                <View style={{ alignItems: 'center', marginTop: 40 }}>
                  <Ionicons name="documents-outline" size={48} color="#ccc" />
                  <Text style={{ marginTop: 10, color: '#888', fontSize: 16 }}>{t('attendance.noRecords')}</Text>
                </View>
              ) : (
                listData.map((record, index) => (
                  <RecordCard
                    key={index}
                    record={record}
                    index={index}
                    expandedIndex={expandedIndex}
                    setExpandedIndex={setExpandedIndex}
                    getStatusColor={getStatusColor}
                    getStatusBgColor={getStatusBgColor}
                  />
                ))
              )}
            </ScrollView>
          )}

          {/* Leave History View - No ScrollView wrapper because it has FlatList */}
          {toggleRecord === 'Leave_History' && (
            <View style={{ flex: 1 }}>
              <LeaveHistory refreshKey={refreshKey} />
            </View>
          )}
        </View>
      )}

      <View style={styles.fixedButtonContainer}>
        <TouchableOpacity
          style={styles.submitButton}
          onPress={() => setUpdateModalVisible(true)}>
          <Ionicons name="calendar-outline" size={28} color="#fff" />
          <Text style={styles.submitText}>{t('attendance.leaveApplication')}</Text>
        </TouchableOpacity>
      </View>

      <LeaveForm
        visible={updateModalVisible}
        onClose={() => setUpdateModalVisible(false)}
        existingLeaves={leaveData}
        holidays={holidays}
        onUpdateSuccess={() => {
          setUpdateModalVisible(false);
          // Invalidate queries to refresh Summary and Lists
          queryClient.invalidateQueries({ queryKey: ['attendanceSummary'] });
          queryClient.invalidateQueries({ queryKey: ['leaveDataList'] });
          queryClient.invalidateQueries({ queryKey: ['attendanceSummaryData'] });
          queryClient.invalidateQueries({ queryKey: ['holidaysList'] });
        }}
      />

      {/* Month Picker Modal */}
      <Modal
        visible={isMonthPickerVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setMonthPickerVisible(false)}>
        <Pressable
          style={styles.monthModalOverlay}
          onPress={() => setMonthPickerVisible(false)}>
          <View style={styles.monthModalCard}>
            <View style={styles.pickerHeader}>
              <Text style={styles.pickerTitle}>{t('attendance.selectMonth')}</Text>
              <View style={styles.yearSelector}>
                <TouchableOpacity
                  onPress={() => setPickerYear(prev => prev - 1)}
                  style={styles.yearArrow}>
                  <Ionicons name="chevron-back" size={20} color="#E06C0E" />
                </TouchableOpacity>
                <Text style={styles.yearText}>{pickerYear}</Text>
                <TouchableOpacity
                  onPress={() => setPickerYear(prev => prev + 1)}
                  style={styles.yearArrow}>
                  <Ionicons name="chevron-forward" size={20} color="#E06C0E" />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.monthsGrid}>
              {Array.from({ length: 12 }).map((_, index) => {
                const monthNum = String(index + 1).padStart(2, '0');
                const monthValue = `${pickerYear}-${monthNum}`;
                const isSelected = selectedMonth === monthValue;
                const date = new Date(pickerYear, index);
                const monthName = date.toLocaleString('default', {
                  month: 'short',
                });

                return (
                  <TouchableOpacity
                    key={index}
                    style={[
                      styles.monthGridItem,
                      isSelected && styles.monthGridItemActive,
                    ]}
                    onPress={() => handleMonthSelect(monthValue)}>
                    <Text
                      style={[
                        styles.monthGridText,
                        isSelected && styles.monthGridTextActive,
                      ]}>
                      {monthName}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity
              style={styles.closePickerButton}
              onPress={() => setMonthPickerVisible(false)}>
              <Text style={styles.closePickerButtonText}>{t('common.cancel')}</Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  mainContainer: { flex: 1, backgroundColor: '#fff' },
  scrollContainer: { paddingHorizontal: 16 },
  fixedButtonContainer: {
    backgroundColor: '#fff',
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
  },

  // Chart & Tooltip Styles
  chartContainer: {
    alignItems: 'center',
    marginTop: 10,
    position: 'relative',
    zIndex: 2000, // High zIndex for tooltip visibility
    elevation: 2000,
    overflow: 'visible', // Allow tooltip/overlay to extend outside
  },
  chartHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center', // Center the title
    width: '100%',
    marginBottom: 5,
    position: 'relative', // Context for absolute icon
  },
  tooltipTrigger: {
    padding: 4,
    position: 'absolute',
    right: 20, // Position at right corner
  },
  tooltipContainer: {
    position: 'absolute',
    top: 35,
    right: 10,
    width: 250,
    backgroundColor: '#374151',
    borderRadius: 8,
    padding: 12,
    zIndex: 100,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 8,
  },
  tooltipArrow: {
    position: 'absolute',
    top: -6,
    right: 18, // Point to the icon (approx center of trigger at right:20)
    width: 0,
    height: 0,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderBottomWidth: 6,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: '#374151',
  },
  tooltipTitle: {
    color: '#fff',
    fontWeight: '700',
    marginBottom: 6,
    fontSize: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#4B5563',
    paddingBottom: 4,
  },
  tooltipText: {
    color: '#D1D5DB',
    fontSize: 12,
    marginBottom: 4,
    lineHeight: 16,
  },

  submitButton: {
    backgroundColor: '#E06C0E',
    paddingVertical: 12,
    borderRadius: 30,
    alignItems: 'center',
    shadowColor: '#E06C0E',
    shadowOpacity: 0.4,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'center',
  },
  submitText: { color: '#fff', fontWeight: '700', fontSize: 18 },
  submitText: { color: '#fff', fontWeight: '700', fontSize: 18 },
  chartTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 0 },

  // Month Selector Styles
  monthSelectorContainer: {
    marginTop: 16,
    marginBottom: 8,
  },
  monthSelectorLabel: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 8,
    fontWeight: '500',
  },
  monthSelectorInput: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  monthSelectorValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  monthSelectorHint: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 2,
  },

  // Month Picker Modal Styles
  monthModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  monthModalCard: {
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 20,
    width: '100%',
    maxWidth: 340,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    // elevation: 10,
  },
  pickerHeader: {
    alignItems: 'center',
    marginBottom: 24,
  },
  pickerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 16,
  },
  yearSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFF7ED',
    borderRadius: 30,
    paddingHorizontal: 12,
    paddingVertical: 8,
    width: 180,
  },
  yearArrow: {
    padding: 4,
    backgroundColor: '#FFF',
    borderRadius: 15,
  },
  yearText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#E06C0E',
    textAlign: 'center',
  },
  monthsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignContent: 'center',
    rowGap: 12,
    marginBottom: 24,
  },
  monthGridItem: {
    width: '31%',
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#fff',
  },
  monthGridItemActive: {
    backgroundColor: '#E06C0E',
    borderColor: '#E06C0E',
    shadowColor: '#E06C0E',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 4,
  },
  monthGridText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#4B5563',
  },
  monthGridTextActive: {
    color: '#FFF',
    fontWeight: '700',
  },
  closePickerButton: {
    paddingVertical: 14,
    alignItems: 'center',
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
  },
  closePickerButtonText: {
    fontSize: 15,
    color: '#374151',
    fontWeight: '600',
  },
});
