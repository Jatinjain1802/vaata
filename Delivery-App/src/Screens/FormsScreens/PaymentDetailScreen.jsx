import React from 'react'
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
} from 'react-native'
import { useNavigation, useRoute } from '@react-navigation/native'
import Ionicons from 'react-native-vector-icons/Ionicons'
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons'
import { useTranslation } from 'react-i18next';

const statusColors = {
  pending: '#E06C0E',
  'partially paid': '#2196F3',
  paid: '#4CAF50',
  overdue: '#F44336',
}

const methodIcons = {
  cash: 'cash',
  card: 'credit-card-outline',
  bank: 'bank-transfer',
  upi: 'cellphone-nfc',
}

const formatAmount = amount => {
  if (!amount) return '₹0.00'
  const parsed = Number(amount)
  if (Number.isNaN(parsed)) return `₹${amount}`
  return `₹${parsed.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

const PaymentDetailScreen = () => {
  const navigation = useNavigation()
  const route = useRoute()
  const { payment } = route.params || {}
  const { t } = useTranslation()

  const formatDate = dateString => {
    if (!dateString) return t('common.na')
    try {
      const date = new Date(dateString)
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    } catch (error) {
      return t('common.na')
    }
  }

  const formatDateTime = dateString => {
    if (!dateString) return t('common.na')
    try {
      const date = new Date(dateString)
      return date.toLocaleString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    } catch (error) {
      return t('common.na')
    }
  }

  const getStatusLabel = status => {
    if (!status) return t('paymentCollections.pending')
    const s = status.toLowerCase()
    return s === 'pending' ? t('paymentCollections.pending') :
      s === 'approved' ? t('paymentCollections.approved') :
        s === 'rejected' ? t('paymentCollections.rejected') :
          status.charAt(0).toUpperCase() + status.slice(1)
  }

  if (!payment) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>{t('paymentDetails.noPaymentData')}</Text>
      </View>
    )
  }

  const statusColor =
    statusColors[payment.status?.toLowerCase()] || statusColors.pending
  const methodIcon = methodIcons[payment.paymentMethod] || 'cash'

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Header Section */}
        <View style={styles.headerSection}>
          <View style={styles.iconContainer}>
            <MaterialCommunityIcons
              name="account-cash"
              size={32}
              color="#E06C0E"
            />
          </View>
          <View style={styles.headerInfo}>
            <Text style={styles.customerName}>
              {payment.customerName || payment.customer_name || payment.payer_name || t('common.na')}
            </Text>
            {(payment.order_uid || payment.invoiceNumber) && (
              <Text style={styles.invoiceNumber}>{payment.order_uid || payment.invoiceNumber}</Text>
            )}
            <View
              style={[
                styles.statusBadge,
                { backgroundColor: `${statusColor}1A` },
              ]}>
              <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
              <Text style={[styles.statusBadgeText, { color: statusColor }]}>
                {getStatusLabel(payment.status)}
              </Text>
            </View>
          </View>
        </View>

        {/* Amount Card */}
        <View style={styles.amountCard}>
          <Text style={styles.amountLabel}>{t('paymentDetails.paymentAmount')}</Text>
          <Text style={styles.amountValue}>{formatAmount(payment.amount)}</Text>
        </View>

        {/* Payment Information Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <Ionicons
              name="information-circle-outline"
              size={28}
              color="#E06C0E"
              style={styles.sectionIcon}
            />
            <Text style={styles.sectionHeader}>{t('paymentDetails.paymentInformation')}</Text>
            <View style={styles.sectionLine} />
          </View>

          <View style={styles.detailCard}>
            <View style={styles.detailRow}>
              <MaterialCommunityIcons
                name={methodIcon}
                size={20}
                color="#E06C0E"
              />
              <View style={styles.detailContent}>
                <Text style={styles.detailLabel}>{t('paymentDetails.paymentMethod')}</Text>
                <Text style={styles.detailValue}>
                  {payment.paymentMethod
                    ? payment.paymentMethod.charAt(0).toUpperCase() +
                    payment.paymentMethod.slice(1)
                    : t('paymentDetails.cash')}
                </Text>
              </View>
            </View>

            {payment.payment_id && (
              <View style={styles.detailRow}>
                <Ionicons name="receipt-outline" size={20} color="#E06C0E" />
                <View style={styles.detailContent}>
                  <Text style={styles.detailLabel}>{t('paymentDetails.paymentId')}</Text>
                  <Text style={styles.detailValue}>{payment.payment_id}</Text>
                </View>
              </View>
            )}

            {payment.order_id && (
              <View style={styles.detailRow}>
                <Ionicons name="document-outline" size={20} color="#E06C0E" />
                <View style={styles.detailContent}>
                  <Text style={styles.detailLabel}>{t('paymentDetails.orderId')}</Text>
                  <Text style={styles.detailValue}>{payment.order_uid || `#${payment.order_id}`}</Text>
                </View>
              </View>
            )}

            {payment.collected_by_name && (
              <View style={styles.detailRow}>
                <Ionicons name="person-outline" size={20} color="#E06C0E" />
                <View style={styles.detailContent}>
                  <Text style={styles.detailLabel}>{t('paymentDetails.collectedBy')}</Text>
                  <Text style={styles.detailValue}>{payment.collected_by_name}</Text>
                </View>
              </View>
            )}
          </View>
        </View>

        {/* Dates Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <Ionicons
              name="calendar-outline"
              size={28}
              color="#E06C0E"
              style={styles.sectionIcon}
            />
            <Text style={styles.sectionHeader}>{t('paymentDetails.importantDates')}</Text>
            <View style={styles.sectionLine} />
          </View>

          <View style={styles.detailCard}>
            {payment.dueDate && (
              <View style={styles.detailRow}>
                <Ionicons name="time-outline" size={20} color="#E06C0E" />
                <View style={styles.detailContent}>
                  <Text style={styles.detailLabel}>{t('paymentDetails.dueDate')}</Text>
                  <Text style={styles.detailValue}>
                    {formatDate(payment.dueDate)}
                  </Text>
                </View>
              </View>
            )}

            {payment.payment_date && (
              <View style={styles.detailRow}>
                <Ionicons name="calendar-outline" size={20} color="#E06C0E" />
                <View style={styles.detailContent}>
                  <Text style={styles.detailLabel}>{t('paymentDetails.paymentDate')}</Text>
                  <Text style={styles.detailValue}>
                    {formatDate(payment.payment_date)}
                  </Text>
                </View>
              </View>
            )}

            {payment.collectedAt && (
              <View style={styles.detailRow}>
                <Ionicons name="checkmark-circle-outline" size={20} color="#E06C0E" />
                <View style={styles.detailContent}>
                  <Text style={styles.detailLabel}>{t('paymentDetails.collectedDate')}</Text>
                  <Text style={styles.detailValue}>
                    {formatDateTime(payment.collectedAt)}
                  </Text>
                </View>
              </View>
            )}

            {payment.created_at && (
              <View style={styles.detailRow}>
                <Ionicons name="time-outline" size={20} color="#E06C0E" />
                <View style={styles.detailContent}>
                  <Text style={styles.detailLabel}>{t('paymentDetails.createdAt')}</Text>
                  <Text style={styles.detailValue}>
                    {formatDateTime(payment.created_at)}
                  </Text>
                </View>
              </View>
            )}
          </View>
        </View>

        {/* Payment Proof Section */}
        {payment.payment_proof && (
          <View style={styles.section}>
            <View style={styles.sectionHeaderRow}>
              <Ionicons
                name="image-outline"
                size={28}
                color="#E06C0E"
                style={styles.sectionIcon}
              />
              <Text style={styles.sectionHeader}>{t('paymentDetails.paymentProof')}</Text>
              <View style={styles.sectionLine} />
            </View>

            <View style={styles.detailCard}>
              <Image
                source={{ uri: payment.payment_proof }}
                style={styles.proofImage}
                resizeMode="contain"
              />
            </View>
          </View>
        )}

        {/* Additional Information Section */}
        {payment.notes && (
          <View style={styles.section}>
            <View style={styles.sectionHeaderRow}>
              <Ionicons
                name="document-text-outline"
                size={28}
                color="#E06C0E"
                style={styles.sectionIcon}
              />
              <Text style={styles.sectionHeader}>{t('paymentDetails.additionalNotes')}</Text>
              <View style={styles.sectionLine} />
            </View>

            <View style={styles.detailCard}>
              <View style={styles.detailRow}>
                <Ionicons name="document-outline" size={20} color="#E06C0E" />
                <View style={styles.detailContent}>
                  <Text style={styles.detailLabel}>{t('paymentDetails.notes')}</Text>
                  <Text style={styles.detailValue}>{payment.notes}</Text>
                </View>
              </View>
            </View>
          </View>
        )}

        {/* Status Information */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <Ionicons
              name="flag-outline"
              size={28}
              color="#E06C0E"
              style={styles.sectionIcon}
            />
            <Text style={styles.sectionHeader}>{t('paymentDetails.statusInformation')}</Text>
            <View style={styles.sectionLine} />
          </View>

          <View style={styles.detailCard}>
            <View style={styles.detailRow}>
              <View
                style={[styles.statusIndicator, { backgroundColor: statusColor }]}
              />
              <View style={styles.detailContent}>
                <Text style={styles.detailLabel}>{t('paymentDetails.currentStatus')}</Text>
                <Text style={[styles.detailValue, { color: statusColor }]}>
                  {getStatusLabel(payment.status)}
                </Text>
              </View>
            </View>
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
  customerName: {
    fontSize: 22,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  invoiceNumber: {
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
  amountCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  amountLabel: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 8,
    fontWeight: '500',
  },
  amountValue: {
    fontSize: 32,
    fontWeight: '700',
    color: '#111827',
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
  statusIndicator: {
    width: 20,
    height: 20,
    borderRadius: 10,
    marginTop: 2,
  },
  errorText: {
    fontSize: 16,
    color: '#F44336',
    textAlign: 'center',
    marginTop: 50,
  },
  proofImage: {
    width: '100%',
    height: 300,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
  },
})

export default PaymentDetailScreen

