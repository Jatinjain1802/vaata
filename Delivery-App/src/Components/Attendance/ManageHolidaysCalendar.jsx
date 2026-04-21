import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { Calendar } from 'react-native-calendars';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { API } from '../../Config/api';
import CustomAlert from '../Common/CustomAlert';

const ManageHolidaysCalendar = ({ attendanceData = [], leaveData = [] }) => {
  const { t, i18n } = useTranslation();
  const [selectedFilter, setSelectedFilter] = useState('All');
  const [selectedDate, setSelectedDate] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [employeeId, setEmployeeId] = useState(null);
  const [leaveModalOpen, setLeaveModalOpen] = useState(false);
  const [leaveMessage, setLeaveMessage] = useState('');
  const [absentModalOpen, setAbsentModalOpen] = useState(false);
  const [halfDayModalOpen, setHalfDayModalOpen] = useState(false);

  // State for holidays data
  const [holidaysData, setHolidaysData] = useState([]);
  const [holidaysLoading, setHolidaysLoading] = useState(false);
  const [selectedLeaveDetails, setSelectedLeaveDetails] = useState(null);

  // State for Holiday Modal
  const [holidayModalOpen, setHolidayModalOpen] = useState(false);
  const [selectedHolidayDetails, setSelectedHolidayDetails] = useState(null);

  // Custom Alert State
  const [alertConfig, setAlertConfig] = useState({
    visible: false,
    title: '',
    message: '',
    type: 'info',
    onConfirm: null,
  });

  const showAlert = (title, message, type = 'info', onConfirm = null) => {
    setAlertConfig({
      visible: true,
      title,
      message,
      type,
      onConfirm,
    });
  };

  const hideAlert = () => {
    setAlertConfig(prev => ({ ...prev, visible: false }));
  };

  // Fetch holidays data
  const fetchHolidaysData = async () => {
    setHolidaysLoading(true);
    try {
      const response = await fetch(API.HOLIDAYS_GET_ALL);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const json = await response.json();
      setHolidaysData(json);
      console
    } catch (err) {
      console.error('Holidays Fetch Error:', err);
    } finally {
      setHolidaysLoading(false);
    }
  };

  // Fetch employee ID from AsyncStorage
  useEffect(() => {
    const fetchEmployeeId = async () => {
      const userId = await AsyncStorage.getItem('userId');
      if (userId) {
        setEmployeeId(userId);
      } else {
        showAlert('Error', 'Employee ID not found. Please login again.', 'error');
      }
    };
    fetchEmployeeId();
    fetchHolidaysData();
  }, []);

  // 🧮 Utility Functions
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

  const mapStatusToUI = status => {
    const map = {
      present: 'Present',
      absent: 'Absent',
      leave: 'Leave',
      half_day: 'Half_Day',
      halfday: 'Half_Day',
      'half day': 'Half_Day', // Fix for space
      'half-day': 'Half_Day', // Fix for dash
      pending: 'Pending',
    };
    return map[status?.toLowerCase()] || 'Absent';
  };

  const calculateHours = (checkIn, checkOut) => {
    if (!checkIn || !checkOut) return 'N/A';
    try {
      const [inH, inM] = checkIn.split(':').map(Number);
      const [outH, outM] = checkOut.split(':').map(Number);

      const now = new Date();
      const inDate = new Date(now);
      const outDate = new Date(now);

      inDate.setHours(inH, inM, 0, 0);
      outDate.setHours(outH, outM, 0, 0);

      if (outDate <= inDate) {
        outDate.setDate(outDate.getDate() + 1);
      }

      const diffMs = outDate - inDate;
      const diffMins = Math.floor(diffMs / 60000);
      const hours = Math.floor(diffMins / 60);
      const mins = diffMins % 60;

      return `${hours}h ${mins}m`;
    } catch (err) {
      console.error('calculateHours Error:', err);
      return 'N/A';
    }
  };

  const parseDate = dateStr => {
    const months = {
      Jan: '01',
      Feb: '02',
      Mar: '03',
      Apr: '04',
      May: '05',
      Jun: '06',
      Jul: '07',
      Aug: '08',
      Sep: '09',
      Oct: '10',
      Nov: '11',
      Dec: '12',
    };
    const [month, day, year] = dateStr.replace(',', '').split(' ');
    // Handle edge case where dateStr might be invalid
    if (!month || !day || !year) return null;
    return `${year}-${months[month]}-${day.padStart(2, '0')}`;
  };

  // 🧠 Transform API Data
  // Now using passed props which are already robust
  const transformedData = Array.isArray(attendanceData)
    ? attendanceData.map(record => ({
      id: record.id, // ✅ Include this
      date: formatDateForDisplay(record.date),
      day: getDayName(record.date),
      status: mapStatusToUI(record.status),
      checkIn: formatTime12Hour(record.check_in_time) || 'N/A',
      checkOut: formatTime12Hour(record.check_out_time) || 'N/A',
      hours: calculateHours(record.check_in_time, record.check_out_time),
    }))
    : [];

  // 🧭 Filter Logic
  const getFilteredData = () => {
    if (selectedFilter === 'All') return transformedData;
    return transformedData.filter(i => i.status === selectedFilter);
  };

  // 🗓️ Marked Dates
  const statusColors = {
    Present: '#D1FAE5',
    Absent: '#ffd1d1ff',
    Leave: '#dfd8fdff',
    Half_Day: '#cce1fbff',
    Pending: '#FFE8A8',
  };

  const getMarkedDates = () => {
    const marked = {};
    const filtered = getFilteredData();

    filtered.forEach(item => {
      const dateKey = parseDate(item.date);
      if (!dateKey) return;

      const color = statusColors[item.status] || '#a6a6a685';
      const isSunday = new Date(dateKey).getDay() === 0;

      marked[dateKey] = {
        marked: true,
        customStyles: {
          container: {
            backgroundColor: color,
            borderRadius: 30,
            width: 30,
            height: 30,
            justifyContent: 'center',
            alignItems: 'center',
          },
          text: {
            color: isSunday ? 'red' : '#000',
            fontWeight: '500',
            fontSize: 15,
          },
        },
      };
    });

    if (Array.isArray(holidaysData)) {
      holidaysData.forEach(holiday => {
        const dateKey = holiday.date;
        if (!dateKey) return;

        if (marked[dateKey]) {
          marked[dateKey].customStyles.text.color = 'red';
        } else {
          marked[dateKey] = {
            marked: true,
            customStyles: {
              container: {
                backgroundColor: 'transparent',
                justifyContent: 'center',
                alignItems: 'center',
              },
              text: {
                color: 'red',
                fontWeight: '500',
                fontSize: 15,
              },
            },
          };
        }
      });
    }

    // NOTE: Removed previous leaveData overlay loop because 'attendanceData' 
    // now comes from the parent 'processedHistory' which already has merged leave data.

    return marked;
  };

  const markedDates = getMarkedDates();

  // 🟢 Handle Date Click
  const handleDayPress = day => {
    const dateStr = day.dateString;
    const rec = getFilteredData().find(r => parseDate(r.date) === dateStr);

    // Always set selectedDate if record exists, so Modals can use it (e.g. for Check Out)
    if (rec) {
      setSelectedDate(rec);
    } else {
      setSelectedDate(null);
    }

    // Check for Holiday FIRST (or after checking data existence, but user wants holiday details)
    const holiday = holidaysData?.find(h => h.date === dateStr);

    // Priority: If it's a holiday, show holiday modal (unless there's specific attendance action needed?)
    // Usually holidays take precedence visually.
    if (holiday) {
      console.log('Selected Holiday Details:', holiday);
      setSelectedHolidayDetails(holiday);
      setHolidayModalOpen(true);
      return;
    }

    // Check for Half Day Leave
    const halfDayLeave = leaveData?.find(
      ld =>
        ld.status === 'Approved' &&
        ld.half_day &&
        ld.half_day !== 'None' &&
        dateStr >= ld.start_date &&
        dateStr <= ld.end_date,
    );

    if (halfDayLeave) {
      setSelectedLeaveDetails(halfDayLeave);
      setHalfDayModalOpen(true);
      return;
    }

    if (!rec) return;

    // If record says Half_Day but no matching leave found (rare/manual)
    if (rec.status === 'Half_Day') {
      setSelectedLeaveDetails({ type: 'Half Day', half_day: 'N/A', reason: 'Marked as Half Day' });
      setHalfDayModalOpen(true);
      return;
    }

    if (rec.status === 'Absent') {
      setAbsentModalOpen(true);
      return;
    }

    if (rec.status === 'Leave' || rec.status === 'Pending') {
      const leaveDetails = leaveData?.find(
        ld => dateStr >= ld.start_date && dateStr <= ld.end_date,
      );

      if (leaveDetails) {
        setSelectedLeaveDetails(leaveDetails);
        setLeaveModalOpen(true);
        return;
      }
    }

    setModalOpen(true);
  };

  // 🔁 Loading & Error Handling
  if (holidaysLoading) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <ActivityIndicator size="large" color="#E06C0E" />
        <Text style={styles.loadingText}>{t('attendance.loading')}</Text>
      </View>
    );
  }

  const handleCheckOut = async () => {
    if (!selectedDate || !selectedDate.id) {
      showAlert('Error', 'Attendance record not found.', 'error');
      return;
    }

    try {
      const now = new Date();
      const hours = String(now.getHours()).padStart(2, '0');
      const minutes = String(now.getMinutes()).padStart(2, '0');
      const checkOutTime = `${hours}:${minutes}`;

      const response = await fetch(API.ATTENDANCE_UPDATE(selectedDate.id), {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          check_out_time: checkOutTime,
        }),
      });

      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      showAlert('Success', 'Checked out successfully! Please refresh the page to see changes.', 'success');
      setModalOpen(false);
      // NOTE: Parent component manages data now. 
      // Ideally we should have a callback prop like 'onRefresh' to trigger parent refetch.
      // For now, user has to pull-to-refresh on main screen.
    } catch (err) {
      console.error('Checkout Error:', err);
      showAlert('Error', err.message || 'Failed to check out.', 'error');
    }
  };

  // 🎨 UI Rendering
  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={true}>
        {/* Legend */}
        <View style={styles.legend}>
          <Text style={styles.legendTitle}>{t('attendance.calendar.legend')}</Text>
          <View style={styles.legendRow}>
            {Object.entries(statusColors).map(([k, c]) => (
              <View key={k} style={styles.legendItem}>
                <View style={[styles.dot, { backgroundColor: c }]} />
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  style={styles.legendText}>
                  {t(`attendance.status.${k === 'Half_Day' ? 'halfDay' : k.toLowerCase()}`)}
                </Text>
              </View>
            ))}
          </View>
        </View>
        {/* Calendar */}
        <View style={styles.calendarWrapper}>
          <Calendar
            onDayPress={handleDayPress}
            markedDates={markedDates}
            markingType="custom"
            theme={{
              todayTextColor: '#E06C0E',
              arrowColor: '#E06C0E',
              monthTextColor: '#333',
              textDayFontSize: 16,
              textMonthFontSize: 18,
              textDayHeaderFontSize: 14,
              textMonthFontWeight: '700',
            }}
            style={styles.calendar}
            dayComponent={({ date }) => {
              const isSunday = new Date(date.dateString).getDay() === 0;
              const marked = markedDates[date.dateString];
              const bg =
                marked?.customStyles?.container?.backgroundColor ||
                'transparent';
              const textColor = isSunday
                ? 'red'
                : marked?.customStyles?.text?.color || '#000';

              return (
                <TouchableOpacity
                  onPress={() => handleDayPress(date)}
                  style={{
                    justifyContent: 'center',
                    alignItems: 'center',
                    width: 36,
                    height: 36,
                    borderRadius: 18,
                    backgroundColor: bg,
                  }}>
                  <Text style={{ color: textColor, fontWeight: '500' }}>
                    {date.day}
                  </Text>
                </TouchableOpacity>
              );
            }}
          />
        </View>
      </ScrollView>

      {/* Leave Details Modal */}
      <Modal
        visible={leaveModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setLeaveModalOpen(false)}>
        <View style={styles.leaveModalOverlay}>
          <View style={styles.leaveModalBox}>
            {/* Header */}
            <View style={styles.leaveModalHeader}>
              <Text style={styles.leaveModalTitle}>{t('attendance.calendar.leavesDetails')}</Text>
              <TouchableOpacity
                onPress={() => setLeaveModalOpen(false)}
                style={styles.leaveCloseButton}>
                <Text style={styles.leaveCloseIcon}>✕</Text>
              </TouchableOpacity>
            </View>

            {selectedLeaveDetails && (
              <View style={styles.leaveContent}>
                {/* Status Badge at Top */}
                <View style={styles.leaveStatusContainer}>
                  <View style={[
                    styles.leaveStatusBadge,
                    {
                      backgroundColor:
                        selectedLeaveDetails.status === 'Approved' ? '#D1FAE5' :
                          selectedLeaveDetails.status === 'Rejected' ? '#FEE2E2' : '#FEF3C7'
                    }
                  ]}>
                    <Text style={[
                      styles.leaveStatusText,
                      {
                        color:
                          selectedLeaveDetails.status === 'Approved' ? '#10B981' :
                            selectedLeaveDetails.status === 'Rejected' ? '#EF4444' : '#F59E0B'
                      }
                    ]}>
                      {t('attendance.recordCard.statusLabel').replace(':', '')} {selectedLeaveDetails.status}
                    </Text>
                  </View>
                </View>

                {/* Details Section */}
                <View style={styles.leaveDetailsSection}>
                  <View style={styles.leaveDetailRow}>
                    <Text style={styles.leaveDetailLabel}>{t('attendance.recordCard.type').replace(':', '')}</Text>
                    <Text style={styles.leaveDetailValue}>{selectedLeaveDetails.type}</Text>
                  </View>

                  <View style={styles.leaveDetailRow}>
                    <Text style={styles.leaveDetailLabel}>{t('attendance.recordCard.duration').replace(':', '')}</Text>
                    <Text style={styles.leaveDetailValue}>
                      {selectedLeaveDetails.start_date} → {selectedLeaveDetails.end_date}
                    </Text>
                  </View>

                  {selectedLeaveDetails.type.toLowerCase().includes('half') && (
                    <View style={styles.leaveDetailRow}>
                      <Text style={styles.leaveDetailLabel}>{t('attendance.recordCard.session').replace(':', '')}</Text>
                      <Text style={styles.leaveDetailValue}>{selectedLeaveDetails.half_day}</Text>
                    </View>
                  )}

                  <View style={styles.leaveDivider} />

                  <View style={styles.leaveReasonSection}>
                    <Text style={styles.leaveDetailLabel}>{t('attendance.recordCard.reason').replace(':', '')}</Text>
                    <Text style={styles.leaveReasonText}>{selectedLeaveDetails.reason}</Text>
                  </View>

                  {selectedLeaveDetails.approver_name && (
                    <View style={styles.leaveDetailRow}>
                      <Text style={styles.leaveDetailLabel}>Approved By</Text>
                      <Text style={styles.leaveDetailValue}>{selectedLeaveDetails.approver_name}</Text>
                    </View>
                  )}

                  {selectedLeaveDetails.rejecter_name && (
                    <View style={styles.leaveDetailRow}>
                      <Text style={styles.leaveDetailLabel}>Rejected By</Text>
                      <Text style={styles.leaveDetailValue}>{selectedLeaveDetails.rejecter_name}</Text>
                    </View>
                  )}

                  {selectedLeaveDetails.remarks && (
                    <View style={styles.leaveRemarksSection}>
                      <Text style={styles.leaveDetailLabel}>{t('attendance.recordCard.adminRemarks').replace(':', '')}</Text>
                      <Text style={styles.leaveRemarksText}>{selectedLeaveDetails.remarks}</Text>
                    </View>
                  )}
                </View>

                {/* Button */}
                <TouchableOpacity
                  style={styles.leaveCloseButtonBottom}
                  onPress={() => setLeaveModalOpen(false)}>
                  <Text style={styles.leaveCloseButtonText}>{t('attendance.calendar.close')}</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* Absent Modal */}
      <Modal
        visible={absentModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setAbsentModalOpen(false)}>
        <View style={styles.absentModalOverlay}>
          <View style={styles.absentModalBox}>
            {/* Header */}
            <View style={styles.absentModalHeader}>
              <Text style={styles.absentModalTitle}>{t('attendance.status.absent')}</Text>
              <TouchableOpacity
                onPress={() => setAbsentModalOpen(false)}
                style={styles.absentCloseButton}>
                <Text style={styles.absentCloseIcon}>✕</Text>
              </TouchableOpacity>
            </View>

            {/* Icon & Message */}
            <View style={styles.absentContent}>
              <View style={styles.absentIconCircle}>
                <Text style={styles.absentIcon}>⚠️</Text>
              </View>
              <Text style={styles.absentMessage}>
                {t('attendance.calendar.absentMessage')}
              </Text>
            </View>

            <TouchableOpacity
              style={styles.absentButton}
              onPress={() => setAbsentModalOpen(false)}>
              <Text style={styles.absentButtonText}>{t('attendance.calendar.understood')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Half Day Modal */}
      <Modal
        visible={halfDayModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setHalfDayModalOpen(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            {/* Header */}
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t('attendance.calendar.halfDayDetails')}</Text>
              <TouchableOpacity
                onPress={() => setHalfDayModalOpen(false)}
                style={styles.closeIconButton}>
                <Text style={styles.modalClose}>✕</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.modalContent}>
              {/* Status Badge */}
              <View style={styles.statusContainer}>
                <View style={[styles.statusBadge, { backgroundColor: '#DBEAFE' }]}>
                  <Text style={[styles.statusText, { color: '#1E40AF' }]}>
                    {selectedLeaveDetails?.half_day && selectedLeaveDetails.half_day !== 'N/A' ? selectedLeaveDetails.half_day : t('attendance.status.halfDay')}
                  </Text>
                </View>
              </View>

              {/* Icon & Reason */}
              <View style={{ alignItems: 'center', marginBottom: 20 }}>
                <Text style={{ fontSize: 40, marginBottom: 12 }}>🌗</Text>
                {selectedLeaveDetails?.reason ? (
                  <Text style={{ fontSize: 15, color: '#333', textAlign: 'center', lineHeight: 22, fontWeight: '500' }}>
                    "{selectedLeaveDetails.reason}"
                  </Text>
                ) : (
                  <Text style={{ fontSize: 14, color: '#666', fontStyle: 'italic' }}>
                    Marked as Half Day
                  </Text>
                )}
              </View>

              {/* Attendance Details for Half Day */}
              {selectedDate && (
                <View style={{ width: '100%' }}>
                  <View style={styles.divider} />
                  <View style={styles.timeContainer}>
                    {/* Check In */}
                    <View style={styles.timeBox}>
                      <Text style={styles.timeLabel}>{t('attendance.checkIn')}</Text>
                      <Text style={styles.timeValue}>{selectedDate.checkIn}</Text>
                    </View>

                    {/* Hours (Center) */}
                    <View style={styles.hoursBox}>
                      <Text style={styles.hoursLabel}>{t('attendance.recordCard.duration').replace(':', '')}</Text>
                      <Text style={styles.hoursValue}>{selectedDate.hours}</Text>
                    </View>

                    {/* Check Out */}
                    <View style={styles.timeBox}>
                      <Text style={styles.timeLabel}>{t('attendance.checkOut')}</Text>
                      {selectedDate.checkOut === 'N/A' ? (
                        <TouchableOpacity
                          onPress={handleCheckOut}
                          disabled={parseDate(selectedDate.date) !== new Date().toISOString().split('T')[0]}
                          style={[
                            styles.checkoutButtonSmall,
                            parseDate(selectedDate.date) !== new Date().toISOString().split('T')[0] && { backgroundColor: '#9CA3AF' }
                          ]}>
                          <Text style={styles.checkoutButtonTextSmall}>{t('attendance.calendar.markOut')}</Text>
                        </TouchableOpacity>
                      ) : (
                        <Text style={styles.timeValue}>{selectedDate.checkOut}</Text>
                      )}
                    </View>
                  </View>
                </View>
              )}

              {/* Close Button */}
              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setHalfDayModalOpen(false)}>
                <Text style={styles.closeButtonText}>{t('attendance.calendar.close')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Attendance Details Modal */}
      <Modal
        visible={modalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setModalOpen(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            {/* Header */}
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t('attendance.calendar.attendanceDetails')}</Text>
              <TouchableOpacity
                onPress={() => setModalOpen(false)}
                style={styles.closeIconButton}>
                <Text style={styles.modalClose}>✕</Text>
              </TouchableOpacity>
            </View>

            {selectedDate && (
              <View style={styles.modalContent}>
                {/* Status Badge */}
                <View style={styles.statusContainer}>
                  <View
                    style={[
                      styles.statusBadge,
                      { backgroundColor: statusColors[selectedDate.status] },
                    ]}>
                    <Text style={[styles.statusText, { color: '#000' }]}>
                      {selectedDate.status.replace('_', ' ')}
                    </Text>
                  </View>
                </View>

                {/* Date & Day */}
                <View style={styles.dateRow}>
                  <View style={styles.dateItem}>
                    <Text style={styles.dateLabel}>Date</Text>
                    <Text style={styles.dateValue}>{selectedDate.date}</Text>
                  </View>
                  <View style={styles.dividerVertical} />
                  <View style={styles.dateItem}>
                    <Text style={styles.dateLabel}>Day</Text>
                    <Text style={styles.dateValue}>{selectedDate.day}</Text>
                  </View>
                </View>

                <View style={styles.divider} />

                {/* Time Details */}
                <View style={styles.timeContainer}>
                  {/* Check In */}
                  <View style={styles.timeBox}>
                    <Text style={styles.timeLabel}>Check In</Text>
                    <Text style={styles.timeValue}>{selectedDate.checkIn}</Text>
                  </View>

                  {/* Hours (Center) */}
                  <View style={styles.hoursBox}>
                    <Text style={styles.hoursLabel}>Duration</Text>
                    <Text style={styles.hoursValue}>{selectedDate.hours}</Text>
                  </View>

                  {/* Check Out */}
                  <View style={styles.timeBox}>
                    <Text style={styles.timeLabel}>Check Out</Text>
                    {selectedDate.checkOut === 'N/A' ? (
                      <TouchableOpacity
                        onPress={handleCheckOut}
                        disabled={parseDate(selectedDate.date) !== new Date().toISOString().split('T')[0]}
                        style={[
                          styles.checkoutButtonSmall,
                          parseDate(selectedDate.date) !== new Date().toISOString().split('T')[0] && { backgroundColor: '#9CA3AF' }
                        ]}>
                        <Text style={styles.checkoutButtonTextSmall}>{t('attendance.calendar.markOut')}</Text>
                      </TouchableOpacity>
                    ) : (
                      <Text style={styles.timeValue}>{selectedDate.checkOut}</Text>
                    )}
                  </View>
                </View>

                {/* Footer Action */}
                <TouchableOpacity
                  style={styles.closeButton}
                  onPress={() => setModalOpen(false)}>
                  <Text style={styles.closeButtonText}>{t('attendance.calendar.close')}</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* Holiday Details Modal */}
      <Modal
        visible={holidayModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setHolidayModalOpen(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            {/* Header */}
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t('attendance.calendar.holidayDetails')}</Text>
              <TouchableOpacity
                onPress={() => setHolidayModalOpen(false)}
                style={styles.closeIconButton}>
                <Text style={styles.modalClose}>✕</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.modalContent}>
              {/* Status Badge */}
              <View style={styles.statusContainer}>
                <View style={[styles.statusBadge, { backgroundColor: '#FEE2E2' }]}>
                  <Text style={[styles.statusText, { color: '#DC2626' }]}>
                    Company Holiday
                  </Text>
                </View>
              </View>

              {/* Icon & Name */}
              {/* <View style={{ alignItems: 'center', marginBottom: 20 }}>
                <Text style={{ fontSize: 40, marginBottom: 12 }}>🎉</Text>
                {selectedHolidayDetails?.name ? (
                  <Text style={{ fontSize: 18, color: '#111', textAlign: 'center', fontWeight: '700' }}>
                    {selectedHolidayDetails.name}
                  </Text>
                ) : (
                  <Text style={{ fontSize: 16, color: '#666', fontStyle: 'italic' }}>
                    Holiday
                  </Text>
                )}
                {selectedHolidayDetails?.date && (
                  <Text style={{ fontSize: 14, color: '#666', marginTop: 4 }}>
                    {formatDateForDisplay(selectedHolidayDetails.date)}
                  </Text>
                )}
              </View> */}

              <View style={styles.divider} />

              {/* standard leave details section style for content */}
              <View style={styles.leaveDetailsSection}>
                {/* {selectedHolidayDetails?.created_by_name && (
                  <View style={styles.leaveDetailRow}>
                    <Text style={styles.leaveDetailLabel}>Created By</Text>
                    <Text style={styles.leaveDetailValue}>
                      {selectedHolidayDetails.created_by_name}
                    </Text>
                  </View>
                )} */}

                {/* {!selectedHolidayDetails?.created_by_name && selectedHolidayDetails?.created_by && (
                  <View style={styles.leaveDetailRow}>
                    <Text style={styles.leaveDetailLabel}>Created By (ID)</Text>
                    <Text style={styles.leaveDetailValue}>
                      {selectedHolidayDetails.created_by.split(' ')[0]}
                    </Text>
                  </View>
                )} */}

                {selectedHolidayDetails?.created_at && (
                  <View style={styles.leaveDetailRow}>
                    <Text style={styles.leaveDetailLabel}>Created At</Text>
                    <Text style={styles.leaveDetailValue}>
                      {selectedHolidayDetails.created_at.split(' ')[0]}
                    </Text>
                  </View>
                )}

                {selectedHolidayDetails?.reason && (
                  <View style={[styles.leaveReasonSection, { paddingVertical: 10 }]}>
                    <Text style={styles.leaveDetailLabel}>Description</Text>
                    <Text style={styles.leaveReasonText}>{selectedHolidayDetails.reason}</Text>
                  </View>
                )}
              </View>

              {/* Standard Close Button */}
              <TouchableOpacity
                style={[styles.closeButton, { marginTop: 20 }]}
                onPress={() => setHolidayModalOpen(false)}>
                <Text style={styles.closeButtonText}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <CustomAlert
        visible={alertConfig.visible}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        onClose={hideAlert}
        onConfirm={alertConfig.onConfirm}
      />
    </View>
  );
};

