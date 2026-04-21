import React from 'react'
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons'
import Ionicons from 'react-native-vector-icons/Ionicons'
import { useTranslation } from 'react-i18next'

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

const highlightText = (text, searchQuery) => {
  if (!text) return null;
  const textStr = String(text);
  if (!searchQuery || !searchQuery.trim()) {
    return <Text>{textStr}</Text>;
  }

  const query = searchQuery.trim().toLowerCase();
  const textLower = textStr.toLowerCase();

  if (!textLower.includes(query)) {
    return <Text>{textStr}</Text>;
  }

  const parts = [];
  let lastIndex = 0;
  let index = textLower.indexOf(query, lastIndex);

  while (index !== -1) {
    if (index > lastIndex) {
      parts.push(
        <Text key={`text-${lastIndex}`}>{textStr.substring(lastIndex, index)}</Text>
      );
    }
    parts.push(
      <Text key={`highlight-${index}`} style={{ backgroundColor: '#FEF3C7', color: '#92400E', fontWeight: 'bold' }}>
        {textStr.substring(index, index + query.length)}
      </Text>
    );
    lastIndex = index + query.length;
    index = textLower.indexOf(query, lastIndex);
  }

  if (lastIndex < textStr.length) {
    parts.push(
      <Text key={`text-${lastIndex}`}>{textStr.substring(lastIndex)}</Text>
    );
  }

  return <Text>{parts}</Text>;
};

const PaymentCard = React.memo(({ item, onPress, searchText }) => {
  const navigation = useNavigation()
  const { t } = useTranslation()

  const getStatusLabel = status => {
    if (!status) return t('paymentCollections.pending')
    const s = status.toLowerCase()
    return s === 'pending' ? t('paymentCollections.pending') :
      s === 'approved' ? t('paymentCollections.approved') :
        s === 'rejected' ? t('paymentCollections.rejected') :
          status.charAt(0).toUpperCase() + status.slice(1)
  }

  // Handle both payment and request types
  const isRequest = item.type === 'request'
  const status = item.status?.toLowerCase() || (isRequest ? 'pending' : 'paid')
  const statusColor = isRequest
    ? (statusColors[status] || statusColors.pending)
    : statusColors.paid
  const methodIcon = methodIcons[item.paymentMethod] || 'cash'

  const handlePress = () => {
    if (onPress) {
      onPress(item)
    } else {
      navigation.navigate('PaymentDetail', { payment: item })
    }
  }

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
    <TouchableOpacity style={styles.card} onPress={handlePress}>
      <View style={styles.cardHeader}>
        <View style={styles.headerLeft}>
          <View style={styles.iconContainer}>
            <MaterialCommunityIcons name="account-cash" size={22} color="#E06C0E" />
          </View>
          <View style={styles.titleContainer}>
            <Text style={styles.customerName}>{highlightText(item.customerName || item.customer_name || item.payer_name || t('common.na'), searchText)}</Text>
            {item.invoiceNumber || item.order_uid ? (
              <Text style={styles.invoiceNumber}>{highlightText(item.order_uid || item.invoiceNumber, searchText)}</Text>
            ) : null}
            {item.payment_id && (
              <Text style={styles.paymentId}>{t('paymentDetails.paymentId')}: {highlightText(item.payment_id, searchText)}</Text>
            )}
            {item.request_id && (
              <Text style={styles.paymentId}>{t('paymentCollections.requestId')}: #{highlightText(item.request_id, searchText)}</Text>
            )}
            {isRequest && (
              <Text style={[styles.paymentId, { color: '#F59E0B' }]}>
                {t('paymentCollections.paymentRequest')}
              </Text>
            )}
          </View>
        </View>
        <Text style={styles.amountText}>{highlightText(formatAmount(item.amount), searchText)}</Text>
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
              ? item.paymentMethod.toLowerCase() === 'cash' ? t('paymentDetails.cash') :
                item.paymentMethod.charAt(0).toUpperCase() + item.paymentMethod.slice(1)
              : t('paymentDetails.cash')}
          </Text>
        </View>
        {item.payment_id ? (
          <View style={styles.infoRow}>
            <Ionicons name="pricetag-outline" size={16} color="#6B7280" />
            <Text style={styles.infoText}>{item.payment_id}</Text>
          </View>
        ) : null}
        {item.collected_by_name && (
          <View style={styles.infoRow}>
            <Ionicons name="person-outline" size={16} color="#6B7280" />
            <Text style={styles.infoText}>{t('paymentDetails.collectedBy')}: {item.collected_by_name}</Text>
          </View>
        )}
        {item.rejection_reason && (
          <View style={styles.infoRow}>
            <Ionicons name="close-circle-outline" size={16} color="#EF4444" />
            <Text style={[styles.infoText, { color: '#EF4444' }]} numberOfLines={2}>
              {t('paymentCollections.rejectedLabel')}: {item.rejection_reason}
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
      </View>

      <View style={styles.cardFooter}>
        <View style={[styles.statusBadge, { backgroundColor: `${statusColor}1A` }]}>
          <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
          <Text style={[styles.statusText, { color: statusColor }]}>
            {getStatusLabel(item.status)}
          </Text>
        </View>
        <View style={styles.footerDates}>
          {item.payment_date || item.collectedAt ? (
            <Text style={styles.footerText}>
              {formatDate(item.payment_date || item.collectedAt)}
            </Text>
          ) : null}
        </View>
      </View>
    </TouchableOpacity>
  )
}, (prevProps, nextProps) => {
  return prevProps.item.id === nextProps.item.id &&
    prevProps.item.status === nextProps.item.status &&
    prevProps.item.updated_at === nextProps.item.updated_at &&
    prevProps.searchText === nextProps.searchText;
});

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
  paymentId: {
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

export default PaymentCard


