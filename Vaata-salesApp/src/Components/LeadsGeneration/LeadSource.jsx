import React, { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native'
import Ionicons from 'react-native-vector-icons/Ionicons'
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons'



const LeadSource = ({ formData, handleInputChange }) => {
  const { t } = useTranslation()
  const leadSources = useMemo(() => [
    { id: 'Website', label: t('leads.source.website'), icon: 'web' },
    { id: 'Referral', label: t('leads.source.referral'), icon: 'account-group' },
    { id: 'Social Media', label: t('leads.source.socialMedia'), icon: 'share-variant' },
    { id: 'Cold Call', label: t('leads.source.coldCall'), icon: 'phone' },
    { id: 'Event', label: t('leads.source.event'), icon: 'calendar' },
    { id: 'Other', label: t('leads.source.other'), icon: 'dots-horizontal' },
  ], [t])

  return (
    <>
      {/* Lead Source Section */}
      <View style={styles.sectionHeaderRow}>
        <Ionicons
          name="link-outline"
          size={26}
          color="#E06C0E"
          style={styles.sectionIcon}
        />
        <Text style={styles.sectionHeader}>
          {t('leads.form.leadSource')}<Text style={{ color: '#E06C0E', fontSize: 14 }}> *</Text>
        </Text>
        <View style={styles.sectionLine} />
      </View>

      <View style={styles.inputContainer}>
        <View style={styles.sourceGrid}>
          {leadSources.map((source) => (
            <TouchableOpacity
              key={source.id}
              style={[
                styles.sourceCard,
                formData.source === source.id && styles.sourceCardActive,
              ]}
              onPress={() => handleInputChange('source', source.id)}
            >
              <MaterialCommunityIcons
                name={source.icon}
                size={24}
                color={formData.source === source.id ? '#E06C0E' : '#6B7280'}
              />
              <Text
                style={[
                  styles.sourceLabel,
                  formData.source === source.id && styles.sourceLabelActive,
                ]}
              >
                {source.label}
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
  sourceGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  sourceCard: {
    width: '31%',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    marginBottom: 12,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  sourceCardActive: {
    borderColor: '#E06C0E',
    backgroundColor: '#FFF7ED',
  },
  sourceLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 6,
    fontWeight: '500',
    textAlign: 'center',
  },
  sourceLabelActive: {
    color: '#E06C0E',
    fontWeight: '600',
  },
})

export default LeadSource





















