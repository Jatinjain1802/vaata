import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  StyleSheet,
  Dimensions,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';

const { width } = Dimensions.get('window');

const DateFilterDropdown = ({
  visible,
  onClose,
  dateFilter,
  onSelect,
  options = ['Today', 'Yesterday', 'This Month', 'All'],
}) => {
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
        <TouchableOpacity activeOpacity={1} style={styles.dropdownModalContainer}>
          {options.map((option) => {
            const label = typeof option === 'string' ? option : option.label;
            const value = typeof option === 'string' ? option : option.value;
            const isSelected = dateFilter === value;

            return (
              <TouchableOpacity
                key={value}
                style={[
                  styles.dropdownOption,
                  isSelected && styles.dropdownOptionActive,
                ]}
                onPress={() => {
                  onSelect(value);
                  onClose();
                }}>
                <Text
                  style={[
                    styles.dropdownOptionText,
                    isSelected && styles.dropdownOptionTextActive,
                  ]}>
                  {label}
                </Text>
                {isSelected && (
                  <Ionicons name="checkmark" size={20} color="#E06C0E" />
                )}
              </TouchableOpacity>
            );
          })}
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
};

export default DateFilterDropdown;

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  dropdownModalContainer: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 8,
    width: width - 32,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  dropdownOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    marginVertical: 2,
  },
  dropdownOptionActive: {
    backgroundColor: '#FFF2E8',
  },
  dropdownOptionText: {
    fontSize: 15,
    color: '#1F2937',
  },
  dropdownOptionTextActive: {
    color: '#E06C0E',
    fontWeight: '600',
  },
});

