import React from 'react'
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native'
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons'
import Ionicons from 'react-native-vector-icons/Ionicons'

const statusColors = {
  pending: '#F59E0B',
  approved: '#10B981',
  rejected: '#EF4444',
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

const getStatusLabel = status =>
  status ? status.charAt(0).toUpperCase() + status.slice(1) : 'Pending'

const PaymentRequestCard = ({ item }) => {
  const statusColor =
    statusColors[item.status?.toLowerCase()] || statusColors.pending
  const methodIcon = methodIcons[item.paymentMethod] || 'cash'

  const formatDate = (dateString) => {
    if (!dateString) return null
    try {
      return new Date(dateString).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    } catch {
      return null
    }
  }

  return (
    <TouchableOpacity style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.headerLeft}>
          <View style={styles.iconContainer}>
            <MaterialCommunityIcons name="file-document-outline" size={22} color="#E06C0E" />
          </View>
          <View style={styles.titleContainer}>
            <Text style={styles.customerName}>{item.customerName || item.customer_name || item.payer_name || 'N/A'}</Text>
            {item.order_uid || item.invoiceNumber ? (
              <Text style={styles.invoiceNumber}>{item.order_uid || item.invoiceNumber}</Text>
            ) : null}
            {item.request_id && (
              <Text style={styles.requestId}>Request ID: #{item.request_id}</Text>
            )}
          </View>
        </View>
        <Text style={styles.amountText}>{formatAmount(item.amount)}</Text>
      </View>

      <View style={styles.cardBody}>
        <View style={styles.infoRow}>
          <MaterialCommunityIcons
            name={methodIcon}
            size={18}
            color="#6B7280"
          />
          <Text style={styles.infoText}>
            {item.paymentMethod
              ? item.paymentMethod.charAt(0).toUpperCase() +
              item.paymentMethod.slice(1)
              : 'Cash'}
          </Text>
        </View>
        {item.payment_date && (
          <View style={styles.infoRow}>
            <Ionicons name="calendar-outline" size={16} color="#6B7280" />
            <Text style={styles.infoText}>
              Payment Date: {formatDate(item.payment_date)}
            </Text>
          </View>
        )}
        {item.notes ? (
          <View style={styles.infoRow}>
            <Ionicons name="document-text-outline" size={16} color="#6B7280" />
            <Text style={styles.infoText} numberOfLines={1}>
              {item.notes}
            </Text>
          </View>
        ) : null}
        {item.rejection_reason && (
          <View style={styles.infoRow}>
            <Ionicons name="close-circle-outline" size={16} color="#EF4444" />
            <Text style={[styles.infoText, styles.rejectionText]} numberOfLines={2}>
              Rejection: {item.rejection_reason}
            </Text>
          </View>
        )}
      </View>

      <View style={styles.cardFooter}>
        <View style={[styles.statusBadge, { backgroundColor: `${statusColor}1A` }]}>
          <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
          <Text style={[styles.statusText, { color: statusColor }]}>
            {getStatusLabel(item.status)}
          </Text>
        </View>
        <View style={styles.footerDates}>
          {item.created_at && (
            <Text style={styles.footerText}>
              {formatDate(item.created_at)}
            </Text>
          )}
        </View>
      </View>
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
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
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFF7ED',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  titleContainer: {
    flex: 1,
  },
  customerName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 2,
  },
  invoiceNumber: {
    fontSize: 13,
    color: '#6B7280',
  },
  requestId: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 2,
  },
  amountText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
  cardBody: {
    marginBottom: 14,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 13,
    color: '#4B5563',
    marginLeft: 8,
    flex: 1,
  },
  rejectionText: {
    color: '#EF4444',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    paddingTop: 12,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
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
  footerDates: {
    alignItems: 'flex-end',
  },
  footerText: {
    fontSize: 11,
    color: '#9CA3AF',
  },
})

export default PaymentRequestCard

