import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Animated,
  ActivityIndicator,
  Modal,
  RefreshControl,
  FlatList,
  Platform,
  KeyboardAvoidingView,
  Keyboard,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Material from 'react-native-vector-icons/MaterialCommunityIcons';
import axios from 'axios';
import ClaimCard from '../../Components/ExpenseClaims/ClaimCard';
import AddExpense from '../../Components/ExpenseClaims/AddExpense';
import { API } from '../../Config/api';
import ExpenseFilterModal from '../../Components/ExpenseClaims/ExpenseFilterModal';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useInfiniteQuery, keepPreviousData } from '@tanstack/react-query';
import { io } from 'socket.io-client';
import { useFocusEffect } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';

const statuses = ['All', 'Approved', 'Pending', 'Rejected'];

const ExpenseHeader = React.memo(({
  statistics,
  activeStatus,
  setActiveStatus,
  setExpandedIndex,
  searchText,
  setSearchText,
  formatCurrency,
  showSearchLoader,
  onSearchFocus,
  onSearchLayout
}) => {
  const { t } = useTranslation();

  return (
    <View style={styles.headerContainer}>
      {/* Summary Cards */}
      <View style={styles.summaryContainer}>
        <View style={styles.summaryCard}>
          <View style={styles.summaryIconContainer}>
            <Material name="file-document-outline" size={28} color="#E06C0E" />
          </View>
          <View style={styles.summaryContent}>
            <Text style={styles.summaryLabel}>{t('expenseClaims.summary.totalClaims')}</Text>
            <Text style={styles.summaryValue}>{statistics.totalClaims}</Text>
          </View>
        </View>

        <View style={styles.summaryCard}>
          <View style={styles.summaryIconContainer}>
            <Material name="currency-inr" size={28} color="#E06C0E" />
          </View>
          <View style={styles.summaryContent}>
            <Text style={styles.summaryLabel}>{t('expenseClaims.summary.totalClaimed')}</Text>
            <Text
              style={styles.summaryValue}
              numberOfLines={1}
              adjustsFontSizeToFit={true}
              minimumFontScale={0.7}>
              {formatCurrency(statistics.totalAmount)}
            </Text>
          </View>
        </View>
      </View>

      {/* Amount Breakdown */}
      <View style={styles.amountBreakdownContainer}>
        <View style={styles.breakdownCard}>
          <View style={styles.breakdownIconContainer}>
            <Material name="close-circle" size={24} color="#EF4444" />
          </View>
          <View style={styles.breakdownContent}>
            <Text style={styles.breakdownLabel}>{t('expenseClaims.summary.rejected')}</Text>
            <Text
              style={[styles.breakdownValue, styles.rejectedValue]}
              numberOfLines={1}
              adjustsFontSizeToFit={true}
              minimumFontScale={0.7}>
              -{formatCurrency(statistics.rejectedAmount)}
            </Text>
          </View>
        </View>

        <View style={styles.breakdownCard}>
          <View style={styles.breakdownIconContainer}>
            <Material name="check-circle" size={24} color="#10B981" />
          </View>
          <View style={styles.breakdownContent}>
            <Text style={styles.breakdownLabel}>{t('expenseClaims.summary.finalClaim')}</Text>
            <Text
              style={[styles.breakdownValue, styles.finalClaimValue]}
              numberOfLines={1}
              adjustsFontSizeToFit={true}
              minimumFontScale={0.7}>
              {formatCurrency(statistics.finalClaimAmount)}
            </Text>
          </View>
        </View>
      </View>

      {/* Additional Stats */}
      <View style={styles.additionalStatsContainer}>
        <View style={styles.statItem}>
          <Material name="check-circle" size={20} color="#10B981" />
          <Text style={styles.statValue}>{statistics.approvedClaims}</Text>
          <Text style={styles.statLabel}>{t('expenseClaims.status.approved')}</Text>
        </View>
        <View style={styles.statItem}>
          <Material name="clock-outline" size={20} color="#F59E0B" />
          <Text style={styles.statValue}>{statistics.pendingClaims}</Text>
          <Text style={styles.statLabel}>{t('expenseClaims.status.pending')}</Text>
        </View>
        <View style={styles.statItem}>
          <Material name="close-circle" size={20} color="#EF4444" />
          <Text style={styles.statValue}>{statistics.rejectedClaims}</Text>
          <Text style={styles.statLabel}>{t('expenseClaims.status.rejected')}</Text>
        </View>
      </View>

      <View style={styles.statusFilters}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {statuses.map((status, index) => (
            <TouchableOpacity
              key={index}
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
                {t(`expenseClaims.status.${status.toLowerCase()}`)}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Search */}
      <View
        onLayout={onSearchLayout}
        style={styles.searchContainer}>
        <View style={[
          styles.searchInputContainer,
          searchText.trim().length > 0 && styles.searchInputContainerActive,
          { flex: 1 }
        ]}>
          {showSearchLoader ? (
            <ActivityIndicator size="small" color="#E06C0E" style={styles.searchIcon} />
          ) : (
            <Ionicons
              name="search"
              size={20}
              color={searchText.trim().length > 0 ? "#E06C0E" : "#999"}
              style={styles.searchIcon}
            />
          )}
          <TextInput
            style={styles.searchInput}
            placeholder={t('expenseClaims.searchPlaceholder')}
            placeholderTextColor="#999"
            value={searchText}
            onChangeText={setSearchText}
            onFocus={onSearchFocus}
            onPressIn={onSearchFocus}
          />
          {searchText.length > 0 && (
            <TouchableOpacity onPress={() => setSearchText('')}>
              <Ionicons name="close-circle" size={20} color="#999" />
            </TouchableOpacity>
          )}
        </View>
      </View>

    </View>
  );
});

export default function ExpenseClaims() {
  const [toggleTab, setToggleTab] = useState('Claims');
  const [activeStatus, setActiveStatus] = useState('All');
  const [expandedIndex, setExpandedIndex] = useState(null);
  const [searchText, setSearchText] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const [filters, setFilters] = useState({
    dateFilter: 'Today',
    fromDate: null,
    toDate: null,
    sortBy: 'date',
    sortOrder: 'desc'
  });
  const [agentId, setAgentId] = useState(null);
  const { t } = useTranslation();

  const indicatorAnim = useRef(new Animated.Value(0)).current;
  const listRef = useRef(null);
  const [searchLayoutY, setSearchLayoutY] = useState(0);

  const handleSearchLayout = useCallback((event) => {
    // We get the Y coordinate relative to the Header View parent
    const { y } = event.nativeEvent.layout;
    if (y > 0) setSearchLayoutY(y);
  }, []);

  const handleSearchFocus = useCallback(() => {
    // Using a slightly longer timeout to ensure keyboard had time to start showing
    // and layout calculation to be stable.
    if (searchLayoutY > 0) {
      setTimeout(() => {
        listRef.current?.scrollToOffset({
          offset: searchLayoutY - 20,
          animated: true
        });
      }, 200);
    }
  }, [searchLayoutY]);

  // Expert Fix: Listen for keyboard openings to trigger scroll every single time
  useEffect(() => {
    const showSubscription = Keyboard.addListener('keyboardDidShow', () => {
      if (toggleTab === 'Claims' && searchLayoutY > 0) {
        listRef.current?.scrollToOffset({
          offset: searchLayoutY - 10,
          animated: true
        });
      }
    });

    return () => showSubscription.remove();
  }, [toggleTab, searchLayoutY]);

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchText);
    }, 500);
    return () => clearTimeout(timer);
  }, [searchText]);

  // Socket listener for real-time updates
  useEffect(() => {
    if (!agentId) return;

    const socket = io(API.BASE_URL, { transports: ['websocket'] });
    const eventName = `device_notification_${agentId}`;

    socket.on('connect', () => {
      console.log('ExpenseClaims socket connected');
    });

    socket.on(eventName, (data) => {
      if (data.employee_id && String(data.employee_id) !== String(agentId)) return;
      if (data?.entity_type === 'expense') {
        refetch();
      }
    });

    return () => {
      socket.off(eventName);
      socket.disconnect();
    };
  }, [agentId]);

  // Animate tab indicator
  useEffect(() => {
    Animated.timing(indicatorAnim, {
      toValue: toggleTab === 'Claims' ? 0 : 1,
      duration: 300,
      useNativeDriver: false,
    }).start();
  }, [toggleTab]);

  // Get agent ID from AsyncStorage
  useEffect(() => {
    AsyncStorage.getItem('userId').then(id => {
      if (id) setAgentId(id);
    });
  }, []);

  /* Update fetchExpenses to use the consolidated filters */
  const fetchExpenses = async ({ pageParam = 1, queryKey }) => {
    const [_key, { agentId, debouncedSearch, activeStatus, filters }] = queryKey;
    const { fromDate, toDate, dateFilter, sortBy, sortOrder } = filters;

    const params = {
      page: pageParam,
      limit: 10,
      search: debouncedSearch,
      status: activeStatus,
      sortBy,
      sortOrder,
    };

    // Date range logic
    let startDate = fromDate;
    let endDate = toDate;

    if (!startDate && !endDate && dateFilter !== 'All') {
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

      switch (dateFilter) {
        case 'Today':
          startDate = today;
          endDate = today;
          break;
        case 'Yesterday':
          const yesterday = new Date(today);
          yesterday.setDate(yesterday.getDate() - 1);
          startDate = yesterday;
          endDate = yesterday;
          break;
        case 'This Month':
          startDate = new Date(now.getFullYear(), now.getMonth(), 1);
          endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
          break;
      }
    }

    const formatDate = (date) => {
      if (!date) return null;
      if (!(date instanceof Date)) return date;
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    };

    if (startDate) params.startDate = formatDate(startDate);
    if (endDate) params.endDate = formatDate(endDate);

    const res = await axios.get(API.GET_ALL_EXPENSES(agentId), { params });
    return res.data;
  };

  const {
    data,
    error,
    isLoading,
    isRefetching,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    refetch,
    isFetching,
  } = useInfiniteQuery({
    queryKey: ['expenses', { agentId, debouncedSearch, activeStatus, filters }],
    queryFn: fetchExpenses,
    getNextPageParam: (lastPage) => {
      if (lastPage.page < lastPage.totalPages) {
        return lastPage.page + 1;
      }
      return undefined;
    },
    enabled: !!agentId && toggleTab === 'Claims',
    placeholderData: keepPreviousData,
  });

  const claims = useMemo(() => {
    return data?.pages.flatMap((page) => page.data) || [];
  }, [data]);

  const statistics = useMemo(() => {
    return data?.pages[0]?.stats || {
      totalClaims: 0,
      totalAmount: 0,
      rejectedAmount: 0,
      finalClaimAmount: 0,
      averageClaimValue: 0,
      approvedClaims: 0,
      pendingClaims: 0,
      rejectedClaims: 0,
    };
  }, [data]);

  // Refetch when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      refetch();
    }, [refetch])
  );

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

  const formatCurrency = useCallback(amount => {
    return `₹${amount?.toLocaleString('en-IN')}`;
  }, []);



  const renderFooter = () => {
    if (!isFetchingNextPage) return <View style={{ height: 20 }} />;
    return (
      <View style={styles.footerLoader}>
        <ActivityIndicator size="small" color="#E06C0E" />
      </View>
    );
  };

  const renderEmpty = () => {
    if (isLoading) return null;
    return (
      <View style={styles.emptyContainer}>
        <Ionicons name="file-tray-outline" size={64} color="#bbb" />
        <Text style={styles.emptyText}>{t('expenseClaims.empty.noClaims')}</Text>
        <TouchableOpacity
          style={styles.addExpenseButton}
          onPress={() => setToggleTab('Add Expense')}>
          <Ionicons name="add-circle" size={20} color="#fff" />
          <Text style={styles.addExpenseButtonText}>{t('expenseClaims.buttons.addExpense')}</Text>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* Toggle Tabs */}
      <View style={styles.toggleRow}>
        <TouchableOpacity
          onPress={() => setToggleTab('Claims')}
          style={styles.toggleTab}>
          <Text
            style={[
              styles.toggleText,
              toggleTab === 'Claims' && styles.activeToggleText,
            ]}>
            {t('expenseClaims.tabs.claims')}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setToggleTab('Add Expense')}
          style={styles.toggleTab}>
          <Text
            style={[
              styles.toggleText,
              toggleTab === 'Add Expense' && styles.activeToggleText,
            ]}>
            {t('expenseClaims.tabs.addExpense')}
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
                    outputRange: [0, 200],
                  }),
                },
              ],
            },
          ]}
        />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}
      >
        {/* Claims Section */}
        {toggleTab === 'Claims' ? (
          <>
            {/* Error Message */}
            {error && !isLoading && (
              <View style={styles.emptyContainer}>
                <View style={styles.iconContainer}>
                  <Ionicons
                    name="alert-circle-outline"
                    size={38}
                    color="#E06C0E"
                  />
                </View>
                <Text style={styles.errorText}>
                  {t('expenseClaims.errors.loadFailed')}
                </Text>
                <TouchableOpacity onPress={refetch}>
                  <Text style={styles.retryText}>{t('common.retry')}</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Initial Loading State */}
            {isLoading && (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#E06C0E" />
              </View>
            )}

            {!isLoading && (
              <FlatList
                ref={listRef}
                data={claims}
                keyExtractor={(item) => item.id.toString()}
                renderItem={({ item, index }) => (
                  <ClaimCard
                    item={item}
                    fetchExpenses={refetch}
                    isExpanded={expandedIndex === index}
                    onToggle={() =>
                      setExpandedIndex(expandedIndex === index ? null : index)
                    }
                    searchText={debouncedSearch}
                    highlightText={highlightText}
                  />
                )}
                ListHeaderComponent={
                  <ExpenseHeader
                    statistics={statistics}
                    activeStatus={activeStatus}
                    setActiveStatus={setActiveStatus}
                    setExpandedIndex={setExpandedIndex}
                    searchText={searchText}
                    setSearchText={setSearchText}

                    formatCurrency={formatCurrency}
                    showSearchLoader={isFetching && !isRefetching && !isFetchingNextPage}
                    onSearchFocus={handleSearchFocus}
                    onSearchLayout={handleSearchLayout}
                  />
                }
                ListFooterComponent={renderFooter}
                ListEmptyComponent={renderEmpty}
                onEndReached={() => {
                  if (hasNextPage && !isFetchingNextPage) {
                    fetchNextPage();
                  }
                }}
                onEndReachedThreshold={0.5}
                refreshControl={
                  <RefreshControl
                    refreshing={isRefetching}
                    onRefresh={refetch}
                    colors={['#E06C0E']}
                    tintColor={'#E06C0E'}
                  />
                }
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              />
            )}

            {/* Filter FAB */}
            <TouchableOpacity
              style={styles.fab}
              onPress={() => setFilterModalVisible(true)}
              activeOpacity={0.8}>
              <Ionicons name="options" size={24} color="#fff" />
            </TouchableOpacity>

            {/* Unified Filter Modal */}
            <ExpenseFilterModal
              visible={filterModalVisible}
              onClose={() => setFilterModalVisible(false)}
              initialDateFilter={filters.dateFilter}
              initialFromDate={filters.fromDate}
              initialToDate={filters.toDate}
              initialSortBy={filters.sortBy}
              initialSortOrder={filters.sortOrder}
              onApply={(newFilters) => {
                setFilters(prev => ({
                  ...prev,
                  dateFilter: newFilters.dateFilter,
                  fromDate: newFilters.fromDate,
                  toDate: newFilters.toDate,
                  sortBy: newFilters.sortBy,
                  sortOrder: newFilters.sortOrder
                }));
              }}
            />
          </>
        ) : (
          /* Add Expense Section */
          <View style={styles.addExpenseContainer}>
            <AddExpense
              onSuccess={() => {
                setToggleTab('Claims');
                setActiveStatus('Pending');
                setExpandedIndex(null);
                refetch();
              }}
            />
          </View>
        )}
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9f9f9' },
  headerContainer: { width: '100%' },
  scrollContent: { padding: 16, paddingBottom: 40 },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    position: 'relative',
  },
  toggleTab: { flex: 1, alignItems: 'center', paddingVertical: 8, marginTop: 10 },
  toggleText: { fontSize: 14, color: '#aaa', fontWeight: '600' },
  activeToggleText: { color: 'black' },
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
  indicatorContainer: {
    flexDirection: 'row',
    width: '100%',
    height: 2,
    marginBottom: 20,
  },
  indicator: { width: '50%', height: 2, backgroundColor: '#E06C0E' },
  statusFilters: { flexDirection: 'row', marginBottom: 16 },
  statusBtn: {
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#E06C0E',
    marginRight: 10,
    marginTop: 5,
  },
  statusText: { fontSize: 13, color: '#E06C0E' },
  activeStatusBtn: { backgroundColor: '#E06C0E', borderColor: '#E06C0E' },
  activeStatusText: { color: '#fff' },
  emptyContainer: { alignItems: 'center', marginTop: 40 },
  emptyText: { fontSize: 16, color: '#999', marginTop: 8 },
  addExpenseButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E06C0E',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
    marginTop: 20,
    gap: 8,
  },
  addExpenseButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  retryText: {
    backgroundColor: '#E06C0E',
    paddingVertical: 4,
    paddingHorizontal: 30,
    color: '#fff',
    marginTop: 15,
    borderRadius: 20,
  },
  iconContainer: {
    backgroundColor: '#FFF4E8',
    borderRadius: 50,
    padding: 14,
    marginBottom: 12,
  },
  loadingContainer: {
    marginTop: 20,
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchContainer: {
    paddingHorizontal: 0,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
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
  errorText: { fontSize: 15, color: '#E06C0E', textAlign: 'center' },
  dateFilterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E06C0E',
    marginLeft: 8,
    gap: 4,
  },
  dateFilterText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#E06C0E',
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
  filterContainer: {
    paddingHorizontal: 0,
    marginBottom: 16,
  },
  actionButtonsContainer: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  actionButton: {
    flexGrow: 1,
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
    minWidth: '30%',
  },
  actionButtonText: {
    fontSize: 13,
    color: '#333',
    fontWeight: '500',
    flexShrink: 1,
  },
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
  modalButtonTextPrimary: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
  highlightedText: {
    backgroundColor: '#FEF3C7',
    color: '#92400E',
    fontWeight: '600',
  },
  summaryContainer: {
    flexDirection: 'row',
    paddingVertical: 16,
    paddingTop: 0,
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
  summaryValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#E06C0E',
    flexShrink: 1,
  },
  additionalStatsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 0,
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
  amountBreakdownContainer: {
    flexDirection: 'row',
    paddingHorizontal: 0,
    marginBottom: 16,
    gap: 12,
  },
  breakdownCard: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
  },
  breakdownIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F9FAFB',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  breakdownContent: {
    flex: 1,
  },
  breakdownLabel: {
    fontSize: 11,
    color: '#666',
    marginBottom: 3,
  },
  breakdownValue: {
    fontSize: 18,
    fontWeight: '700',
    flexShrink: 1,
  },
  rejectedValue: {
    color: '#EF4444',
  },
  finalClaimValue: {
    color: '#10B981',
  },
  footerLoader: {
    paddingVertical: 20,
    alignItems: 'center',
  },
  addExpenseContainer: {
    flex: 1,
    padding: 16,
  },
});
