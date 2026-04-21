import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react'
import {
  Animated,
  Dimensions,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ActivityIndicator,
  TextInput,
  FlatList,
  Modal,
} from 'react-native'
import { useFocusEffect } from '@react-navigation/native'
import { io } from 'socket.io-client'
import { useQueryClient } from '@tanstack/react-query'
import Ionicons from 'react-native-vector-icons/Ionicons'
import AddPayment from '../../Components/PaymentCollections/AddPayment'
import PaymentCard from '../../Components/PaymentCollections/PaymentCard'
import { usePayments } from '../../Components/PaymentCollections/usePayments'
import { API } from '../../Config/api'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { getPaymentProofUrl, getPaymentStats } from '../../services/paymentService'
import { useTranslation } from 'react-i18next'
import PaymentFilterModal from '../../Components/PaymentCollections/PaymentFilterModal'

const { width } = Dimensions.get('window')
const TAB_WIDTH = (width - 32) / 2

const statuses = ['All', 'Pending', 'Approved', 'Rejected']

const PaymentCollections = ({ navigation }) => {
  const [toggleTab, setToggleTab] = useState('Payments')
  const [activeStatus, setActiveStatus] = useState('All')
  const [searchText, setSearchText] = useState('')
  const [debouncedSearchText, setDebouncedSearchText] = useState('')
  const [agentId, setAgentId] = useState(null)

  // Filtering State
  const [dateFilter, setDateFilter] = useState('All')
  const [fromDate, setFromDate] = useState(null)
  const [toDate, setToDate] = useState(null)
  const [sortBy, setSortBy] = useState('created_at')
  const [sortOrder, setSortOrder] = useState('desc')
  const [filterModalVisible, setFilterModalVisible] = useState(false)

  const indicatorAnim = useRef(new Animated.Value(0)).current
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [stats, setStats] = useState({ totalRequests: 0, totalAmount: 0 });

  // Debouncing search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchText(searchText);
    }, 500);
    return () => clearTimeout(timer);
  }, [searchText]);

  const filters = useMemo(() => {
    const params = {
      status: activeStatus,
      search: debouncedSearchText,
      limit: 10,
      sortBy,
      sortOrder
    };

    if (fromDate && toDate) {
      params.startDate = fromDate.toISOString().split('T')[0];
      params.endDate = toDate.toISOString().split('T')[0];
    } else if (dateFilter !== 'All') {
      const now = new Date();
      const today = now.toISOString().split('T')[0];
      if (dateFilter === 'Today') {
        params.startDate = today;
        params.endDate = today;
      } else if (dateFilter === 'Yesterday') {
        const y = new Date(now);
        y.setDate(y.getDate() - 1);
        params.startDate = y.toISOString().split('T')[0];
        params.endDate = y.toISOString().split('T')[0];
      } else if (dateFilter === 'This Month') {
        const start = new Date(now.getFullYear(), now.getMonth(), 1);
        params.startDate = start.toISOString().split('T')[0];
        params.endDate = today;
      }
    }

    return params;
  }, [activeStatus, debouncedSearchText, dateFilter, fromDate, toDate, sortBy, sortOrder]);
  const fetchStats = async (signal) => {
    try {
      const statsData = await getPaymentStats(filters, signal);
      if (statsData) {
        setStats({
          totalRequests: statsData.total_requests || 0,
          totalAmount: statsData.total_amount || 0
        });
      }
    } catch (error) {
      if (error.name === 'AbortError' || error.message === 'canceled') return;
      console.log('Error fetching stats:', error);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    fetchStats(controller.signal);
    return () => controller.abort();
  }, [filters]);


  const {
    allPayments,
    loading,
    isFetching,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    error,
    createPaymentRequest,
    refetch,
  } = usePayments(filters)

  // Get agent ID from AsyncStorage
  useEffect(() => {
    AsyncStorage.getItem('userId').then(id => {
      if (id) setAgentId(id)
    })
  }, [])

  // Socket listener for real-time updates
  useEffect(() => {
    if (!agentId) return

    const socket = io(API.BASE_URL, { transports: ['websocket'] })
    const eventName = `device_notification_${agentId}`

    socket.on(eventName, (data) => {
      if (data.employee_id && String(data.employee_id) !== String(agentId)) return

      if (data?.entity_type === 'payment' || data?.entity_type === 'payment_request') {
        // Expertise: Invalidate query instead of force refetch to let TanStack Query handle it gracefully
        queryClient.invalidateQueries({ queryKey: ['payments'] });
        fetchStats();
      }
    })

    return () => {
      socket.off(eventName)
      socket.disconnect()
    }
  }, [agentId, queryClient])

  // Animate tab indicator
  useEffect(() => {
    Animated.timing(indicatorAnim, {
      toValue: toggleTab === 'Payments' ? 0 : 1,
      duration: 300,
      useNativeDriver: false,
    }).start()
  }, [toggleTab])

  // Expertise: Only refetch if stale or explicitly needed when returning to focus
  useFocusEffect(
    useCallback(() => {
      if (toggleTab === 'Payments') {
        refetch();
      }
    }, [refetch, toggleTab])
  )

  const handlePaymentSuccess = () => {
    setToggleTab('Payments')
    setActiveStatus('Pending')
    queryClient.invalidateQueries({ queryKey: ['payments'] });
  }

  const handleLoadMore = () => {
    if (hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  };

  const renderHeader = useCallback(() => (
    <View style={styles.headerComponent}>
      <View style={styles.summaryContainer}>
        <View style={styles.summaryCard}>
          <View style={styles.summaryIconContainer}>
            <Ionicons name="document-text-outline" size={28} color="#E06C0E" />
          </View>
          <View style={styles.summaryContent}>
            <Text style={styles.summaryLabel}>{t('paymentCollections.summary.totalRequests') || 'Total Requests'}</Text>
            <Text style={styles.summaryValue}>{stats.totalRequests}</Text>
          </View>
        </View>

        <View style={styles.summaryCard}>
          <View style={styles.summaryIconContainer}>
            <Ionicons name="cash-outline" size={28} color="#E06C0E" />
          </View>
          <View style={styles.summaryContent}>
            <Text style={styles.summaryLabel}>{t('paymentCollections.summary.totalAmount') || 'Total Amount'}</Text>
            <Text style={styles.summaryValue}>₹{stats.totalAmount?.toLocaleString('en-IN')}</Text>
          </View>
        </View>
      </View>

      <View style={styles.statusFilters}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {statuses.map((status, index) => (
            <TouchableOpacity
              key={index}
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
                {status === 'All' ? t('paymentCollections.all') :
                  status === 'Pending' ? t('paymentCollections.pending') :
                    status === 'Approved' ? t('paymentCollections.approved') :
                      status === 'Rejected' ? t('paymentCollections.rejected') : status}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Search */}
      <View style={[
        styles.searchContainer,
        searchText.trim().length > 0 && styles.searchInputContainerActive,
      ]}>
        <Ionicons
          name="search"
          size={20}
          color={searchText.trim().length > 0 ? "#E06C0E" : "#999"}
          style={{ marginRight: 8 }}
        />
        <TextInput
          placeholder={t('paymentCollections.searchPlaceholder')}
          placeholderTextColor="#999"
          style={styles.searchInput}
          value={searchText}
          onChangeText={text => setSearchText(text)}
        />
        {searchText.length > 0 && (
          <TouchableOpacity onPress={() => setSearchText('')}>
            <Ionicons name="close-circle" size={20} color="#999" />
          </TouchableOpacity>
        )}
      </View>
    </View>
  ), [activeStatus, searchText, stats, t]);



  const renderFooter = () => {
    if (!isFetchingNextPage) return null;
    return (
      <View style={{ paddingVertical: 20 }}>
        <ActivityIndicator size="small" color="#E06C0E" />
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* Toggle Tabs */}
      <View style={styles.toggleRow}>
        <TouchableOpacity
          onPress={() => setToggleTab('Payments')}
          style={styles.toggleTab}>
          <Text
            style={[
              styles.toggleText,
              toggleTab === 'Payments' && styles.activeToggleText,
            ]}>
            {t('paymentCollections.payments')}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setToggleTab('Add Payment')}
          style={styles.toggleTab}>
          <Text
            style={[
              styles.toggleText,
              toggleTab === 'Add Payment' && styles.activeToggleText,
            ]}>
            {t('paymentCollections.addPayment')}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.indicatorContainer}>
        <Animated.View
          style={[
            styles.indicator,
            {
              transform: [
                {
                  translateX: indicatorAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, TAB_WIDTH],
                  }),
                },
              ],
            },
          ]}
        />
      </View>

      {/* Content */}
      {toggleTab === 'Payments' ? (
        <View style={{ flex: 1 }}>
          {/* Header Moved Back */}

          <FlatList
            data={allPayments}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <PaymentCard
                item={item}
                searchText={debouncedSearchText}
                onPress={() => navigation.navigate('PaymentDetail', { payment: item })}
              />
            )}
            ListHeaderComponent={renderHeader}
            ListFooterComponent={renderFooter}
            ListEmptyComponent={
              !loading && !isFetching ? (
                <View style={styles.emptyContainer}>
                  <Ionicons name="wallet-outline" size={64} color="#D1D5DB" />
                  <Text style={styles.emptyText}>{t('paymentCollections.noPaymentsFound')}</Text>
                </View>
              ) : null
            }
            onRefresh={() => {
              refetch();
              fetchStats();
            }}
            refreshing={loading && !allPayments.length}
            onEndReached={handleLoadMore}
            onEndReachedThreshold={0.5}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
            removeClippedSubviews={true}
            initialNumToRender={10}
            maxToRenderPerBatch={10}
            windowSize={5}
          />

          {/* Filter FAB */}
          <TouchableOpacity
            style={styles.fab}
            onPress={() => setFilterModalVisible(true)}
            activeOpacity={0.8}>
            <Ionicons name="options" size={24} color="#fff" />
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView style={styles.addPaymentContainer} showsVerticalScrollIndicator={false}>
          <AddPayment
            onSuccess={handlePaymentSuccess}
            createPaymentRequest={createPaymentRequest}
          />
        </ScrollView>
      )}

      <PaymentFilterModal
        visible={filterModalVisible}
        onClose={() => setFilterModalVisible(false)}
        initialDateFilter={dateFilter}
        initialFromDate={fromDate}
        initialToDate={toDate}
        initialSortBy={sortBy}
        initialSortOrder={sortOrder}
        onApply={(newFilters) => {
          setDateFilter(newFilters.dateFilter);
          setFromDate(newFilters.fromDate);
          setToDate(newFilters.toDate);
          setSortBy(newFilters.sortBy);
          setSortOrder(newFilters.sortOrder);
        }}
      />
    </View>
  )
}

