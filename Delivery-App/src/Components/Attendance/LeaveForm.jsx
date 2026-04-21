import React, { useState, useEffect } from 'react';
import Icon from 'react-native-vector-icons/Ionicons';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { Dropdown } from 'react-native-element-dropdown';
import DatePicker from 'react-native-date-picker';
import Modal from 'react-native-modal';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import Toast from 'react-native-toast-message';
import { useTranslation } from 'react-i18next';
import { API } from '../../Config/api';
import { formatDate } from '../../utils/DateFormatter';
import { activityLogger } from '../../utils/activityLogger';
import CustomAlert from '../Common/CustomAlert';

const LeaveForm = ({ visible, onClose, leaveData, onUpdateSuccess, existingLeaves, holidays }) => {
  const { t, i18n } = useTranslation();

  const leaveTypes = [
    { label: t('attendance.leaveForm.types.casual'), value: 'Casual' },
    { label: t('attendance.leaveForm.types.sick'), value: 'Sick' },
    { label: t('attendance.leaveForm.types.other'), value: 'Other' },
    { label: t('attendance.leaveForm.types.halfDay'), value: 'half-day' }
  ];
  const [leave, setLeave] = useState({
    type: '',
    start_date: new Date(),
    end_date: new Date(),
    reason: '',
  });
  const [halfDay, setHalfDay] = useState('None');
  const [selectedLeaveType, setSelectedLeaveType] = useState(''); // Track dropdown selection
  const [isFocus, setIsFocus] = useState(false);
  const [showStartPicker, setShowStartPicker] = useState(false);
  const [showEndPicker, setShowEndPicker] = useState(false);
  const [loading, setLoading] = useState(false);
  const [employeeID, setEmployeeID] = useState('');
  const [alertConfig, setAlertConfig] = useState({
    visible: false,
    title: '',
    message: '',
    type: 'info',
  });

  // Custom Error Modal State removed in favor of CustomAlert

  useEffect(() => {
    const fetchUserID = async () => {
      const userID = await AsyncStorage.getItem('userId');
      setEmployeeID(userID || 'N/A');
    };
    fetchUserID();

    if (leaveData) {
      const isHalfDayLeave = leaveData.half_day && leaveData.half_day !== 'None';
      setLeave({
        type: leaveData.type || '',
        start_date: leaveData.start_date
          ? new Date(leaveData.start_date)
          : new Date(),
        end_date: leaveData.end_date
          ? new Date(leaveData.end_date)
          : new Date(),
        reason: leaveData.reason || '',
      });
      setHalfDay(leaveData.half_day || 'None');
      // If it's a half-day leave, set selectedLeaveType to 'half-day'
      setSelectedLeaveType(isHalfDayLeave ? 'half-day' : leaveData.type || '');
    } else {
      // Reset form when creating new leave
      setLeave({
        type: '',
        start_date: new Date(),
        end_date: new Date(),
        reason: '',
      });
      setHalfDay('None');
      setSelectedLeaveType('');
    }
  }, [leaveData, visible]);

  const handleSubmit = async () => {
    if (!leave.type || !leave.start_date || !leave.end_date || !leave.reason) {
      setAlertConfig({
        visible: true,
        title: t('attendance.leaveForm.missingFields'),
        message: t('attendance.leaveForm.missingFieldsMsg'),
        type: 'warning',
      });
      return;
    }

    if (leave.end_date < leave.start_date) {
      setAlertConfig({
        visible: true,
        title: t('attendance.leaveForm.invalidDate'),
        message: t('attendance.leaveForm.endDateEarlier'),
        type: 'warning',
      });
      return;
    }

    // Prevent applying for same day leave (Creation only)
    if (!leaveData) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const sDate = new Date(leave.start_date);
      sDate.setHours(0, 0, 0, 0);
      const eDate = new Date(leave.end_date);
      eDate.setHours(0, 0, 0, 0);

      if (sDate.getTime() <= today.getTime()) {
        setAlertConfig({
          visible: true,
          title: t('attendance.leaveForm.invalidDate'),
          message: t('attendance.leaveForm.futureDateRequired'),
          type: 'warning',
        });
        return;
      }

      // Check for SUNDAY or HOLIDAY if Start Date equals End Date
      // The user specifically asked: "if Start matches End, then check for Sunday/Holiday. If range includes it, allow it."
      if (sDate.getTime() === eDate.getTime()) {
        // Check for Sunday (0)
        if (sDate.getDay() === 0) {
          setAlertConfig({
            visible: true,
            title: t('attendance.leaveForm.invalidDate'),
            message: t('attendance.leaveForm.sundayError'),
            type: 'warning',
          });
          return;
        }

        // Check for Company Holiday
        if (holidays && holidays.length > 0) {
          // Use local date components to avoid timezone shifts (e.g. IST -> UTC shift to previous day)
          const sDateStr = `${sDate.getFullYear()}-${String(sDate.getMonth() + 1).padStart(2, '0')}-${String(sDate.getDate()).padStart(2, '0')}`;

          const isHoliday = holidays.find(h => {
            // Handle potential date format differences from API
            if (!h.date) return false;
            const hDate = new Date(h.date);
            const hDateStr = hDate.toISOString().split('T')[0];
            return hDateStr === sDateStr;
          });

          if (isHoliday) {
            setAlertConfig({
              visible: true,
              title: t('attendance.leaveForm.invalidDate'),
              message: t('attendance.leaveForm.holidayError', { holiday: isHoliday.name || t('attendance.leaveForm.companyHoliday') }),
              type: 'warning',
            });
            return;
          }
        }
      } else {
        // Checking if Start Date is Sunday or Holiday for ranges
        if (sDate.getDay() === 0) {
          setAlertConfig({
            visible: true,
            title: t('attendance.leaveForm.invalidDate'),
            message: t('attendance.leaveForm.sundayStartError'),
            type: 'warning',
          });
          return;
        }

        if (holidays && holidays.length > 0) {
          // Use local date components to avoid timezone shifts
          const sDateStr = `${sDate.getFullYear()}-${String(sDate.getMonth() + 1).padStart(2, '0')}-${String(sDate.getDate()).padStart(2, '0')}`;

          const isStartHoliday = holidays.find(h => {
            if (!h.date) return false;
            const hDate = new Date(h.date);
            const hDateStr = hDate.toISOString().split('T')[0];
            return hDateStr === sDateStr;
          });

          if (isStartHoliday) {
            setAlertConfig({
              visible: true,
              title: t('attendance.leaveForm.invalidDate'),
              message: t('attendance.leaveForm.holidayError', { holiday: isStartHoliday.name || t('attendance.leaveForm.companyHoliday') }),
              type: 'warning',
            });
            return;
          }
        }
      }
    }

    // If half-day is selected, validate half_day selection
    if (selectedLeaveType === 'half-day' && halfDay === 'None') {
      setAlertConfig({
        visible: true,
        title: t('attendance.leaveForm.incompleteSelection'),
        message: t('attendance.leaveForm.halfDaySelectionRequired'),
        type: 'warning',
      });
      return;
    }

    // Check for overlapping leaves
    if (existingLeaves && existingLeaves.length > 0) {
      const newStart = new Date(leave.start_date);
      newStart.setHours(0, 0, 0, 0);

      const newEnd = new Date(leave.end_date);
      newEnd.setHours(0, 0, 0, 0);

      const hasOverlap = existingLeaves.some(l => {
        // Skip current leave if editing
        if (leaveData && l.id === leaveData.id) return false;

        // Skip rejected leaves
        if (l.status === 'Rejected' || l.status === 'Cancelled') return false;

        const lStart = new Date(l.start_date);
        lStart.setHours(0, 0, 0, 0);

        const lEnd = new Date(l.end_date);
        // Ensure we compare dates correctly
        lEnd.setHours(0, 0, 0, 0);

        // Check Overlap: (StartA <= EndB) and (EndA >= StartB)
        return newStart <= lEnd && newEnd >= lStart;
      });

      if (hasOverlap) {
        setAlertConfig({
          visible: true,
          title: t('attendance.leaveForm.overlapError'),
          message: t('attendance.leaveForm.overlapMsg'),
          type: 'warning',
        });
        return;
      }
    }

    try {
      setLoading(true);
      const token = await AsyncStorage.getItem('authToken');
      const payload = {
        type: leave.type,
        start_date: leave.start_date.toISOString(),
        end_date: leave.end_date.toISOString(),
        reason: leave.reason,
        employee_id: employeeID,
        half_day: halfDay,
      };

      const response = leaveData
        ? await axios.put(API.LEAVE_UPDATE(leaveData.id), payload, {
          headers: { Authorization: `Bearer ${token}` },
        })
        : await axios.post(API.LEAVE_CREATE, payload, {
          headers: { Authorization: `Bearer ${token}` },
        });

      // Log activity after successful leave create/update
      const startDateStr = `${leave.start_date.getFullYear()}-${String(leave.start_date.getMonth() + 1).padStart(2, '0')}-${String(leave.start_date.getDate()).padStart(2, '0')}`;
      const endDateStr = `${leave.end_date.getFullYear()}-${String(leave.end_date.getMonth() + 1).padStart(2, '0')}-${String(leave.end_date.getDate()).padStart(2, '0')}`;

      activityLogger.logLeaveCreated(leave.type, startDateStr, endDateStr);

      Toast.show({
        type: 'success',
        text1: t('attendance.leaveForm.submitSuccess'),
        position: 'top',
        visibilityTime: 2000,
        topOffset: 50,
      });

      if (onUpdateSuccess) onUpdateSuccess();
      onClose();
    } catch (error) {
      console.log(error.response?.data || error.message);
      setAlertConfig({
        visible: true,
        title: t('attendance.leaveForm.submissionFailed'),
        message: t('attendance.leaveForm.submissionFailedMsg'),
        type: 'error',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Modal
        isVisible={visible}
        onBackdropPress={onClose}
        style={styles.modalContainer}
        animationIn="slideInUp"
        animationOut="slideOutDown">
        <View style={styles.modalContent}>
          <ScrollView contentContainerStyle={{ paddingBottom: 100 }}>
            <View style={styles.sectionHeaderRow}>
              <Icon
                name="calendar-outline"
                size={26}
                color="#E06C0E"
                style={styles.sectionIcon}
              />
              <Text style={styles.sectionHeader}>
                {`${t('attendance.leaveForm.title')} (${formatDate(Date.now())})`}
              </Text>
              <View style={styles.sectionLine} />
            </View>

            {/* Leave Type */}
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>{t('attendance.leaveForm.type')}</Text>
              <Dropdown
                style={styles.dropdown}
                placeholderStyle={styles.placeholderStyle}
                selectedTextStyle={styles.selectedTextStyle}
                data={leaveTypes}
                search={false}
                maxHeight={200}
                labelField="label"
                valueField="value"
                placeholder={!isFocus ? t('attendance.leaveForm.selectType') : '...'}
                value={selectedLeaveType || leave.type}
                onFocus={() => setIsFocus(true)}
                onBlur={() => setIsFocus(false)}
                onChange={item => {
                  setSelectedLeaveType(item.value);
                  // If half-day is selected, set type to 'Other'
                  if (item.value === 'half-day') {
                    setLeave(prev => ({ ...prev, type: 'half-day' }));
                    setHalfDay('None'); // Reset half day selection
                  } else {
                    setLeave(prev => ({ ...prev, type: item.value }));
                    setHalfDay('None'); // Reset to None for other types
                  }
                  setIsFocus(false);
                }}
              />
            </View>

            {/* Half Day Radio Buttons - Show only when half-day is selected */}
            {selectedLeaveType === 'half-day' && (
              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>{t('attendance.leaveForm.halfDayLabel')}</Text>
                <View style={styles.radioContainer}>
                  <TouchableOpacity
                    style={styles.radioOption}
                    onPress={() => setHalfDay('First')}>
                    <View style={styles.radioCircle}>
                      {halfDay === 'First' && <View style={styles.radioInner} />}
                    </View>
                    <Text style={styles.radioLabel}>{t('attendance.leaveForm.firstHalf')}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.radioOption}
                    onPress={() => setHalfDay('Second')}>
                    <View style={styles.radioCircle}>
                      {halfDay === 'Second' && <View style={styles.radioInner} />}
                    </View>
                    <Text style={styles.radioLabel}>{t('attendance.leaveForm.secondHalf')}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* Start & End Date */}
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <View style={[styles.inputContainer, { flex: 1, marginRight: 8 }]}>
                <Text style={styles.inputLabel}>{t('attendance.leaveForm.startDate')}</Text>
                <TouchableOpacity
                  style={styles.dateInput}
                  onPress={() => setShowStartPicker(true)}>
                  <Text style={{ color: '#111827' }}>
                    {leave.start_date.toLocaleDateString(i18n.language)}
                  </Text>
                </TouchableOpacity>
                <DatePicker
                  modal
                  open={showStartPicker}
                  date={leave.start_date}
                  mode="date"
                  onConfirm={(selectedDate) => {
                    setShowStartPicker(false);
                    setLeave(prev => ({ ...prev, start_date: selectedDate }));
                  }}
                  onCancel={() => {
                    setShowStartPicker(false);
                  }}
                />
              </View>

              <View style={[styles.inputContainer, { flex: 1, marginLeft: 8 }]}>
                <Text style={styles.inputLabel}>{t('attendance.leaveForm.endDate')}</Text>
                <TouchableOpacity
                  style={styles.dateInput}
                  onPress={() => setShowEndPicker(true)}>
                  <Text style={{ color: '#111827' }}>
                    {leave.end_date.toLocaleDateString(i18n.language)}
                  </Text>
                </TouchableOpacity>
                <DatePicker
                  modal
                  open={showEndPicker}
                  date={leave.end_date}
                  mode="date"
                  onConfirm={(selectedDate) => {
                    setShowEndPicker(false);
                    setLeave(prev => ({ ...prev, end_date: selectedDate }));
                  }}
                  onCancel={() => {
                    setShowEndPicker(false);
                  }}
                />
              </View>
            </View>

            {/* Reason */}
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>{t('attendance.leaveForm.reason')}</Text>
              <TextInput
                style={[styles.input, { height: 100, textAlignVertical: 'top' }]}
                value={leave.reason}
                onChangeText={text => setLeave(prev => ({ ...prev, reason: text }))}
                multiline
              />
            </View>
          </ScrollView>

          {/* Buttons */}
          <View style={styles.fixedButtonContainer}>
            <TouchableOpacity
              style={[styles.submitButton, loading && { opacity: 0.7 }]}
              onPress={handleSubmit}
              disabled={loading}>
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.submitText}>{t('attendance.leaveForm.submit')}</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.cancelButton}
              onPress={onClose}
              disabled={loading}>
              <Text style={styles.cancelText}>{t('attendance.leaveForm.cancel')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <CustomAlert
        visible={alertConfig.visible}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        onClose={() => setAlertConfig({ ...alertConfig, visible: false })}
        confirmText="OK"
      />
    </>
  );
};

const styles = StyleSheet.create({
  modalContainer: { margin: 0, justifyContent: 'flex-end' },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 40,
  },
  inputContainer: { marginBottom: 15 },
  inputLabel: { fontSize: 14, color: '#6B7280', marginBottom: 6 },
  staticText: { fontSize: 16, color: '#111827', paddingVertical: 14 },
  input: {
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    fontSize: 16,
    color: '#111827',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  dropdown: {
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    height: 52,
  },
  placeholderStyle: { fontSize: 16, color: '#9CA3AF' },
  selectedTextStyle: { fontSize: 16, color: '#111827' },
  dateInput: {
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  fixedButtonContainer: {
    backgroundColor: '#fff',
    paddingTop: 5,
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
  },
  submitButton: {
    backgroundColor: '#E06C0E',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    shadowColor: '#E06C0E',
    shadowOpacity: 0.4,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
  submitText: { color: '#fff', fontWeight: '700', fontSize: 18 },
  cancelButton: {
    marginTop: 10,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#E06C0E',
    borderRadius: 10,
    alignItems: 'center',
  },
  cancelText: { color: '#E06C0E', fontWeight: '700', fontSize: 18 },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 15,
  },
  sectionIcon: { marginRight: 8 },
  sectionHeader: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginRight: 10,
  },
  sectionLine: {
    flex: 1,
    height: 1,
    borderBottomWidth: 1,
    borderColor: '#D1D5DB',
  },
  radioContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 10,
  },
  radioOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 15,
  },
  radioCircle: {
    height: 20,
    width: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#E06C0E',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#E06C0E',
  },
  radioLabel: {
    fontSize: 16,
    color: '#111827',
  },

});

export default LeaveForm;
