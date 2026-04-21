import React, { useState } from 'react'
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native'
import Ionicons from 'react-native-vector-icons/Ionicons'
import PaymentRequestCard from './PaymentRequestCard'

const STATUSES = ['All', 'Pending', 'Approved', 'Rejected']

const PaymentRequestsList = ({
  requests = [],
  isLoading = false,
  error = null,
  onRefresh,
}) => {
  const [activeStatus, setActiveStatus] = useState('All')
  const [searchText, setSearchText] = useState('')

  const normalizedStatus = activeStatus.toLowerCase()

  let filteredRequests =
    activeStatus === 'All'
      ? requests
      : requests.filter(
          item => item.status?.toLowerCase() === normalizedStatus,
        )

  if (searchText.trim() !== '') {
    filteredRequests = filteredRequests.filter(item => {
      const search = searchText.toLowerCase()
      return (
        item.customerName?.toLowerCase().includes(search) ||
        item.invoiceNumber?.toLowerCase().includes(search) ||
        item.request_id?.toString().includes(search) ||
        item.order_id?.toString().includes(search)
      )
    })
  }

  return (
    <View>
      <View style={styles.statusFilters}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {STATUSES.map(status => (
            <TouchableOpacity
              key={status}
              style={[
                styles.statusBtn,
                activeStatus === status && styles.activeStatusBtn,
              ]}
              onPress={() => setActiveStatus(status)}>
              <Text
                style={[
                  styles.statusText,
                  activeStatus === status && styles.activeStatusText,
                ]}>
                {status}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <View style={styles.searchContainer}>
        <Ionicons
          name="search"
          size={20}
          color="#6B7280"
          style={styles.searchIcon}
        />
        <TextInput
          placeholder="Search by customer, invoice, or request ID"
          placeholderTextColor="#9CA3AF"
          style={styles.searchInput}
          value={searchText}
          onChangeText={text => setSearchText(text)}
        />
      </View>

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
            Failed to load payment requests. Please try again.
          </Text>
          <TouchableOpacity onPress={onRefresh}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {!isLoading && !error ? (
        filteredRequests.length > 0 ? (
          filteredRequests.map(item => (
            <PaymentRequestCard
              key={item.id}
              item={item}
            />
          ))
        ) : (
          <View style={styles.emptyContainer}>
            <Ionicons name="document-text-outline" size={64} color="#D1D5DB" />
            <Text style={styles.emptyText}>No payment requests found</Text>
          </View>
        )
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  statusFilters: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  statusBtn: {
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#E06C0E',
    marginRight: 10,
    marginTop: 5,
  },
  statusText: {
    fontSize: 13,
    color: '#E06C0E',
    fontWeight: '500',
  },
  activeStatusBtn: {
    backgroundColor: '#E06C0E',
  },
  activeStatusText: {
    color: '#fff',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#111827',
  },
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

export default PaymentRequestsList

