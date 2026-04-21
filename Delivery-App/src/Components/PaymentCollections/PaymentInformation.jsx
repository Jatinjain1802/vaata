import React from 'react'
import { View, Text, TextInput, StyleSheet } from 'react-native'
import Ionicons from 'react-native-vector-icons/Ionicons'
import { useTranslation } from 'react-i18next'

const PaymentInformation = ({ formData, handleInputChange, selectedOrder, errorAmount }) => {
  const { t } = useTranslation()

  return (
    <>
      {/* Payment Information Section */}
      <View style={styles.sectionHeaderRow}>
        <Ionicons
          name="information-circle-outline"
          size={26}
          color="#E06C0E"
          style={styles.sectionIcon}
        />
        <Text style={styles.sectionHeader}>{t('paymentDetails.paymentInformation')}</Text>
        <View style={styles.sectionLine} />
      </View>

      {selectedOrder && (
        <View style={styles.orderInfoContainer}>
          <View style={styles.orderInfoRow}>
            <Text style={styles.orderInfoLabel}>{t('paymentCollections.customer')}:</Text>
            <Text style={styles.orderInfoValue}>
              {selectedOrder.customer_name || t('common.na')}
            </Text>
          </View>
          <View style={styles.orderInfoRow}>
            <Text style={styles.orderInfoLabel}>{t('paymentCollections.orderTotal')}:</Text>
            <Text style={styles.orderInfoValue}>
              ₹{parseFloat(selectedOrder.total || 0).toLocaleString('en-IN', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </Text>
          </View>
        </View>
      )}

      <View style={styles.inputContainer}>
        <Text style={styles.inputLabel}>
          {t('paymentCollections.amount')}<Text style={{ color: '#E06C0E', fontSize: 14 }}> *</Text>
        </Text>
        <TextInput
          style={[styles.input, errorAmount ? styles.inputError : null]}
          placeholder="0.00"
          placeholderTextColor="#9CA3AF"
          keyboardType="numeric"
          value={formData.amount}
          onChangeText={(value) => handleInputChange('amount', value)}
        />
        {errorAmount ? (
          <Text style={styles.errorText}>{errorAmount}</Text>
        ) : null}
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
  orderInfoContainer: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  orderInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  orderInfoLabel: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  orderInfoValue: {
    fontSize: 14,
    color: '#111827',
    fontWeight: '600',
  },
  inputError: {
    borderColor: '#EF4444',
  },
  errorText: {
    color: '#EF4444',
    fontSize: 12,
    marginTop: 4,
    marginLeft: 4,
  },
})

export default PaymentInformation





