export default PaymentCollections

const styles = StyleSheet.create({
  container: {
    height: '100%',
    padding: 16,
    backgroundColor: '#f9f9f9',
  },
  scrollContent: {
    paddingBottom: 32,
  },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    position: 'relative',
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  toggleTab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
  },
  toggleText: {
    fontSize: 14,
    color: '#9CA3AF',
    fontWeight: '600',
  },
  activeToggleText: {
    color: '#111827',
  },
  indicatorContainer: {
    flexDirection: 'row',
    width: '100%',
    height: 2,
    marginBottom: 20,
    paddingHorizontal: 16,
  },
  indicator: {
    width: '50%',
    height: 2,
    backgroundColor: '#E06C0E',
  },
  statusFilters: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  summaryContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
    gap: 12,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingHorizontal: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    height: 50,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  searchInputContainerActive: {
    borderColor: '#E06C0E',
    backgroundColor: '#FFF7ED',
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: '#111827',
    height: '100%',
  },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    backgroundColor: '#E06C0E',
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    zIndex: 1000,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    borderWidth: 1,
    borderColor: '#eee',
  },
  summaryIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFF4E8',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  summaryContent: {
    flex: 1,
  },
  summaryLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
    fontWeight: '500',
  },
  summaryValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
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
  addPaymentContainer: {
    paddingTop: 16,
  },
  loadingOverlay: {
    position: 'absolute',
    top: 200,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 10,
  },
  headerComponent: {
    marginBottom: 10,
  },
  actionButtonsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    gap: 4,
    position: 'relative',
  },
  actionButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4B5563',
    textAlign: 'center',
  },
  filterBadge: {
    position: 'absolute',
    top: 6,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#E06C0E',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContainer: {
    width: '100%',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    elevation: 5,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 20,
    textAlign: 'center',
  },
  sortSectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: 10,
    marginTop: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  sortOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  sortOptionActive: {
    backgroundColor: '#FFF7ED',
    marginHorizontal: -12,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderBottomWidth: 0,
  },
  sortOptionText: {
    fontSize: 15,
    color: '#374151',
  },
  sortOptionTextActive: {
    color: '#E06C0E',
    fontWeight: '600',
  },
  modalButtons: {
    flexDirection: 'row',
    marginTop: 24,
    justifyContent: 'center',
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  modalButtonPrimary: {
    backgroundColor: '#E06C0E',
  },
  modalButtonTextPrimary: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 15,
  },
})

