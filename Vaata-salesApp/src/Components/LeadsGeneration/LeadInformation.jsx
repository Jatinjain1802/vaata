import React from 'react'
import { useTranslation } from 'react-i18next'
import { View, Text, TextInput, StyleSheet } from 'react-native'
import Ionicons from 'react-native-vector-icons/Ionicons'

const LeadInformation = ({ formData, handleInputChange }) => {
  const { t } = useTranslation()
  return (
    <>
      {/* Lead Information Section */}
      <View style={styles.sectionHeaderRow}>
        <Ionicons
          name="person-outline"
          size={26}
          color="#E06C0E"
          style={styles.sectionIcon}
        />
        <Text style={styles.sectionHeader}>{t('leads.form.leadInfo')}</Text>
        <View style={styles.sectionLine} />
      </View>

      <View style={styles.inputContainer}>
        <Text style={styles.inputLabel}>
          {t('leads.form.leadName')}<Text style={{ color: '#E06C0E', fontSize: 14 }}> *</Text>
        </Text>
        <TextInput
          style={styles.input}
          placeholder={t('leads.form.enterLeadName')}
          placeholderTextColor="#9CA3AF"
          value={formData.person_name}
          onChangeText={(value) => handleInputChange('person_name', value)}
        />
      </View>

      <View style={styles.inputContainer}>
        <Text style={styles.inputLabel}>{t('leads.form.shopName')}</Text>
        <TextInput
          style={styles.input}
          placeholder={t('leads.form.enterShopName')}
          placeholderTextColor="#9CA3AF"
          value={formData.shop_name}
          onChangeText={(value) => handleInputChange('shop_name', value)}
        />
      </View>

      <View style={styles.inputContainer}>
        <Text style={styles.inputLabel}>{t('leads.form.industryType')}</Text>
        <TextInput
          style={styles.input}
          placeholder={t('leads.form.industryPlaceholder')}
          placeholderTextColor="#9CA3AF"
          value={formData.industry_type}
          onChangeText={(value) => handleInputChange('industry_type', value)}
        />
      </View>

      <View style={styles.row}>
        <View style={[styles.inputContainer, styles.halfWidth]}>
          <Text style={styles.inputLabel}>{t('leads.form.email')}</Text>
          <TextInput
            style={styles.input}
            placeholder={t('leads.form.emailPlaceholder')}
            placeholderTextColor="#9CA3AF"
            keyboardType="email-address"
            autoCapitalize="none"
            value={formData.email}
            onChangeText={(value) => handleInputChange('email', value)}
          />
        </View>
        <View style={[styles.inputContainer, styles.halfWidth]}>
          <Text style={styles.inputLabel}>
            {t('leads.form.phone')}<Text style={{ color: '#E06C0E', fontSize: 14 }}> *</Text>
          </Text>
          <TextInput
            style={styles.input}
            placeholder={t('leads.form.phonePlaceholder')}
            placeholderTextColor="#9CA3AF"
            keyboardType="phone-pad"
            value={formData.phone}
            onChangeText={(value) => handleInputChange('phone', value)}
          />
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
})

export default LeadInformation





















