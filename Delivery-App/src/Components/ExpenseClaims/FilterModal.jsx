import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  StyleSheet,
} from 'react-native';
import DatePicker from 'react-native-date-picker';
import Ionicons from 'react-native-vector-icons/Ionicons';

const FilterModal = ({
  visible,
  onClose,
  fromDate,
  toDate,
  setFromDate,
  setToDate,
  onApply,
  onReset,
}) => {
  const { t } = useTranslation();
  const [showFromPicker, setShowFromPicker] = useState(false);
  const [showToPicker, setShowToPicker] = useState(false);
  const [error, setError] = useState('');

  const handleApply = () => {
    if (!fromDate || !toDate) {
      setError(t('filterModal.errorDates'));
      return;
    }

    if (fromDate > toDate) {
      setError(t('filterModal.errorDateRange'));
      return;
    }

    setError('');
    onApply();
  };

  const handleDateChange = (type, selectedDate) => {
    if (type === 'from') {
      setShowFromPicker(false);
      if (selectedDate) setFromDate(selectedDate);
    } else {
      setShowToPicker(false);
      if (selectedDate) setToDate(selectedDate);
    }
    setError('');
  };

  // Disable apply until both fields selected
  const isApplyDisabled = !fromDate || !toDate;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}>
      <TouchableOpacity
        style={styles.modalOverlay}
        activeOpacity={1}
        onPressOut={onClose}>
        <TouchableOpacity activeOpacity={1} style={styles.modalContainer}>
          <Text style={styles.modalTitle}>{t('filterModal.title')}</Text>

          {/* From Date */}
          <TouchableOpacity
            style={styles.datePickerBtn}
            onPress={() => setShowFromPicker(true)}>
            <Ionicons name="calendar-outline" size={20} color="#E06C0E" />
            <Text style={styles.dateText}>
              <Text style={styles.boldText}>{t('filterModal.from')}</Text> {fromDate ? fromDate.toLocaleDateString() : t('filterModal.selectDate')}
            </Text>
          </TouchableOpacity>

          {/* To Date */}
          <TouchableOpacity
            style={styles.datePickerBtn}
            onPress={() => setShowToPicker(true)}>
            <Ionicons name="calendar-outline" size={20} color="#E06C0E" />
            <Text style={styles.dateText}>
              <Text style={styles.boldText}>{t('filterModal.to')} </Text>{toDate ? toDate.toLocaleDateString() : t('filterModal.selectDate')}
            </Text>
          </TouchableOpacity>

          {/* Date Pickers */}
          <DatePicker
            modal
            open={showFromPicker}
            date={fromDate || new Date()}
            mode="date"
            onConfirm={(selectedDate) => {
              handleDateChange('from', selectedDate);
            }}
            onCancel={() => {
              setShowFromPicker(false);
            }}
          />

          <DatePicker
            modal
            open={showToPicker}
            date={toDate || new Date()}
            mode="date"
            onConfirm={(selectedDate) => {
              handleDateChange('to', selectedDate);
            }}
            onCancel={() => {
              setShowToPicker(false);
            }}
          />

          {/* Error Message */}
          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          {/* Apply Button */}
          <TouchableOpacity
            style={[
              styles.applyBtn,
              isApplyDisabled && styles.disabledApplyBtn,
            ]}
            onPress={handleApply}
            disabled={isApplyDisabled}>
            <Ionicons
              name="checkmark-circle-outline"
              size={18}
              color={'#fff'}
            />
            <Text
              style={[
                styles.applyBtnText,
                isApplyDisabled
              ]}>
              {t('filterModal.applyFilter')}
            </Text>
          </TouchableOpacity>

          {/* Reset Button */}
          {(fromDate || toDate) && (
            <TouchableOpacity
              style={styles.resetBtn}
              onPress={() => {
                setError('');
                onReset();
              }}>
              <Ionicons name="refresh-circle-outline" size={18} color="#333" />
              <Text style={styles.resetBtnText}>{t('filterModal.resetFilter')}</Text>
            </TouchableOpacity>
          )}
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
};

export default FilterModal;

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    padding: 20,
  },
  modalContainer: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    elevation: 5,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#333',
    marginBottom: 16,
    textAlign: 'center',
  }, boldText: {
    fontWeight: "600"
  },
  datePickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
    backgroundColor: '#fafafa',
  },
  dateText: {
    marginLeft: 10,
    fontSize: 15,
    color: '#444',
  },
  errorText: {
    color: 'red',
    textAlign: 'center',
    marginTop: 8,
    fontSize: 13,
  },
  applyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E06C0E',
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 12,
  },
  disabledApplyBtn: {
    backgroundColor: '#E06C0E',
    opacity: 0.7
  },
  applyBtnText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 15,
    marginLeft: 6,
  },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#eee',
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 10,
  },
  resetBtnText: {
    color: '#333',
    fontWeight: '500',
    fontSize: 15,
    marginLeft: 6,
  },
});

