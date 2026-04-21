import React, { useState, useRef, useEffect, useCallback } from 'react'
import {
    StyleSheet,
    Text,
    View,
    ScrollView,
    TouchableOpacity,
    Animated,
    Dimensions,
    TextInput,
} from 'react-native'
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons'
import Ionicons from 'react-native-vector-icons/Ionicons'
import AddCustomer from '../../Components/CustomerRegistration/AddCustomer'
import CustomerList from '../../Components/CustomerRegistration/CustomerList'
import CustomerFilterModal from '../../Components/CustomerRegistration/CustomerFilterModal'
import axios from 'axios'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { API } from '../../Config/api'
import { useFocusEffect } from '@react-navigation/native'

const { width } = Dimensions.get('window')
const TAB_WIDTH = (width - 32) / 2
import { useTranslation } from 'react-i18next';

const CustomerRegistration = ({ navigation, route }) => {
    const [toggleTab, setToggleTab] = useState('See Customers')
    const [customers, setCustomers] = useState([])
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState(null)
    const [editingCustomer, setEditingCustomer] = useState(null)
    const [searchText, setSearchText] = useState('')
    const [activeStatus, setActiveStatus] = useState('All')
    const [filterModalVisible, setFilterModalVisible] = useState(false)
    const [filters, setFilters] = useState({
        dateFilter: 'Today',
        fromDate: null,
        toDate: null,
        sortBy: 'date',
        sortOrder: 'desc'
    });
    const [page, setPage] = useState(1)
    const [hasMore, setHasMore] = useState(true)
    const [loadingMore, setLoadingMore] = useState(false)
    const [refreshing, setRefreshing] = useState(false)
    const [stats, setStats] = useState({ total: 0, verified: 0, pending: 0 })
    const { t } = useTranslation();

    const statuses = ['All', 'Verified', 'Pending']

    // Handle navigation params for editing
    useEffect(() => {
        if (route.params?.editCustomer) {
            setEditingCustomer(route.params.editCustomer)
            setToggleTab('Create Customer')
            // Clear params to avoid loop
            navigation.setParams({ editCustomer: undefined })
        }
    }, [route.params?.editCustomer])

    const indicatorAnim = useRef(new Animated.Value(0)).current

    useEffect(() => {
        Animated.timing(indicatorAnim, {
            toValue: toggleTab === 'See Customers' ? 0 : 1,
            duration: 300,
            useNativeDriver: false,
        }).start()
    }, [toggleTab])

    const [debouncedSearchText, setDebouncedSearchText] = useState(searchText);
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearchText(searchText);
        }, 500);
        return () => clearTimeout(timer);
    }, [searchText]);

    const fetchStats = async () => {
        try {
            const token = await AsyncStorage.getItem('authToken');
            const dateParams = getDateRangeParams();
            const params = {
                search: debouncedSearchText,
                ...dateParams
            };

            const response = await axios.get(API.CUSTOMER_STATS, {
                headers: { Authorization: `Bearer ${token}` },
                params
            });

            if (response.data && response.data.success) {
                setStats(response.data.data);
            }
        } catch (err) {
            console.error("Error fetching stats:", err);
        }
    }

    const getDateRangeParams = () => {
        const { fromDate, toDate, dateFilter } = filters;
        if (fromDate && toDate) {
            return {
                startDate: fromDate.toISOString().split('T')[0],
                endDate: toDate.toISOString().split('T')[0]
            };
        }

        if (dateFilter !== 'All') {
            const now = new Date();
            const today = now.toISOString().split('T')[0];

            if (dateFilter === 'Today') {
                return { startDate: today, endDate: today };
            }
            if (dateFilter === 'Yesterday') {
                const y = new Date(now);
                y.setDate(y.getDate() - 1);
                return { startDate: y.toISOString().split('T')[0], endDate: y.toISOString().split('T')[0] };
            }
            if (dateFilter === 'This Month') {
                const start = new Date(now.getFullYear(), now.getMonth(), 1);
                const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
                return {
                    startDate: start.toISOString().split('T')[0],
                    endDate: end.toISOString().split('T')[0]
                };
            }
        }
        return {};
    }

    const fetchCustomers = async (pageNumber = 1) => {
        try {
            if (pageNumber === 1) setIsLoading(true);
            else setLoadingMore(true);

            setError(null)
            const userId = await AsyncStorage.getItem('userId')
            if (!userId) {
                setIsLoading(false)
                setLoadingMore(false)
                return
            }

            const token = await AsyncStorage.getItem('authToken');
            const dateParams = getDateRangeParams();
            const { sortBy, sortOrder } = filters;
            const params = {
                page: pageNumber,
                limit: 10,
                search: debouncedSearchText,
                status: activeStatus,
                sortBy,
                sortOrder,
                ...dateParams
            };

            const response = await axios.get(API.CUSTOMER_BY_EMPLOYEE(userId), {
                headers: { Authorization: `Bearer ${token}` },
                params
            });

            if (response.data && response.data.success) {
                const newData = response.data.data;
                if (pageNumber === 1) {
                    setCustomers(newData);
                } else {
                    setCustomers(prev => [...prev, ...newData]);
                }
                setHasMore(newData.length === 10);
                setPage(pageNumber);
            }
        } catch (err) {
            console.error("Error fetching customers:", err)
            setError(err)
        } finally {
            setIsLoading(false)
            setLoadingMore(false)
        }
    }

    useEffect(() => {
        if (toggleTab === 'See Customers') {
            fetchCustomers(1);
            fetchStats();
        }
    }, [toggleTab, debouncedSearchText, activeStatus, filters])

    const handleRefresh = async () => {
        setRefreshing(true);
        await Promise.all([fetchCustomers(1), fetchStats()]);
        setRefreshing(false);
    }

    const loadMore = () => {
        if (!loadingMore && !isLoading && hasMore) {
            fetchCustomers(page + 1);
        }
    }

    const handleEditCustomer = (customer) => {
        setEditingCustomer(customer)
        setToggleTab('Create Customer')
    }

    const handleCustomerSuccess = () => {
        setEditingCustomer(null)
        setToggleTab('See Customers')
    }

    const handleTabChange = (tab) => {
        if (tab === 'Create Customer' && toggleTab !== 'Create Customer') {
            setEditingCustomer(null)
        }
        setToggleTab(tab)
    }

    return (
        <View style={styles.mainContainer}>
            {/* Toggle Tabs */}
            <View style={styles.toggleRow}>
                <TouchableOpacity
                    onPress={() => handleTabChange('See Customers')}
                    style={styles.toggleTab}>
                    <Text
                        style={[
                            styles.toggleText,
                            toggleTab === 'See Customers' && styles.activeToggleText,
                        ]}>
                        {t('customerRegistration.seeCustomers')}
                    </Text>
                </TouchableOpacity>

                <TouchableOpacity
                    onPress={() => handleTabChange('Create Customer')}
                    style={styles.toggleTab}>
                    <Text
                        style={[
                            styles.toggleText,
                            toggleTab === 'Create Customer' && styles.activeToggleText,
                        ]}>
                        {editingCustomer ? t('customerRegistration.updateCustomer') : t('customerRegistration.createCustomer')}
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

            {/* See Customers Section */}
            {toggleTab === 'See Customers' && (
                <View style={styles.container}>
                    <View style={styles.listContainer}>
                        <CustomerList
                            customers={customers}
                            isLoading={isLoading}
                            error={error}
                            onRefresh={handleRefresh}
                            onEdit={handleEditCustomer}
                            navigation={navigation}
                            searchText={searchText}
                            onEndReached={loadMore}
                            loadingMore={loadingMore}
                            ListHeaderComponent={
                                <View style={{ paddingTop: 10 }}>
                                    {/* Summary Cards */}

                                    <View style={styles.summaryContainer}>
                                        <View style={styles.summaryCard}>
                                            <View style={styles.summaryIconContainer}>
                                                <MaterialCommunityIcons name="account-group" size={24} color="#E06C0E" />
                                            </View>
                                            <View style={styles.summaryContent}>
                                                <Text style={styles.summaryLabel}>{t('customerRegistration.totalCustomers')}</Text>
                                                <Text style={styles.summaryValue}>{stats.total}</Text>
                                            </View>
                                        </View>

                                        <View style={styles.summaryCard}>
                                            <View style={[styles.summaryIconContainer, { backgroundColor: '#E8F5E9' }]}>
                                                <MaterialCommunityIcons name="account-check" size={24} color="#4CAF50" />
                                            </View>
                                            <View style={styles.summaryContent}>
                                                <Text style={styles.summaryLabel}>{t('customerRegistration.verified')}</Text>
                                                <Text style={[styles.summaryValue, { color: '#4CAF50' }]}>{stats.verified || 0}</Text>
                                            </View>
                                        </View>
                                    </View>

                                    {/* Filter and Sort Options - Removed, replaced by FAB */}

                                    {/* Status Filters */}
                                    <View style={[styles.statusFilters, { marginHorizontal: -20 }]}>
                                        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20 }}>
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
                                                        {status === 'All' ? t('customerRegistration.all') :
                                                            status === 'Verified' ? t('customerRegistration.verified') :
                                                                status === 'Pending' ? t('customerRegistration.pending') : status}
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
                                        ]}>
                                            <Ionicons
                                                name="search"
                                                size={20}
                                                color={searchText.trim().length > 0 ? "#E06C0E" : "#999"}
                                                style={styles.searchIcon}
                                            />
                                            <TextInput
                                                style={styles.searchInput}
                                                placeholder={t('customerRegistration.searchPlaceholder')}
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
                                </View>
                            }
                        />
                    </View>

                    {/* Filter FAB */}
                    <TouchableOpacity
                        style={styles.fab}
                        onPress={() => setFilterModalVisible(true)}
                        activeOpacity={0.8}>
                        <Ionicons name="options" size={24} color="#fff" />
                    </TouchableOpacity>

                    {/* Unified Customer Filter Modal */}
                    <CustomerFilterModal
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
                                ...newFilters
                            }));
                        }}
                    />
                </View>
            )}

            {/* Create Customer Section */}
            {toggleTab === 'Create Customer' && (
                <View style={{ flex: 1, paddingHorizontal: 20, paddingBottom: 20 }}>
                    <AddCustomer
                        onSuccess={handleCustomerSuccess}
                        customerData={editingCustomer}
                    />
                </View>
            )}
        </View>
    )
}

