import React, { useLayoutEffect } from 'react'
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Linking,
} from 'react-native'
import { useNavigation, useRoute } from '@react-navigation/native'
import Ionicons from 'react-native-vector-icons/Ionicons'
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons'
import { useTranslation } from 'react-i18next'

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
  const statusMap = {
    new: '#2196F3',
    contacted: '#FF9800',
    qualified: '#4CAF50',
    lost: '#F44336',
  }
  return statusMap[status] || '#6B7280'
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

export default function LeadDetailScreen() {
  const navigation = useNavigation()
  const route = useRoute()
  const { t } = useTranslation()
  const { lead } = route.params || {}

  useLayoutEffect(() => {
    if (lead) {
      navigation.setOptions({
        headerRight: () => (
          <TouchableOpacity onPress={() => navigation.navigate('LeadsGeneration', { editLead: lead })} style={{ marginRight: 15 }}>
            <Ionicons name="create-outline" size={24} color="#000" />
          </TouchableOpacity>
        ),
      });
    }
  }, [navigation, lead]);
  if (!lead) {

    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>{t('leads.detail.noData')}</Text>
      </View>
    )
  }

  const statusColor = getStatusColor(lead.status)

  const handleCall = () => {
    if (lead.phone) {
      Linking.openURL(`tel:${lead.phone.replace(/[^0-9+]/g, '')}`)
    }
  }

  const handleEmail = () => {
    if (lead.email) {
      Linking.openURL(`mailto:${lead.email}`)
    }
  }

  const formatDate = (dateString) => {
    if (!dateString) return t('leads.detail.na')
    const date = new Date(dateString)
    // Using default locale (undefined) to respect user's device/browser settings
    return date.toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  }

  const formatTime = (dateString) => {
    if (!dateString) return t('leads.detail.na')
    const date = new Date(dateString)
    return date.toLocaleTimeString(undefined, {
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Header Section */}
        <View style={styles.headerSection}>
          <View style={styles.iconContainer}>
            <Ionicons name="person" size={32} color="#E06C0E" />
          </View>
          <View style={styles.headerInfo}>
            <Text style={styles.leadName}>{lead.person_name || t('leads.detail.na')}</Text>
            {lead.shop_name && (
              <Text style={styles.companyName}>{lead.shop_name}</Text>
            )}
            <View
              style={[
                styles.statusBadge,
                { backgroundColor: `${statusColor}20` },
              ]}>
              <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
              <Text style={[styles.statusBadgeText, { color: statusColor }]}>
                {t(`leads.status.${(lead.status || 'new').toLowerCase()}`)}
              </Text>
            </View>
          </View>
        </View>

        {/* Quick Actions */}
        <View style={styles.quickActions}>
          {lead.phone && (
            <TouchableOpacity style={styles.quickActionBtn} onPress={handleCall}>
              <Ionicons name="call" size={20} color="#E06C0E" />
              <Text style={styles.quickActionText}>{t('leads.detail.call')}</Text>
            </TouchableOpacity>
          )}
          {lead.email && (
            <TouchableOpacity
              style={styles.quickActionBtn}
              onPress={handleEmail}>
              <Ionicons name="mail" size={20} color="#E06C0E" />
              <Text style={styles.quickActionText}>{t('leads.detail.email')}</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Contact Information Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <Ionicons
              name="information-circle-outline"
              size={28}
              color="#E06C0E"
              style={styles.sectionIcon}
            />
            <Text style={styles.sectionHeader}>{t('leads.detail.contactInfo')}</Text>
            <View style={styles.sectionLine} />
          </View>

          <View style={styles.detailCard}>
            {lead.phone && (
              <View style={styles.detailRow}>
                <Ionicons name="call-outline" size={20} color="#E06C0E" />
                <View style={styles.detailContent}>
                  <Text style={styles.detailLabel}>{t('leads.detail.phone')}</Text>
                  <Text style={styles.detailValue}>{lead.phone}</Text>
                </View>
              </View>
            )}

            {lead.email && (
              <View style={styles.detailRow}>
                <Ionicons name="mail-outline" size={20} color="#E06C0E" />
                <View style={styles.detailContent}>
                  <Text style={styles.detailLabel}>{t('leads.detail.emailAddr')}</Text>
                  <Text style={styles.detailValue}>{lead.email}</Text>
                </View>
              </View>
            )}

            {lead.shop_name && (
              <View style={styles.detailRow}>
                <Ionicons name="business-outline" size={20} color="#E06C0E" />
                <View style={styles.detailContent}>
                  <Text style={styles.detailLabel}>{t('leads.detail.shopName')}</Text>
                  <Text style={styles.detailValue}>{lead.shop_name}</Text>
                </View>
              </View>
            )}

            {lead.gst_number && (
              <View style={styles.detailRow}>
                <Ionicons name="receipt-outline" size={20} color="#E06C0E" />
                <View style={styles.detailContent}>
                  <Text style={styles.detailLabel}>{t('leads.detail.gst')}</Text>
                  <Text style={styles.detailValue}>{lead.gst_number}</Text>
                </View>
              </View>
            )}
          </View>
        </View>

        {/* Lead Details Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <Ionicons
              name="list-outline"
              size={28}
              color="#E06C0E"
              style={styles.sectionIcon}
            />
            <Text style={styles.sectionHeader}>{t('leads.detail.leadDetails')}</Text>
            <View style={styles.sectionLine} />
          </View>

          <View style={styles.metaGrid}>
            <View style={styles.metaCard}>
              <MaterialCommunityIcons
                name={getSourceIcon(lead.source)}
                size={24}
                color="#E06C0E"
              />
              <Text style={styles.metaLabel}>{t('leads.detail.source')}</Text>
              <Text style={styles.metaValue}>
                {getLocalizedSource(lead.source, t)}
              </Text>
            </View>

            <View style={styles.metaCard}>
              <MaterialCommunityIcons
                name="factory"
                size={24}
                color="#E06C0E"
              />
              <Text style={styles.metaLabel}>{t('leads.detail.industry')}</Text>
              <Text style={styles.metaValue}>
                {lead.industry_type || t('leads.detail.na')}
              </Text>
            </View>
          </View>
        </View>

        {/* Follow Up Section */}
        {(lead.next_followup_date || lead.followup_status) && (
          <View style={styles.section}>
            <View style={styles.sectionHeaderRow}>
              <Ionicons
                name="calendar-number-outline"
                size={28}
                color="#E06C0E"
                style={styles.sectionIcon}
              />
              <Text style={styles.sectionHeader}>{t('leads.detail.followUp')}</Text>
              <View style={styles.sectionLine} />
            </View>
            <View style={styles.detailCard}>
              {lead.next_followup_date && (
                <View style={styles.detailRow}>
                  <Ionicons name="calendar-outline" size={20} color="#E06C0E" />
                  <View style={styles.detailContent}>
                    <Text style={styles.detailLabel}>{t('leads.detail.nextFollowUp')}</Text>
                    <Text style={styles.detailValue}>{formatDate(lead.next_followup_date)}</Text>
                  </View>
                </View>
              )}
              {lead.followup_status && (
                <View style={styles.detailRow}>
                  <Ionicons name="stats-chart-outline" size={20} color="#E06C0E" />
                  <View style={styles.detailContent}>
                    <Text style={styles.detailLabel}>{t('leads.detail.status')}</Text>
                    <Text style={styles.detailValue}>{lead.followup_status}</Text>
                  </View>
                </View>
              )}
            </View>
          </View>
        )}

        {/* Additional Information Section */}
        {(lead.notes || lead.address || lead.city) && (
          <View style={styles.section}>
            <View style={styles.sectionHeaderRow}>
              <Ionicons
                name="document-text-outline"
                size={28}
                color="#E06C0E"
                style={styles.sectionIcon}
              />
              <Text style={styles.sectionHeader}>{t('leads.detail.additionalInfo')}</Text>
              <View style={styles.sectionLine} />
            </View>

            <View style={styles.detailCard}>
              {(lead.address || lead.city || lead.state) && (
                <View style={styles.detailRow}>
                  <Ionicons name="location-outline" size={20} color="#E06C0E" />
                  <View style={styles.detailContent}>
                    <Text style={styles.detailLabel}>{t('leads.detail.address')}</Text>
                    <Text style={styles.detailValue}>
                      {[lead.address, lead.city, lead.state, lead.postal_code, lead.country]
                        .filter(Boolean)
                        .join(', ')}
                    </Text>
                  </View>
                </View>
              )}

              {lead.notes && (
                <View style={styles.detailRow}>
                  <Ionicons name="document-outline" size={20} color="#E06C0E" />
                  <View style={styles.detailContent}>
                    <Text style={styles.detailLabel}>{t('leads.detail.notes')}</Text>
                    <Text style={styles.detailValue}>{lead.notes}</Text>
                  </View>
                </View>
              )}
            </View>
          </View>
        )}

        {/* Timestamp Information */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <Ionicons
              name="time-outline"
              size={28}
              color="#E06C0E"
              style={styles.sectionIcon}
            />
            <Text style={styles.sectionHeader}>{t('leads.detail.timeline')}</Text>
            <View style={styles.sectionLine} />
          </View>

          <View style={styles.detailCard}>
            {lead.created_at && (
              <View style={styles.detailRow}>
                <Ionicons name="calendar-outline" size={20} color="#E06C0E" />
                <View style={styles.detailContent}>
                  <Text style={styles.detailLabel}>{t('leads.detail.createdDate')}</Text>
                  <Text style={styles.detailValue}>
                    {formatDate(lead.created_at)}
                  </Text>
                </View>
              </View>
            )}

            {lead.created_at && (
              <View style={styles.detailRow}>
                <Ionicons name="time-outline" size={20} color="#E06C0E" />
                <View style={styles.detailContent}>
                  <Text style={styles.detailLabel}>{t('leads.detail.createdTime')}</Text>
                  <Text style={styles.detailValue}>
                    {formatTime(lead.created_at)}
                  </Text>
                </View>
              </View>
            )}
          </View>
        </View>
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9f9f9',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  headerSection: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  iconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FFF7ED',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  headerInfo: {
    flex: 1,
  },
  leadName: {
    fontSize: 22,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  companyName: {
    fontSize: 16,
    color: '#6B7280',
    marginBottom: 8,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  statusBadgeText: {
    fontSize: 14,
    fontWeight: '600',
  },
  quickActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 16,
  },
  quickActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    marginHorizontal: 6,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  quickActionText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginLeft: 8,
  },
  section: {
    marginBottom: 20,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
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
  detailCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  detailContent: {
    flex: 1,
    marginLeft: 12,
  },
  detailLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
    fontWeight: '500',
  },
  detailValue: {
    fontSize: 16,
    color: '#111827',
    fontWeight: '500',
  },
  metaGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  metaCard: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginHorizontal: 6,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  priorityDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    marginBottom: 8,
  },
  metaLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 8,
    fontWeight: '500',
  },
  metaValue: {
    fontSize: 16,
    color: '#111827',
    fontWeight: '600',
    marginTop: 4,
  },
  errorText: {
    fontSize: 16,
    color: '#F44336',
    textAlign: 'center',
    marginTop: 50,
  },
})

