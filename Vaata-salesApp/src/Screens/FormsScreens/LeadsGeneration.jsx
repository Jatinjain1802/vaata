
import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  Animated,
  Dimensions,
  FlatList,
  ActivityIndicator,
  Alert,
  RefreshControl,
  Modal,
  ScrollView,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import AddLead from '../../Components/LeadsGeneration/AddLead';
import LeadCard from '../../Components/LeadsGeneration/LeadCard';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API } from '../../Config/api';
import { useFocusEffect } from '@react-navigation/native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import DateFilterDropdown from '../../Components/Common/DateFilterDropdown';
import FilterModal from '../../Components/ExpenseClaims/FilterModal';

const { width } = Dimensions.get('window');
const TAB_WIDTH = (width - 32) / 2; // Account for padding

const LeadsGeneration = () => {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const route = useRoute();
  const [toggleTab, setToggleTab] = useState('See Leads');
  const [editingLead, setEditingLead] = useState(null);
  const indicatorAnim = useRef(new Animated.Value(0)).current;

  // Leads Data List State
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  // Stats State
  const [stats, setStats] = useState({
    total_leads: 0,
    converted_leads: 0,
    new_leads: 0,
    contacted_leads: 0,
    lost_leads: 0
  });

  // Filters and Search State
  const [searchText, setSearchText] = useState('');
  const [debouncedSearchText, setDebouncedSearchText] = useState('');
  const [activeStatus, setActiveStatus] = useState('All');
  const [dateFilter, setDateFilter] = useState('All'); // 'Today', 'Yesterday', 'This Month', 'All'

  // Advanced Filters & Sort
  const [fromDate, setFromDate] = useState(null);
  const [toDate, setToDate] = useState(null);
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const [showDateFilterDropdown, setShowDateFilterDropdown] = useState(false);

  // Sorting
  const [sortBy, setSortBy] = useState('date'); // date, name, shop
  const [sortOrder, setSortOrder] = useState('desc'); // asc, desc
  const [showSortModal, setShowSortModal] = useState(false);
  const [tempSortBy, setTempSortBy] = useState('date');
  const [tempSortOrder, setTempSortOrder] = useState('desc');

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchText(searchText);
    }, 500);
    return () => clearTimeout(timer);
  }, [searchText]);

  // Animate tab indicator
  useEffect(() => {
    Animated.timing(indicatorAnim, {
      toValue: toggleTab === 'See Leads' ? 0 : 1,
      duration: 300,
      useNativeDriver: false, // width/translateX layout animation
    }).start();
  }, [toggleTab]);

  // Main fetch mechanism
  const fetchLeads = async (pageNumber = 1) => {
    if (pageNumber === 1) setLoading(true);
    else setLoadingMore(true);
    setError(null);

    try {
      const token = await AsyncStorage.getItem('token'); // Use 'token' consistent with other screens, verify key 'authToken' vs 'token'
      // LeadsGeneration original used 'authToken', Demo used 'token'. Let's check api.js or try both?
      // Usually it's 'token'. If fails, check 'authToken'.
      // Original file used 'authToken' at line 51. I will stick with that to be safe but usually standard is 'token'.
      // Let's rely on standard practice or check usage.
      // But wait, the original file had `const token = await AsyncStorage.getItem('authToken');`
      // and `const userId = await AsyncStorage.getItem('userId');`
      // I'll stick to 'authToken' if that's what was working, but DemoProductHandover uses 'token'.
      // I'll try getting both just in case.
      let authToken = await AsyncStorage.getItem('authToken');
      if (!authToken) authToken = await AsyncStorage.getItem('token');

      const userId = await AsyncStorage.getItem('userId');

      if (!userId) {
        console.warn("No User ID found");
        setLoading(false);
        return;
      }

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

      const response = await axios.get(API.LEADS_BY_EMPLOYEE(userId), {
        headers: { Authorization: `Bearer ${authToken}` },
        params
      });

      if (response.data && response.data.success) {
        const newLeads = response.data.data;

        // Map fields if necessary (backend returns fields as is)
        // Existing mapping in original file:
        /*
        const mappedLeads = response.data.map(lead => ({
            id: lead.id,
            person_name: lead.person_name,
            ...
        }));
        */
        // The backend now returns raw rows, keys should match. I'll just use them directly or map if needed.
        // Assuming backend keys are snake_case as per SQL. Frontend uses snake_case mostly too.

        if (pageNumber === 1) {
          setLeads(newLeads);
        } else {
          setLeads(prev => [...prev, ...newLeads]);
        }

        setHasMore(newLeads.length === 10);
        setPage(pageNumber);
      } else {
        // Handle success: false
        console.warn("API returned success: false", response.data);
      }

    } catch (err) {
      console.error("Error fetching leads:", err);
      setError(err);
    } finally {
      setLoading(false);
      setLoadingMore(false);
      setRefreshing(false);
    }
  };

  const fetchStats = async () => {
    try {
      let authToken = await AsyncStorage.getItem('authToken');
      if (!authToken) authToken = await AsyncStorage.getItem('token');
      const userId = await AsyncStorage.getItem('userId');

      const dateParams = getDateRangeParams();
      const params = {
        search: debouncedSearchText,
        employee_id: userId,
        ...dateParams
      };

      const response = await axios.get(API.LEADS_STATS, {
        headers: { Authorization: `Bearer ${authToken}` },
        params
      });

      if (response.data && response.data.success) {
        setStats(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const getDateRangeParams = () => {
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
      const end = new Date(now.getFullYear(), now.getMonth() + 1, 0); // Last day of month
      // Actually end date should be current date or end of month?
      // Usually 'This Month' implies 1st to End.
      // Let's use start and today for "This Month to Date" or end for full month.
      return {
        startDate: start.toISOString().split('T')[0],
        endDate: end.toISOString().split('T')[0]
      };
    }
    return {};
  };

  // Effect to refetch when filters change and handle Edit params
  useFocusEffect(
    useCallback(() => {
      if (route.params?.editLead) {
        setToggleTab('Create Lead');
        setEditingLead(route.params.editLead);
        // Clear params so we don't re-trigger
        navigation.setParams({ editLead: null });
      } else if (toggleTab === 'See Leads') {
        fetchLeads(1);
        fetchStats();
      }
    }, [toggleTab, debouncedSearchText, dateFilter, fromDate, toDate, sortBy, sortOrder, activeStatus, route.params?.editLead])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([fetchLeads(1), fetchStats()]);
    setRefreshing(false); // Handled in finally too but safe here
  };

  const loadMore = () => {
    if (!loadingMore && !loading && hasMore) {
      fetchLeads(page + 1);
    }
  };

  const handleLeadSuccess = () => {
    setToggleTab('See Leads');
    setEditingLead(null);
    fetchLeads(1); // Ensure list is refreshed
  };

  // Render Item
  const renderItem = useCallback(({ item }) => (
    <LeadCard
      item={item}
      searchText={searchText}
    // Passing navigation handling if needed, LeadCard handles it usually via useNavigation
    />
  ), [searchText]);

  const highlightText = (text, searchQuery) => {
    // Helper usually in LeadCard or passed down. LeadCard in LeadsList had it.
    // I'll assume updated LeadCard handles it or I need to pass a highlighter.
    // The original LeadsList passed `highlightText` function to LeadCard.
    // I should re-implement it here if LeadCard expects it.
    if (!text) return <Text>N/A</Text>;
    const textStr = String(text);
    if (!searchQuery || !searchQuery.trim()) return <Text>{textStr}</Text>;

    const query = searchQuery.trim().toLowerCase();
    const textLower = textStr.toLowerCase();
    if (!textLower.includes(query)) return <Text>{textStr}</Text>;

    const parts = [];
    let lastIndex = 0;
    let index = textLower.indexOf(query, lastIndex);
    while (index !== -1) {
      if (index > lastIndex) {
        parts.push(<Text key={`text-${lastIndex}`}>{textStr.substring(lastIndex, index)}</Text>);
      }
      parts.push(
        <Text key={`highlight-${index}`} style={{ backgroundColor: '#FFE0B2', color: '#E65100', fontWeight: 'bold' }}>
          {textStr.substring(index, index + query.length)}
        </Text>
      );
      lastIndex = index + query.length;
      index = textLower.indexOf(query, lastIndex);
    }
    if (lastIndex < textStr.length) {
      parts.push(<Text key={`text-${lastIndex}`}>{textStr.substring(lastIndex)}</Text>);
    }
    return <Text>{parts}</Text>;
  };

  return (
    <View style={styles.mainContainer}>
      {/* Tabs */}
      <View style={styles.toggleRow}>
        <TouchableOpacity
          onPress={() => setToggleTab('See Leads')}
          style={styles.toggleTab}>
          <Text
            style={[
              styles.toggleText,
              toggleTab === 'See Leads' && styles.activeToggleText,
            ]}>
            {t('leads.seeLeads')}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setToggleTab('Create Lead')}
          style={styles.toggleTab}>
          <Text
            style={[
              styles.toggleText,
              toggleTab === 'Create Lead' && styles.activeToggleText,
            ]}>
            {t('leads.createLead')}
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
      <View style={styles.content}>
        {toggleTab === 'See Leads' ? (
          <View style={styles.listContainer}>
            <FlatList
              data={leads}
              renderItem={({ item }) => (
                <LeadCard
                  item={item}
                  searchText={searchText}
                  highlightText={highlightText}
                  onPress={() => navigation.navigate('LeadDetail', { lead: item })}
                />
              )}
              keyExtractor={item => item.id.toString()}
              contentContainerStyle={{ paddingBottom: 40, paddingHorizontal: 16 }}
              showsVerticalScrollIndicator={false}
              onEndReached={loadMore}
              onEndReachedThreshold={0.5}
              refreshControl={
                <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#E06C0E']} />
              }
              ListHeaderComponent={
                <>
                  {/* Summary Cards */}
                  <View style={styles.summaryContainer}>
                    <View style={styles.summaryCard}>
                      <View style={styles.summaryIconContainer}>
                        <MaterialCommunityIcons name="account-group-outline" size={28} color="#E06C0E" />
                      </View>
                      <View style={styles.summaryContent}>
                        <Text style={styles.summaryLabel}>{t('leads.list.totalLeads')}</Text>
                        <Text style={styles.summaryValue}>{stats.total_leads || 0}</Text>
                      </View>
                    </View>

                  </View>

                  {/* Status Filters */}
                  <View style={styles.statusFilters}>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                      {['All', 'New', 'Contacted', 'Converted', 'Lost'].map((status, index) => (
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
                            {t(`leads.status.${status.toLowerCase()}`) || status}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </View>

                  {/* Search and Filters */}
                  <View style={styles.searchFilterContainer}>
                    <View style={[
                      styles.searchInputContainer,
                      searchText.trim().length > 0 && styles.searchInputContainerActive,
                    ]}>
                      <Ionicons
                        name="search"
                        size={20}
                        color={searchText.trim().length > 0 ? "#E06C0E" : "#999"}
                        style={styles.searchIcon}
                      />
                      <TextInput
                        style={styles.searchInput}
                        placeholder={t('leads.list.searchPlaceholder')}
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

                    {/* Action Buttons Row */}
                    <View style={styles.actionButtonsRow}>
                      <TouchableOpacity
                        style={styles.actionButton}
                        onPress={() => setFilterModalVisible(true)}
                      >
                        <Ionicons name="calendar-outline" size={18} color="#E06C0E" />
                        <Text style={styles.actionButtonText}>{t('leads.list.date')}</Text>
                        {(fromDate || toDate) && <View style={styles.filterBadge} />}
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.actionButton}
                        onPress={() => {
                          setTempSortBy(sortBy);
                          setTempSortOrder(sortOrder);
                          setShowSortModal(true);
                        }}
                      >
                        <Ionicons name="swap-vertical-outline" size={18} color="#E06C0E" />
                        <Text style={styles.actionButtonText}>{t('leads.list.sort')}</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.actionButton}
                        onPress={() => setShowDateFilterDropdown(true)}
                      >
                        <Text style={styles.actionButtonText}>{
                          dateFilter === 'Today' ? t('orders.dateFilter.today') :
                            dateFilter === 'Yesterday' ? t('orders.dateFilter.yesterday') :
                              dateFilter === 'This Month' ? t('orders.dateFilter.thisMonth') :
                                dateFilter === 'All' ? t('orders.dateFilter.all') : dateFilter
                        }</Text>
                        <Ionicons name="chevron-down" size={18} color="#E06C0E" />
                      </TouchableOpacity>
                    </View>
                  </View>
                </>
              }
              ListEmptyComponent={
                loading && page === 1 && !refreshing ? (
                  <View style={[styles.emptyContainer, { marginTop: 40 }]}>
                    <ActivityIndicator size="large" color="#E06C0E" />
                    <Text style={[styles.emptyText, { marginTop: 15 }]}>{t('common.loading')}</Text>
                  </View>
                ) : (
                  !loading && (
                    <View style={styles.emptyContainer}>
                      <Ionicons name="people-outline" size={64} color="#bbb" />
                      <Text style={styles.emptyText}>
                        {leads.length === 0 ? t('leads.list.noLeadsFound') : t('leads.list.noResults')}
                      </Text>
                    </View>
                  )
                )
              }
              ListFooterComponent={loadingMore ? <ActivityIndicator size="small" color="#E06C0E" style={{ marginVertical: 10 }} /> : null}
            />

            {/* Modals */}
            <DateFilterDropdown
              visible={showDateFilterDropdown}
              onClose={() => setShowDateFilterDropdown(false)}
              dateFilter={dateFilter}
              onSelect={(option) => {
                setDateFilter(option);
                setFromDate(null);
                setToDate(null);
              }}
              options={[
                { label: t('orders.dateFilter.today'), value: 'Today' },
                { label: t('orders.dateFilter.yesterday'), value: 'Yesterday' },
                { label: t('orders.dateFilter.thisMonth'), value: 'This Month' },
                { label: t('orders.dateFilter.all'), value: 'All' },
              ]}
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
              onRequestClose={() => setShowSortModal(false)}
            >
              <TouchableOpacity
                style={styles.modalOverlay}
                activeOpacity={1}
                onPressOut={() => setShowSortModal(false)}
              >
                <TouchableOpacity activeOpacity={1} style={styles.modalContainer}>
                  <Text style={styles.modalTitle}>{t('leads.list.sort')}</Text>

                  <Text style={styles.sortSectionTitle}>{t('leads.list.sortBy')}</Text>
                  {['date', 'name', 'shop'].map(option => (
                    <TouchableOpacity
                      key={option}
                      style={[
                        styles.sortOption,
                        tempSortBy === option && styles.sortOptionActive,
                      ]}
                      onPress={() => setTempSortBy(option)}
                    >
                      <Text style={[
                        styles.sortOptionText,
                        tempSortBy === option && styles.sortOptionTextActive,
                      ]}>
                        {option === 'date' ? t('leads.list.sortDate') :
                          option === 'name' ? t('leads.list.sortName') :
                            'Shop Name'}
                      </Text>
                      {tempSortBy === option && (
                        <Ionicons name="checkmark" size={20} color="#E06C0E" />
                      )}
                    </TouchableOpacity>
                  ))}

                  <Text style={styles.sortSectionTitle}>{t('leads.list.order')}</Text>
                  {['asc', 'desc'].map(option => (
                    <TouchableOpacity
                      key={option}
                      style={[
                        styles.sortOption,
                        tempSortOrder === option && styles.sortOptionActive,
                      ]}
                      onPress={() => setTempSortOrder(option)}
                    >
                      <Text style={[
                        styles.sortOptionText,
                        tempSortOrder === option && styles.sortOptionTextActive,
                      ]}>
                        {option === 'asc' ? t('leads.list.ascending') : t('leads.list.descending')}
                      </Text>
                      {tempSortOrder === option && (
                        <Ionicons name="checkmark" size={20} color="#E06C0E" />
                      )}
                    </TouchableOpacity>
                  ))}

                  <View style={styles.modalButtons}>
                    <TouchableOpacity
                      style={[styles.modalButton, styles.modalButtonPrimary]}
                      onPress={() => {
                        setSortBy(tempSortBy);
                        setSortOrder(tempSortOrder);
                        setShowSortModal(false);
                      }}
                    >
                      <Text style={styles.modalButtonTextPrimary}>{t('leads.list.done')}</Text>
                    </TouchableOpacity>
                  </View>
                </TouchableOpacity>
              </TouchableOpacity>
            </Modal>
          </View>
        ) : (
          <View style={styles.addLeadContainer}>
            <AddLead onSuccess={handleLeadSuccess} initialData={editingLead} />
          </View>
        )}
      </View>
    </View>
  );
};

export default LeadsGeneration;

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
    height: 2,
    marginBottom: 0,
    paddingHorizontal: 16,
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    zIndex: 1,
  },
  indicator: {
    width: '50%',
    height: 2,
    backgroundColor: '#E06C0E',
  },
  content: {
    flex: 1,
  },
  listContainer: {
    flex: 1,
  },
  addLeadContainer: {
    flex: 1,
    padding: 16,
  },
  summaryContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
    gap: 12,
    marginTop: 16,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  summaryIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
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
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  statusFilters: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  statusBtn: {
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E06C0E',
    marginRight: 10,
    backgroundColor: '#fff',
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
  searchFilterContainer: {
    gap: 12,
    marginBottom: 16,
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
    backgroundColor: '#FFF8F1',
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#333',
    paddingVertical: 10,
  },
  actionButtonsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    gap: 6,
  },
  actionButtonText: {
    fontSize: 12,
    color: '#374151',
    fontWeight: '500',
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
    marginTop: 40,
    paddingBottom: 40,
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
    marginTop: 8,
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
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 20,
    textAlign: 'center',
  },
  sortSectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
    marginTop: 10,
    marginBottom: 10,
  },
  sortOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginBottom: 8,
    backgroundColor: '#F9FAFB',
  },
  sortOptionActive: {
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#E06C0E',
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
    marginTop: 20,
    flexDirection: 'row',
    gap: 12,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  modalButtonPrimary: {
    backgroundColor: '#E06C0E',
  },
  modalButtonTextPrimary: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
  },
});
