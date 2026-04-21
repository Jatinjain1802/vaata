import React from 'react'
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native'
import Ionicons from 'react-native-vector-icons/Ionicons'

const paymentStatuses = [
  { id: 'pending', label: 'Pending', color: '#F59E0B' },
  { id: 'partially paid', label: 'Partially Paid', color: '#6366F1' },
  { id: 'paid', label: 'Paid', color: '#10B981' },
  { id: 'overdue', label: 'Overdue', color: '#EF4444' },
]

const PaymentStatus = ({ formData, handleInputChange }) => {
  return (
    <>
      {/* Payment Status Section */}
      <View style={styles.sectionHeaderRow}>
        <Ionicons
          name="flag-outline"
          size={26}
          color="#E06C0E"
          style={styles.sectionIcon}
        />
        <Text style={styles.sectionHeader}>Payment Status</Text>
        <View style={styles.sectionLine} />
      </View>

      <View style={styles.inputContainer}>
        <View style={styles.statusContainer}>
          {paymentStatuses.map((status) => (
            <TouchableOpacity
              key={status.id}
              style={[
                styles.statusChip,
                formData.status === status.id && {
                  backgroundColor: `${status.color}20`,
                  borderColor: status.color,
                },
              ]}
              onPress={() => handleInputChange('status', status.id)}
            >
              <View style={[styles.statusDot, { backgroundColor: status.color }]} />
              <Text
                style={[
                  styles.statusLabel,
                  formData.status === status.id && { color: status.color, fontWeight: '600' },
                ]}
              >
                {status.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </>
  )
}

const styles = StyleSheet.create({
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 15,
  },
  sectionIcon: {
    marginRight: 8,
  },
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
  inputContainer: {
    marginBottom: 15,
  },
  statusContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginRight: 8,
    marginBottom: 8,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  statusLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
})

export default PaymentStatus

