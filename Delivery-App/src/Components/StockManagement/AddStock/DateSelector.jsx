// components/StockManagement/AddStock/DateSelector.js
import React from 'react';
import {View, Text, TextInput, StyleSheet} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';

export default function DateSelector({value, onChange}) {
  return (
    <View style={styles.formCard}>
      <View style={styles.formCardHeader}>
        <Ionicons name="calendar" size={14} color="#E06C0E" />
        <Text style={styles.label}>Date</Text>
      </View>
      <View style={styles.dateInputContainer}>
        <TextInput style={styles.dateInput} value={value} editable={false} />
        {/* <Ionicons name="lock-closed" size={16} color="#999" /> */}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  formCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    // elevation: 1,
  },
  formCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 3,
  },
  label: {
    fontSize: 15,
    color: '#666',
    // marginBottom: 6,
    fontWeight: '600',
  },
  dateInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    borderRadius: 10,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  dateInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 14,
    color: '#666',
    fontWeight: '600',
  },
});
