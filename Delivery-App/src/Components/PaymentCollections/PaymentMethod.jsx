import React from 'react'
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native'
import Ionicons from 'react-native-vector-icons/Ionicons'
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons'
import { useTranslation } from 'react-i18next'

const PaymentMethod = ({ formData, handleInputChange }) => {
  const { t } = useTranslation()

  const paymentMethods = [
    { id: 'cash', label: t('paymentDetails.cash'), icon: 'cash' },
    { id: 'card', label: t('paymentCollections.card'), icon: 'credit-card' },
    { id: 'upi', label: t('paymentCollections.upi'), icon: 'cellphone-nfc' },
    { id: 'bank', label: t('paymentCollections.bankTransfer'), icon: 'bank' },
  ]

  return (
    <>
      {/* Payment Method Section */}
      <View style={styles.sectionHeaderRow}>
        <Ionicons
          name="card-outline"
          size={26}
          color="#E06C0E"
          style={styles.sectionIcon}
        />
        <Text style={styles.sectionHeader}>
          {t('paymentDetails.paymentMethod')}<Text style={{ color: '#E06C0E', fontSize: 14 }}> *</Text>
        </Text>
        <View style={styles.sectionLine} />
      </View>

      <View style={styles.inputContainer}>
        <View style={styles.methodGrid}>
          {paymentMethods.map((method) => (
            <TouchableOpacity
              key={method.id}
              style={[
                styles.methodCard,
                formData.paymentMethod === method.id && styles.methodCardActive,
              ]}
              onPress={() => handleInputChange('paymentMethod', method.id)}
            >
              <MaterialCommunityIcons
                name={method.icon}
                size={24}
                color={formData.paymentMethod === method.id ? '#E06C0E' : '#6B7280'}
              />
              <Text
                style={[
                  styles.methodLabel,
                  formData.paymentMethod === method.id && styles.methodLabelActive,
                ]}
              >
                {method.label}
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
  methodGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  methodCard: {
    width: '31%',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  methodCardActive: {
    borderColor: '#E06C0E',
    backgroundColor: '#FFF7ED',
  },
  methodLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 6,
    fontWeight: '500',
    textAlign: 'center',

  },
  methodLabelActive: {
    color: '#E06C0E',
    fontWeight: '600',
  },
})

export default PaymentMethod