// ...existing code... (styles remain the same)
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    marginBottom: 85,
  },
  centerContent: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
  calendarWrapper: {
    marginHorizontal: 1,
    marginVertical: 10,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#a6a6a685',
  },
  filterRow: {
    paddingHorizontal: 0,
    paddingVertical: 11,
    gap: 8,
  },
  filterButton: {
    borderWidth: 2,
    borderColor: '#E06C0E',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 6,
    backgroundColor: '#fff',
  },
  filterText: {
    color: '#E06C0E',
    fontWeight: '400',
    fontSize: 13,
  },
  calendar: {
    borderRadius: 12,
    elevation: 0,
  },
  absentModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  absentModalBox: {
    width: '85%',
    maxWidth: 340,
    backgroundColor: '#fff',
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    // elevation: 8,
  },
  absentModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 18,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  absentModalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1a1a1a',
  },
  absentCloseButton: {
    padding: 4,
  },
  absentCloseIcon: {
    fontSize: 20,
    color: '#888',
    fontWeight: '600',
  },
  absentContent: {
    padding: 32,
    alignItems: 'center',
  },
  absentIconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#FEE2E2',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  absentIcon: {
    fontSize: 40,
  },
  absentMessage: {
    fontSize: 15,
    color: '#333',
    textAlign: 'center',
    fontWeight: '500',
    marginBottom: 8,
  },
  absentSubMessage: {
    fontSize: 13,
    color: '#888',
    textAlign: 'center',
    lineHeight: 20,
  },
  absentButton: {
    margin: 20,
    marginTop: 0,
    backgroundColor: '#f5f5f5',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  absentButtonText: {
    color: '#555',
    fontSize: 15,
    fontWeight: '600',
  },
  checkoutButton: {
    backgroundColor: '#E06C0E',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
  },
  leaveSectionTitle: {
    marginTop: 12,
    fontSize: 14,
    fontWeight: '700',
    color: '#333',
  },
  leaveValue: {
    fontSize: 14,
    color: '#555',
    marginTop: 4,
  },
  leaveStatus: {
    fontSize: 15,
    fontWeight: '700',
    marginTop: 4,
  },
  checkoutButtonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 13,
  },
  leaveModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  leaveModalBox: {
    width: '90%',
    maxWidth: 360,
    backgroundColor: '#fff',
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    // elevation: 8,
  },
  leaveModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 18,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  leaveModalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1a1a1a',
  },
  leaveCloseButton: {
    padding: 4,
  },
  leaveCloseIcon: {
    fontSize: 20,
    color: '#888',
    fontWeight: '600',
  },
  leaveContent: {
    padding: 24,
  },
  leaveStatusContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  leaveStatusBadge: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 20,
    minWidth: 100,
    alignItems: 'center',
  },
  leaveStatusText: {
    fontSize: 14,
    fontWeight: '700',
  },
  leaveDetailsSection: {
    gap: 12,
  },
  leaveDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  leaveDetailLabel: {
    fontSize: 13,
    color: '#666',
    fontWeight: '500',
    width: 100,
  },
  leaveDetailValue: {
    fontSize: 13,
    color: '#111',
    fontWeight: '600',
    flex: 1,
    textAlign: 'right',
  },
  leaveDivider: {
    height: 1,
    backgroundColor: '#f0f0f0',
    marginVertical: 12,
  },
  leaveReasonSection: {
    marginTop: 4,
  },
  leaveReasonText: {
    fontSize: 13,
    color: '#333',
    marginTop: 6,
    lineHeight: 20,
  },
  leaveRemarksSection: {
    marginTop: 12,
    padding: 12,
    backgroundColor: '#f9f9f9',
    borderRadius: 8,
  },
  leaveRemarksText: {
    fontSize: 13,
    color: '#666',
    marginTop: 6,
    fontStyle: 'italic',
    lineHeight: 20,
  },
  leaveCloseButtonBottom: {
    marginTop: 20,
    backgroundColor: '#f5f5f5',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  leaveCloseButtonText: {
    color: '#555',
    fontWeight: '600',
    fontSize: 15,
  },
  legend: {
    marginHorizontal: 1,
    marginVertical: 10,
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#F3F4F6',
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    // elevation: 2,
  },
  legendTitle: {
    fontWeight: '700',
    marginBottom: 12,
    color: '#111827',
    fontSize: 15,
  },
  legendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 16,
    marginBottom: 8,
    minWidth: '28%', // Ensure items have some space
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 8,
  },
  legendText: {
    color: '#4B5563',
    fontSize: 13,
    fontWeight: '500',
  },
  statsContainer: {
    marginHorizontal: 1,
    marginVertical: 10,
    padding: 16,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#a6a6a685',
    borderRadius: 10,
  },
  statsTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
    marginBottom: 12,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  statBox: {
    width: '48%',
    backgroundColor: '#f9f9f9',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: '700',
    color: '#E06C0E',
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalBox: {
    backgroundColor: '#fff',
    borderRadius: 20,
    width: '90%',
    maxWidth: 360,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 18,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1a1a1a',
  },
  closeIconButton: {
    padding: 4,
  },
  modalClose: {
    fontSize: 20,
    color: '#888',
    fontWeight: '600',
  },
  modalContent: {
    padding: 24,
  },
  statusContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  statusBadge: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 20,
    minWidth: 100,
    alignItems: 'center',
  },
  statusText: {
    fontSize: 14,
    fontWeight: '700',
  },
  dateRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  dateItem: {
    flex: 1,
    alignItems: 'center',
  },
  dividerVertical: {
    width: 1,
    backgroundColor: '#f0f0f0',
    marginHorizontal: 10,
  },
  dateLabel: {
    fontSize: 12,
    color: '#888',
    marginBottom: 4,
    fontWeight: '500',
  },
  dateValue: {
    fontSize: 15,
    color: '#333',
    fontWeight: '600',
  },
  divider: {
    height: 1,
    backgroundColor: '#f0f0f0',
    marginVertical: 15,
  },
  timeContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  timeBox: {
    flex: 1,
    alignItems: 'center',
  },
  hoursBox: {
    flex: 1,
    alignItems: 'center',
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: '#f0f0f0',
  },
  timeLabel: {
    fontSize: 12,
    color: '#888',
    marginBottom: 6,
    fontWeight: '500',
  },
  hoursLabel: {
    fontSize: 12,
    color: '#888',
    marginBottom: 6,
    fontWeight: '500',
  },
  timeValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1a1a1a',
  },
  hoursValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#E06C0E',
  },
  checkoutButtonSmall: {
    backgroundColor: '#E06C0E',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
  },
  checkoutButtonTextSmall: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
  closeButton: {
    backgroundColor: '#f5f5f5',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  closeButtonText: {
    color: '#555',
    fontWeight: '600',
    fontSize: 15,
  },
});

export default ManageHolidaysCalendar;
