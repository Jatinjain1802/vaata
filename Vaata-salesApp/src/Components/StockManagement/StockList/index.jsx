// components/StockManagement/StockList/index.js
import React, { useState, useMemo, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Modal, Alert, ActivityIndicator } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import DatePicker from 'react-native-date-picker';
import StockCard from './StockCard';
import EmptyState from '../Common/EmptyState';
import LoadingSpinner from '../Common/LoadingSpinner';
import DateFilterDropdown from '../../Common/DateFilterDropdown';

export default function StockList({
  stocks,
  loading,
  dateFilter: propDateFilter = 'Today',
  onDateFilterChange,
  onEdit,
  onDelete,
  onAddFirst,
  onRefresh,
  showAlert,
}) {
  const [searchText, setSearchText] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [selectedType, setSelectedType] = useState('All'); // All, IN, OUT
  const [sortBy, setSortBy] = useState('date'); // date, status, type
  const [sortOrder, setSortOrder] = useState('desc'); // asc, desc
  const [fromDate, setFromDate] = useState(null);
  const [toDate, setToDate] = useState(null);
  const [showDateFilter, setShowDateFilter] = useState(false);
  const [showFromPicker, setShowFromPicker] = useState(false);
  const [showToPicker, setShowToPicker] = useState(false);
  const [showSortModal, setShowSortModal] = useState(false);
  const [dateFilter, setDateFilter] = useState(propDateFilter); // Today, Yesterday, This Month, All
  const [showDateFilterDropdown, setShowDateFilterDropdown] = useState(false);

  // Sync dateFilter with prop
  useEffect(() => {
    setDateFilter(propDateFilter);
  }, [propDateFilter]);

  // Group stocks by transaction/stock ID
  const groupedStocks = useMemo(() => {
    if (!stocks || stocks.length === 0) return [];

    // Create a map to group by stock_id or transaction_id
    const groupMap = {};

    stocks.forEach(stock => {
      const groupId = stock.stock_id || stock.transaction_id || stock.id;

      if (!groupMap[groupId]) {
        // First item in this group - initialize
        groupMap[groupId] = {
          id: groupId,
          stock_id: stock.stock_id,
          transaction_id: stock.transaction_id,
          date: stock.date,
          transaction_date: stock.transaction_date,
          created_at: stock.created_at,
          remarks: stock.remarks,
          sales_agent_id: stock.sales_agent_id,
          sales_agent_name: stock.sales_agent_name,
          sales_agent_name: stock.sales_agent_name,
          status: stock.status,
          type: stock.type || 'OUT', // Grouping property
          reject_reason: stock.reject_reason,
          approved_by: stock.approved_by,
          approved_date: stock.approved_date,
          items: [],
        };
      }

      // Add this product to the group
      groupMap[groupId].items.push({
        product_id: stock.product_id,
        product_name: stock.product_name,
        product_code: stock.product_code,
        quantity: stock.quantity,
      });
    });

    // Convert map to array
    return Object.values(groupMap);
  }, [stocks]);

  // Filter stocks by date filter (Today, Yesterday, This Month, All)
  const getDateFilteredStocks = useMemo(() => {
    if (dateFilter === 'All') {
      return groupedStocks;
    }

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const todayEnd = new Date(todayStart);
    todayEnd.setHours(23, 59, 59, 999);

    let startDate, endDate;

    switch (dateFilter) {
      case 'Today':
        startDate = todayStart;
        endDate = todayEnd;
        break;
      case 'Yesterday':
        startDate = new Date(todayStart);
        startDate.setDate(startDate.getDate() - 1);
        endDate = new Date(todayStart);
        endDate.setMilliseconds(-1);
        break;
      case 'This Month':
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
        break;
      default:
        return groupedStocks;
    }

    return groupedStocks.filter(stock => {
      const stockDate = new Date(stock.created_at || stock.transaction_date || stock.date);
      return stockDate >= startDate && stockDate <= endDate;
    });
  }, [groupedStocks, dateFilter]);

  // Filter and sort stocks
  const filteredAndSortedStocks = useMemo(() => {
    let filtered = [...getDateFilteredStocks];

    // Status filter
    if (selectedStatus !== 'All') {
      filtered = filtered.filter(
        stock => (stock.status || '').toLowerCase() === (selectedStatus || '').toLowerCase(),
      );
    }

    // Type filter
    if (selectedType !== 'All') {
      const typeValue = selectedType === 'Stock Return' ? 'IN' : 'OUT';
      filtered = filtered.filter(stock => (stock.type || 'OUT') === typeValue);
    }

    // Search filter
    if (searchText.trim()) {
      const query = searchText.toLowerCase().trim();
      filtered = filtered.filter(stock => {
        // Format ID for search (same as display format)
        const stockId = stock.id || stock.transaction_id || stock.stock_id;
        const formatId = (id) => {
          if (!id) return '';
          const idStr = id.toString();
          return idStr.length > 8 ? idStr.split('-')[0] : idStr;
        };
        const formattedId = formatId(stockId);

        // Format date for search (multiple formats)
        const formatDateForSearch = (dateString) => {
          if (!dateString) return '';
          try {
            const date = new Date(dateString);
            // Format: DD MMM YY (e.g., "15 Jan 24")
            const day = String(date.getDate()).padStart(2, '0');
            const month = date.toLocaleString('en-US', { month: 'short' });
            const year = String(date.getFullYear()).slice(-2);
            const formattedDate = `${day} ${month} ${year}`.toLowerCase();

            // Also include ISO format (YYYY-MM-DD)
            const isoDate = date.toISOString().split('T')[0];

            // Include date parts separately
            const dayOnly = day;
            const monthOnly = month.toLowerCase();
            const yearOnly = year;
            const fullYear = String(date.getFullYear());

            return {
              formatted: formattedDate,
              iso: isoDate,
              day: dayOnly,
              month: monthOnly,
              year: yearOnly,
              fullYear: fullYear,
            };
          } catch (error) {
            return { formatted: '', iso: '', day: '', month: '', year: '', fullYear: '' };
          }
        };

        const dateObj = formatDateForSearch(stock.created_at || stock.transaction_date || stock.date);

        const searchableFields = [
          stock.id?.toString().toLowerCase() || '',
          stock.stock_id?.toString().toLowerCase() || '',
          stock.transaction_id?.toString().toLowerCase() || '',
          formattedId.toLowerCase(),
          stock.remarks?.toLowerCase() || '',
          stock.sales_agent_name?.toLowerCase() || '',
          stock.status?.toLowerCase() || '',
          dateObj.formatted,
          dateObj.iso,
          dateObj.day,
          dateObj.month,
          dateObj.year,
          dateObj.fullYear,
          (stock.type === 'IN' ? 'Stock Return' : 'Stock Receive').toLowerCase(),
          ...(stock.items?.map(item => item.product_name?.toLowerCase() || '') || []),
          ...(stock.items?.map(item => item.product_code?.toLowerCase() || '') || []),
        ];
        return searchableFields.some(field => field.includes(query));
      });
    }

    // Date range filter (custom date picker)
    if (fromDate && toDate) {
      const start = new Date(fromDate);
      start.setHours(0, 0, 0, 0);

      const end = new Date(toDate);
      end.setHours(23, 59, 59, 999);

      filtered = filtered.filter(stock => {
        const stockDate = new Date(stock.created_at || stock.transaction_date || stock.date);
        return stockDate >= start && stockDate <= end;
      });
    }

    // Sort
    filtered.sort((a, b) => {
      let comparison = 0;

      switch (sortBy) {
        case 'date':
          const dateA = new Date(a.created_at || a.transaction_date || a.date);
          const dateB = new Date(b.created_at || b.transaction_date || b.date);
          comparison = dateA - dateB;
          break;
        case 'status':
          comparison = (a.status || '').localeCompare(b.status || '');
          break;
        case 'type':
          comparison = (a.type || '').localeCompare(b.type || '');
          break;
        default:
          comparison = 0;
      }

      return sortOrder === 'asc' ? comparison : -comparison;
    });

    return filtered;
  }, [getDateFilteredStocks, searchText, selectedStatus, selectedType, fromDate, toDate, sortBy, sortOrder]);

  if (loading) {
    return <LoadingSpinner message="Loading stocks..." />;
  }

  const handleDateChange = (type, selectedDate) => {
    if (type === 'from') {
      setShowFromPicker(false);
      if (selectedDate) {
        setFromDate(selectedDate);
        setDateFilter('All'); // Reset dropdown when custom date is selected
      }
    } else {
      setShowToPicker(false);
      if (selectedDate) {
        setToDate(selectedDate);
        setDateFilter('All'); // Reset dropdown when custom date is selected
      }
    }
  };

  const resetDateFilter = () => {
    setFromDate(null);
    setToDate(null);
    setShowDateFilter(false);
    setDateFilter('Today'); // Reset to default
  };

  const applyDateFilter = () => {
    if (fromDate && toDate && fromDate > toDate) {
      if (showAlert) {
        showAlert('Error', 'Start date cannot be after end date', 'error');
      } else {
        showAlert('Error', 'Start date cannot be after end date');
      }
      return;
    }
    setShowDateFilter(false);
  };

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
    <View style={styles.container}>
      {/* Filter and Sort Options */}
      <View style={styles.filterContainer}>
        {/* 1. Search Bar (Top) */}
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
              placeholder="Search stocks..."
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

        {/* 2. Type Filter (Segmented Control) */}
        <View style={styles.segmentedControlWrapper}>
          {['All', 'Stock Return', 'Stock Receive'].map((type, index) => (
            <TouchableOpacity
              key={index}
              style={[
                styles.segmentBtn,
                selectedType === type && styles.activeSegmentBtn,
              ]}
              onPress={() => setSelectedType(type)}>
              <Text
                style={[
                  styles.segmentBtnText,
                  selectedType === type && styles.activeSegmentBtnText,
                ]}>
                {type}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* 3. Status Filter (Chips) */}
        <View style={styles.statusFilterContainer}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.statusFilterContent}>
            {['All', 'Pending', 'Approved', 'Rejected'].map((status, index) => (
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
                  {status}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* 4. Action Buttons (Date, Sort) */}
        <View style={styles.actionButtonsContainer}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => setShowDateFilter(true)}>
            <Ionicons name="calendar-outline" size={18} color="#E06C0E" />
            <Text style={styles.actionButtonText}>Date</Text>
            {(fromDate || toDate) && (
              <View style={styles.filterBadge} />
            )}
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => setShowSortModal(true)}>
            <Ionicons name="swap-vertical-outline" size={18} color="#E06C0E" />
            <Text style={styles.actionButtonText}>Sort</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => setShowDateFilterDropdown(true)}>
            <Text style={styles.actionButtonText}>{dateFilter}</Text>
            <Ionicons name="chevron-down" size={18} color="#E06C0E" />
          </TouchableOpacity>
        </View>
      </View>

      {filteredAndSortedStocks.length > 0 ? (
        <>
          {/* Stock List Header */}
          <View style={styles.listHeader}>
            <Text style={styles.listHeaderText}>
              {filteredAndSortedStocks.length} {filteredAndSortedStocks.length === 1 ? 'transaction' : 'transactions'} found
            </Text>
          </View>
          {filteredAndSortedStocks.map((item, index) => (
            <StockCard
              key={item.id || index}
              stock={item}
              searchQuery={searchText}
              highlightText={highlightText}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}
        </>
      ) : (
        <EmptyState
          icon="cube-outline"
          title={
            searchText ? 'No matching stocks found' : 'No stock records yet'
          }
          subtitle={
            searchText
              ? 'Try a different search term'
              : 'Start by adding your first stock'
          }
          showButton={!searchText}
          buttonText="Add First Stock"
          onButtonPress={onAddFirst}
        />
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
            <Text style={styles.modalTitle}>Filter by Date Range</Text>

            <TouchableOpacity
              style={styles.datePickerBtn}
              onPress={() => setShowFromPicker(true)}>
              <Ionicons name="calendar-outline" size={20} color="#E06C0E" />
              <Text style={styles.dateText}>
                <Text style={styles.boldText}>From:</Text>{' '}
                {fromDate ? fromDate.toDateString() : 'Select Date'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.datePickerBtn}
              onPress={() => setShowToPicker(true)}>
              <Ionicons name="calendar-outline" size={20} color="#E06C0E" />
              <Text style={styles.dateText}>
                <Text style={styles.boldText}>To:</Text>{' '}
                {toDate ? toDate.toDateString() : 'Select Date'}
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

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonSecondary]}
                onPress={resetDateFilter}>
                <Text style={styles.modalButtonTextSecondary}>Reset</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonPrimary]}
                onPress={applyDateFilter}>
                <Text style={styles.modalButtonTextPrimary}>Apply</Text>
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
            <Text style={styles.modalTitle}>Sort Stocks</Text>

            <Text style={styles.sortSectionTitle}>Sort By</Text>
            {['date', 'status', 'type'].map(option => (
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
                  {option.charAt(0).toUpperCase() + option.slice(1)}
                </Text>
                {sortBy === option && (
                  <Ionicons name="checkmark" size={20} color="#E06C0E" />
                )}
              </TouchableOpacity>
            ))}

            <Text style={styles.sortSectionTitle}>Order</Text>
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
                  {option === 'asc' ? 'Ascending' : 'Descending'}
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
                <Text style={styles.modalButtonTextPrimary}>Done</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* Date Filter Dropdown Modal */}
      <DateFilterDropdown
        visible={showDateFilterDropdown}
        onClose={() => setShowDateFilterDropdown(false)}
        dateFilter={dateFilter}
        onSelect={(option) => {
          setDateFilter(option);
          if (onDateFilterChange) {
            onDateFilterChange(option);
          }
          setFromDate(null); // Reset custom date range
          setToDate(null);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingBottom: 20,
  },
  filterContainer: {
    marginBottom: 16,
  },
  statusFilterScroll: {
    // marginBottom: 12, // Removed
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

  segmentedControlWrapper: {
    flexDirection: 'row',
    backgroundColor: '#f1f1f1',
    borderRadius: 8,
    padding: 2,
    marginBottom: 12,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 6,
  },
  activeSegmentBtn: {
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 1,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  segmentBtnText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#666',
  },
  activeSegmentBtnText: {
    color: '#333',
    fontWeight: '600',
  },
  statusFilterContainer: {
    marginBottom: 12,
  },
  statusFilterContent: {
    paddingRight: 10,
  },
  searchContainer: {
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
    color: '#000',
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
    paddingBottom: 12,
    marginBottom: 8,
  },
  listHeaderText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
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
  refreshButton: {
    backgroundColor: '#E06C0E',
    width: 42,
    height: 42,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#E06C0E',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
});
