import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Linking,
    LayoutAnimation,
} from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

const OrderCard = React.memo(({ item, formatDate, formatCurrency, getStatusColor }) => {
    const [expanded, setExpanded] = useState(false);

    const toggleExpand = () => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setExpanded(!expanded);
    };

    const orderItems = item.order_items || item.items || [];
    const hasItems = orderItems.length > 0;
    const hasRemarks = !!item.remarks || !!item.notes;

    return (
        <View style={styles.orderProCard}>
            <TouchableOpacity
                activeOpacity={0.8}
                onPress={toggleExpand}
                style={styles.cardTouchable}>

                <View style={styles.orderProHeader}>
                    <View style={styles.categoryIconCircle}>
                        <MaterialCommunityIcons
                            name="package-variant-closed"
                            size={24}
                            color="#E06C0E"
                        />
                    </View>
                    <View style={{ flex: 1, marginLeft: 12 }}>
                        <Text style={styles.orderNumber}>{item.order_number || item.order_uid}</Text>
                        <Text style={styles.orderDateSub}>
                            {formatDate(item.order_date || item.created_at || item.date)}
                        </Text>
                    </View>
                    <View
                        style={[
                            styles.statusBadgePro,
                            { backgroundColor: getStatusColor(item.status) + '15' },
                        ]}>
                        <Text
                            style={[
                                styles.statusTextPro,
                                { color: getStatusColor(item.status) },
                            ]}>
                            {(item.status || 'PENDING').toUpperCase()}
                        </Text>
                    </View>
                    <View style={{ marginLeft: 8 }}>
                        {expanded ? (
                            <Icon name="chevron-up" size={16} color="#999" />
                        ) : (
                            <Icon name="chevron-down" size={16} color="#999" />
                        )}
                    </View>
                </View>

                <View style={styles.orderProDivider} />

                <View style={styles.orderProFooter}>
                    <View style={{ flex: 1, marginRight: 8 }}>
                        <Text style={styles.clientLabel} numberOfLines={1}>
                            {item.customerName || item.shop_name || item.customer_name || 'Individual Customer'}
                        </Text>
                        {(item.customer_address || item.address || item.shipping_address) ? (
                            <Text style={styles.clientAddress} numberOfLines={1}>
                                {item.customer_address || item.address || item.shipping_address}
                            </Text>
                        ) : null}
                        <Text style={styles.itemCount}>
                            {orderItems.length} items
                        </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                        <Text style={styles.orderProAmount}>
                            {formatCurrency(parseFloat(item.total_amount || item.total || 0))}
                        </Text>
                    </View>
                </View>
            </TouchableOpacity>

            {expanded && (
                <View style={styles.expandedContent}>
                    <View style={styles.detailCard}>
                        <Text style={styles.sectionHeaderLabel}>Customer Details</Text>
                        <View style={styles.customerContainer}>
                            <View style={styles.customerAvatar}>
                                <Text style={styles.customerInitials}>
                                    {(item.customerName || item.shop_name || item.customer_name || 'C').charAt(0).toUpperCase()}
                                </Text>
                            </View>
                            <View style={styles.customerInfo}>
                                <Text style={styles.customerName}>
                                    {item.customerName || item.shop_name || item.customer_name || 'Individual Customer'}
                                </Text>
                                {(item.customerPhone || item.mobile || item.wa_phone) && (
                                    <TouchableOpacity onPress={() => Linking.openURL(`tel:${item.customerPhone || item.mobile || item.wa_phone}`)}>
                                        <Text style={styles.customerPhone}>
                                            {item.customerPhone || item.mobile || item.wa_phone}
                                        </Text>
                                    </TouchableOpacity>
                                )}
                            </View>
                            {(item.customerPhone || item.mobile || item.wa_phone) && (
                                <TouchableOpacity
                                    style={styles.callButton}
                                    onPress={() => Linking.openURL(`tel:${item.customerPhone || item.mobile || item.wa_phone}`)}
                                >
                                    <Icon name="phone" size={18} color="#059669" />
                                </TouchableOpacity>
                            )}
                        </View>
                        {(item.customer_address || item.address || item.shipping_address) && (
                            <View style={styles.addressContainer}>
                                <Icon name="map-pin" size={14} color="#6B7280" />
                                <Text style={styles.addressText}>
                                    {item.customer_address || item.address || item.shipping_address}
                                </Text>
                            </View>
                        )}
                    </View>

                    {hasItems && (
                        <View style={styles.itemsSection}>
                            <Text style={styles.itemsSectionTitle}>Order Items ({orderItems.length})</Text>
                            {orderItems.map((orderItem, idx) => (
                                <View key={idx} style={styles.itemCard}>
                                    <View style={styles.itemImage}>
                                        <Icon name="box" size={24} color="#9CA3AF" />
                                    </View>
                                    <View style={styles.itemInfo}>
                                        <Text style={styles.itemName} numberOfLines={2}>
                                            {orderItem.product_name || orderItem.name || 'Unknown Item'}
                                        </Text>
                                        <View style={styles.itemMeta}>
                                            <Text style={styles.itemQtyBadge}>Qty: {orderItem.quantity || orderItem.qty || 0}</Text>
                                            <Text style={styles.itemPrice}>x {formatCurrency(parseFloat(orderItem.unit_price || orderItem.price || 0))}</Text>
                                        </View>
                                    </View>
                                    <Text style={styles.itemTotal}>
                                        {formatCurrency((parseFloat(orderItem.unit_price || orderItem.price || 0) * (orderItem.quantity || orderItem.qty || 0)))}
                                    </Text>
                                </View>
                            ))}
                        </View>
                    )}

                    <View style={styles.detailCard}>
                        <Text style={styles.sectionHeaderLabel}>Status & Payment</Text>
                        <View style={styles.gridRow}>
                            <View style={styles.gridItem}>
                                <Text style={styles.gridLabel}>Payment Method</Text>
                                <Text style={styles.gridValue}>{item.payment_method || 'N/A'}</Text>
                            </View>
                            <View style={styles.gridItem}>
                                <Text style={styles.gridLabel}>Payment Status</Text>
                                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                    <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: (['paid', 'success', 'completed'].includes(item.payment_status?.toLowerCase())) ? '#10B981' : '#F59E0B', marginRight: 6 }} />
                                    <Text style={[styles.gridValue, { color: (['paid', 'success', 'completed'].includes(item.payment_status?.toLowerCase())) ? '#10B981' : '#F59E0B' }]}>
                                        {(item.payment_status || 'PENDING').toUpperCase()}
                                    </Text>
                                </View>
                            </View>
                        </View>
                        <View style={styles.gridRow}>
                            <View style={styles.gridItem}>
                                <Text style={styles.gridLabel}>Delivery Status</Text>
                                <Text style={styles.gridValue}>{item.delivery_status || 'Pending'}</Text>
                            </View>
                            <View style={styles.gridItem}>
                                <Text style={styles.gridLabel}>Processing</Text>
                                <Text style={styles.gridValue}>{item.processing_status || 'Received'}</Text>
                            </View>
                        </View>
                    </View>

                    <View style={styles.detailCard}>
                        <Text style={styles.sectionHeaderLabel}>Payment Summary</Text>
                        <View style={styles.finRow}>
                            <Text style={styles.finLabel}>Subtotal</Text>
                            <Text style={styles.finValue}>{formatCurrency(parseFloat(item.subtotal || 0))}</Text>
                        </View>
                        {parseFloat(item.discount || 0) > 0 && (
                            <View style={styles.finRow}>
                                <Text style={styles.finLabel}>Discount</Text>
                                <Text style={[styles.finValue, { color: '#10B981' }]}>- {formatCurrency(parseFloat(item.discount))}</Text>
                            </View>
                        )}
                        {parseFloat(item.tax || 0) > 0 && (
                            <View style={styles.finRow}>
                                <Text style={styles.finLabel}>Tax</Text>
                                <Text style={styles.finValue}>{formatCurrency(parseFloat(item.tax))}</Text>
                            </View>
                        )}
                        <View style={[styles.finRow, styles.finTotal]}>
                            <Text style={styles.finTotalLabel}>Total Amount</Text>
                            <Text style={styles.finTotalValue}>{formatCurrency(parseFloat(item.total || item.total_amount || 0))}</Text>
                        </View>
                    </View>

                    {hasRemarks && (
                        <View style={[styles.detailCard, { backgroundColor: '#FFF7ED', borderColor: '#FFEDD5' }]}>
                            <Text style={[styles.sectionHeaderLabel, { color: '#C2410C' }]}>Remarks</Text>
                            <Text style={styles.reasonValue}>{item.remarks || item.notes}</Text>
                        </View>
                    )}
                </View>
            )}
        </View>
    );
});

