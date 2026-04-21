import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    ScrollView,
    ActivityIndicator,
    FlatList,
    Alert,
    Dimensions,
    Animated,
    Modal,
    RefreshControl, // Added RefreshControl
} from 'react-native';
import DatePicker from 'react-native-date-picker';
import Ionicons from 'react-native-vector-icons/Ionicons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API } from '../../Config/api';
import CustomAlert from '../../Components/Common/CustomAlert';
import { useNavigation } from '@react-navigation/native';
import ProductDropdown from '../../Components/StockManagement/AddStock/ProductDropdown';
import { useProducts } from '../../Components/StockManagement/useProducts';
import DateFilterDropdown from '../../Components/Common/DateFilterDropdown';
import FilterModal from '../../Components/ExpenseClaims/FilterModal';
import { useTranslation } from 'react-i18next';

const { width } = Dimensions.get('window');

const DemoProductHandover = () => {
    const { t } = useTranslation();
    const navigation = useNavigation();
    const [activeTab, setActiveTab] = useState('History'); // 'History' or 'New Handover'
    const slideAnim = useRef(new Animated.Value(0)).current;

    // Form State
    const [shopName, setShopName] = useState('');
    const [ownerName, setOwnerName] = useState('');
    const [mobile, setMobile] = useState('');
    const [address, setAddress] = useState('');
    const [notes, setNotes] = useState('');
    const [handoverDate, setHandoverDate] = useState(new Date());
    const [openDatePicker, setOpenDatePicker] = useState(false);

    // Product Selection State
    const { products, loading: productsLoading, fetchProducts: refreshProducts } = useProducts('demo');
    const [selectedProducts, setSelectedProducts] = useState({});

    // History State
    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [userData, setUserData] = useState(null);

    // Search & Filter State
    const [searchText, setSearchText] = useState('');
    const [dateFilter, setDateFilter] = useState('Today');
    const [activeStatus, setActiveStatus] = useState('All');
    const [showDateFilterDropdown, setShowDateFilterDropdown] = useState(false);

    // Advanced Filters & Sort
    const [fromDate, setFromDate] = useState(null);
    const [toDate, setToDate] = useState(null);
    const [filterModalVisible, setFilterModalVisible] = useState(false);
    const [sortBy, setSortBy] = useState('date'); // date, shop, owner
    const [sortOrder, setSortOrder] = useState('desc'); // asc, desc
    const [showSortModal, setShowSortModal] = useState(false);

    // Temp state for sort modal to avoid immediate API calls
    const [tempSortBy, setTempSortBy] = useState('date');
    const [tempSortOrder, setTempSortOrder] = useState('desc');

    const [alertConfig, setAlertConfig] = useState({
        visible: false,
        title: '',
        message: '',
        type: 'info',
        onConfirm: null,
    });


    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [refreshingNew, setRefreshingNew] = useState(false);
    const [stats, setStats] = useState({ totalHandovers: 0, totalProducts: 0 });

    const showAlert = (title, message, type = 'info', onConfirm = null) => {
        setAlertConfig({
            visible: true,
            title,
            message,
            type,
            onConfirm: onConfirm ? () => {
                onConfirm();
                setAlertConfig(prev => ({ ...prev, visible: false }));
            } : null,
        });
    };

    useEffect(() => {
        getUserData();
        // fetchProducts(); - handled by hook
    }, []);

    const [debouncedSearchText, setDebouncedSearchText] = useState(searchText);

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearchText(searchText);
        }, 500);
        return () => clearTimeout(timer);
    }, [searchText]);

    useEffect(() => {
        if (activeTab === 'History') {
            // Reset to page 1 when filters change or tab becomes active
            fetchHistory(1);
            fetchStats();
        }
    }, [activeTab, debouncedSearchText, dateFilter, fromDate, toDate, sortBy, sortOrder, activeStatus]);

    useEffect(() => {
        Animated.timing(slideAnim, {
            toValue: activeTab === 'History' ? 0 : 1,
            duration: 300,
            useNativeDriver: true,
        }).start();
    }, [activeTab]);

    const getUserData = async () => {
        try {
            const jsonValue = await AsyncStorage.getItem('user');
            if (jsonValue != null) {
                setUserData(JSON.parse(jsonValue));
            }
        } catch (e) {
            console.error('Error reading user data', e);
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
            const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
            return {
                startDate: start.toISOString().split('T')[0],
                endDate: end.toISOString().split('T')[0]
            };
        }
        return {};
    };

    const fetchStats = async () => {
        try {
            const token = await AsyncStorage.getItem('token');
            const dateParams = getDateRangeParams();
            const params = {
                search: debouncedSearchText,
                ...dateParams
            };

            const response = await axios.get(API.DEMO_PRODUCT_HANDOVER_STATS, {
                headers: { Authorization: `Bearer ${token}` },
                params
            });

            if (response.data && response.data.success) {
                const { total_handovers, total_products } = response.data.data;
                setStats({ totalHandovers: total_handovers, totalProducts: total_products });
            }
        } catch (error) {
            console.log('Error fetching stats:', error);
        }
    };


    const fetchHistory = async (pageNumber = 1) => {
        if (pageNumber === 1) setLoading(true);
        else setLoadingMore(true);

        try {
            const token = await AsyncStorage.getItem('token');
            const dateParams = getDateRangeParams();
            const params = {
                page: pageNumber,
                limit: 5,
                search: debouncedSearchText,
                sortBy,
                sortOrder,
                status: activeStatus,
                ...dateParams
            };

            const response = await axios.get(API.DEMO_PRODUCT_HANDOVER_MY_HANDOVERS, {
                headers: { Authorization: `Bearer ${token}` },
                params
            });

            if (response.data && response.data.success) {
                const newData = response.data.data;
                if (pageNumber === 1) {
                    setHistory(newData);
                } else {
                    setHistory(prev => [...prev, ...newData]);
                }
                setHasMore(newData.length === 5);
                setPage(pageNumber);
            }
        } catch (error) {
            console.log('Error fetching history:', error.message || 'Unknown error');
        } finally {
            setLoading(false);
            setLoadingMore(false);
        }
    };


    const loadMore = () => {
        if (!loadingMore && !loading && hasMore) {
            fetchHistory(page + 1);
        }
    };

    const onRefresh = async () => {
        setRefreshing(true);
        await Promise.all([fetchHistory(1), fetchStats()]);
        setRefreshing(false);
    };

    const onRefreshNew = async () => {
        setRefreshingNew(true);
        if (refreshProducts) await refreshProducts();
        setRefreshingNew(false);
    };



    const handleProductSelect = (itemId, newSelected) => {
        setSelectedProducts(newSelected);
    };

    const handleSubmit = async () => {
        const addedProductsList = Object.values(selectedProducts).map(item => ({
            id: item.product.id,
            name: item.product.product_name,
            quantity: item.quantity
        }));

        if (!shopName || !ownerName || !mobile || !address || addedProductsList.length === 0) {
            showAlert(t('demoHandover.incomplete'), t('demoHandover.incompleteMsg'), 'error');
            return;
        }

        setSubmitting(true);
        try {
            const token = await AsyncStorage.getItem('token');
            const payload = {
                shop_name: shopName,
                owner_name: ownerName,
                mobile_no: mobile,
                address: address,
                notes: notes,
                products: addedProductsList,
                handover_date: handoverDate.toISOString().split('T')[0],
            };

            const response = await axios.post(API.DEMO_PRODUCT_HANDOVER_CREATE, payload, {
                headers: { Authorization: `Bearer ${token}` }
            });

            if (response.data && response.data.success) {
                showAlert(t('demoHandover.success'), t('demoHandover.successMsg'), 'success', () => {
                    resetForm();
                    setActiveTab('History');
                });
            }
        } catch (error) {
            console.error('Error submitting handover:', error);
            showAlert(t('demoHandover.failed'), error.response?.data?.message || t('demoHandover.failedMsg'), 'error');
        } finally {
            setSubmitting(false);
        }
    };

    const resetForm = () => {
        setShopName('');
        setOwnerName('');
        setMobile('');
        setAddress('');
        setNotes('');
        setSelectedProducts({});
        setHandoverDate(new Date());
    };



    // Memoized render item function for FlatList
    const renderItem = React.useCallback(({ item }) => (
        <HistoryItem item={item} searchText={searchText} />
    ), [searchText]);

    return (
        <View style={styles.container}>

            {/* Tabs */}
            <View style={styles.tabContainer}>
                <TouchableOpacity
                    style={[styles.tab, activeTab === 'History' && styles.activeTab]}
                    onPress={() => setActiveTab('History')}
                >
                    <Text style={[styles.tabText, activeTab === 'History' && styles.activeTabText]}>{t('demoHandover.history')}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    style={[styles.tab, activeTab === 'New Handover' && styles.activeTab]}
                    onPress={() => setActiveTab('New Handover')}
                >
                    <Text style={[styles.tabText, activeTab === 'New Handover' && styles.activeTabText]}>{t('demoHandover.newHandover')}</Text>
                </TouchableOpacity>

                <Animated.View
                    style={[
                        styles.tabIndicator,
                        {
                            transform: [{
                                translateX: slideAnim.interpolate({
                                    inputRange: [0, 1],
                                    outputRange: [0, width / 2]
                                })
                            }]
                        }
                    ]}
                />
            </View>

            {/* Content */}
            <View style={styles.content}>
                {activeTab === 'History' ? (
                    <View style={styles.historyContainer}>
                        <FlatList
                            data={history}
                            renderItem={renderItem}
                            keyExtractor={item => item.id.toString()}
                            contentContainerStyle={{ paddingBottom: 40 }}
                            showsVerticalScrollIndicator={false}
                            onEndReached={loadMore}
                            onEndReachedThreshold={0.5}
                            removeClippedSubviews={true}
                            initialNumToRender={6}
                            maxToRenderPerBatch={6}
                            windowSize={5}
                            ListHeaderComponent={
                                <>
                                    {/* Summary Cards */}
                                    <View style={styles.summaryContainer}>
                                        <View style={styles.summaryCard}>
                                            <View style={styles.summaryIconContainer}>
                                                <MaterialCommunityIcons name="clipboard-text-outline" size={28} color="#E06C0E" />
                                            </View>
                                            <View style={styles.summaryContent}>
                                                <Text style={styles.summaryLabel}>{t('demoHandover.totalHandovers')}</Text>
                                                <Text style={styles.summaryValue}>{stats.totalHandovers}</Text>
                                            </View>
                                        </View>

                                        <View style={styles.summaryCard}>
                                            <View style={styles.summaryIconContainer}>
                                                <MaterialCommunityIcons name="package-variant-closed" size={28} color="#E06C0E" />
                                            </View>
                                            <View style={styles.summaryContent}>
                                                <Text style={styles.summaryLabel}>{t('demoHandover.totalProducts')}</Text>
                                                <Text style={styles.summaryValue}>{stats.totalProducts}</Text>
                                            </View>
                                        </View>
                                    </View>

                                    {/* Status Filters */}
                                    <View style={styles.statusFilters}>
                                        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                                            {['All', 'Active', 'Returned', 'Sold'].map((status, index) => (
                                                <TouchableOpacity
                                                    key={index}
                                                    style={[
                                                        styles.statusBtn,
                                                        activeStatus === status && styles.activeStatusBtn,
                                                    ]}
                                                    onPress={() => {
                                                        setActiveStatus(status);
                                                    }}>
                                                    <Text
                                                        style={[
                                                            styles.statusText,
                                                            activeStatus === status && styles.activeStatusText,
                                                        ]}>
                                                        {status === 'All' ? t('marketingCollaterals.all') : status}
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
                                                placeholder={t('demoHandover.searchPlaceholder')}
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
                                                <Text style={styles.actionButtonText}>{t('demoHandover.range')}</Text>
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
                                                <Text style={styles.actionButtonText}>{t('demoHandover.sort')}</Text>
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
                                        <Text style={[styles.emptyText, { marginTop: 15 }]}>{t('activities.loading')}</Text>
                                    </View>
                                ) : (
                                    !loading && (
                                        <View style={styles.emptyContainer}>
                                            <MaterialCommunityIcons name="clipboard-text-outline" size={64} color="#ccc" />
                                            <Text style={styles.emptyText}>
                                                {history.length === 0 ? t('demoHandover.noHistory') : t('demoHandover.noResults')}
                                            </Text>
                                            {history.length === 0 && (
                                                <TouchableOpacity onPress={() => setActiveTab('New Handover')} style={styles.startBtn}>
                                                    <Text style={styles.startBtnText}>{t('demoHandover.startNew')}</Text>
                                                </TouchableOpacity>
                                            )}
                                        </View>
                                    )
                                )
                            }
                            ListFooterComponent={loadingMore ? <ActivityIndicator size="small" color="#E06C0E" style={{ marginVertical: 10 }} /> : null}
                            refreshControl={
                                <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#E06C0E']} />
                            }
                        />
                        {/* Subtle loading overlay if data already exists but reloading/filtering */}
                        {loading && page === 1 && history.length > 0 && !refreshing && (
                            <View style={styles.subtleLoadingContainer}>
                                <ActivityIndicator size="small" color="#E06C0E" />
                            </View>
                        )}


                        <DateFilterDropdown
                            visible={showDateFilterDropdown}
                            onClose={() => setShowDateFilterDropdown(false)}
                            dateFilter={dateFilter}
                            onSelect={(option) => {
                                setDateFilter(option);
                                setFromDate(null); // Reset custom date range
                                setToDate(null);
                            }}
                            options={[
                                { label: t('orders.dateFilter.today'), value: 'Today' },
                                { label: t('orders.dateFilter.yesterday'), value: 'Yesterday' },
                                { label: t('orders.dateFilter.thisMonth'), value: 'This Month' },
                                { label: t('orders.dateFilter.all'), value: 'All' },
                            ]}
                        />

                        {/* Filter Modal (Range) */}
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

                        {/* Sort Modal */}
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
                                    <Text style={styles.modalTitle}>{t('demoHandover.sort')}</Text>

                                    <Text style={styles.sortSectionTitle}>{t('demoHandover.sortBy')}</Text>
                                    {['date', 'shop', 'owner'].map(option => (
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
                                                {option === 'date' ? t('demoHandover.sortOptions.date') :
                                                    option === 'shop' ? t('demoHandover.sortOptions.shop') :
                                                        t('demoHandover.sortOptions.owner')}
                                            </Text>
                                            {tempSortBy === option && (
                                                <Ionicons name="checkmark" size={20} color="#E06C0E" />
                                            )}
                                        </TouchableOpacity>
                                    ))}

                                    <Text style={styles.sortSectionTitle}>{t('demoHandover.order')}</Text>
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
                                                {option === 'asc' ? t('demoHandover.sortOptions.asc') : t('demoHandover.sortOptions.desc')}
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
                                            <Text style={styles.modalButtonTextPrimary}>{t('demoHandover.sortOptions.apply')}</Text>
                                        </TouchableOpacity>
                                    </View>
                                </TouchableOpacity>
                            </TouchableOpacity>
                        </Modal>
                    </View>
                ) : (
                    <ScrollView
                        style={styles.formContainer}
                        showsVerticalScrollIndicator={false}
                        refreshControl={
                            <RefreshControl refreshing={refreshingNew} onRefresh={onRefreshNew} colors={['#E06C0E']} />
                        }
                    >
                        {/* Shop Details */}
                        <View style={styles.section}>
                            <Text style={styles.sectionTitle}>{t('demoHandover.shopDetails')}</Text>

                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>{t('demoHandover.shopName')} *</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder={t('demoHandover.shopNamePlaceholder')}
                                    placeholderTextColor="#9CA3AF"
                                    value={shopName}
                                    onChangeText={setShopName}
                                />
                            </View>

                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>{t('demoHandover.ownerName')} *</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder={t('demoHandover.ownerNamePlaceholder')}
                                    placeholderTextColor="#9CA3AF"
                                    value={ownerName}
                                    onChangeText={setOwnerName}
                                />
                            </View>

                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>{t('demoHandover.mobileNumber')} *</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder={t('demoHandover.mobilePlaceholder')}
                                    placeholderTextColor="#9CA3AF"
                                    keyboardType="phone-pad"
                                    maxLength={10}
                                    value={mobile}
                                    onChangeText={setMobile}
                                />
                            </View>

                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>{t('demoHandover.address')} *</Text>
                                <TextInput
                                    style={[styles.input, styles.textArea]}
                                    placeholder={t('demoHandover.addressPlaceholder')}
                                    placeholderTextColor="#9CA3AF"
                                    multiline
                                    numberOfLines={3}
                                    value={address}
                                    onChangeText={setAddress}
                                />
                            </View>

                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>{t('demoHandover.handoverDate')} *</Text>
                                <TouchableOpacity
                                    style={styles.dateInput}
                                    onPress={() => setOpenDatePicker(true)}
                                >
                                    <Text style={{ color: '#333' }}>{formatDate(handoverDate)}</Text>
                                    <Ionicons name="calendar-outline" size={20} color="#666" />
                                </TouchableOpacity>
                                <DatePicker
                                    modal
                                    open={openDatePicker}
                                    date={handoverDate}
                                    mode="date"
                                    onConfirm={(date) => {
                                        setOpenDatePicker(false);
                                        setHandoverDate(date);
                                    }}
                                    onCancel={() => {
                                        setOpenDatePicker(false);
                                    }}
                                />
                            </View>
                        </View>

                        {/* Product Selection */}
                        <View style={styles.section}>
                            <Text style={styles.sectionTitle}>{t('demoHandover.addProducts')}</Text>
                            <ProductDropdown
                                itemId="demo_handover"
                                selectedProducts={selectedProducts}
                                products={products}
                                productsLoading={productsLoading}
                                onSelect={handleProductSelect}
                                stockType="OUT" // Assuming demo handover reduces stock or is an outgoing operation
                            />
                        </View>

                        <View style={styles.section}>
                            <Text style={styles.label}>{t('demoHandover.notes')}</Text>
                            <TextInput
                                style={[styles.input, styles.textArea]}
                                placeholder={t('demoHandover.notesPlaceholder')}
                                placeholderTextColor="#9CA3AF"
                                multiline
                                numberOfLines={3}
                                value={notes}
                                onChangeText={setNotes}
                            />
                        </View>

                        <TouchableOpacity
                            style={[styles.submitBtn, submitting && styles.disabledBtn]}
                            onPress={handleSubmit}
                            disabled={submitting}
                        >
                            {submitting ? (
                                <ActivityIndicator color="#fff" />
                            ) : (
                                <Text style={styles.submitBtnText}>{t('demoHandover.submit')}</Text>
                            )}
                        </TouchableOpacity>

                        <View style={{ height: 40 }} />
                    </ScrollView>
                )}
            </View>

            <CustomAlert
                visible={alertConfig.visible}
                title={alertConfig.title}
                message={alertConfig.message}
                type={alertConfig.type}
                onClose={() => setAlertConfig(prev => ({ ...prev, visible: false }))}
                onConfirm={alertConfig.onConfirm}
            />
        </View >
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F3F4F6', // Lighter, cooler gray
    },
    tabContainer: {
        flexDirection: 'row',
        backgroundColor: '#fff',
        position: 'relative',
        paddingTop: 12,
        paddingBottom: 0,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        zIndex: 10,
    },
    tab: {
        flex: 1,
        paddingVertical: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },
    tabText: {
        fontSize: 15,
        fontWeight: '600',
        color: '#9CA3AF',
        letterSpacing: 0.3,
    },
    activeTabText: {
        color: '#E06C0E',
        fontWeight: '700',
    },
    tabIndicator: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        height: 3,
        backgroundColor: '#E06C0E',
        width: '50%',
        borderTopLeftRadius: 3,
        borderTopRightRadius: 3,
    },
    content: {
        flex: 1,
    },
    historyContainer: {
        flex: 1,
    },
    formContainer: {
        flex: 1,
        padding: 16,
        paddingBottom: 40,
    },
    section: {
        backgroundColor: '#fff',
        padding: 20,
        borderRadius: 16,
        marginBottom: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.04,
        shadowRadius: 8,
        borderWidth: 1,
        borderColor: '#F3F4F6',
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '800',
        color: '#111827',
        marginBottom: 20,
        paddingLeft: 12,
        borderLeftWidth: 4,
        borderLeftColor: '#E06C0E',
        letterSpacing: 0.5,
    },
    inputGroup: {
        marginBottom: 18,
    },
    label: {
        fontSize: 14,
        color: '#4B5563', // Cool gray 600
        marginBottom: 8,
        fontWeight: '600',
        marginLeft: 2,
    },
    input: {
        borderWidth: 1,
        borderColor: '#E5E7EB', // Cool gray 200
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 14,
        fontSize: 15,
        color: '#1F2937', // Cool gray 800
        backgroundColor: '#F9FAFB', // Cool gray 50
    },
    textArea: {
        textAlignVertical: 'top',
        height: 100,
    },
    dateInput: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderWidth: 1,
        borderColor: '#E5E7EB',
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 14,
        backgroundColor: '#F9FAFB',
    },
    submitBtn: {
        backgroundColor: '#E06C0E',
        paddingVertical: 18,
        borderRadius: 30,
        alignItems: 'center',
        marginTop: 10,
        shadowColor: '#E06C0E',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.25,
        shadowRadius: 12,
        marginBottom: 50,
    },
    disabledBtn: {
        backgroundColor: '#FFCCBC',
        shadowOpacity: 0,
    },
    submitBtnText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
        letterSpacing: 0.8,
    },
    emptyContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 40,
        marginTop: 40,
    },
    emptyText: {
        fontSize: 16,
        color: '#9CA3AF',
        marginTop: 16,
        marginBottom: 24,
        textAlign: 'center',
        lineHeight: 24,
    },
    startBtn: {
        backgroundColor: '#E06C0E',
        paddingHorizontal: 28,
        paddingVertical: 14,
        borderRadius: 25,
        shadowColor: '#E06C0E',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
    },
    startBtnText: {
        color: '#fff',
        fontWeight: '700',
        fontSize: 15,
        letterSpacing: 0.5,
    },
    historyCard: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 16,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: '#E5E7EB', // Subtle border
        marginHorizontal: 16,
        marginTop: 4,
    },
    cardHeader: {
        marginBottom: 16,
    },
    headerTop: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 12,
    },
    shopInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    iconCircle: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#FFF7ED', // Light orange bg
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
    },
    historyTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#111827',
        marginBottom: 2,
    },
    historyDate: {
        fontSize: 12,
        color: '#6B7280',
    },
    dotSeparator: {
        color: '#D1D5DB',
        marginHorizontal: 4,
    },
    contactContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 16,
        paddingLeft: 52, // Align with text start (40 icon + 12 margin)
    },
    contactRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    contactText: {
        fontSize: 13,
        color: '#4B5563',
        fontWeight: '500',
    },

    productsSection: {
        backgroundColor: '#F9FAFB',
        borderRadius: 8,
        padding: 12,
        borderWidth: 1,
        borderColor: '#e9ecf1ff',
    },
    sectionLabel: {
        fontSize: 11,
        fontWeight: '600',
        color: '#9CA3AF',
        textTransform: 'uppercase',
        marginBottom: 8,
        letterSpacing: 0.5,
    },
    productItem: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 6,
    },
    productDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: '#E06C0E',
        marginRight: 8,
    },
    productNameText: {
        flex: 1,
        fontSize: 13,
        color: '#374151',
        fontWeight: '500',
    },
    productQtyBadge: {
        fontSize: 12,
        color: '#4B5563',
        fontWeight: '600',
        backgroundColor: '#E5E7EB',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 4,
    },
    contactDetails: {
        fontSize: 14,
        color: '#4B5563',
        marginBottom: 4,
    },
    // Status Filter Styles
    statusFilters: {
        paddingHorizontal: 16,
        marginBottom: 12,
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
    subtleLoadingContainer: {
        position: 'absolute',
        top: 250,
        left: 0,
        right: 0,
        alignItems: 'center',
        zIndex: 10,
    },
    // Search and Filter Styles
    searchFilterContainer: {
        flexDirection: 'column', // Changed to column to accommodate rows
        paddingHorizontal: 16,
        paddingVertical: 12,
        gap: 12,
    },
    searchInputContainer: {
        width: '100%',
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fff',
        borderRadius: 12,
        paddingHorizontal: 12,
        borderWidth: 1,
        borderColor: '#E5E7EB',
        height: 46,
    },
    searchInputContainerActive: {
        borderColor: '#E06C0E',
        backgroundColor: '#FFF7ED',
    },
    searchIcon: {
        marginRight: 8,
    },
    searchInput: {
        flex: 1,
        fontSize: 14,
        color: '#1F2937',
        paddingVertical: 8,
    },
    filterButton: { // Removed or Deprecated 
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fff',
        paddingHorizontal: 12,
        height: 46,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#E5E7EB',
        gap: 6,
    },
    filterButtonText: { // Removed or Deprecated
        fontSize: 13,
        fontWeight: '600',
        color: '#E06C0E',
    },
    // New Action Button Styles
    actionButtonsRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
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
    // Modal Styles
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
        backgroundColor: '#FFF7ED', // Light orange bg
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
        color: '#E06C0E', // Orange text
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
    highlightedText: {
        backgroundColor: '#FEF3C7',
        color: '#92400E',
        fontWeight: '600',
    },
    // Summary Card Styles
    summaryContainer: {
        flexDirection: 'row',
        paddingHorizontal: 16,
        marginTop: 16,
        marginBottom: 4,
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
    },
});

