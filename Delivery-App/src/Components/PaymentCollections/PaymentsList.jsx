import React from 'react'
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native'
import Ionicons from 'react-native-vector-icons/Ionicons'
import PaymentCard from './PaymentCard'
import { useTranslation } from 'react-i18next'

const PaymentsList = ({
  payments = [],
  isLoading = false,
  error = null,
  onRefresh,
  onItemPress,
}) => {
  const { t } = useTranslation()

  return (
    <View>

      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#E06C0E" />
        </View>
      ) : null}

      {error && !isLoading ? (
        <View style={styles.emptyContainer}>
          <View style={styles.iconContainer}>
            <Ionicons
              name="alert-circle-outline"
              size={38}
              color="#E06C0E"
            />
          </View>
          <Text style={styles.errorText}>
            {t('paymentCollections.failedToLoad')}
          </Text>
          <TouchableOpacity onPress={onRefresh}>
            <Text style={styles.retryText}>{t('paymentCollections.retry')}</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {!isLoading && !error ? (
        payments.length > 0 ? (
          payments.map(item => (
            <PaymentCard
              key={item.id}
              item={item}
              onPress={onItemPress ? () => onItemPress(item) : undefined}
            />
          ))
        ) : (
          <View style={styles.emptyContainer}>
            <Ionicons name="wallet-outline" size={64} color="#D1D5DB" />
            <Text style={styles.emptyText}>{t('paymentCollections.noPaymentsFound')}</Text>
          </View>
        )
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  loadingContainer: {
    marginTop: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    alignItems: 'center',
    marginTop: 40,
  },
  emptyText: {
    fontSize: 16,
    color: '#9CA3AF',
    marginTop: 8,
  },
  iconContainer: {
    backgroundColor: '#FFF2E5',
    borderRadius: 50,
    padding: 14,
    marginBottom: 12,
  },
  errorText: {
    fontSize: 15,
    color: '#E06C0E',
    textAlign: 'center',
  },
  retryText: {
    backgroundColor: '#E06C0E',
    paddingVertical: 6,
    paddingHorizontal: 32,
    color: '#fff',
    marginTop: 16,
    borderRadius: 20,
    fontWeight: '600',
  },
})

export default PaymentsList


