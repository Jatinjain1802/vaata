import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    FlatList,
    Alert,
    ActivityIndicator,
    Linking,
    Platform,
    Share,
    StatusBar,
    Animated,
    RefreshControl
} from 'react-native';
import Material from 'react-native-vector-icons/MaterialCommunityIcons';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useTranslation } from 'react-i18next';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { API } from '../../Config/api';

const THEME_COLOR = '#E06C0E';

export default function OrderDetailScreen({ route, navigation }) {
    const { t } = useTranslation();
    const { orderId, initialOrderData } = route.params || {};
    const [order, setOrder] = useState(initialOrderData || null);
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const insets = useSafeAreaInsets();

    // Set Header Title
    useEffect(() => {
        navigation.setOptions({
            title: t('orders.details.title'),
            headerRight: () => (
                <TouchableOpacity onPress={handleShare} style={{ marginRight: 8 }}>
                    <Ionicons name="share-outline" size={24} color="#000" />
                </TouchableOpacity>
            ),
        });
    }, [navigation, order, items, t]); // Added t dependency

    const fetchOrderDetails = async () => {
        try {
            setLoading(true);
            const token = await AsyncStorage.getItem('authToken');
            const response = await axios.get(API.ORDER_DETAILS(orderId), {
                headers: { Authorization: `Bearer ${token}` }
            });

            if (response.data.success) {
                // Determine if order data is nested or at top level
                const rawData = response.data.data;
                const orderData = rawData?.order || rawData || {};

                // Merge data to preserve fields from list view and normalize details
                setOrder(prev => {
                    const merged = {
                        ...prev,
                        ...orderData,
                    };

                    // Explicitly normalize critical fields
                    return {
                        ...merged,
                        amount: parseFloat(orderData.total || orderData.amount || prev?.amount || 0),
                        customerName: orderData.customer_name || orderData.customerName || prev?.customerName || '',
                        customerPhone: orderData.customer_phone || orderData.customerPhone || orderData.wa_phone || prev?.customerPhone || '',
                        address: orderData.customer_address || orderData.shipping_address || orderData.address || prev?.address || '',
                        order_uid: orderData.order_uid || orderData.order_no || prev?.order_uid || prev?.order_no || orderData.id?.toString()
                    };
                });

                // Flexible item mapping
                const rawItems = orderData.items || orderData.order_items || orderData.details || orderData.orderItems || rawData?.items || [];
                if (Array.isArray(rawItems)) {
                    setItems(rawItems);
                }
            }
        } catch (error) {
            console.error("Error fetching order details:", error);
            // If it fails but we have initial data, we don't necessarily want an alert
            if (!order) {
                Alert.alert('Error', 'Failed to fetch order details');
            }
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    const handleRefresh = () => {
        setRefreshing(true);
        fetchOrderDetails();
    };

    const handleCall = (phoneNumber) => {
        if (phoneNumber) {
            Linking.openURL(`tel:${phoneNumber}`);
        } else {
            Alert.alert('Error', 'Phone number not available');
        }
    };

    const formatCurrency = (amount) => {
        return `₹${(parseFloat(amount) || 0).toLocaleString('en-IN')}`;
    };

    const getDate = (dateString) => {
        if (!dateString) return 'N/A';
        const date = new Date(dateString);
        if (isNaN(date.getTime())) return 'N/A';
        return date.toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
        });
    };

    const getTime = (dateString, fallbackTime) => {
        if (!dateString) return fallbackTime || '';
        const date = new Date(dateString);
        if (isNaN(date.getTime())) return fallbackTime || '';
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    const getStatusColor = (status) => {
        const s = status ? status.toLowerCase() : 'pending';
        switch (s) {
            case 'completed': return '#10B981';
            case 'pending': return '#F59E0B';
            case 'cancelled': return '#EF4444';
            default: return '#6B7280';
        }
    };

    const getStatusBgColor = (status) => {
        const s = status ? status.toLowerCase() : 'pending';
        switch (s) {
            case 'completed': return '#D1FAE5';
            case 'pending': return '#FEF3C7';
            case 'cancelled': return '#FEE2E2';
            default: return '#F3F4F6';
        }
    };

    useEffect(() => {
        fetchOrderDetails();
    }, [orderId]);

    const handleShare = async () => {
        if (!order) return;
        try {
            const itemDetails = items.map(item => {
                const name = item.product_name || item.name || t('orders.details.unknownItem');
                const qty = item.quantity || item.qty || 0;
                return `- ${name} (${t('orders.details.qty')}: ${qty})`;
            }).join('\n');

            // Calculate total for share message
            const calculatedTotal = items.reduce((sum, item) => {
                const p = parseFloat(item.unit_price || item.price || item.selling_price || 0);
                const q = parseInt(item.quantity || item.qty || 0);
                return sum + (p * q);
            }, 0);
            const finalTotal = order.amount || order.total || calculatedTotal;

            const message = `${t('orders.details.orderNumber')} #${order.order_uid || order.order_no || order.id}\n` +
                `${t('orders.details.customerDetails')}: ${order.customerName || order.customer_name || t('orders.details.guest')}\n` +
                `${t('orders.details.date')}: ${getDate(order.created_at || order.date)}\n` +
                `${t('orders.details.totalAmount')}: ${formatCurrency(finalTotal)}\n\n` +
                `${t('orders.details.items')}:\n${itemDetails}\n\n` +
                `Sent via Vaata App`;

            await Share.share({ message });
        } catch (error) {
            console.log(error.message);
        }
    };

    const renderHeader = () => {
        if (!order) return null;

        return (
            <View style={styles.headerContainer}>
                {/* Order Status Card */}
                <View style={[styles.card, styles.orderCard]}>
                    <View style={styles.orderCardHeader}>
                        <View>
                            <Text style={styles.label}>{t('orders.details.orderNumber')}</Text>
                            <Text style={styles.orderId}>#{order.order_uid || order.order_no || order.id}</Text>
                        </View>
                        <View style={[styles.statusBadge, { backgroundColor: getStatusBgColor(order.status) }]}>
                            <Text style={[styles.statusText, { color: getStatusColor(order.status) }]}>
                                {t(`orders.status.${(order.status || 'pending').toLowerCase()}`)}
                            </Text>
                        </View>
                    </View>
                    <View style={styles.divider} />
                    <View style={styles.orderMeta}>
                        <View style={styles.metaCol}>
                            <Text style={styles.metaLabel}>{t('orders.details.date')}</Text>
                            <View>
                                <Text style={[styles.metaValue, { textAlign: 'center' }]}>
                                    {getDate(order.created_at || order.date)}
                                </Text>
                                <Text style={[styles.metaValue, { fontSize: 11, color: '#9CA3AF', marginTop: 2, textAlign: 'center' }]}>
                                    {getTime(order.created_at || order.date, order.time)}
                                </Text>
                            </View>
                        </View>
                        <View style={styles.verticalDivider} />
                        <View style={styles.metaCol}>
                            <Text style={styles.metaLabel}>{t('orders.details.items')}</Text>
                            <Text style={styles.metaValue}>{order.itemsCount || items.length} {t('orders.details.items')}</Text>
                        </View>
                        <View style={styles.verticalDivider} />
                        <View style={styles.metaCol}>
                            <Text style={styles.metaLabel}>{t('orders.details.amount')}</Text>
                            <Text style={[styles.metaValue, { color: THEME_COLOR }]}>{formatCurrency(order.amount || order.total)}</Text>
                        </View>
                    </View>
                </View>

                {/* Customer Details */}
                <View style={styles.card}>
                    <Text style={styles.sectionHeader}>{t('orders.details.customerDetails')}</Text>
                    <View style={styles.customerContainer}>
                        <View style={styles.customerAvatar}>
                            <Text style={styles.customerInitials}>
                                {(order.customer_name || order.customerName || 'C').charAt(0).toUpperCase()}
                            </Text>
                        </View>
                        <View style={styles.customerInfo}>
                            <Text style={styles.customerName}>{order.customer_name || order.customerName || t('orders.details.guest')}</Text>
                            <TouchableOpacity onPress={() => handleCall(order.customer_phone || order.customerPhone)}>
                                <Text style={styles.customerPhone}>
                                    {order.customer_phone || order.customerPhone || t('orders.details.noPhone')}
                                </Text>
                            </TouchableOpacity>
                        </View>
                        <TouchableOpacity
                            style={styles.callButton}
                            onPress={() => handleCall(order.customer_phone || order.customerPhone)}
                        >
                            <Ionicons name="call-outline" size={20} color="#059669" />
                        </TouchableOpacity>
                    </View>
                    <View style={styles.addressContainer}>
                        <Ionicons name="location-outline" size={20} color="#6B7280" />
                        <Text style={styles.addressText}>
                            {order.customer_address || order.shipping_address || order.address || t('orders.details.noAddress')}
                        </Text>
                    </View>
                </View>

                <Text style={styles.itemsSectionTitle}>{t('orders.details.orderItems')} ({items.length})</Text>
            </View>
        );
    };

    const renderFooter = () => {
        if (!order) return <View style={{ height: insets.bottom }} />;

        // Calculate subtotal from items if possible
        const subtotal = items.reduce((sum, item) => {
            const price = parseFloat(item.unit_price || item.price || item.selling_price || 0);
            const qty = parseInt(item.quantity || item.qty || 0);
            return sum + (price * qty);
        }, 0);

        const total = parseFloat(order.total || order.amount || subtotal);

        return (
            <View style={[styles.footer, { paddingBottom: insets.bottom + 20 }]}>
                <View style={styles.card}>
                    <Text style={styles.sectionHeader}>{t('orders.details.paymentSummary')}</Text>

                    <View style={styles.summaryRow}>
                        <Text style={styles.summaryLabel}>{t('orders.details.subtotal')}</Text>
                        <Text style={styles.summaryValue}>{formatCurrency(subtotal)}</Text>
                    </View>

                    <View style={styles.summaryRow}>
                        <Text style={styles.summaryLabel}>{t('orders.details.paymentMethod')}</Text>
                        <Text style={styles.summaryValue}>{order.payment_method || order.paymentMethod || t('orders.details.cash')}</Text>
                    </View>

                    <View style={styles.divider} />

                    <View style={styles.totalRow}>
                        <Text style={styles.totalLabel}>{t('orders.details.totalAmount')}</Text>
                        <Text style={styles.totalValue}>{formatCurrency(total)}</Text>
                    </View>
                </View>
            </View>
        );
    };

    const renderItem = ({ item }) => {
        const name = item.product_name || item.name || t('orders.details.unknownItem');
        const price = parseFloat(item.unit_price || item.price || item.selling_price || 0);
        const quantity = parseInt(item.quantity || item.qty || 0);
        const type = item.type || item.product_type || t('orders.details.regular');

        return (
            <View style={styles.itemCard}>
                <View style={styles.itemImage}>
                    <Ionicons name="cube-outline" size={24} color="#9CA3AF" />
                </View>
                <View style={styles.itemInfo}>
                    <Text style={styles.itemName} numberOfLines={2}>{name}</Text>
                    <Text style={styles.itemSku}>{t('orders.details.type')}: {type}</Text>
                    <View style={styles.itemMeta}>
                        <Text style={styles.itemQty}>{t('orders.details.qty')}: {quantity}</Text>
                        <Text style={styles.itemPrice}>x {formatCurrency(price)}</Text>
                    </View>
                </View>
                <Text style={styles.itemTotal}>{formatCurrency(quantity * price)}</Text>
            </View>
        );
    };

    const renderEmpty = () => {
        if (loading) {
            return (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="small" color={THEME_COLOR} />
                    <Text style={styles.loadingText}>Loading items...</Text>
                </View>
            );
        }
        return (
            <View style={styles.emptyContainer}>
                <Ionicons name="basket-outline" size={48} color="#D1D5DB" />
                <Text style={styles.emptyText}>No items found</Text>
            </View>
        );
    };

    return (
        <View style={styles.container}>
            <StatusBar barStyle="dark-content" backgroundColor="#fff" />



            <FlatList
                data={items}
                renderItem={renderItem}
                keyExtractor={(item, index) => item.id?.toString() || index.toString()}
                ListHeaderComponent={renderHeader}
                ListFooterComponent={items.length > 0 ? renderFooter : null}
                ListEmptyComponent={renderEmpty}
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={handleRefresh}
                        colors={[THEME_COLOR]}
                        tintColor={THEME_COLOR}
                    />
                }
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F9FAFB',
    },

    listContent: {
        padding: 16,
        paddingBottom: 40,
    },
    card: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 16,
        marginBottom: 16,
        shadowColor: '#000',
        shadowRadius: 2,
        borderWidth: 1,
        borderColor: '#E5E7EB',
    },
    orderCardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
    },
    label: {
        fontSize: 12,
        color: '#6B7280',
        textTransform: 'uppercase',
        marginBottom: 4,
        fontWeight: '600',
    },
    orderId: {
        fontSize: 20,
        fontWeight: '800',
        color: '#111827',
    },
    statusBadge: {
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 20,
    },
    statusText: {
        fontSize: 12,
        fontWeight: '700',
        textTransform: 'capitalize',
    },
    divider: {
        height: 1,
        backgroundColor: '#E5E7EB',
        marginVertical: 16,
    },
    orderMeta: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    metaCol: {
        flex: 1,
        alignItems: 'center',
    },
    verticalDivider: {
        width: 1,
        backgroundColor: '#E5E7EB',
        height: '100%',
    },
    metaLabel: {
        fontSize: 12,
        color: '#6B7280',
        marginBottom: 4,
    },
    metaValue: {
        fontSize: 14,
        fontWeight: '600',
        color: '#374151',
    },
    sectionHeader: {
        fontSize: 16,
        fontWeight: '700',
        color: '#111827',
        marginBottom: 12,
    },
    customerContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
    },
    customerAvatar: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: '#FFF7ED',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
        borderWidth: 1,
        borderColor: '#FFEDD5',
    },
    customerInitials: {
        fontSize: 18,
        fontWeight: '700',
        color: THEME_COLOR,
    },
    customerInfo: {
        flex: 1,
    },
    customerName: {
        fontSize: 16,
        fontWeight: '600',
        color: '#1F2937',
    },
    customerPhone: {
        fontSize: 14,
        color: THEME_COLOR,
        marginTop: 2,
    },
    callButton: {
        width: 38,
        height: 38,
        borderRadius: 19,
        backgroundColor: '#ECFDF5',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#D1FAE5',
    },
    addressContainer: {
        flexDirection: 'row',
        backgroundColor: '#F3F4F6',
        padding: 12,
        borderRadius: 8,
    },
    addressText: {
        marginLeft: 8,
        fontSize: 13,
        color: '#4B5563',
        flex: 1,
        lineHeight: 20,
    },
    itemsSectionTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#111827',
        marginBottom: 12,
        marginLeft: 4,
    },
    itemCard: {
        flexDirection: 'row',
        backgroundColor: '#fff',
        padding: 12,
        borderRadius: 12,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: '#E5E7EB',
        alignItems: 'center',
    },
    itemImage: {
        width: 48,
        height: 48,
        backgroundColor: '#F3F4F6',
        borderRadius: 8,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    itemInfo: {
        flex: 1,
    },
    itemName: {
        fontSize: 14,
        fontWeight: '600',
        color: '#1F2937',
        marginBottom: 4,
    },
    itemSku: {
        fontSize: 12,
        color: '#9CA3AF',
        marginBottom: 4,
    },
    itemMeta: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    itemQty: {
        fontSize: 12,
        fontWeight: '600',
        color: '#374151',
        backgroundColor: '#F3F4F6',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
        marginRight: 8,
    },
    itemPrice: {
        fontSize: 13,
        color: '#6B7280',
    },
    itemTotal: {
        fontSize: 15,
        fontWeight: '700',
        color: THEME_COLOR,
        marginLeft: 8,
    },
    loadingContainer: {
        paddingVertical: 32,
        alignItems: 'center',
    },
    loadingText: {
        marginTop: 8,
        color: '#6B7280',
        fontSize: 13,
    },
    emptyContainer: {
        paddingVertical: 32,
        alignItems: 'center',
    },
    emptyText: {
        marginTop: 8,
        color: '#9CA3AF',
        fontSize: 14,
    },
    summaryRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 12,
    },
    summaryLabel: {
        fontSize: 14,
        color: '#6B7280',
    },
    summaryValue: {
        fontSize: 14,
        fontWeight: '600',
        color: '#1F2937',
    },
    totalRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 4,
    },
    totalLabel: {
        fontSize: 16,
        fontWeight: '700',
        color: '#111827',
    },
    totalValue: {
        fontSize: 20,
        fontWeight: '800',
        color: THEME_COLOR,
    },
    footer: {
        marginTop: 8,
    },
});
