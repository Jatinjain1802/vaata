import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  RefreshControl,
  Alert,
  ActivityIndicator,
  Platform,
  FlatList,
} from 'react-native';
import Material from 'react-native-vector-icons/MaterialCommunityIcons';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useTranslation } from 'react-i18next';
import DatePicker from 'react-native-date-picker';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API } from '../../Config/api';
import DateFilterDropdown from '../../Components/Common/DateFilterDropdown';


// ─── Utility Functions (outside component for stability) ───
const formatCurrency = amount => {
  return `₹${(amount || 0).toLocaleString('en-IN')}`;
};

const formatDate = dateString => {
  if (!dateString) return 'N/A';
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return 'N/A';
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

const getStatusColor = status => {
  const s = status ? status.toLowerCase() : 'pending';
  switch (s) {
    case 'completed':
      return '#10B981';
    case 'pending':
      return '#F59E0B';
    case 'cancelled':
      return '#EF4444';
    default:
      return '#6B7280';
  }
};

const getStatusBgColor = status => {
  const s = status ? status.toLowerCase() : 'pending';
  switch (s) {
    case 'completed':
      return '#D1FAE5';
    case 'pending':
      return '#FEF3C7';
    case 'cancelled':
      return '#FEE2E2';
    default:
      return '#F3F4F6';
  }
};

const highlightText = (text, searchQuery, defaultText = 'N/A') => {
  if (!text) return <Text>{defaultText}</Text>;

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
      <Text key={`highlight-${index}`} style={styles.highlightedText}>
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

// ─── Memoized Order Card Component ───
const OrderCard = React.memo(({ item, searchText, onPress }) => {
  const { t } = useTranslation();
  return (
    <TouchableOpacity
      style={styles.orderCard}
      activeOpacity={0.7}
      onPress={() => onPress(item)}>
      <View style={styles.orderHeader}>
        <View style={styles.orderIdContainer}>
          <Material name="receipt" size={18} color="#E06C0E" />
          <View style={styles.orderId}>
            {highlightText(item.order_uid, searchText)}
          </View>
        </View>
        <View
          style={[
            styles.statusBadge,
            { backgroundColor: getStatusBgColor(item.status) },
          ]}>
          <Text
            style={[
              styles.orderStatusText,
              { color: getStatusColor(item.status) },
            ]}>
            {t(`orders.status.${(item.status || 'pending').toLowerCase()}`)}
          </Text>
        </View>
      </View>

      <View style={styles.orderBody}>
        <View style={styles.customerInfo}>
          <Material name="account" size={20} color="#666" />
          <View style={styles.customerDetails}>
            <View style={styles.customerName}>
              {highlightText(item.customerName, searchText, t('orders.details.guest'))}
            </View>
            <View style={styles.customerPhone}>
              {highlightText(item.customerPhone, searchText, t('orders.details.noPhone'))}
            </View>
          </View>
        </View>

        <View style={styles.orderDetails}>
          <View style={styles.w}>
            <Material name="calendar-clock" size={16} color="#999" />
            <Text style={styles.orderDetailText}>
              {formatDate(item.date)} • {item.time}
            </Text>
          </View>
          <View style={styles.w}>
            <Material name="package-variant" size={16} color="#999" />
            <Text style={styles.orderDetailText}>
              {t('orders.itemCount', { count: item.itemsCount })}
            </Text>
          </View>
          <View style={styles.w}>
            <Material name="credit-card" size={16} color="#999" />
            <View style={styles.orderDetailText}>
              {highlightText(item.paymentMethod, searchText, t('orders.details.cash'))}
            </View>
          </View>
        </View>

        <View style={styles.orderFooter}>
          <View style={styles.amountContainer}>
            <Text style={styles.amountLabel}>{t('orders.details.totalAmount')}</Text>
            <Text style={styles.amountValue}>
              {formatCurrency(item.amount)}
            </Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}, (prevProps, nextProps) => {
  return prevProps.item.id === nextProps.item.id &&
    prevProps.searchText === nextProps.searchText &&
    prevProps.item === nextProps.item;
});


export default function Orders({ navigation }) {
  const { t } = useTranslation();

  // ─── Data State ───
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // ─── Pagination State ───
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const PAGE_SIZE = 10;

  // ─── Filter/Search State ───
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [sortBy, setSortBy] = useState('date');
  const [sortOrder, setSortOrder] = useState('desc');
  const [fromDate, setFromDate] = useState(null);
  const [toDate, setToDate] = useState(null);
  const [dateFilter, setDateFilter] = useState('Today');

  // ─── UI State ───
  const [showDateFilter, setShowDateFilter] = useState(false);
  const [showFromPicker, setShowFromPicker] = useState(false);
  const [showToPicker, setShowToPicker] = useState(false);
  const [showSortModal, setShowSortModal] = useState(false);
  const [showDateFilterDropdown, setShowDateFilterDropdown] = useState(false);
  const [dateError, setDateError] = useState('');

  // ─── Stats State (server-side) ───
  const [statistics, setStatistics] = useState({
    totalOrders: 0,
    totalCustomers: 0,
    totalRevenue: 0,
    avgOrderValue: 0,
    completedOrders: 0,
    pendingOrders: 0,
    cancelledOrders: 0,
  });

  // ─── Debounce search ───
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // ─── Get date range params (like DemoProductHandover) ───
  const getDateRangeParams = useCallback(() => {
    if (fromDate && toDate) {
      return {
        startDate: fromDate.toISOString().split('T')[0],
        endDate: toDate.toISOString().split('T')[0],
      };
    }

    const now = new Date();
    const today = now.toISOString().split('T')[0];

    if (dateFilter === 'Today') {
      return { startDate: today, endDate: today };
    }
    if (dateFilter === 'Yesterday') {
      const y = new Date(now);
      y.setDate(y.getDate() - 1);
      const yStr = y.toISOString().split('T')[0];
      return { startDate: yStr, endDate: yStr };
    }
    if (dateFilter === 'This Month') {
      const start = new Date(now.getFullYear(), now.getMonth(), 1);
      const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      return {
        startDate: start.toISOString().split('T')[0],
        endDate: end.toISOString().split('T')[0],
      };
    }
    return {}; // 'All' — no date filter
  }, [fromDate, toDate, dateFilter]);

  // ─── Fetch orders (paginated, server-side) ───
  const fetchOrders = useCallback(async (pageNumber = 1) => {
    if (pageNumber === 1) setLoading(true);
    else setLoadingMore(true);

    try {
      const token = await AsyncStorage.getItem('authToken');
      const userId = await AsyncStorage.getItem('userId');
      const dateParams = getDateRangeParams();

      const params = {
        page: pageNumber,
        limit: PAGE_SIZE,
        search: debouncedSearch,
        status: selectedStatus,
        sortBy,
        sortOrder,
        ...dateParams,
      };

      const response = await axios.post(
        API.ORDERS_BY_EMPLOYEE,
        { employeeId: userId },
        {
          headers: { Authorization: `Bearer ${token}` },
          params,
        }
      );

      if (response.data.success) {
        const mappedOrders = response.data.data.map(order => ({
          id: order.id.toString(),
          order_no: `ORD-${order.id.toString().padStart(3, '0')}`,
          order_uid: order.order_uid || order.order_no || `ORD-${order.id.toString().padStart(3, '0')}`,
          customerName: order.customer_name,
          customerPhone: order.customer_phone || order.wa_phone,
          date: order.created_at,
          time: order.created_at ? new Date(order.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '',
          amount: parseFloat(order.total) || 0,
          status: order.status || 'pending',
          itemsCount: order.itemsCount,
          address: order.customer_address || order.shipping_address,
          paymentMethod: order.payment_method,
        }));

        if (pageNumber === 1) {
          setOrders(mappedOrders);
        } else {
          setOrders(prev => [...prev, ...mappedOrders]);
        }
        setHasMore(mappedOrders.length === PAGE_SIZE);
        setPage(pageNumber);
      }
    } catch (error) {
      console.error("Error fetching orders:", error);
      if (pageNumber === 1) {
        Alert.alert('Error', 'Failed to fetch orders');
      }
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [debouncedSearch, selectedStatus, sortBy, sortOrder, getDateRangeParams]);

  // ─── Fetch stats (server-side) ───
  const fetchStats = useCallback(async () => {
    try {
      const token = await AsyncStorage.getItem('authToken');
      const userId = await AsyncStorage.getItem('userId');
      const dateParams = getDateRangeParams();

      const params = {
        employeeId: userId,
        search: debouncedSearch,
        ...dateParams,
      };

      const response = await axios.get(API.ORDERS_STATS, {
        headers: { Authorization: `Bearer ${token}` },
        params,
      });

      if (response.data.success) {
        setStatistics(response.data.data);
      }
    } catch (error) {
      console.error("Error fetching order stats:", error);
    }
  }, [debouncedSearch, getDateRangeParams]);

  // ─── Re-fetch when filters change ───
  useEffect(() => {
    fetchOrders(1);
    fetchStats();
  }, [debouncedSearch, selectedStatus, sortBy, sortOrder, dateFilter, fromDate, toDate]);

  // ─── Load more (infinite scroll) ───
  const loadMore = useCallback(() => {
    if (!loadingMore && !loading && hasMore) {
      fetchOrders(page + 1);
    }
  }, [loadingMore, loading, hasMore, page, fetchOrders]);

  // ─── Pull to refresh ───
  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([fetchOrders(1), fetchStats()]);
    setRefreshing(false);
  }, [fetchOrders, fetchStats]);

  // ─── Navigation ───
  const handleOrderPress = useCallback((order) => {
    navigation.navigate('OrderDetail', { orderId: order.id, initialOrderData: order });
  }, [navigation]);

  // ─── Date handling ───
  const handleDateChange = (type, selectedDate) => {
    setDateError('');
    if (type === 'from') {
      setShowFromPicker(false);
      if (selectedDate) {
        setFromDate(selectedDate);
        setDateFilter('All');
      }
    } else {
      setShowToPicker(false);
      if (selectedDate) {
        setToDate(selectedDate);
        setDateFilter('All');
      }
    }
  };

  const resetDateFilter = () => {
    setFromDate(null);
    setToDate(null);
    setDateError('');
    setShowDateFilter(false);
    setDateFilter('Today');
  };

  const applyDateFilter = () => {
    if (fromDate && toDate && fromDate > toDate) {
      setDateError(t('orders.dateFilter.errorStartAfterEnd') || 'Start date cannot be after end date');
      return;
    }
    setDateError('');
    setShowDateFilter(false);
  };

  // ─── Render each order item (memoized) ───
  const renderItem = useCallback(({ item }) => (
    <OrderCard item={item} searchText={debouncedSearch} onPress={handleOrderPress} />
  ), [debouncedSearch, handleOrderPress]);

  const keyExtractor = useCallback((item) => item.id, []);

  // ─── List Header (summary + filters) ───
  const ListHeaderComponent = useCallback(() => (
    <>
      {/* Summary Cards */}
      <View style={styles.summaryContainer}>
        <View style={styles.summaryCard}>
          <View style={styles.summaryIconContainer}>
            <Material name="clipboard-list" size={28} color="#E06C0E" />
          </View>
          <View style={styles.summaryContent}>
            <Text style={styles.summaryLabel}>{t('orders.totalOrders')}</Text>
            <Text style={styles.summaryValue}>{statistics.totalOrders}</Text>
          </View>
        </View>

        <View style={styles.summaryCard}>
          <View style={styles.summaryIconContainer}>
            <Material name="account-group" size={28} color="#E06C0E" />
          </View>
          <View style={styles.summaryContent}>
            <Text style={styles.summaryLabel}>{t('orders.totalCustomers')}</Text>
            <Text style={styles.summaryValue}>{statistics.totalCustomers}</Text>
          </View>
        </View>
      </View>

      {/* Additional Stats */}
      <View style={styles.additionalStatsContainer}>
        <View style={styles.statItem}>
          <Material name="currency-inr" size={20} color="#10B981" />
          <Text style={styles.statValue}>
            {formatCurrency(statistics.totalRevenue)}
          </Text>
          <Text style={styles.statLabel}>{t('orders.totalRevenue')}</Text>
        </View>
        <View style={styles.statItem}>
          <Material name="chart-line" size={20} color="#3B82F6" />
          <Text style={styles.statValue}>
            {formatCurrency(statistics.avgOrderValue)}
          </Text>
          <Text style={styles.statLabel}>{t('orders.avgOrderValue')}</Text>
        </View>
      </View>

      {/* Filter and Sort Options */}
      <View style={styles.filterContainer}>
        {/* Status Filter */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.statusFilterScroll}>
          {['All', 'Completed', 'Pending', 'Cancelled'].map((status, index) => (
            <TouchableOpacity
              key={index}
              style={[
                styles.statusBtn,
                selectedStatus === status && styles.activeStatusBtn,
              ]}
              onPress={() => setSelectedStatus(status)}>
              <Text
                style={[
                  styles.statusText,
                  selectedStatus === status && styles.activeStatusText,
                ]}>
                {t(`orders.status.${status.toLowerCase()}`)}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <View style={[
            styles.searchInputContainer,
            searchQuery.trim().length > 0 && styles.searchInputContainerActive
          ]}>
            <Ionicons
              name="search"
              size={20}
              color={searchQuery.trim().length > 0 ? "#E06C0E" : "#999"}
              style={styles.searchIcon}
            />
            <TextInput
              style={styles.searchInput}
              placeholder={t('orders.searchPlaceholder')}
              placeholderTextColor="#999"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={20} color="#999" />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionButtonsContainer}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => setShowDateFilter(true)}>
            <Ionicons name="calendar-outline" size={18} color="#E06C0E" />
            <Text style={styles.actionButtonText} numberOfLines={1} adjustsFontSizeToFit>{t('orders.dateFilter.title')}</Text>
            {(fromDate || toDate) && (
              <View style={styles.filterBadge} />
            )}
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => setShowSortModal(true)}>
            <Ionicons name="swap-vertical-outline" size={18} color="#E06C0E" />
            <Text style={styles.actionButtonText} numberOfLines={1} adjustsFontSizeToFit>{t('orders.sort.title')}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => setShowDateFilterDropdown(true)}>
            <Text style={styles.actionButtonText} numberOfLines={1} adjustsFontSizeToFit>{dateFilter === 'All' ? t('orders.status.all') : dateFilter === 'Today' ? t('orders.dateFilter.today') : dateFilter === 'Yesterday' ? t('orders.dateFilter.yesterday') : dateFilter === 'This Month' ? t('orders.dateFilter.thisMonth') : dateFilter}</Text>
            <Ionicons name="chevron-down" size={18} color="#E06C0E" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Orders count header */}
      {orders.length > 0 && (
        <View style={styles.listHeader}>
          <Text style={styles.listHeaderText}>
            {t('orders.orderCount', { count: orders.length })}
          </Text>
        </View>
      )}
    </>
  ), [statistics, selectedStatus, searchQuery, dateFilter, fromDate, toDate, orders.length, t]);

  // ─── List Empty Component ───
  const ListEmptyComponent = useCallback(() => {
    if (loading && page === 1 && !refreshing) {
      return (
        <View style={[styles.emptyContainer, { marginTop: 40 }]}>
          <ActivityIndicator size="large" color="#E06C0E" />
          <Text style={{ marginTop: 10, color: '#666' }}>{t('orders.loading')}</Text>
        </View>
      );
    }
    if (!loading) {
      return (
        <View style={styles.emptyContainer}>
          <Material name="clipboard-text-outline" size={64} color="#D1D5DB" />
          <Text style={styles.emptyText}>{t('orders.empty.title')}</Text>
          <Text style={styles.emptySubtext}>
            {t('orders.empty.subtitle')}
          </Text>
        </View>
      );
    }
    return null;
  }, [loading, page, refreshing, t]);

  // ─── List Footer (loading more indicator) ───
  const ListFooterComponent = useCallback(() => {
    if (loadingMore) {
      return <ActivityIndicator size="small" color="#E06C0E" style={{ marginVertical: 16 }} />;
    }
    return <View style={styles.bottomSpacer} />;
  }, [loadingMore]);

  return (
    <View style={styles.container}>
      <FlatList
        data={orders}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        contentContainerStyle={{ paddingBottom: 20 }}
        showsVerticalScrollIndicator={false}
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        removeClippedSubviews={true}
        initialNumToRender={8}
        maxToRenderPerBatch={8}
        windowSize={5}
        ListHeaderComponent={ListHeaderComponent}
        ListEmptyComponent={ListEmptyComponent}
        ListFooterComponent={ListFooterComponent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} colors={['#E06C0E']} />
        }
      />

      {/* Subtle loading overlay when data exists but reloading */}
      {loading && page === 1 && orders.length > 0 && !refreshing && (
        <View style={styles.subtleLoadingContainer}>
          <ActivityIndicator size="small" color="#E06C0E" />
        </View>
      )}

      {/* Date Filter Modal */}
      <Modal
        visible={showDateFilter}
        transparent
        animationType="fade"
        onRequestClose={() => setShowDateFilter(false)}>
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPressOut={() => setShowDateFilter(false)}>
          <TouchableOpacity activeOpacity={1} style={styles.modalContainer}>
            <Text style={styles.modalTitle}>{t('orders.dateFilter.filterByDateRange')}</Text>

            <TouchableOpacity
              style={styles.datePickerBtn}
              onPress={() => setShowFromPicker(true)}>
              <Ionicons name="calendar-outline" size={20} color="#E06C0E" />
              <Text style={styles.dateText}>
                <Text style={styles.boldText}>{t('orders.dateFilter.from')}:</Text>{' '}
                {fromDate ? fromDate.toDateString() : t('orders.dateFilter.selectDate')}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.datePickerBtn}
              onPress={() => setShowToPicker(true)}>
              <Ionicons name="calendar-outline" size={20} color="#E06C0E" />
              <Text style={styles.dateText}>
                <Text style={styles.boldText}>{t('orders.dateFilter.to')}:</Text>{' '}
                {toDate ? toDate.toDateString() : t('orders.dateFilter.selectDate')}
              </Text>
            </TouchableOpacity>

            <DatePicker
              modal
              open={showFromPicker}
              date={fromDate || new Date()}
              mode="date"
              onConfirm={(selectedDate) => {
                handleDateChange('from', selectedDate);
              }}
              onCancel={() => {
                setShowFromPicker(false);
              }}
            />

            <DatePicker
              modal
              open={showToPicker}
              date={toDate || new Date()}
              mode="date"
              onConfirm={(selectedDate) => {
                handleDateChange('to', selectedDate);
              }}
              onCancel={() => {
                setShowToPicker(false);
              }}
            />

            {dateError ? (
              <View style={styles.dateErrorContainer}>
                <Ionicons name="alert-circle" size={16} color="#EF4444" />
                <Text style={styles.dateErrorText}>{dateError}</Text>
              </View>
            ) : null}

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonSecondary]}
                onPress={resetDateFilter}>
                <Text style={styles.modalButtonTextSecondary}>{t('orders.dateFilter.reset')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonPrimary]}
                onPress={applyDateFilter}>
                <Text style={styles.modalButtonTextPrimary}>{t('orders.dateFilter.apply')}</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* Sort Modal */}
      <Modal
        visible={showSortModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowSortModal(false)}>
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPressOut={() => setShowSortModal(false)}>
          <TouchableOpacity activeOpacity={1} style={styles.modalContainer}>
            <Text style={styles.modalTitle}>{t('orders.sort.title')}</Text>

            <Text style={styles.sortSectionTitle}>{t('orders.sort.sortBy')}</Text>
            {['date', 'amount', 'status'].map(option => (
              <TouchableOpacity
                key={option}
                style={[
                  styles.sortOption,
                  sortBy === option && styles.sortOptionActive,
                ]}
                onPress={() => setSortBy(option)}>
                <Text
                  style={[
                    styles.sortOptionText,
                    sortBy === option && styles.sortOptionTextActive,
                  ]}>
                  {t(`orders.sort.${option}`)}
                </Text>
                {sortBy === option && (
                  <Ionicons name="checkmark" size={20} color="#E06C0E" />
                )}
              </TouchableOpacity>
            ))}

            <Text style={styles.sortSectionTitle}>{t('orders.sort.order')}</Text>
            {['asc', 'desc'].map(option => (
              <TouchableOpacity
                key={option}
                style={[
                  styles.sortOption,
                  sortOrder === option && styles.sortOptionActive,
                ]}
                onPress={() => setSortOrder(option)}>
                <Text
                  style={[
                    styles.sortOptionText,
                    sortOrder === option && styles.sortOptionTextActive,
                  ]}>
                  {t(`orders.sort.${option === 'asc' ? 'ascending' : 'descending'}`)}
                </Text>
                {sortOrder === option && (
                  <Ionicons name="checkmark" size={20} color="#E06C0E" />
                )}
              </TouchableOpacity>
            ))}

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonPrimary]}
                onPress={() => setShowSortModal(false)}>
                <Text style={styles.modalButtonTextPrimary}>{t('orders.sort.done')}</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      <DateFilterDropdown
        visible={showDateFilterDropdown}
        onClose={() => setShowDateFilterDropdown(false)}
        dateFilter={dateFilter}
        options={[
          { label: t('orders.dateFilter.today'), value: 'Today' },
          { label: t('orders.dateFilter.yesterday'), value: 'Yesterday' },
          { label: t('orders.dateFilter.thisMonth'), value: 'This Month' },
          { label: t('orders.dateFilter.all'), value: 'All' },
        ]}
        onSelect={(option) => {
          setDateFilter(option);
          setFromDate(null);
          setToDate(null);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9f9f9',
  },
  summaryContainer: {
    flexDirection: 'row',
    padding: 16,
    gap: 12,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  summaryIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFF2E8',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  summaryContent: {
    flex: 1,
  },
  summaryLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  w: {
    flexDirection: 'row',
    gap: 8,
  },
  summaryValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#E06C0E',
  },
  additionalStatsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginBottom: 16,
    gap: 12,
  },
  statItem: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  statValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1F2937',
    marginTop: 4,
  },
  statLabel: {
    fontSize: 11,
    color: '#6B7280',
    marginTop: 2,
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  searchInputContainerActive: {
    borderColor: '#E06C0E',
    backgroundColor: '#FFF2E8',
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#1F2937',
    paddingVertical: 12,
  },
  filterContainer: {
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  statusFilterScroll: {
    marginBottom: 12,
  },
  searchContainer: {
    marginBottom: 12,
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
  },
  activeStatusBtn: {
    backgroundColor: '#E06C0E',
    borderColor: '#E06C0E',
  },
  activeStatusText: {
    color: '#fff',
  },
  actionButtonsContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    gap: 6,
    position: 'relative',
  },
  actionButtonText: {
    fontSize: 13,
    color: '#E06C0E',
    fontWeight: '500',
  },
  filterBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#EF4444',
  },
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  listHeaderText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
  },
  orderCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  orderIdContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  orderId: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  orderStatusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  orderBody: {
    gap: 12,
  },
  customerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  customerDetails: {
    flex: 1,
  },
  customerName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 2,
  },
  customerPhone: {
    fontSize: 13,
    color: '#6B7280',
  },
  orderDetails: {
    gap: 8,
  },
  orderDetailText: {
    fontSize: 13,
    color: '#6B7280',
  },
  orderFooter: {
    marginTop: 4,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  amountContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  amountLabel: {
    fontSize: 13,
    color: '#6B7280',
  },
  amountValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#E06C0E',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: 32,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#6B7280',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#9CA3AF',
    marginTop: 8,
    textAlign: 'center',
  },
  bottomSpacer: {
    height: 24,
  },
  subtleLoadingContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(255,255,255,0.85)',
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalContainer: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    maxHeight: '80%',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 20,
    textAlign: 'center',
  },
  datePickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    backgroundColor: '#F9FAFB',
  },
  dateText: {
    marginLeft: 10,
    fontSize: 15,
    color: '#1F2937',
  },
  boldText: {
    fontWeight: '600',
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalButtonPrimary: {
    backgroundColor: '#E06C0E',
  },
  modalButtonSecondary: {
    backgroundColor: '#F3F4F6',
  },
  modalButtonTextPrimary: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
  modalButtonTextSecondary: {
    color: '#1F2937',
    fontSize: 15,
    fontWeight: '600',
  },
  sortSectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
    marginTop: 16,
    marginBottom: 8,
  },
  sortOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 14,
    borderRadius: 10,
    backgroundColor: '#F9FAFB',
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  sortOptionActive: {
    backgroundColor: '#FFF2E8',
    borderColor: '#E06C0E',
  },
  sortOptionText: {
    fontSize: 15,
    color: '#1F2937',
  },
  sortOptionTextActive: {
    color: '#E06C0E',
    fontWeight: '600',
  },
  highlightedText: {
    backgroundColor: '#FEF3C7',
    color: '#92400E',
    fontWeight: '600',
  },
  dateErrorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    borderRadius: 8,
    padding: 10,
    marginBottom: 4,
    gap: 8,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  dateErrorText: {
    fontSize: 13,
    color: '#EF4444',
    fontWeight: '500',
    flex: 1,
  },
});
