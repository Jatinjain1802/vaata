import React, { useState, useRef, useEffect, useCallback } from 'react'
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Animated,
  Dimensions,
  TextInput,
  Modal,
  FlatList,
  ActivityIndicator,
  RefreshControl,
} from 'react-native'
import Ionicons from 'react-native-vector-icons/Ionicons';
import Material from 'react-native-vector-icons/MaterialCommunityIcons';
import AddCollateral from '../../Components/MarketingCollaterals/AddCollateral'
import CollateralCard from '../../Components/MarketingCollaterals/CollateralCard'
import DateFilterDropdown from '../../Components/Common/DateFilterDropdown';
import FilterModal from '../../Components/ExpenseClaims/FilterModal';

import axios from 'axios'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { API, BASE_URL } from '../../Config/api'
import { useFocusEffect } from '@react-navigation/native'
import { io } from 'socket.io-client'
import { useTranslation } from 'react-i18next';

const { width } = Dimensions.get('window')
const TAB_WIDTH = (width - 32) / 2 // Account for padding

const MarketingCollaterals = () => {
  const { t } = useTranslation();
  const [toggleTab, setToggleTab] = useState('See Collaterals')
  const [collaterals, setCollaterals] = useState([])
  const [loading, setLoading] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState(null)

  // Pagination State
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)

  // Filter States
  const [dateFilter, setDateFilter] = useState('Today');
  const [fromDate, setFromDate] = useState(null);
  const [toDate, setToDate] = useState(null);
  const [showDateFilterDropdown, setShowDateFilterDropdown] = useState(false);
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [debouncedSearchText, setDebouncedSearchText] = useState('');
  const [sortBy, setSortBy] = useState('date');
  const [sortOrder, setSortOrder] = useState('desc');
  const [showSortModal, setShowSortModal] = useState(false);
  const [activeStatus, setActiveStatus] = useState('All');
  const [expandedIndex, setExpandedIndex] = useState(null);

  const [stats, setStats] = useState({
    totalRequests: 0,
    approvedRequests: 0,
    pendingRequests: 0,
    rejectedRequests: 0,
  });

  const statuses = ['All', 'Approved', 'Pending', 'Rejected'];
  const indicatorAnim = useRef(new Animated.Value(0)).current

  // Debounce search text
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchText(searchText);
    }, 500);
    return () => clearTimeout(timer);
  }, [searchText]);

  // Animate tab indicator
  useEffect(() => {
    Animated.timing(indicatorAnim, {
      toValue: toggleTab === 'See Collaterals' ? 0 : 1,
      duration: 300,
      useNativeDriver: false,
    }).start()
  }, [toggleTab])

  const getDateRangeParams = useCallback(() => {
    if (fromDate && toDate) {
      return {
        startDate: fromDate.toISOString().split('T')[0],
        endDate: toDate.toISOString().split('T')[0]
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
        endDate: end.toISOString().split('T')[0]
      };
    }
    return {};
  }, [dateFilter, fromDate, toDate]);

  const fetchStats = async () => {
    try {
      const token = await AsyncStorage.getItem('token') || await AsyncStorage.getItem('authToken');
      const dateParams = getDateRangeParams();
      const params = {
        search: debouncedSearchText,
        ...dateParams
      };

      const response = await axios.get(API.MARKETING_COLLATERAL_REQUESTS_STATS, {
        headers: { Authorization: `Bearer ${token}` },
        params
      });

      if (response.data && response.data.success) {
        const data = response.data.data;
        setStats({
          totalRequests: data.total_requests || 0,
          approvedRequests: data.approved_requests || 0,
          pendingRequests: data.pending_requests || 0,
          rejectedRequests: data.rejected_requests || 0,
        });
      }
    } catch (error) {
      console.log('Error fetching stats:', error);
    }
  };

  const fetchCollaterals = async (pageNumber = 1) => {
    if (pageNumber === 1) setLoading(true);
    else setLoadingMore(true);

    try {
      setError(null);
      const token = await AsyncStorage.getItem('token') || await AsyncStorage.getItem('authToken');
      const dateParams = getDateRangeParams();

      const params = {
        page: pageNumber,
        limit: 10,
        search: debouncedSearchText,
        sortBy,
        sortOrder,
        status: activeStatus,
        ...dateParams
      };

      const response = await axios.get(API.MARKETING_COLLATERAL_REQUESTS_GET, {
        headers: { Authorization: `Bearer ${token}` },
        params
      });

      if (response.data && response.data.success) {
        const newData = response.data.data.map(item => {
          let items = [];
          try {
            items = typeof item.items === 'string' ? JSON.parse(item.items) : (item.items || []);
          } catch (e) {
            console.warn("Error parsing items JSON", e);
          }

          return {
            id: item.id.toString(),
            collateralCode: item.transaction_id,
            collaterals: items.map(i => ({
              id: i.id,
              name: i.name || i.collateral_name,
              type: i.type,
              quantity: i.qty
            })),
            description: item.notes || t('marketingCollaterals.noDescription'),
            status: item.status?.toLowerCase() || 'pending',
            requestedDate: item.transaction_date,
            approvedBy: item.approved_by_name,
            approvedDate: item.approved_date,
            rejectionReason: item.reject_reason
          };
        });

        if (pageNumber === 1) {
          setCollaterals(newData);
        } else {
          setCollaterals(prev => [...prev, ...newData]);
        }

        setHasMore(newData.length === 10);
        setPage(pageNumber);
      } else if (Array.isArray(response.data)) {
        // Fallback for old API format if still active
        const myRequests = response.data;
        // Mapping logic same as above...
        // But we want to encourage the new paginated API
      }
    } catch (err) {
      console.error("Error fetching collaterals:", err);
      setError(err);
    } finally {
      setLoading(false);
      setLoadingMore(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (toggleTab === 'See Collaterals') {
      fetchCollaterals(1);
      fetchStats();
    }
  }, [toggleTab, debouncedSearchText, dateFilter, fromDate, toDate, sortBy, sortOrder, activeStatus]);

  useFocusEffect(
    React.useCallback(() => {
      // Refresh data on focus if in "See Collaterals" tab
      if (toggleTab === 'See Collaterals') {
        fetchCollaterals(1);
        fetchStats();
      }

      const socket = io(BASE_URL);
      socket.on('collateral_update', (data) => {
        fetchCollaterals(1);
        fetchStats();
      });

      const setupSocketById = async () => {
        const userId = await AsyncStorage.getItem('userId');
        if (userId) {
          socket.on(`device_notification_${userId}`, (data) => {
            if (data.entity_type === 'collateral') {
              fetchCollaterals(1);
              fetchStats();
            }
          });
        }
      }
      setupSocketById();

      return () => {
        socket.disconnect();
      }
    }, [toggleTab])
  );

  const handleLoadMore = () => {
    if (!loadingMore && hasMore && !loading) {
      fetchCollaterals(page + 1);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchCollaterals(1);
    fetchStats();
  };

  const handleCollateralSuccess = () => {
    setToggleTab('See Collaterals')
    onRefresh()
  }

  // Helper function to highlight search text
  const highlightText = (text, searchQuery) => {
    if (!text) return <Text>N/A</Text>;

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
        <Text key={`highlight-${index}`} style={{ backgroundColor: '#FFD700', fontWeight: 'bold' }}>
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

  const renderItem = useCallback(({ item, index }) => (
    <CollateralCard
      item={item}
      isExpanded={expandedIndex === index}
      onToggle={() => setExpandedIndex(expandedIndex === index ? null : index)}
      searchText={debouncedSearchText}
      highlightText={highlightText}
    />
  ), [expandedIndex, debouncedSearchText]);

  const ListHeader = () => (
    <View style={{ padding: 16 }}>
      {/* Summary Cards */}
      <View style={styles.summaryContainer}>
        <View style={styles.summaryCard}>
          <View style={[styles.summaryIconContainer, { backgroundColor: '#FFF2E8' }]}>
            <Material name="file-document-outline" size={28} color="#E06C0E" />
          </View>
          <View style={styles.summaryContent}>
            <Text style={styles.summaryLabel}>{t('marketingCollaterals.totalRequests')}</Text>
            <Text style={styles.summaryValue}>{stats.totalRequests}</Text>
          </View>
        </View>
      </View>

      {/* Additional Stats */}
      <View style={styles.additionalStatsContainer}>
        <View style={styles.statItem}>
          <Material name="check-circle" size={20} color="#10B981" />
          <Text style={styles.statValue}>{stats.approvedRequests}</Text>
          <Text style={styles.statLabel}>{t('marketingCollaterals.approved')}</Text>
        </View>
        <View style={styles.statItem}>
          <Material name="clock-outline" size={20} color="#F59E0B" />
          <Text style={styles.statValue}>{stats.pendingRequests}</Text>
          <Text style={styles.statLabel}>{t('marketingCollaterals.pending')}</Text>
        </View>
        <View style={styles.statItem}>
          <Material name="close-circle" size={20} color="#EF4444" />
          <Text style={styles.statValue}>{stats.rejectedRequests}</Text>
          <Text style={styles.statLabel}>{t('marketingCollaterals.rejected')}</Text>
        </View>
      </View>

      {/* Status Filters */}
      <View style={styles.statusFilters}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={statuses}
          renderItem={({ item: status }) => (
            <TouchableOpacity
              style={[
                styles.statusBtn,
                activeStatus === status && styles.activeStatusBtn,
              ]}
              onPress={() => {
                setActiveStatus(status);
                setExpandedIndex(null);
              }}>
              <Text
                style={[
                  styles.statusText,
                  activeStatus === status && styles.activeStatusText,
                ]}>
                {status === 'All' ? t('marketingCollaterals.all') :
                  status === 'Approved' ? t('marketingCollaterals.approved') :
                    status === 'Pending' ? t('marketingCollaterals.pending') :
                      status === 'Rejected' ? t('marketingCollaterals.rejected') : status}
              </Text>
            </TouchableOpacity>
          )}
          keyExtractor={item => item}
        />
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <View style={[
          styles.searchInputContainer,
          searchText.trim().length > 0 && styles.searchInputContainerActive,
          { flex: 1 }
        ]}>
          <Ionicons
            name="search"
            size={20}
            color={searchText.trim().length > 0 ? "#E06C0E" : "#999"}
            style={styles.searchIcon}
          />
          <TextInput
            style={styles.searchInput}
            placeholder={t('marketingCollaterals.searchPlaceholder')}
            placeholderTextColor="#999"
            value={searchText}
            onChangeText={setSearchText}
          />
          {searchText.length > 0 && (
            <TouchableOpacity onPress={() => setSearchText('')}>
              <Ionicons name="close-circle" size={20} color="#999" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Filter Controls */}
      <View style={styles.filterContainer}>
        <View style={styles.actionButtonsContainer}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => setFilterModalVisible(true)}>
            <Ionicons name="calendar-outline" size={18} color="#E06C0E" />
            <Text style={styles.actionButtonText}>{t('marketingCollaterals.date')}</Text>
            {(fromDate || toDate) && (
              <View style={styles.filterBadge} />
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => setShowSortModal(true)}>
            <Ionicons name="swap-vertical-outline" size={18} color="#E06C0E" />
            <Text style={styles.actionButtonText}>{t('marketingCollaterals.sort')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => setShowDateFilterDropdown(true)}>
            <Text style={styles.actionButtonText}>
              {dateFilter === 'All' ? t('marketingCollaterals.all') :
                dateFilter === 'Today' ? t('marketingCollaterals.today') :
                  dateFilter === 'Yesterday' ? t('marketingCollaterals.yesterday') :
                    dateFilter === 'This Month' ? t('marketingCollaterals.thisMonth') : dateFilter}
            </Text>
            <Ionicons name="chevron-down" size={18} color="#E06C0E" />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  return (
    <View style={styles.mainContainer}>
      {/* Toggle Tabs */}
      <View style={styles.toggleRow}>
        <TouchableOpacity
          onPress={() => setToggleTab('See Collaterals')}
          style={styles.toggleTab}>
          <Text
            style={[
              styles.toggleText,
              toggleTab === 'See Collaterals' && styles.activeToggleText,
            ]}>
            {t('marketingCollaterals.seeCollaterals')}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setToggleTab('Create Request')}
          style={styles.toggleTab}>
          <Text
            style={[
              styles.toggleText,
              toggleTab === 'Create Request' && styles.activeToggleText,
            ]}>
            {t('marketingCollaterals.createRequest')}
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

      {/* See Collaterals Section */}
      {toggleTab === 'See Collaterals' ? (
        <View style={{ flex: 1 }}>
          <FlatList
            data={collaterals}
            renderItem={renderItem}
            keyExtractor={item => item.id}
            ListHeaderComponent={ListHeader()}
            ListEmptyComponent={
              loading && page === 1 && !refreshing ? (
                <View style={[styles.emptyContainer, { marginTop: 80 }]}>
                  <ActivityIndicator size="large" color="#E06C0E" />
                  <Text style={[styles.emptyText, { marginTop: 15 }]}>{t('activities.loading')}</Text>
                </View>
              ) : (
                !loading && (
                  <View style={styles.emptyContainer}>
                    <Ionicons name="document-text-outline" size={64} color="#bbb" />
                    <Text style={styles.emptyText}>{t('marketingCollaterals.noCollaterals')}</Text>
                  </View>
                )
              )
            }
            ListFooterComponent={
              loadingMore ? (
                <ActivityIndicator size="small" color="#E06C0E" style={{ marginVertical: 20 }} />
              ) : null
            }
            onEndReached={handleLoadMore}
            onEndReachedThreshold={0.5}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#E06C0E']} />
            }
            contentContainerStyle={{ paddingBottom: 40 }}
            initialNumToRender={5}
            maxToRenderPerBatch={10}
            windowSize={10}
          />
          {/* Subtle loading overlay for subsequent searches/filters if list not empty */}
          {loading && page === 1 && collaterals.length > 0 && !refreshing && (
            <View style={styles.subtleLoadingContainer}>
              <ActivityIndicator size="small" color="#E06C0E" />
            </View>
          )}
        </View>
      ) : (
        /* Create Request Section */
        <View style={styles.addCollateralContainer}>
          <AddCollateral onSuccess={handleCollateralSuccess} />
        </View>
      )}

      {/* Modals */}
      <DateFilterDropdown
        visible={showDateFilterDropdown}
        onClose={() => setShowDateFilterDropdown(false)}
        dateFilter={dateFilter}
        options={[
          { label: t('marketingCollaterals.today'), value: 'Today' },
          { label: t('marketingCollaterals.yesterday'), value: 'Yesterday' },
          { label: t('marketingCollaterals.thisMonth'), value: 'This Month' },
          { label: t('marketingCollaterals.all'), value: 'All' },
        ]}
        onSelect={(option) => {
          setDateFilter(option);
          setFromDate(null);
          setToDate(null);
        }}
      />

      <FilterModal
        visible={filterModalVisible}
        onClose={() => setFilterModalVisible(false)}
        fromDate={fromDate}
        toDate={toDate}
        setFromDate={(date) => {
          setFromDate(date);
          if (date) setDateFilter('All');
        }}
        setToDate={(date) => {
          setToDate(date);
          if (date) setDateFilter('All');
        }}
        onApply={() => setFilterModalVisible(false)}
        onReset={() => {
          setFromDate(null);
          setToDate(null);
          setDateFilter('Today');
          setFilterModalVisible(false);
        }}
      />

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
            <Text style={styles.modalTitle}>{t('marketingCollaterals.sortRequests')}</Text>

            <Text style={styles.sortSectionTitle}>{t('marketingCollaterals.sortBy')}</Text>
            {['date', 'status'].map(option => (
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
                  {option === 'date' ? t('marketingCollaterals.date') : t('marketingCollaterals.status')}
                </Text>
                {sortBy === option && (
                  <Ionicons name="checkmark" size={20} color="#E06C0E" />
                )}
              </TouchableOpacity>
            ))}

            <Text style={styles.sortSectionTitle}>{t('marketingCollaterals.order')}</Text>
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
                  {option === 'asc' ? t('marketingCollaterals.ascending') : t('marketingCollaterals.descending')}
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
                <Text style={styles.modalButtonTextPrimary}>{t('marketingCollaterals.done')}</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </View>
  )
}

export default MarketingCollaterals

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    backgroundColor: '#f9f9f9',
  },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    position: 'relative',
    paddingHorizontal: 16,
    paddingTop: 16,
    backgroundColor: '#fff',
  },
  toggleTab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
  },
  toggleText: {
    fontSize: 14,
    color: '#aaa',
    fontWeight: '600',
  },
  activeToggleText: {
    color: '#E06C0E',
    fontWeight: '700',
  },
  indicatorContainer: {
    flexDirection: 'row',
    width: '100%',
    height: 3,
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  indicator: {
    width: '50%',
    height: 3,
    backgroundColor: '#E06C0E',
    borderRadius: 3,
  },
  addCollateralContainer: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  summaryContainer: {
    flexDirection: 'row',
    marginBottom: 16,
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
  summaryValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#E06C0E',
  },
  additionalStatsContainer: {
    flexDirection: 'row',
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
  statusFilters: {
    marginBottom: 16,
  },
  statusBtn: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#fff',
    marginRight: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  activeStatusBtn: {
    backgroundColor: '#E06C0E',
    borderColor: '#E06C0E',
  },
  statusText: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '600',
  },
  activeStatusText: {
    color: '#fff',
  },
  searchContainer: {
    marginBottom: 12,
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 48,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  searchInputContainerActive: {
    borderColor: '#E06C0E',
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#333',
  },
  filterContainer: {
    marginBottom: 4,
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
    paddingHorizontal: 8,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    gap: 4,
  },
  actionButtonText: {
    fontSize: 12,
    color: '#4B5563',
    fontWeight: '600',
  },
  filterBadge: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#E06C0E',
    position: 'absolute',
    top: -2,
    right: -2,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 60,
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
    marginTop: 12,
  },
  subtleLoadingContainer: {
    position: 'absolute',
    top: 250, // Below the filters roughly
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 10,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    minHeight: 300,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 20,
    textAlign: 'center',
  },
  sortSectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: 12,
    marginTop: 8,
  },
  sortOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  sortOptionActive: {
    backgroundColor: '#FFF7ED',
    borderRadius: 12,
    paddingHorizontal: 12,
    marginHorizontal: -12,
  },
  sortOptionText: {
    fontSize: 16,
    color: '#4B5563',
  },
  sortOptionTextActive: {
    color: '#E06C0E',
    fontWeight: '600',
  },
  modalButtons: {
    marginTop: 30,
  },
  modalButton: {
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  modalButtonPrimary: {
    backgroundColor: '#E06C0E',
  },
  modalButtonTextPrimary: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
});