const styles = StyleSheet.create({
    orderProCard: {
        backgroundColor: '#fff',
        borderRadius: 16,
        marginBottom: 12,
        shadowColor: '#64748B',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08,
        shadowRadius: 12,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: '#F1F5F9',
    },
    cardTouchable: { padding: 16 },
    orderProHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
    categoryIconCircle: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: '#FFF7ED',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#FFEDD5',
    },
    orderNumber: { fontSize: 14, fontWeight: '700', color: '#1E293B' },
    orderDateSub: { fontSize: 12, color: '#64748B', marginTop: 2 },
    statusBadgePro: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
    statusTextPro: { fontSize: 10, fontWeight: '800' },
    orderProDivider: { height: 1, backgroundColor: '#F1F5F9', marginBottom: 12 },
    orderProFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    clientLabel: { fontSize: 13, fontWeight: '700', color: '#0F172A' },
    clientAddress: { fontSize: 11, color: '#64748B', marginVertical: 2 },
    itemCount: { fontSize: 11, color: '#64748B', marginTop: 2 },
    orderProAmount: { fontSize: 16, fontWeight: '800', color: '#0F172A' },
    expandedContent: {
        paddingHorizontal: 16,
        paddingBottom: 16,
        backgroundColor: '#f8fafc',
        borderTopWidth: 1,
        borderTopColor: '#F1F5F9',
        paddingTop: 12,
    },
    detailCard: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 12,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        marginBottom: 12,
    },
    sectionHeaderLabel: {
        fontSize: 12,
        fontWeight: '700',
        color: '#111827',
        marginBottom: 10,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    customerContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
    customerAvatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#FFF7ED',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
        borderWidth: 1,
        borderColor: '#FFEDD5',
    },
    customerInitials: { fontSize: 16, fontWeight: '700', color: '#E06C0E' },
    customerInfo: { flex: 1 },
    customerName: { fontSize: 14, fontWeight: '600', color: '#1F2937' },
    customerPhone: { fontSize: 12, color: '#E06C0E', marginTop: 2 },
    callButton: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: '#ECFDF5',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#D1FAE5',
    },
    addressContainer: {
        flexDirection: 'row',
        backgroundColor: '#F9FAFB',
        padding: 10,
        borderRadius: 8,
        alignItems: 'flex-start',
    },
    addressText: { marginLeft: 8, fontSize: 12, color: '#4B5563', flex: 1, lineHeight: 18 },
    itemsSection: {
        marginBottom: 12,
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 12,
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    itemsSectionTitle: { fontSize: 12, fontWeight: '700', color: '#64748B', marginBottom: 10, textTransform: 'uppercase' },
    itemCard: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 8,
        borderBottomWidth: 1,
        borderBottomColor: '#F1F5F9',
    },
    itemImage: {
        width: 40,
        height: 40,
        backgroundColor: '#F3F4F6',
        borderRadius: 8,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 10,
    },
    itemInfo: { flex: 1 },
    itemName: { fontSize: 13, fontWeight: '600', color: '#1E293B' },
    itemMeta: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
    itemQtyBadge: {
        fontSize: 11,
        fontWeight: '600',
        color: '#374151',
        backgroundColor: '#F3F4F6',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
        marginRight: 6,
    },
    itemPrice: { fontSize: 12, color: '#6B7280' },
    itemTotal: { fontSize: 13, fontWeight: '700', color: '#0F172A' },
    gridRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
    gridItem: { width: '48%' },
    gridLabel: { fontSize: 10, color: '#64748B', marginBottom: 2 },
    gridValue: { fontSize: 12, color: '#0F172A', fontWeight: '500' },
    finRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 4 },
    finLabel: { fontSize: 12, color: '#475569' },
    finValue: { fontSize: 12, color: '#0F172A', fontWeight: '600' },
    finTotal: { borderTopWidth: 1, borderTopColor: '#F1F5F9', marginTop: 8, paddingTop: 8 },
    finTotalLabel: { fontSize: 13, fontWeight: '700', color: '#0F172A' },
    finTotalValue: { fontSize: 14, fontWeight: '800', color: '#E06C0E' },
    reasonValue: { fontSize: 13, color: '#334155', lineHeight: 20 },
});

export { OrderCard };
export default OrderCard;
