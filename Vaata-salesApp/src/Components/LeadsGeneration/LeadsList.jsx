import React, { useState, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  Modal,
} from 'react-native'
import { useNavigation } from '@react-navigation/native'
import Ionicons from 'react-native-vector-icons/Ionicons'
import Material from 'react-native-vector-icons/MaterialCommunityIcons';
import LeadCard from './LeadCard'
import FilterModal from '../ExpenseClaims/FilterModal';
import DateFilterDropdown from '../Common/DateFilterDropdown';

const statuses = ['All', 'New', 'Contacted', 'Converted', 'Lost']

const LeadsList = ({ leads = [], isLoading = false, error = null, onRefresh }) => {
  const { t } = useTranslation()
  const navigation = useNavigation()
  const [activeStatus, setActiveStatus] = useState('All')
  const [searchText, setSearchText] = useState('')

  // Filter & Sort States
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const [fromDate, setFromDate] = useState(null);
  const [toDate, setToDate] = useState(null);
  const [dateFilter, setDateFilter] = useState('all'); // Store KEY: 'today', 'yesterday', 'thisMonth', 'all'
  const [showDateFilterDropdown, setShowDateFilterDropdown] = useState(false);
  const [sortBy, setSortBy] = useState('date'); // date, name
  const [sortOrder, setSortOrder] = useState('desc'); // asc, desc
  const [showSortModal, setShowSortModal] = useState(false);

  // Date Filter Options Map
  const dateFilterOptions = useMemo(() => ({
    today: t('leads.list.today'),
    yesterday: t('leads.list.yesterday'),
    thisMonth: t('leads.list.thisMonth'),
    all: t('leads.list.allDates')
  }), [t]);

  // 1. Date Filter Logic
  const dateFilteredLeads = useMemo(() => {
    return leads.filter(item => {
      if (fromDate && toDate) {
        const itemDate = new Date(item.created_at);
        const start = new Date(fromDate);
        start.setHours(0, 0, 0, 0);
        const end = new Date(toDate);
        end.setHours(23, 59, 59, 999);
        return itemDate >= start && itemDate <= end;
        return itemDate >= start && itemDate <= end;
      } else if (dateFilter !== 'all') {
        const itemDate = new Date(item.created_at);
        const now = new Date();
        const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

        if (dateFilter === 'today') {
          return itemDate >= todayStart;
        } else if (dateFilter === 'yesterday') {
          const yesterdayStart = new Date(todayStart);
          yesterdayStart.setDate(yesterdayStart.getDate() - 1);
          const yesterdayEnd = new Date(todayStart);
          yesterdayEnd.setMilliseconds(-1);
          return itemDate >= yesterdayStart && itemDate <= yesterdayEnd;
        } else if (dateFilter === 'thisMonth') {
          const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
          return itemDate >= monthStart;
        }
      }
      return true;
    });
  }, [leads, fromDate, toDate, dateFilter]);

  // 2. Stats Calculation based on Date Filtered Data
  const stats = useMemo(() => {
    return {
      total: dateFilteredLeads.length,
      converted: dateFilteredLeads.filter(l => l.status?.toLowerCase() === 'converted').length
    };
  }, [dateFilteredLeads]);

  // 3. Final Filter (Status + Search) based on Date Filtered Data
  let filteredLeads = dateFilteredLeads.filter(item => {
    // Status Filter
    if (activeStatus !== 'All' && item.status?.toLowerCase() !== activeStatus.toLowerCase()) {
      return false;
    }

    // Search Filter
    if (searchText.trim() !== '') {
      const search = searchText.toLowerCase();
      const matchName = item.person_name?.toLowerCase().includes(search);
      const matchShop = item.shop_name?.toLowerCase().includes(search);
      const matchEmail = item.email?.toLowerCase().includes(search);
      const matchPhone = item.phone?.includes(searchText);

      if (!matchName && !matchShop && !matchEmail && !matchPhone) {
        return false;
      }
    }
    return true;
  });

  // Sort
  filteredLeads.sort((a, b) => {
    let comparison = 0;
    switch (sortBy) {
      case 'date':
        const dateA = new Date(a.created_at || 0);
        const dateB = new Date(b.created_at || 0);
        comparison = dateA - dateB;
        break;
      case 'name':
        comparison = (a.person_name || '').localeCompare(b.person_name || '');
        break;
      default:
        comparison = 0;
    }
    return sortOrder === 'asc' ? comparison : -comparison;
  });

  const handleLeadPress = (lead) => {
    navigation.navigate('LeadDetail', { lead })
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

    // If no match found, return original text
    if (!textLower.includes(query)) {
      return <Text>{textStr}</Text>;
    }

    const parts = [];
    let lastIndex = 0;
    let index = textLower.indexOf(query, lastIndex);

    while (index !== -1) {
      // Add text before match
      if (index > lastIndex) {
        parts.push(
          <Text key={`text-${lastIndex}`}>{textStr.substring(lastIndex, index)}</Text>
        );
      }
      // Add highlighted match
      parts.push(
        <Text key={`highlight-${index}`} style={styles.highlightedText}>
          {textStr.substring(index, index + query.length)}
        </Text>
      );
      lastIndex = index + query.length;
      index = textLower.indexOf(query, lastIndex);
    }

    // Add remaining text
    if (lastIndex < textStr.length) {
      parts.push(
        <Text key={`text-${lastIndex}`}>{textStr.substring(lastIndex)}</Text>
      );
    }

    return <Text>{parts}</Text>;
  };

  return (
    <View style={styles.mainContainer}>
      <ScrollView
        style={styles.mainScroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isLoading} onRefresh={onRefresh} colors={['#E06C0E']} />
        }
      >
        {/* Summary Card */}
        <View style={styles.summaryContainer}>
          <View style={styles.summaryCard}>
            <View style={styles.summaryIconContainer}>
              <Material name="account-group-outline" size={28} color="#E06C0E" />
            </View>
            <View style={styles.summaryContent}>
              <Text style={styles.summaryLabel}>{t('leads.list.totalLeads')}</Text>
              <Text style={styles.summaryValue}>{stats.total}</Text>
            </View>
          </View>
        </View>

        {/* Status Filters */}
        <View style={styles.statusFilters}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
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
                  {t(`leads.status.${status.toLowerCase()}`) || status}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Search */}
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
              placeholder={t('leads.list.searchPlaceholder')}
              placeholderTextColor="#999"
              style={styles.searchInput}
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

        {/* Filter and Sort Action Buttons */}
        <View style={styles.filterContainer}>
          <View style={styles.actionButtonsContainer}>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => setFilterModalVisible(true)}>
              <Ionicons name="calendar-outline" size={18} color="#E06C0E" />
              <Text style={styles.actionButtonText}>{t('leads.list.date')}</Text>
              {(fromDate || toDate) && (
                <View style={styles.filterBadge} />
              )}
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => setShowSortModal(true)}>
              <Ionicons name="swap-vertical-outline" size={18} color="#E06C0E" />
              <Text style={styles.actionButtonText}>{t('leads.list.sort')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => setShowDateFilterDropdown(true)}>
              <Text style={styles.actionButtonText}>
                {dateFilterOptions[dateFilter] || dateFilterOptions.all}
              </Text>
              <Ionicons name="chevron-down" size={18} color="#E06C0E" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Loading State (Only when empty) */}
        {isLoading && leads.length === 0 && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#E06C0E" />
          </View>
        )}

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
              {t('leads.list.failedToLoad')}
            </Text>
            <TouchableOpacity onPress={onRefresh}>
              <Text style={styles.retryText}>{t('leads.list.retry')}</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Leads List or Empty State */}
        {!isLoading && !error && (
          <>
            {filteredLeads.length > 0 ? (
              filteredLeads.map((item, index) => (
                <LeadCard
                  key={item.id || index}
                  item={item}
                  onPress={() => handleLeadPress(item)}
                  searchText={searchText}
                  highlightText={highlightText}
                />
              ))
            ) : (
              <View style={styles.emptyContainer}>
                <Ionicons name="people-outline" size={64} color="#bbb" />
                <Text style={styles.emptyText}>{t('leads.list.noLeadsFound')}</Text>
              </View>
            )}
          </>
        )}
      </ScrollView>

      {/* Modals outside ScrollView */}
      <FilterModal
        visible={filterModalVisible}
        onClose={() => setFilterModalVisible(false)}
        fromDate={fromDate}
        toDate={toDate}
        setFromDate={(date) => {
          setFromDate(date);
          if (date) setDateFilter('all');
        }}
        setToDate={(date) => {
          setToDate(date);
          if (date) setDateFilter('all');
        }}
        onApply={() => setFilterModalVisible(false)}
        onReset={() => {
          setFromDate(null);
          setToDate(null);
          setDateFilter('all');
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
            <Text style={styles.modalTitle}>{t('leads.list.sort')}</Text>

            <Text style={styles.sortSectionTitle}>{t('leads.list.sortBy')}</Text>
            {['date', 'name'].map(option => (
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
                  {option === 'name' ? t('leads.list.sortName') : t('leads.list.sortDate')}
                </Text>
                {sortBy === option && (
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
                  sortOrder === option && styles.sortOptionActive,
                ]}
                onPress={() => setSortOrder(option)}>
                <Text
                  style={[
                    styles.sortOptionText,
                    sortOrder === option && styles.sortOptionTextActive,
                  ]}>
                  {option === 'asc' ? t('leads.list.ascending') : t('leads.list.descending')}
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
                <Text style={styles.modalButtonTextPrimary}>{t('leads.list.done')}</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      <DateFilterDropdown
        visible={showDateFilterDropdown}
        onClose={() => setShowDateFilterDropdown(false)}
        dateFilter={dateFilterOptions[dateFilter]} // Pass literal label for UI match
        options={Object.values(dateFilterOptions)} // Pass translated labels
        onSelect={(label) => {
          // Find key by label
          const key = Object.keys(dateFilterOptions).find(
            k => dateFilterOptions[k] === label
          );
          setDateFilter(key || 'all');
          setFromDate(null);
          setToDate(null);
        }}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
  },
  mainScroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 40,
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
  highlightedText: {
    backgroundColor: '#FFE0B2',
    color: '#E65100',
    fontWeight: 'bold',
  },
  summaryContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
    gap: 12,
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
  filterContainer: {
    marginBottom: 16,
  },
  actionButtonsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  actionButton: {
    flexGrow: 1,
    minWidth: 100,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    gap: 6,
  },
  actionButtonText: {
    fontSize: 13,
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
  loadingContainer: {
    marginTop: 20,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 20,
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
  iconContainer: {
    backgroundColor: '#FFF4E8',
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
    paddingVertical: 8,
    paddingHorizontal: 30,
    color: '#fff',
    marginTop: 15,
    borderRadius: 20,
    overflow: 'hidden',
  },
})

export default LeadsList
