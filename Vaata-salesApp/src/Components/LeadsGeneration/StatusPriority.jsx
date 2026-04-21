import React, { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native'
import Ionicons from 'react-native-vector-icons/Ionicons'



const StatusPriority = ({ formData, handleInputChange }) => {
  const { t } = useTranslation()

  const leadStatuses = useMemo(() => [
    { id: 'new', label: t('leads.status.new'), color: '#2196F3' },
    { id: 'contacted', label: t('leads.status.contacted'), color: '#FF9800' },
    { id: 'converted', label: t('leads.status.converted'), color: '#4CAF50' },
    { id: 'lost', label: t('leads.status.lost'), color: '#F44336' },
  ], [t])

  const priorities = useMemo(() => [
    { id: 'low', label: t('leads.priority.low'), color: '#9E9E9E' },
    { id: 'medium', label: t('leads.priority.medium'), color: '#FF9800' },
    { id: 'high', label: t('leads.priority.high'), color: '#F44336' },
  ], [t])

  return (
    <>
      {/* Status & Priority Section */}
      <View style={styles.sectionHeaderRow}>
        <Ionicons
          name="flag-outline"
          size={26}
          color="#E06C0E"
          style={styles.sectionIcon}
        />
        <Text style={styles.sectionHeader}>{t('leads.form.statusPriority')}</Text>
        <View style={styles.sectionLine} />
      </View>

      <View style={styles.inputContainer}>
        <Text style={styles.inputLabel}>{t('leads.form.status')}</Text>
        <View style={styles.statusContainer}>
          {leadStatuses.map((status) => (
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

      <View style={styles.inputContainer}>
        <Text style={styles.inputLabel}>{t('leads.form.priority')}</Text>
        <View style={styles.priorityContainer}>
          {priorities.map((priority) => (
            <TouchableOpacity
              key={priority.id}
              style={[
                styles.priorityChip,
                formData.priority === priority.id && {
                  backgroundColor: `${priority.color}20`,
                  borderColor: priority.color,
                },
              ]}
              onPress={() => handleInputChange('priority', priority.id)}
            >
              <Text
                style={[
                  styles.priorityLabel,
                  formData.priority === priority.id && { color: priority.color, fontWeight: '600' },
                ]}
              >
                {priority.label}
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
  inputLabel: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 6,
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
    borderWidth: 2,
    borderColor: 'transparent',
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
  priorityContainer: {
    flexDirection: 'row',
  },
  priorityChip: {
    backgroundColor: '#F3F4F6',
    borderRadius: 20,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderWidth: 2,
    borderColor: 'transparent',
    marginRight: 8,
  },
  priorityLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
})

export default StatusPriority





















