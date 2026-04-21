import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { View, Text, TextInput, StyleSheet, TouchableOpacity } from 'react-native'
import Ionicons from 'react-native-vector-icons/Ionicons'
import DatePicker from 'react-native-date-picker'

const AdditionalDetails = ({ formData, handleInputChange }) => {
  const { t } = useTranslation()
  const [dateOpen, setDateOpen] = useState(false)

  return (
    <>
      {/* Additional Details Section */}
      <View style={styles.sectionHeaderRow}>
        <Ionicons
          name="document-text-outline"
          size={26}
          color="#E06C0E"
          style={styles.sectionIcon}
        />
        <Text style={styles.sectionHeader}>{t('leads.form.additionalDetails')}</Text>
        <View style={styles.sectionLine} />
      </View>

      <View style={styles.inputContainer}>
        <Text style={styles.inputLabel}>{t('leads.form.address')}</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder={t('leads.form.enterAddress')}
          placeholderTextColor="#9CA3AF"
          multiline
          numberOfLines={3}
          value={formData.address}
          onChangeText={(value) => handleInputChange('address', value)}
          textAlignVertical="top"
        />
      </View>

      <View style={styles.row}>
        <View style={[styles.inputContainer, styles.halfWidth]}>
          <Text style={styles.inputLabel}>{t('leads.form.city')}</Text>
          <TextInput
            style={styles.input}
            placeholder={t('leads.form.city')}
            placeholderTextColor="#9CA3AF"
            value={formData.city}
            onChangeText={(value) => handleInputChange('city', value)}
          />
        </View>
        <View style={[styles.inputContainer, styles.halfWidth]}>
          <Text style={styles.inputLabel}>{t('leads.form.state')}</Text>
          <TextInput
            style={styles.input}
            placeholder={t('leads.form.state')}
            placeholderTextColor="#9CA3AF"
            value={formData.state}
            onChangeText={(value) => handleInputChange('state', value)}
          />
        </View>
      </View>

      <View style={styles.row}>
        <View style={[styles.inputContainer, styles.halfWidth]}>
          <Text style={styles.inputLabel}>{t('leads.form.postalCode')}</Text>
          <TextInput
            style={styles.input}
            placeholder={t('leads.form.postalCodePlaceholder')}
            placeholderTextColor="#9CA3AF"
            keyboardType="number-pad"
            value={formData.postal_code}
            onChangeText={(value) => handleInputChange('postal_code', value)}
          />
        </View>
        <View style={[styles.inputContainer, styles.halfWidth]}>
          <Text style={styles.inputLabel}>{t('leads.form.country')}</Text>
          <TextInput
            style={styles.input}
            placeholder={t('leads.form.country')}
            placeholderTextColor="#9CA3AF"
            value={formData.country}
            onChangeText={(value) => handleInputChange('country', value)}
          />
        </View>
      </View>

      <View style={styles.inputContainer}>
        <Text style={styles.inputLabel}>{t('leads.form.nextFollowUpDate')}</Text>
        <TouchableOpacity
          style={styles.dateInput}
          onPress={() => setDateOpen(true)}
        >
          <Text style={{ color: formData.next_followup_date ? '#111827' : '#9CA3AF' }}>
            {formData.next_followup_date
              ? new Date(formData.next_followup_date).toDateString() // Consider localizing this date too
              : t('leads.form.selectDate')}
          </Text>
          <Ionicons name="calendar-outline" size={20} color="#6B7280" />
        </TouchableOpacity>
        <DatePicker
          modal
          open={dateOpen}
          date={formData.next_followup_date ? new Date(formData.next_followup_date) : new Date()}
          mode="date"
          onConfirm={(date) => {
            setDateOpen(false)
            handleInputChange('next_followup_date', date)
          }}
          onCancel={() => {
            setDateOpen(false)
          }}
        />
      </View>

      <View style={styles.inputContainer}>
        <Text style={styles.inputLabel}>{t('leads.form.notes')}</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder={t('leads.form.notesPlaceholder')}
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
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  halfWidth: {
    width: '48%',
  },
  dateInput: {
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
})

export default AdditionalDetails





















