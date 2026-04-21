
// screens/StockManagement/index.js
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  ScrollView,
  Text,
  RefreshControl,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Modal,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import TabSwitcher from '../../Components/StockManagement/TabSwitcher';
import StockCard from '../../Components/StockManagement/StockList/StockCard';
import AddStock from '../../Components/StockManagement/AddStock';
import { useProducts } from '../../Components/StockManagement/useProducts';
import { io } from "socket.io-client";
import { API } from '../../Config/api';
import Material from 'react-native-vector-icons/MaterialCommunityIcons';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import CustomAlert from '../../Components/Common/CustomAlert';
import EmptyState from '../../Components/StockManagement/Common/EmptyState';
import StockFilterModal from '../../Components/StockManagement/StockFilterModal';

const BASE_URL = API.BASE_URL;

// --- Header Component ---
const StockHeader = React.memo(({
  statistics,
  activeStatus,
  setActiveStatus,
  searchText,
  setSearchText,
}) => {
  const { t } = useTranslation();
  const [inExpanded, setInExpanded] = useState(false);
  const [outExpanded, setOutExpanded] = useState(false);

  const getStatusLabel = (status) => {
    switch (status) {
      case 'Approved': return t('stockManagement.approved');
      case 'Pending': return t('stockManagement.pending');
      case 'Rejected': return t('stockManagement.rejected');
      case 'All': return t('stockManagement.all');
      default: return status;
    }
  };


  return (
    <View style={styles.headerContainer}>
      {/* Summary Cards */}
      <View style={styles.summaryContainer}>
        {/* Stock Return (IN) */}
        <TouchableOpacity
          activeOpacity={0.9}
          style={[styles.summaryCard, inExpanded && styles.summaryCardExpanded]}
          onPress={() => setInExpanded(!inExpanded)}
        >
          <View style={styles.cardMainContent}>
            <View style={[styles.summaryIconContainer, { backgroundColor: '#dcfce7' }]}>
              <Material name="arrow-down-bold-circle" size={28} color="#166534" />
            </View>
            <View style={styles.summaryContent}>
              <Text style={styles.summaryLabel}>{t('stockManagement.stockReturn')}</Text>
              <Text style={[styles.summaryValue, { color: '#166534' }]}>{statistics.totalStockIn || 0}</Text>
            </View>
            <Ionicons
              name={inExpanded ? "chevron-up" : "chevron-down"}
              size={18}
              color="#bbb"
              style={styles.expandIcon}
            />
          </View>

          {inExpanded && (
            <View style={styles.dropdownBreakdown}>
              <View style={styles.dropdownItem}>
                <View style={[styles.statusDot, { backgroundColor: '#10B981' }]} />
                <Text style={styles.dropdownLabel}>{t('stockManagement.approved')}</Text>
                <Text style={styles.dropdownValue}>{statistics.stockInApproved || 0}</Text>
              </View>
              <View style={styles.dropdownItem}>
                <View style={[styles.statusDot, { backgroundColor: '#F59E0B' }]} />
                <Text style={styles.dropdownLabel}>{t('stockManagement.pending')}</Text>
                <Text style={styles.dropdownValue}>{statistics.stockInPending || 0}</Text>
              </View>
              <View style={styles.dropdownItem}>
                <View style={[styles.statusDot, { backgroundColor: '#EF4444' }]} />
                <Text style={styles.dropdownLabel}>{t('stockManagement.rejected')}</Text>
                <Text style={styles.dropdownValue}>{statistics.stockInRejected || 0}</Text>
              </View>
            </View>
          )}
        </TouchableOpacity>

        {/* Stock Receive (OUT) */}
        <TouchableOpacity
          activeOpacity={0.9}
          style={[styles.summaryCard, outExpanded && styles.summaryCardExpanded]}
          onPress={() => setOutExpanded(!outExpanded)}
        >
          <View style={styles.cardMainContent}>
            <View style={[styles.summaryIconContainer, { backgroundColor: '#fee2e2' }]}>
              <Material name="arrow-up-bold-circle" size={28} color="#991b1b" />
            </View>
            <View style={styles.summaryContent}>
              <Text style={styles.summaryLabel}>{t('stockManagement.stockReceive')}</Text>
              <Text style={[styles.summaryValue, { color: '#991b1b' }]}>{statistics.totalStockOut || 0}</Text>
            </View>
            <Ionicons
              name={outExpanded ? "chevron-up" : "chevron-down"}
              size={18}
              color="#bbb"
              style={styles.expandIcon}
            />
          </View>

          {outExpanded && (
            <View style={styles.dropdownBreakdown}>
              <View style={styles.dropdownItem}>
                <View style={[styles.statusDot, { backgroundColor: '#10B981' }]} />
                <Text style={styles.dropdownLabel}>{t('stockManagement.approved')}</Text>
                <Text style={styles.dropdownValue}>{statistics.stockOutApproved || 0}</Text>
              </View>
              <View style={styles.dropdownItem}>
                <View style={[styles.statusDot, { backgroundColor: '#F59E0B' }]} />
                <Text style={styles.dropdownLabel}>{t('stockManagement.pending')}</Text>
                <Text style={styles.dropdownValue}>{statistics.stockOutPending || 0}</Text>
              </View>
              <View style={styles.dropdownItem}>
                <View style={[styles.statusDot, { backgroundColor: '#EF4444' }]} />
                <Text style={styles.dropdownLabel}>{t('stockManagement.rejected')}</Text>
                <Text style={styles.dropdownValue}>{statistics.stockOutRejected || 0}</Text>
              </View>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* Additional Stats */}
      <View style={styles.additionalStatsContainer}>
        <View style={styles.statItem}>
          <Material name="check-circle" size={20} color="#10B981" />
          <Text style={styles.statValue}>{statistics.approvedStocks || 0}</Text>
          <Text style={styles.statLabel}>{t('stockManagement.approved')}</Text>
        </View>
        <View style={styles.statItem}>
          <Material name="clock-outline" size={20} color="#F59E0B" />
          <Text style={styles.statValue}>{statistics.pendingStocks || 0}</Text>
          <Text style={styles.statLabel}>{t('stockManagement.pending')}</Text>
        </View>
        <View style={styles.statItem}>
          <Material name="close-circle" size={20} color="#EF4444" />
          <Text style={styles.statValue}>{statistics.rejectedStocks || 0}</Text>
          <Text style={styles.statLabel}>{t('stockManagement.rejected')}</Text>
        </View>
      </View>

      <View style={styles.statusFilters}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {['All', 'Pending', 'Approved', 'Rejected'].map((item, index) => (
            <TouchableOpacity
              key={index}
              style={[
                styles.statusBtn,
                activeStatus === item && styles.activeStatusBtn,
              ]}
              onPress={() => setActiveStatus(item)}>
              <Text
                style={[
                  styles.statusText,
                  activeStatus === item && styles.activeStatusText,
                ]}>
                {getStatusLabel(item)}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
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
            placeholder={t('stockManagement.searchPlaceholder')}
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

      <View style={styles.listHeaderTitle}>
        <Text style={styles.listHeaderText}>{t('stockManagement.transactions')}</Text>
      </View>
    </View>
  );
});

export default function StockManagement({ route, navigation, user: propUser }) {
  const { t } = useTranslation();
  const user = propUser || route?.params?.user || { id: 1, name: 'Agent Name', role: 'Agent' };
  const queryClient = useQueryClient();

  // Tab State
  const [toggleTab, setToggleTab] = useState('Stock List');
  const [selectedStock, setSelectedStock] = useState(null);

  // Filter States
  const [searchText, setSearchText] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [activeStatus, setActiveStatus] = useState('All');
  const [activeType, setActiveType] = useState('All');
  const [dateFilter, setDateFilter] = useState('Today');
  const [fromDate, setFromDate] = useState(null);
  const [toDate, setToDate] = useState(null);
  const [sortBy, setSortBy] = useState('created_at');
  const [sortOrder, setSortOrder] = useState('desc');

  // Modal States
  const [filterModalVisible, setFilterModalVisible] = useState(false);

  const [alertConfig, setAlertConfig] = useState({
    visible: false,
    title: '',
    message: '',
    type: 'info',
    onConfirm: null,
  });

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchText);
    }, 500);
    return () => clearTimeout(timer);
  }, [searchText]);

  // Fetch stocks with InfiniteQuery
  const fetchAgentStocks = async ({ pageParam = 1 }) => {
    const token = await AsyncStorage.getItem('token');

    // Calculate dates based on filter
    let startD, endD;
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const formatDate = (date) => {
      if (!date) return null;
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    };

    if (fromDate && toDate) {
      startD = formatDate(fromDate);
      endD = formatDate(toDate);
    } else {
      switch (dateFilter) {
        case 'Today':
          startD = formatDate(today);
          endD = formatDate(today);
          break;
        case 'Yesterday':
          const yesterday = new Date(today);
          yesterday.setDate(yesterday.getDate() - 1);
          startD = formatDate(yesterday);
          endD = formatDate(yesterday);
          break;
        case 'This Month':
          const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
          const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
          startD = formatDate(firstDay);
          endD = formatDate(lastDay);
          break;
        case 'All':
        default:
          startD = null;
          endD = null;
          break;
      }
    }

    const { data } = await axios.get(API.STOCK_GET_PAGINATED(user.employee_id || user.id), {
      headers: { Authorization: `Bearer ${token}` },
      params: {
        page: pageParam,
        limit: 10,
        search: debouncedSearch,
        status: activeStatus,
        type: activeType,
        startDate: startD,
        endDate: endD,
        sortBy,
        sortOrder,
      }
    });
    return data;
  };

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    isError,
    refetch,
  } = useInfiniteQuery({
    queryKey: ['agentStocks', user.id, debouncedSearch, activeStatus, activeType, dateFilter, fromDate, toDate, sortBy, sortOrder],
    queryParam: 'page',
    queryFn: fetchAgentStocks,
    getNextPageParam: (lastPage) => {
      if (lastPage.page < lastPage.totalPages) {
        return lastPage.page + 1;
      }
      return undefined;
    },
  });

  // Group joined rows by transaction_id
  const groupedStocks = useMemo(() => {
    if (!data) return [];
    const allRows = data.pages.flatMap(page => page.data);

    const groups = {};
    allRows.forEach(row => {
      const gId = row.transaction_id || row.id;
      if (!groups[gId]) {
        groups[gId] = {
          ...row,
          items: []
        };
      }
      groups[gId].items.push({
        product_code: row.product_code,
        product_name: row.product_name,
        quantity: row.quantity,
        remarks: row.item_remarks
      });
    });
    return Object.values(groups);
  }, [data]);

  const statistics = useMemo(() => {
    return data?.pages[0]?.stats || {};
  }, [data]);

  // Product hook
  const { products, loading: productsLoading, fetchProducts } = useProducts('demo');

  // Socket Listener
  useEffect(() => {
    const socket = io(BASE_URL);
    socket.on(`device_notification_${user.employee_id || user.id}`, (msg) => {
      if (msg?.entity_type === 'stock') {
        refetch();
      }
    });
    return () => socket.disconnect();
  }, [user.id, refetch]);

  const showAlert = (title, message, type = 'info', onConfirm = null) => {
    setAlertConfig({
      visible: true,
      title,
      message,
      type,
      onConfirm: onConfirm ? () => { onConfirm(); setAlertConfig(p => ({ ...p, visible: false })); } : null,
    });
  };

  const hideAlert = () => setAlertConfig(prev => ({ ...prev, visible: false }));

  // --- Handlers ---
  const handleTabChange = tab => {
    setToggleTab(tab);
    if (tab === 'Stock List') setSelectedStock(null);
  };

  const handleEditStock = stock => {
    // We need to pass the stock in the format AddStock expects
    setSelectedStock(stock);
    setToggleTab('Add Stock');
  };

  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      const token = await AsyncStorage.getItem('token');
      return axios.delete(API.STOCK_DELETE(id), {
        headers: { Authorization: `Bearer ${token}` }
      });
    },
    onSuccess: () => {
      refetch();
      fetchProducts();
      showAlert(t('stockManagement.alerts.success'), t('stockManagement.alerts.deleteSuccess'), 'success');
    },
    onError: (err) => {
      showAlert(t('stockManagement.alerts.error'), err.response?.data?.message || t('stockManagement.alerts.deleteFailed'), 'error');
    }
  });

  const handleDeleteStock = (id) => {
    showAlert(t('stockManagement.alerts.confirmDelete'), t('stockManagement.alerts.deleteMessage'), 'warning', () => {
      deleteMutation.mutate(id);
    });
  };

  const createMutation = useMutation({
    mutationFn: async (formData) => {
      const token = await AsyncStorage.getItem('token');
      return axios.post(API.STOCK_CREATE, formData, {
        headers: { Authorization: `Bearer ${token}` }
      });
    },
    onSuccess: () => {
      refetch();
      setToggleTab('Stock List');
      showAlert(t('stockManagement.alerts.success'), t('stockManagement.alerts.submitSuccess'), 'success');
    },
    onError: (err) => {
      showAlert(t('stockManagement.alerts.error'), err.response?.data?.message || t('stockManagement.alerts.submitFailed'), 'error');
    }
  });

  const updateMutation = useMutation({
    mutationFn: async (formData) => {
      const token = await AsyncStorage.getItem('token');
      return axios.put(API.STOCK_UPDATE(selectedStock.transaction_id), formData, {
        headers: { Authorization: `Bearer ${token}` }
      });
    },
    onSuccess: () => {
      refetch();
      setSelectedStock(null);
      setToggleTab('Stock List');
      showAlert(t('stockManagement.alerts.success'), t('stockManagement.alerts.updateSuccess'), 'success');
    },
    onError: (err) => {
      showAlert(t('stockManagement.alerts.error'), err.response?.data?.message || t('stockManagement.alerts.updateFailed'), 'error');
    }
  });

  const handleStockSubmitted = (formData) => {
    if (selectedStock) {
      updateMutation.mutate(formData);
    } else {
      createMutation.mutate(formData);
    }
  };

  const highlightText = useCallback((text, query) => {
    if (!text || !query) return <Text>{text}</Text>;
    const parts = String(text).split(new RegExp(`(${query})`, 'gi'));
    return (
      <Text>
        {parts.map((part, i) => (
          part.toLowerCase() === query.toLowerCase() ?
            <Text key={i} style={{ backgroundColor: '#fed7aa' }}>{part}</Text> :
            part
        ))}
      </Text>
    );
  }, []);

  return (
    <View style={styles.container}>
      {/* Tab Switcher */}
      <View style={styles.tabContainer}>
        <TabSwitcher activeTab={toggleTab} onTabChange={handleTabChange} />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}
      >

        {toggleTab === 'Stock List' ? (
          <View style={{ flex: 1 }}>
            <FlatList
              data={groupedStocks}
              keyExtractor={(item) => item.transaction_id || item.id}
              renderItem={({ item }) => (
                <View style={{ paddingHorizontal: 16 }}>
                  <StockCard
                    stock={item}
                    searchQuery={debouncedSearch}
                    highlightText={highlightText}
                    onEdit={() => handleEditStock(item)}
                    onDelete={() => handleDeleteStock(item.transaction_id)}
                  />
                </View>
              )}
              ListHeaderComponent={
                <StockHeader
                  statistics={statistics}
                  activeStatus={activeStatus}
                  setActiveStatus={setActiveStatus}
                  searchText={searchText}
                  setSearchText={setSearchText}
                />
              }
              ListEmptyComponent={
                !isLoading && (
                  <EmptyState
                    icon="cube-outline"
                    title={debouncedSearch ? t('stockManagement.noMatches') : t('stockManagement.noRecords')}
                    subtitle={t('stockManagement.startAdding')}
                    showButton={!debouncedSearch}
                    buttonText={t('stockManagement.addStock')}
                    onButtonPress={() => setToggleTab('Add Stock')}
                  />
                )
              }
              ListFooterComponent={
                isFetchingNextPage ? (
                  <ActivityIndicator size="small" color="#E06C0E" style={{ marginVertical: 20 }} />
                ) : null
              }
              onEndReached={() => hasNextPage && fetchNextPage()}
              onEndReachedThreshold={0.3}
              refreshControl={
                <RefreshControl refreshing={isLoading} onRefresh={refetch} colors={['#E06C0E']} />
              }
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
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
          <View style={{ flex: 1 }}>
            <AddStock
              user={user}
              products={products}
              productsLoading={productsLoading}
              selectedStock={selectedStock}
              onSubmit={handleStockSubmitted}
              onCancel={() => {
                setSelectedStock(null);
                setToggleTab('Stock List');
              }}
              onSuccess={() => { }} // handled by mutations
              showAlert={showAlert}
              onRefresh={fetchProducts}
            />
          </View>
        )}
      </KeyboardAvoidingView>


      {/* Unified Filter Modal */}
      <StockFilterModal
        visible={filterModalVisible}
        onClose={() => setFilterModalVisible(false)}
        initialDateFilter={dateFilter}
        initialFromDate={fromDate}
        initialToDate={toDate}
        initialSortBy={sortBy}
        initialSortOrder={sortOrder}
        initialType={activeType}
        onApply={(newFilters) => {
          setDateFilter(newFilters.dateFilter);
          setFromDate(newFilters.fromDate);
          setToDate(newFilters.toDate);
          setSortBy(newFilters.sortBy);
          setSortOrder(newFilters.sortOrder);
          setActiveType(newFilters.type);
        }}
      />

      <CustomAlert
        visible={alertConfig.visible} title={alertConfig.title} message={alertConfig.message}
        type={alertConfig.type} onClose={hideAlert} onConfirm={alertConfig.onConfirm}
      />
    </View >
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  tabContainer: { paddingHorizontal: 16, paddingTop: 16, backgroundColor: '#f5f5f5' },
  headerContainer: { paddingHorizontal: 16, paddingTop: 16 },
  summaryContainer: { flexDirection: 'column', gap: 12, marginBottom: 16 },
  summaryCard: {
    backgroundColor: '#fff', borderRadius: 16, padding: 12,
    borderWidth: 1, borderColor: '#E5E7EB',
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4,
  },
  summaryCardExpanded: {
    borderColor: '#E06C0E',
    backgroundColor: '#fff',
  },
  cardMainContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  summaryIconContainer: {
    width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center', marginRight: 8
  },
  summaryContent: { flex: 1 },
  summaryLabel: { fontSize: 10, color: '#666', marginBottom: 2, fontWeight: '600' },
  summaryValue: { fontSize: 18, fontWeight: '800' },
  expandIcon: { marginLeft: 4 },
  dropdownBreakdown: {
    marginTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
    paddingTop: 8,
    gap: 6,
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 2,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 8,
  },
  dropdownLabel: {
    flex: 1,
    fontSize: 11,
    color: '#666',
    fontWeight: '500',
  },
  dropdownValue: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1F2937',
  },
  additionalStatsContainer: { flexDirection: 'row', gap: 12, marginBottom: 16 },
  statItem: {
    flex: 1, backgroundColor: '#fff', borderRadius: 12, padding: 10,
    alignItems: 'center', borderWidth: 1, borderColor: '#E5E7EB',
  },
  statValue: { fontSize: 16, fontWeight: '700', color: '#1F2937' },
  statLabel: { fontSize: 11, color: '#6B7280', marginTop: 2 },
  scrollContent: { paddingBottom: 40 },
  searchContainer: { marginBottom: 12, flexDirection: 'row' },
  searchInputContainer: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff',
    borderRadius: 12, paddingHorizontal: 12, borderWidth: 1, borderColor: '#E5E7EB',
  },
  searchInputContainerActive: { borderColor: '#E06C0E', backgroundColor: '#FFF2E8' },
  searchIcon: { marginRight: 8 },
  searchInput: { flex: 1, fontSize: 14, color: '#1F2937', paddingVertical: 10 },
  statusFilters: { flexDirection: 'row', marginBottom: 12 },
  statusBtn: {
    paddingVertical: 6, paddingHorizontal: 16, borderRadius: 20, borderWidth: 2,
    borderColor: '#E06C0E', marginRight: 8, marginTop: 5,
  },
  activeStatusBtn: { backgroundColor: '#E06C0E', borderColor: '#E06C0E' },
  statusText: { fontSize: 13, color: '#E06C0E' },
  activeStatusText: { color: '#fff' },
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
  actionButtonsContainer: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
    marginBottom: 16,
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
  filterBadge: {
    position: 'absolute', top: 4, right: 4, width: 6, height: 6, borderRadius: 3, backgroundColor: '#EF4444',
  },
  listHeaderTitle: { marginBottom: 12 },
  listHeaderText: { fontSize: 18, fontWeight: '700', color: '#1F2937' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 24 },
  modalContainer: { backgroundColor: '#fff', borderRadius: 20, padding: 20 },
  modalTitle: { fontSize: 18, fontWeight: '700', marginBottom: 20, textAlign: 'center' },
  sortSectionTitle: { fontSize: 14, fontWeight: '700', color: '#666', marginBottom: 10, marginTop: 10 },
  sortOption: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#f3f4f6'
  },
  sortOptionText: { fontSize: 14, color: '#4b5563' },
  sortOptionTextActive: { color: '#E06C0E', fontWeight: '600' },
  datePickerBtn: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#f9f9f9',
    padding: 15, borderRadius: 12, marginBottom: 12, borderWidth: 1, borderColor: '#eee'
  },
  dateText: { marginLeft: 10, fontSize: 14, color: '#333' },
  modalButtons: { flexDirection: 'row', gap: 12, marginTop: 10 },
  modalButton: { flex: 1, paddingVertical: 12, borderRadius: 12, alignItems: 'center' },
  modalButtonPrimary: { backgroundColor: '#E06C0E' },
  modalButtonSecondary: { backgroundColor: '#f3f4f6' },
  modalButtonTextPrimary: { color: '#fff', fontWeight: '600' },
  modalButtonTextSecondary: { color: '#4b5563', fontWeight: '600' },
  sortOption: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#f3f4f6'
  },
  sortOptionText: { fontSize: 14, color: '#4b5563' },
  sortOptionTextActive: { color: '#E06C0E', fontWeight: '600' },
});
