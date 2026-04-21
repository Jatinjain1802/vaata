import React from 'react'
import { useTranslation } from 'react-i18next'
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native'
import Ionicons from 'react-native-vector-icons/Ionicons'
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons'

const getSourceIcon = (source) => {
  const normalizedSource = source?.toLowerCase() || ''
  const sourceMap = {
    'website': 'web',
    'referral': 'account-group',
    'social media': 'share-variant',
    'social': 'share-variant',
    'cold call': 'phone',
    'cold': 'phone',
    'event': 'calendar',
    'other': 'dots-horizontal',
  }
  return sourceMap[normalizedSource] || 'dots-horizontal'
}

const getStatusColor = (status) => {
  const normalizedStatus = status?.toLowerCase();
  const statusMap = {
    new: '#2196F3',
    contacted: '#FF9800',
    converted: '#4CAF50',
    lost: '#F44336',
  }
  return statusMap[normalizedStatus] || '#6B7280'
}

const getPriorityColor = (priority) => {
  const priorityMap = {
    low: '#9E9E9E',
    medium: '#FF9800',
    high: '#F44336',
  }
  return priorityMap[priority] || '#6B7280'
}

const getLocalizedSource = (source, t) => {
  if (!source) return t('leads.detail.na')
  const map = {
    'website': 'website',
    'referral': 'referral',
    'social media': 'socialMedia',
    'social': 'socialMedia',
    'cold call': 'coldCall',
    'cold': 'coldCall',
    'event': 'event',
    'other': 'other'
  }
  const key = map[source.toLowerCase()]
  return key ? t(`leads.source.${key}`) : source
}

const LeadCard = ({ item, onPress, searchText, highlightText = (text) => <Text>{text}</Text> }) => {
  const { t } = useTranslation()
  const statusColor = getStatusColor(item.status)
  const priorityColor = getPriorityColor(item.priority)

  return (
    <TouchableOpacity style={styles.card} onPress={onPress}>
      <View style={styles.cardHeader}>
        <View style={styles.headerLeft}>
          <View style={styles.iconContainer}>
            <Ionicons name="person" size={20} color="#E06C0E" />
          </View>
          <View style={styles.nameContainer}>
            <Text style={styles.leadName}>
              {highlightText(item.person_name || t('leads.detail.na'), searchText)}
            </Text>
            {item.shop_name && (
              <Text style={styles.companyName}>
                {highlightText(item.shop_name, searchText)}
              </Text>
            )}
          </View>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: `${statusColor}20` }]}>
          <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
          <Text style={[styles.statusText, { color: statusColor }]}>
            {t(`leads.status.${(item.status || 'new').toLowerCase()}`)}
          </Text>
        </View>
      </View>

      <View style={styles.cardBody}>
        {item.phone && (
          <View style={styles.infoRow}>
            <Ionicons name="call-outline" size={16} color="#6B7280" />
            <Text style={styles.infoText}>
              {highlightText(item.phone, searchText)}
            </Text>
          </View>
        )}
        {item.email && (
          <View style={styles.infoRow}>
            <Ionicons name="mail-outline" size={16} color="#6B7280" />
            <Text style={styles.infoText}>
              {highlightText(item.email, searchText)}
            </Text>
          </View>
        )}
        {item.source && (
          <View style={styles.infoRow}>
            <MaterialCommunityIcons
              name={getSourceIcon(item.source)}
              size={16}
              color="#6B7280"
            />
            <Text style={styles.infoText}>
              {getLocalizedSource(item.source, t)}
            </Text>
          </View>
        )}
      </View>

      <View style={styles.cardFooter}>
        <View style={[styles.priorityBadge, { borderColor: priorityColor }]}>
          <Text style={[styles.priorityText, { color: priorityColor }]}>
            {t(`leads.priority.${(item.priority || 'medium').toLowerCase()}`)}
          </Text>
        </View>
        {item.created_at && (
          <Text style={styles.dateText}>
            {new Date(item.created_at).toLocaleDateString(undefined)}
          </Text>
        )}
      </View>
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFF7ED',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  nameContainer: {
    flex: 1,
  },
  leadName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 2,
  },
  companyName: {
    fontSize: 14,
    color: '#6B7280',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  cardBody: {
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    color: '#6B7280',
    marginLeft: 8,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  priorityBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
  },
  priorityText: {
    fontSize: 12,
    fontWeight: '600',
  },
  dateText: {
    fontSize: 12,
    color: '#9CA3AF',
  },
})

export default LeadCard