export default CustomerRegistration

const styles = StyleSheet.create({
    mainContainer: {
        flex: 1,
        backgroundColor: '#f9f9f9',
    },
    container: {
        flex: 1,
    },
    scrollContent: {
        paddingBottom: 24,
    },
    toggleRow: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        position: 'relative',
        paddingHorizontal: 20,
        paddingTop: 16,
    },
    toggleTab: {
        flex: 1,
        alignItems: 'center',
        paddingVertical: 8,
    },
    toggleText: {
        fontSize: 14,
        color: '#aaa',
        fontWeight: '600',
    },
    activeToggleText: {
        color: 'black',
    },
    indicatorContainer: {
        flexDirection: 'row',
        width: '100%',
        height: 2,
        marginBottom: 20,
        paddingHorizontal: 20,
    },
    indicator: {
        width: '50%',
        height: 2,
        backgroundColor: '#E06C0E',
    },
    listContainer: {
        flex: 1,
    },
    // Summary Styles
    summaryContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 12,
        gap: 12,
    },
    summaryCard: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fff',
        padding: 12,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#E5E7EB',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
    },
    totalShopsCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fff',
        padding: 12,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#E5E7EB',
        marginBottom: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
    },
    summaryIconContainer: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#FFF4E6',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 10,
    },
    summaryContent: {
        flex: 1,
    },
    summaryLabel: {
        fontSize: 12,
        color: '#666',
        marginBottom: 2,
    },
    summaryValue: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#333',
    },
    // Search Styles
    searchContainer: {
        marginBottom: 12,
    },
    searchInputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fff',
        borderRadius: 12,
        paddingHorizontal: 12,
        borderWidth: 1,
        borderColor: '#E5E7EB',
        height: 48,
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
        color: '#333',
        fontSize: 15,
        height: '100%',
    },
    // Status Filter Styles
    statusFilters: {
        flexDirection: 'row',
        marginBottom: 16,
        height: 38,
    },
    statusBtn: {
        paddingVertical: 6,
        paddingHorizontal: 16,
        borderRadius: 20,
        borderWidth: 1.5,
        borderColor: '#E06C0E',
        marginRight: 10,
        justifyContent: 'center',
    },
    activeStatusBtn: {
        backgroundColor: '#E06C0E',
        borderColor: '#E06C0E',
    },
    statusText: {
        fontSize: 13,
        color: '#E06C0E',
        fontWeight: '600',
    },
    activeStatusText: {
        color: '#fff',
    },
    // FAB Styles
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
        zIndex: 1000
    },
    // Filter & Sort Styles
    filterContainer: {
        marginBottom: 12,
    },
})
