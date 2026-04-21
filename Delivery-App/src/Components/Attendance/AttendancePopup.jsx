import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  BackHandler,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API } from '../../Config/api';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { getBatteryLevel } from 'react-native-device-info';
import locationService from '../../services/locationService';
import { launchCamera } from 'react-native-image-picker';
import { check, request, PERMISSIONS, RESULTS } from 'react-native-permissions';
import { Platform } from 'react-native';
import { activityLogger } from '../../utils/activityLogger';
import { useTranslation } from 'react-i18next';

const AttendancePopup = ({ visible, onClose, userId, navigation }) => {
  const { t } = useTranslation();
  const requestCameraPermission = async () => {
    const permission = Platform.OS === 'ios' ? PERMISSIONS.IOS.CAMERA : PERMISSIONS.ANDROID.CAMERA;
    const result = await check(permission);
    if (result === RESULTS.GRANTED) return true;
    const requestResult = await request(permission);
    return requestResult === RESULTS.GRANTED;
  };
  const [loading, setLoading] = useState(false);
  const [selectedOption, setSelectedOption] = useState(null);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [isHoliday, setIsHoliday] = useState(false);
  const [holidayReason, setHolidayReason] = useState('');
  const [checkingHoliday, setCheckingHoliday] = useState(true);

  // Log userId when component receives it or when it changes
  useEffect(() => {
    console.log('AttendancePopup - userId received:', userId);
    console.log('AttendancePopup - userId type:', typeof userId);
    console.log('AttendancePopup - visible:', visible);

    if (visible && !userId) {
      console.warn('⚠️ AttendancePopup is visible but userId is missing!');
    }
  }, [userId, visible]);

  // Modal Alert State
  const [alertModal, setAlertModal] = useState({
    visible: false,
    type: 'info', // 'success', 'error', 'info'
    title: '',
    message: '',
    onConfirm: null,
  });

  // Disable Android back button when popup is visible
  React.useEffect(() => {
    const backHandler = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        if (visible) {
          if (isHoliday) {
            // If it's a holiday, strictly block back button.
            // Only "Go to Home" button should dismiss it.
            return true;
          }
          showAlert(
            'info',
            t('attendancePopup.actionRequired'),
            t('attendancePopup.pleaseSelect'),
          );
          return true;
        }
        return false;
      },
    );

    return () => backHandler.remove();
  }, [visible, isHoliday]);

  // Update current time every second
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // Check for holidays when modal becomes visible
  useEffect(() => {
    if (visible) {
      checkHoliday();
    } else {
      // Reset holiday state when modal closes
      setIsHoliday(false);
      setHolidayReason('');
      setCheckingHoliday(true);
    }
  }, [visible]);

  // Check if today is a holiday
  const checkHoliday = async () => {
    setCheckingHoliday(true);
    try {
      const today = new Date().toISOString().split('T')[0];
      console.log('Checking holiday for date:', today);

      const response = await fetch(API.HOLIDAYS_GET_ALL, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        console.log('Holidays response:', data);

        const holidays = Array.isArray(data) ? data : [];
        const todayHoliday = holidays.find(
          holiday => holiday.date === today,
        );

        if (todayHoliday) {
          console.log('Today is a holiday:', todayHoliday);
          setIsHoliday(true);
          setHolidayReason(todayHoliday.reason || t('attendancePopup.companyHoliday'));
        } else {
          console.log('Today is not a holiday');
          setIsHoliday(false);
          // Only check for Sunday if not a specific holiday
          const dow = new Date().getDay();
          if (dow === 0) { // 0 is Sunday
            setIsHoliday(true);
            setHolidayReason(t('attendancePopup.sundayHoliday'));
          }
        }
      } else {
        console.log('Failed to fetch holidays, proceeding with normal flow');
        setIsHoliday(false);
        // Fallback Sunday check
        const dow = new Date().getDay();
        if (dow === 0) {
          setIsHoliday(true);
          setHolidayReason(t('attendancePopup.sundayHoliday'));
        }
      }
    } catch (error) {
      console.error('Error checking holiday:', error);
      // On error, proceed with normal attendance flow
      setIsHoliday(false);
    } finally {
      setCheckingHoliday(false);
    }
  };

  // Handle Go to Home button
  const handleGoToHome = () => {
    onClose();
    if (navigation) {
      navigation.navigate('MainTabs', { screen: 'Home' });
    }
  };

  // Format time as "09:56:30 AM"
  const formatTime = (date) => {
    let hours = date.getHours();
    const minutes = date.getMinutes();
    const seconds = date.getSeconds();
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12; // the hour '0' should be '12'
    const hoursStr = hours < 10 ? '0' + hours : hours;
    const minutesStr = minutes < 10 ? '0' + minutes : minutes;
    const secondsStr = seconds < 10 ? '0' + seconds : seconds;
    return `${hoursStr}:${minutesStr}:${secondsStr} ${ampm}`;
  };

  // Show Modal Alert
  const showAlert = (type, title, message, onConfirm = null) => {
    setAlertModal({
      visible: true,
      type: type,
      title: title,
      message: message,
      onConfirm: onConfirm,
    });
  };

  // Close Modal Alert
  const closeAlert = () => {
    const callback = alertModal.onConfirm;
    setAlertModal({
      visible: false,
      type: 'info',
      title: '',
      message: '',
      onConfirm: null,
    });
    if (callback) callback();
  };

  // Mark Check-in
  const handleCheckIn = async () => {
    setSelectedOption('checkin');
    // We don't set loading immediately to avoid disabling UI before camera opens
    // But to prevent double clicks, maybe we should?
    // Let's set it after camera to be safe, or handle it carefully.
    // If we set loading=true, the button shows "Please Wait...".
    // We want the user to click Check-in -> Camera opens -> User takes photo -> "Please Wait..." -> Done.
    // So let's NOT set loading=true until we have the photo.

    try {
      // 0. Initial Setup & Leave Check
      setLoading(true);
      let employeeId = userId;
      if (!employeeId) {
        employeeId = await AsyncStorage.getItem('userId');
      }

      if (!employeeId) {
        setLoading(false);
        showAlert('error', t('attendancePopup.checkInFailed'), t('attendancePopup.userIdMissing'));
        return;
      }

      const finalUserId = employeeId && !isNaN(employeeId) ? Number(employeeId) : employeeId;

      // Check current leave status before allowing check-in
      try {
        const leaveResponse = await fetch(API.LEAVE_BY_EMPLOYEE(finalUserId));
        if (leaveResponse.ok) {
          const leaveData = await leaveResponse.json();
          const leaves = Array.isArray(leaveData) ? leaveData : leaveData.leaves || [];
          console.log('Total leaves fetched:', leaves.length);
          const todayStr = new Date().toISOString().split('T')[0];
          console.log('Checking against date:', todayStr);

          const todayLeave = leaves.find(l => {
            const start = new Date(l.start_date).toISOString().split('T')[0];
            const end = new Date(l.end_date).toISOString().split('T')[0];
            // console.log(`Checking leave ${l.id}: ${start} to ${end} vs ${todayStr}`);
            return todayStr >= start && todayStr <= end;
          });

          console.log('Today leave found:', JSON.stringify(todayLeave, null, 2));

          if (todayLeave && todayLeave.status === 'Approved') {
            // Check if it is valid half day (truthy and not string "null" or "None")
            const isHalfDay = todayLeave.half_day &&
              todayLeave.half_day !== 'null' &&
              todayLeave.half_day !== 'None';

            console.log('Is Half Day?', isHalfDay, 'Value:', todayLeave.half_day);

            if (!isHalfDay) {
              console.log('BLOCKING CHECK-IN: Approved Full Day Leave');
              // Full Day Approved Leave -> BLOCK
              setLoading(false);
              showAlert(
                'success',
                t('attendancePopup.approvedLeave'),
                t('attendancePopup.fullDayLeaveMsg'),
                () => setSelectedOption(null)
              );
              return;
            } else {
              console.log('PROCEEDING: Half Day Leave allowed');
            }
          } else {
            console.log('PROCEEDING: No approved leave for today');
          }
        }
      } catch (err) {
        console.log('Error checking leave before checkin:', err);
      }
      setLoading(false); // Stop loading before camera action

      // 1. Check Camera Permission
      const hasPermission = await requestCameraPermission();
      if (!hasPermission) {
        showAlert('error', t('attendancePopup.permissionRequired'), t('attendancePopup.cameraPermission'));
        setSelectedOption(null);
        return;
      }

      // 2. Launch Camera
      const result = await new Promise((resolve) => {
        launchCamera({
          mediaType: 'photo',
          cameraType: 'front',
          saveToPhotos: false,
          quality: 0.5,
          maxWidth: 800,
          maxHeight: 800,
        }, resolve);
      });

      if (result.didCancel) {
        setSelectedOption(null);
        return;
      }

      if (result.errorCode) {
        console.error('Camera Error:', result.errorMessage);
        showAlert('error', t('attendancePopup.cameraError'), t('attendancePopup.captureFailed'));
        setSelectedOption(null);
        return;
      }

      const photo = result.assets && result.assets[0];
      if (!photo) {
        setSelectedOption(null);
        return;
      }

      // 3. Start Loading and Fetch Data
      setLoading(true);

      // (User ID validation moved to top of function)

      // Fetch location and battery
      let location = null;
      let batteryLevel = null;

      try {
        console.log('Fetching location and battery status...');
        const [locResult, batteryResult] = await Promise.all([
          locationService.getCurrentLocation().catch(err => {
            console.warn('Location fetch failed:', err);
            return null;
          }),
          getBatteryLevel().catch(err => {
            console.warn('Battery fetch failed:', err);
            return null;
          })
        ]);

        location = locResult;
        batteryLevel = batteryResult;
        console.log('Location:', location);
        console.log('Battery Level:', batteryLevel);
      } catch (err) {
        console.warn('Error fetching device info:', err);
      }

      const now = new Date();
      const currentTime = new Date(
        now.getTime() - now.getTimezoneOffset() * 60000,
      ).toISOString();

      console.log(
        'Attempting check-in for user:',
        finalUserId,
        'at time:',
        currentTime,
      );

      // Prepare FormData
      const formData = new FormData();
      formData.append('employee_id', finalUserId);
      formData.append('check_in_time', currentTime);
      formData.append('status', 'Present');
      formData.append('date', new Date().toISOString().split('T')[0]);

      if (location) {
        formData.append('latitude', location.latitude);
        formData.append('longitude', location.longitude);
      }

      if (batteryLevel !== null) {
        formData.append('battery_percentage', Math.floor(batteryLevel * 100));
      }

      // Append Selfie
      formData.append('selfi_pic', {
        uri: photo.uri,
        type: photo.type,
        name: photo.fileName || 'selfie.jpg',
      });

      const response = await fetch(API.ATTENDANCE_CREATE, {
        method: 'POST',
        body: formData,
        // Content-Type header is not set to allow browser/native to set distinct boundary
      });

      const data = await response.json();
      console.log('Check-in response data:', data);

      if (response.ok) {
        await AsyncStorage.setItem(
          'lastAttendanceDate',
          new Date().toDateString(),
        );

        // Log activity after successful check-in
        const checkInTime = formatTime(new Date());
        activityLogger.logCheckIn(checkInTime);

        // Check for Half Day Leave to update success message
        let successMessage = t('attendancePopup.attendanceMarked');
        try {
          const leaveResponse = await fetch(API.LEAVE_BY_EMPLOYEE(finalUserId));
          if (leaveResponse.ok) {
            const leaveData = await leaveResponse.json();
            console.log('ALL LEAVE DETAILS (Check-in):', JSON.stringify(leaveData, null, 2));
            const leaves = Array.isArray(leaveData) ? leaveData : leaveData.leaves || [];
            const todayStr = new Date().toISOString().split('T')[0];
            const halfDayLeave = leaves.find(l => {
              const start = new Date(l.start_date).toISOString().split('T')[0];
              const end = new Date(l.end_date).toISOString().split('T')[0];
              return (
                todayStr >= start &&
                todayStr <= end &&
                l.status === 'Approved' &&
                l.half_day // Check if half_day property exists and is not null/empty
              );
            });

            if (halfDayLeave) {
              successMessage = t('attendancePopup.halfDayCheckInMsg');
            }
          }
        } catch (err) {
          console.log('Error checking half day status on checkin:', err);
        }

        showAlert(
          'success',
          t('attendancePopup.checkInSuccess'),
          successMessage,
          () => onClose(),
        );
      } else {
        throw new Error(data.message || 'Failed to mark attendance');
      }
    } catch (error) {
      console.error('Check-in error details:', {
        error: error.message,
        userId: userId,
        timestamp: new Date().toISOString(),
      });

      showAlert(
        'error',
        t('attendancePopup.checkInFailed'),
        error.message || t('attendancePopup.unableToMark'),
      );
    } finally {
      setLoading(false);
      setSelectedOption(null);
    }
  };

  // Handle On Leave
  const handleOnLeave = async () => {
    setSelectedOption('leave');
    setLoading(true);

    // Get userId from prop or fallback to AsyncStorage (declare outside try for catch block access)
    let employeeId = userId;
    let finalUserId = null;

    try {
      if (!employeeId) {
        console.log('userId not provided as prop, fetching from AsyncStorage...');
        employeeId = await AsyncStorage.getItem('userId');
        console.log('Retrieved userId from AsyncStorage:', employeeId);
      }

      if (!employeeId) {
        throw new Error('Employee ID is required. Please login again.');
      }

      // Convert to number if it's numeric, otherwise keep as string
      finalUserId = employeeId && !isNaN(employeeId) ? Number(employeeId) : employeeId;

      const today = new Date().toISOString().split('T')[0];
      const url = API.LEAVE_BY_EMPLOYEE(finalUserId);

      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      console.log('Response status:', response.status);
      console.log('Response ok:', response.ok);

      const data = await response.json();
      console.log('Response data:', JSON.stringify(data, null, 2));

      const leaves = Array.isArray(data) ? data : data.leaves || [];

      if (response.ok && leaves.length > 0) {
        const todayLeave = leaves.find(leave => {
          const startDate = new Date(leave.start_date)
            .toISOString()
            .split('T')[0];
          const endDate = new Date(leave.end_date).toISOString().split('T')[0];

          console.log('Checking leave:', {
            leaveId: leave.id,
            startDate,
            endDate,
            today,
            status: leave.status,
            isMatch: today >= startDate && today <= endDate,
            employeeId: finalUserId,
          });

          return today >= startDate && today <= endDate;
        });

        if (todayLeave) {
          console.log('Leave found for today:', todayLeave);

          if (todayLeave.status === 'Approved') {
            console.log('Approved Leave Details:', todayLeave);
            console.log('Half Day Value:', todayLeave.half_day);

            await AsyncStorage.setItem(
              'lastAttendanceDate',
              new Date().toDateString(),
            );

            const isHalfDay = todayLeave.half_day &&
              todayLeave.half_day !== 'null' &&
              todayLeave.half_day !== 'None';

            if (isHalfDay) {
              const whichHalf = todayLeave.half_day === 'First' ? t('attendancePopup.first') : t('attendancePopup.second');
              showAlert(
                'success',
                t('attendancePopup.approvedLeave'),
                t('attendancePopup.halfDayApprovedMsg', { whichHalf }),
                null, // Allow user to proceed to check-in
              );
            } else {
              showAlert(
                'success',
                t('attendancePopup.approvedLeave'),
                'Your leave is approved.',
                handleGoToHome,
              );
            }
          } else if (todayLeave.status === 'Pending') {
            showAlert(
              'info',
              t('attendancePopup.pendingApproval'),
              'Your leave status is pending. Please proceed to check-in.',
              null, // Stay on popup to allow check-in
            );
          } else if (todayLeave.status === 'Rejected') {
            showAlert(
              'error',
              t('attendancePopup.leaveRejected'),
              'Your leave status is rejected. Please proceed to check-in.',
              null, // Stay on popup to allow check-in
            );
          }
        } else {
          console.log(' No leave found for today');

          showAlert(
            'info',
            t('attendancePopup.noLeaveFound'),
            t('attendancePopup.noActiveLeave'),
            null,
          );
        }
      } else {
        console.log('No leaves found for employee');

        showAlert(
          'info',
          t('attendancePopup.noLeaveFound'),
          t('attendancePopup.noLeaveHistory'),
          null,
        );
      }
    } catch (error) {
      console.error('=== Leave Check Error ===');
      console.error('Error name:', error.name);
      console.error('Error message:', error.message);
      console.error('Full error:', error);
      console.error('User ID (prop):', userId);
      console.error('User ID (retrieved):', employeeId);
      console.error('User ID (final):', finalUserId);
      console.error('Timestamp:', new Date().toISOString());
      console.error('========================');

      showAlert(
        'error',
        t('attendancePopup.connectionError'),
        t('attendancePopup.cannotReachServer'),
      );
    } finally {
      setLoading(false);
      setSelectedOption(null);
    }
  };

  // Get alert modal styling based on type
  const getAlertStyles = () => {
    switch (alertModal.type) {
      case 'success':
        return {
          icon: 'checkmark-circle',
          iconColor: '#4CAF50',
          backgroundColor: '#E8F5E9',
          buttonColor: '#4CAF50',
        };
      case 'error':
        return {
          icon: 'close-circle',
          iconColor: '#F44336',
          backgroundColor: '#FFEBEE',
          buttonColor: '#F44336',
        };
      case 'info':
      default:
        return {
          icon: 'information-circle',
          iconColor: '#2196F3',
          backgroundColor: '#E3F2FD',
          buttonColor: '#2196F3',
        };
    }
  };

  const alertStyles = getAlertStyles();

  return (
    <>
      {/* Main Attendance Popup */}
      <Modal
        visible={visible}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (isHoliday) {
            // DO NOTHING - Block back button on holiday
            return;
          } else {
            showAlert(
              'info',
              t('attendancePopup.actionRequired'),
              t('attendancePopup.pleaseSelect'),
            );
          }
        }}>
        <View style={styles.overlay}>
          <View style={styles.container}>
            {checkingHoliday ? (
              // Loading state while checking holiday
              <View style={styles.holidayContainer}>
                <ActivityIndicator size="large" color="#E06C0E" />
                <Text style={styles.holidaySubtitle}>{t('attendancePopup.checking')}</Text>
              </View>
            ) : isHoliday ? (
              // Holiday View
              <View style={styles.holidayContainer}>
                <View style={styles.header}>
                  <View style={[styles.iconContainer, styles.holidayIconContainer]}>
                    <MaterialCommunityIcons
                      name="calendar-star"
                      size={50}
                      color="#FF9800"
                    />
                  </View>
                  <Text style={styles.holidayTitle}>{t('attendancePopup.todayHoliday')}</Text>
                  <Text style={styles.requiredText}>{new Date().toDateString()}</Text>
                  <Text style={styles.requiredText1}>{formatTime(currentTime)}</Text>
                  <View style={styles.holidayBadge}>
                    <Text style={styles.holidayReasonText}>{holidayReason}</Text>
                  </View>
                  <Text style={styles.holidaySubtitle}>
                    {t('attendancePopup.enjoyOff')}
                  </Text>
                  <Text style={styles.holidaySubtitle1}>{t('attendancePopup.noAttendance')}</Text>
                </View>

                {/* Go to Home Button */}
                <TouchableOpacity
                  style={styles.goToHomeButton}
                  onPress={handleGoToHome}
                  activeOpacity={0.8}>
                  <Ionicons name="home" size={20} color="#FFFFFF" style={styles.buttonIcon} />
                  <Text style={styles.goToHomeButtonText}>{t('attendancePopup.goToHome')}</Text>
                </TouchableOpacity>
              </View>
            ) : (
              // Normal Attendance View
              <>
                {/* Header */}
                <View style={styles.header}>
                  <View style={styles.iconContainer}>
                    <MaterialCommunityIcons
                      name="clock-check-outline"
                      size={44}
                      color="#E06C0E"
                    />
                  </View>
                  <Text style={styles.title}>{t('attendancePopup.markAttendance')}</Text>
                  <Text style={styles.requiredText}>{new Date().toDateString()}</Text>
                  <Text style={styles.requiredText1}>{formatTime(currentTime)}</Text>
                  <Text style={styles.subtitle}>
                    {t('attendancePopup.selectStatus')}
                  </Text>
                  <View style={styles.requiredBadge}>
                    <Text style={styles.requiredText}>{t('attendancePopup.actionRequired')}</Text>
                  </View>
                </View>

                {/* Options */}
                <View style={styles.optionsContainer}>
                  {/* Check-in Button */}
                  <TouchableOpacity
                    style={[
                      styles.optionButton,
                      selectedOption === 'checkin' && styles.optionButtonSelected,
                    ]}
                    onPress={handleCheckIn}
                    disabled={loading}
                    activeOpacity={0.7}>
                    {loading && selectedOption === 'checkin' ? (
                      <View style={{ alignItems: 'center', justifyContent: 'center', paddingVertical: 10 }}>
                        <ActivityIndicator size="large" color="#E06C0E" style={{ marginBottom: 10 }} />
                        <Text style={[styles.optionTitle, { fontSize: 16, color: '#E06C0E' }]}>{t('attendancePopup.pleaseWait')}</Text>
                        <Text style={[styles.optionSubtitle, { color: '#666', fontStyle: 'italic' }]}>
                          {t('attendancePopup.fetchingLocation')}
                        </Text>
                      </View>
                    ) : (
                      <>
                        <View style={[styles.optionIcon, styles.successIcon]}>
                          <Ionicons name="checkmark-circle" size={36} color="#4CAF50" />
                        </View>
                        <Text style={styles.optionTitle}>{t('attendancePopup.checkIn')}</Text>
                        <Text style={styles.optionSubtitle}>
                          {t('attendancePopup.markPresent')}
                        </Text>
                      </>
                    )}
                  </TouchableOpacity>

                  {/* On Leave Button */}
                  <TouchableOpacity
                    style={[
                      styles.optionButton,
                      selectedOption === 'leave' && styles.optionButtonSelected,
                    ]}
                    onPress={handleOnLeave}
                    disabled={loading}
                    activeOpacity={0.7}>
                    <View style={[styles.optionIcon, styles.warningIcon]}>
                      <MaterialCommunityIcons
                        name="calendar-remove"
                        size={36}
                        color="#FF9800"
                      />
                    </View>
                    <Text style={styles.optionTitle}>{t('attendancePopup.onLeave')}</Text>
                    <Text style={styles.optionSubtitle}>{t('attendancePopup.verifyLeave')}</Text>
                    {loading && selectedOption === 'leave' && (
                      <ActivityIndicator
                        size="small"
                        color="#FF9800"
                        style={styles.loader}
                      />
                    )}
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* Alert Modal */}
      <Modal
        visible={alertModal.visible}
        transparent
        animationType="fade"
        onRequestClose={closeAlert}>
        <View style={styles.alertOverlay}>
          <View style={styles.alertContainer}>
            {/* Alert Icon */}
            <View
              style={[
                styles.alertIconContainer,
                { backgroundColor: alertStyles.backgroundColor },
              ]}>
              <Ionicons
                name={alertStyles.icon}
                size={50}
                color={alertStyles.iconColor}
              />
            </View>

            {/* Alert Title */}
            <Text style={styles.alertTitle}>{alertModal.title}</Text>

            {/* Alert Message */}
            <Text style={styles.alertMessage}>{alertModal.message}</Text>

            {/* Alert Button */}
            <TouchableOpacity
              style={[
                styles.alertButton,
                { backgroundColor: alertStyles.buttonColor },
              ]}
              onPress={closeAlert}
              activeOpacity={0.8}>
              <Text style={styles.alertButtonText}>{t('attendancePopup.ok')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 28,
    width: '90%',
    maxWidth: 400,
    elevation: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
  },
  holidaySubtitle1: {
    fontSize: 20,
    fontWeight: '600',
    color: '#666666',
    marginTop: 7,
    textAlign: 'center',
    lineHeight: 20,
  },
  header: {
    alignItems: 'center',
    marginBottom: 28,
  },
  iconContainer: {
    backgroundColor: '#FFF4E6',
    borderRadius: 50,
    padding: 16,
    marginBottom: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1A1A1A',
    marginTop: 8,
    textAlign: 'center',
    letterSpacing: 0.3,
  },
  subtitle: {
    fontSize: 15,
    color: '#666666',
    marginTop: 8,
    textAlign: 'center',
    lineHeight: 20,
  },
  requiredBadge: {
    backgroundColor: '#FFF3E0',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#FFB74D',
  },
  requiredText1: {
    fontSize: 13,
    fontWeight: '600',
  },
  requiredText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#F57C00',
    letterSpacing: 0.3,
  },
  optionsContainer: {
    gap: 16,
  },
  optionButton: {
    backgroundColor: '#F8F9FA',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#d3d3d3',
    alignItems: 'center',
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  optionButtonSelected: {
    borderColor: '#E06C0E',
    backgroundColor: '#FFF8F0',
    shadowOpacity: 0.15,
  },
  optionIcon: {
    marginBottom: 12,
    padding: 8,
    borderRadius: 50,
  },
  successIcon: {
    backgroundColor: '#E8F5E9',
  },
  warningIcon: {
    backgroundColor: '#FFF3E0',
  },
  optionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1A1A1A',
    marginBottom: 6,
    letterSpacing: 0.2,
  },
  optionSubtitle: {
    fontSize: 13,
    color: '#757575',
    textAlign: 'center',
    lineHeight: 18,
  },
  loader: {
    position: 'absolute',
    top: 20,
    right: 20,
  },
  skipButton: {
    marginTop: 24,
    paddingVertical: 14,
    alignItems: 'center',
    borderRadius: 12,
    backgroundColor: '#F5F5F5',
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  skipButtonText: {
    fontSize: 15,
    color: '#757575',
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  skipSubtext: {
    fontSize: 12,
    color: '#999999',
    marginTop: 4,
    fontWeight: '400',
  },
  // Holiday View Styles
  holidayContainer: {
    alignItems: 'center',
    width: '100%',
  },
  holidayIconContainer: {
    backgroundColor: '#FFF3E0',
  },
  holidayTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1A1A1A',
    marginTop: 8,
    textAlign: 'center',
    letterSpacing: 0.3,
  },
  holidaySubtitle: {
    fontSize: 15,
    color: '#666666',
    marginTop: 12,
    textAlign: 'center',
    lineHeight: 20,
  },
  holidayBadge: {
    backgroundColor: '#FFF3E0',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    marginTop: 16,
    borderWidth: 1,
    borderColor: '#FF9800',
  },
  holidayReasonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#F57C00',
    letterSpacing: 0.3,
  },
  goToHomeButton: {
    marginTop: 32,
    backgroundColor: '#E06C0E',
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  goToHomeButtonText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  buttonIcon: {
    marginRight: 8,
  },
  // Alert Modal Styles
  alertOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  alertContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 32,
    width: '85%',
    maxWidth: 350,
    alignItems: 'center',
    elevation: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
  },
  alertIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  alertTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1A1A1A',
    textAlign: 'center',
    marginBottom: 12,
    letterSpacing: 0.3,
  },
  alertMessage: {
    fontSize: 16,
    fontWeight: '500',
    color: '#666666',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 28,
  },
  alertButton: {
    width: '100%',
    paddingVertical: 16,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  alertButtonText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
});

export default AttendancePopup;