// Utility Functions (Moved outside for stability)
const formatDate = (dateString) => {
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    return new Date(dateString).toLocaleDateString(undefined, options);
};

const formatTime = (dateString) => {
    if (!dateString) return '';
    const options = { hour: '2-digit', minute: '2-digit', hour12: true };
    return new Date(dateString).toLocaleTimeString(undefined, options);
};

const highlightText = (text, searchQuery) => {
    if (!text) return <Text style={{ color: '#111827' }}>N/A</Text>;

    const textStr = String(text);
    if (!searchQuery || !searchQuery.trim()) {
        return <Text style={{ color: '#111827' }}>{textStr}</Text>;
    }

    const query = searchQuery.trim().toLowerCase();
    const textLower = textStr.toLowerCase();

    if (!textLower.includes(query)) {
        return <Text style={{ color: '#111827' }}>{textStr}</Text>;
    }

    const parts = [];
    let lastIndex = 0;
    let index = textLower.indexOf(query, lastIndex);

    while (index !== -1) {
        if (index > lastIndex) {
            parts.push(
                <Text key={`text-${lastIndex}`} style={{ color: '#111827' }}>{textStr.substring(lastIndex, index)}</Text>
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
            <Text key={`text-${lastIndex}`} style={{ color: '#111827' }}>{textStr.substring(lastIndex)}</Text>
        );
    }

    return <Text>{parts}</Text>;
};

// Memoized History Item Component
const HistoryItem = React.memo(({ item, searchText }) => {
    const { t } = useTranslation();
    return (
        <View style={styles.historyCard}>
            <View style={styles.cardHeader}>
                <View style={styles.headerTop}>
                    <View style={styles.shopInfo}>
                        <View style={styles.iconCircle}>
                            <MaterialCommunityIcons name="storefront-outline" size={20} color="#E06C0E" />
                        </View>
                        <View>
                            <Text style={styles.historyTitle}>
                                {highlightText(item.shop_name, searchText)}
                            </Text>
                            <Text style={styles.historyDate}>
                                {formatDate(item.handover_date)} <Text style={styles.dotSeparator}>•</Text> {formatTime(item.created_at)}
                            </Text>
                        </View>
                    </View>
                </View>

                <View style={styles.contactContainer}>
                    <View style={styles.contactRow}>
                        <Ionicons name="person-outline" size={14} color="#6B7280" />
                        <Text style={styles.contactText}>
                            {highlightText(item.owner_name, searchText)}
                        </Text>
                    </View>
                    {item.mobile_no && (
                        <View style={styles.contactRow}>
                            <Ionicons name="call-outline" size={14} color="#6B7280" />
                            <Text style={styles.contactText}>
                                {highlightText(item.mobile_no, searchText)}
                            </Text>
                        </View>
                    )}
                </View>
            </View>

            <View style={styles.productsSection}>
                <Text style={styles.sectionLabel}>{t('demoHandover.productsOverview')}</Text>
                <View style={styles.productList}>
                    {item.products && item.products.map((prod, idx) => (
                        <View key={idx} style={styles.productItem}>
                            <View style={styles.productDot} />
                            <Text style={styles.productNameText}>{prod.name}</Text>
                            <Text style={styles.productQtyBadge}>x{prod.quantity}</Text>
                        </View>
                    ))}
                </View>
            </View>
        </View>
    );
}, (prevProps, nextProps) => {
    // Only re-render if item data changes or searchText changes in a way that affects highlighting
    return prevProps.item.id === nextProps.item.id &&
        prevProps.searchText === nextProps.searchText &&
        prevProps.item === nextProps.item;
});

export default DemoProductHandover;
