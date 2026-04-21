import React from 'react'
import { View, Text, TextInput, StyleSheet } from 'react-native'
import Ionicons from 'react-native-vector-icons/Ionicons'
import { useTranslation } from 'react-i18next'

const PaymentDetails = ({ formData, handleInputChange }) => {
  const { t } = useTranslation()

  return (
    <>
      {/* Payment Details Section */}
      <View style={styles.sectionHeaderRow}>
        <Ionicons
          name="document-text-outline"
          size={26}
          color="#E06C0E"
          style={styles.sectionIcon}
        />
        <Text style={styles.sectionHeader}>{t('paymentCollections.paymentDetails')}</Text>
        <View style={styles.sectionLine} />
      </View>

      <View style={styles.inputContainer}>
        <Text style={styles.inputLabel}>{t('paymentDetails.paymentDate')}</Text>
        <TextInput
          style={styles.input}
          placeholder="YYYY-MM-DD"
          placeholderTextColor="#9CA3AF"
          value={formData.payment_date}
          onChangeText={(value) => handleInputChange('payment_date', value)}
        />
      </View>

      <View style={styles.inputContainer}>
        <Text style={styles.inputLabel}>{t('paymentDetails.notes')}</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder={t('paymentCollections.notesPlaceholder')}
          placeholderTextColor="#9CA3AF"
          multiline
          numberOfLines={4}
          value={formData.notes}
          onChangeText={(value) => handleInputChange('notes', value)}
          textAlignVertical="top"
        />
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
  inputLabel: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 6,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  halfWidth: {
    width: '48%',
  },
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
  textArea: {
    minHeight: 100,
    paddingTop: 14,
  },
})

export default PaymentDetails





















