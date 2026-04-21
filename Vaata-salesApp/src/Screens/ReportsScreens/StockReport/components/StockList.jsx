import React, { useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, TouchableOpacity, LayoutAnimation, Platform, UIManager } from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

if (Platform.OS === 'android') {
    if (UIManager.setLayoutAnimationEnabledExperimental) {
        UIManager.setLayoutAnimationEnabledExperimental(true);
    }
}

const StockCard = React.memo(({ item, formatDate, getStatusColor }) => {
    const [expanded, setExpanded] = useState(false);

    const toggleExpand = () => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setExpanded(!expanded);
    };

    const isStockIn = item.direction === 'in';
    const isIn = isStockIn; // Alias for readability
    const hasSubItems = item.subItems && item.subItems.length > 1;

    return (
        <View style={styles.cardContainer}>
            <TouchableOpacity
                activeOpacity={0.8}
                onPress={toggleExpand}
                style={styles.cardTouchable}>

                <View style={styles.cardHeader}>
                    {/* Icon Circle */}
                    <View style={[styles.iconCircle, {
                        backgroundColor: isIn ? '#ECFDF5' : '#FEF2F2',
                        borderColor: isIn ? '#D1FAE5' : '#FEE2E2'
                    }]}>
                        <Icon
                            name={isIn ? 'arrow-down-left' : 'arrow-up-right'}
                            size={20}
                            color={isIn ? '#10B981' : '#EF4444'}
                        />
                    </View>

                    {/* Main Info */}
                    <View style={{ flex: 1, marginLeft: 12 }}>
                        <Text style={styles.productName} numberOfLines={1}>
                            {item.transaction_id ? `#${item.transaction_id}` : 'No ID'}
                        </Text>
                        <Text style={[styles.dateSub, { color: '#334155', fontWeight: '600', marginTop: 2 }]} numberOfLines={1}>
                            {item.product_name}
                        </Text>
                        <Text style={styles.dateSub}>
                            {formatDate(item.date)}
                        </Text>
                    </View>

                    {/* StatusBadge */}
                    <View
                        style={[
                            styles.statusBadge,
                            { backgroundColor: getStatusColor(item.status) + '15' },
                        ]}>
                        <Text
                            style={[
                                styles.statusText,
                                { color: getStatusColor(item.status) },
                            ]}>
                            {item.status?.toUpperCase() || 'COMPLETED'}
                        </Text>
                    </View>

                    {/* Expand Icon */}
                    <View style={{ marginLeft: 8 }}>
                        <Icon name={expanded ? "chevron-up" : "chevron-down"} size={16} color="#999" />
                    </View>
                </View>

                <View style={styles.divider} />

                {/* Footer Row */}
                <View style={styles.cardFooter}>
                    <View>
                        <Text style={styles.footerLabel}>
                            {isIn ? 'STOCK RETURNED' : 'STOCK RECEIVED'}
                        </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                        <Text style={[styles.amountText, { color: isIn ? '#10B981' : '#EF4444' }]}>
                            {Math.abs(item.quantity || 0)} units
                        </Text>
                    </View>
                </View>
            </TouchableOpacity>

            {expanded && (
                <View style={styles.expandedContent}>
                    {/* Sub Items List */}
                    {hasSubItems && (
                        <View style={styles.subItemsContainer}>
                            <Text style={styles.sectionHeaderSmall}>Items in this Transaction</Text>
                            {item.subItems.map((subItem, idx) => (
                                <View key={idx} style={styles.subItemRow}>
                                    <View style={styles.subItemDot} />
                                    <Text style={styles.subItemName}>{subItem.product_name}</Text>
                                    <Text style={styles.subItemQty}>x{Math.abs(subItem.quantity)}</Text>
                                </View>
                            ))}
                            <View style={[styles.divider, { marginVertical: 12 }]} />
                        </View>
                    )}

                    {/* Transaction ID */}
                    <View style={styles.detailCard}>
                        <View style={styles.detailHeader}>
                            <View style={[styles.miniIconCircle, { backgroundColor: '#F1F5F9' }]}>
                                <Icon name="hash" size={14} color="#64748B" />
                            </View>
                            <View style={{ flex: 1, marginLeft: 10 }}>
                                <Text style={styles.detailTitle}>Transaction ID</Text>
                                <Text style={styles.detailValue}>{item.transaction_id || 'N/A'}</Text>
                            </View>
                        </View>
                    </View>

                    {/* Description or Type Detail */}
                    <View style={styles.detailCard}>
                        <Text style={styles.labelSmall}>Transaction Type</Text>
                        <Text style={styles.detailValue}>{item.type || 'Standard Transaction'}</Text>
                    </View>

                    {/* Status Details (Approved/Rejected) */}
                    {(item.status?.toLowerCase() === 'approved' || item.status?.toLowerCase() === 'rejected') && (
                        <View style={[styles.detailCard, {
                            borderColor: item.status?.toLowerCase() === 'rejected' ? '#FECaca' : '#BBF7D0',
                            backgroundColor: item.status?.toLowerCase() === 'rejected' ? '#FEF2F2' : '#F0FDF4'
                        }]}>
                            <View style={styles.detailHeader}>
                                <View style={[styles.miniIconCircle, {
                                    backgroundColor: item.status?.toLowerCase() === 'rejected' ? '#FEE2E2' : '#DCFCE7'
                                }]}>
                                    <Icon
                                        name={item.status?.toLowerCase() === 'rejected' ? 'x-circle' : 'check-circle'}
                                        size={14}
                                        color={item.status?.toLowerCase() === 'rejected' ? '#EF4444' : '#16A34A'}
                                    />
                                </View>
                                <View style={{ flex: 1, marginLeft: 10 }}>
                                    {/* APPOVED CASE */}
                                    {item.status?.toLowerCase() === 'approved' && (
                                        <>
                                            <Text style={[styles.detailTitle, { color: '#16A34A' }]}>
                                                Approved By
                                            </Text>
                                            <Text style={styles.detailValue}>
                                                {item.approved_by || 'Admin'}
                                            </Text>
                                            {item.approved_at && (
                                                <Text style={[styles.dateSub, { marginTop: 4 }]}>
                                                    Approve date: {formatDate(item.approved_at)}
                                                </Text>
                                            )}
                                        </>
                                    )}

                                    {/* REJECTED CASE */}
                                    {item.status?.toLowerCase() === 'rejected' && (
                                        <>
                                            <Text style={[styles.detailTitle, { color: '#EF4444' }]}>
                                                Rejected By
                                            </Text>
                                            <Text style={styles.detailValue}>
                                                {item.approved_by || 'Admin'}
                                            </Text>
                                            {item.approved_date && (
                                                <Text style={[styles.dateSub, { marginTop: 4 }]}>
                                                    Reject date: {formatDate(item.approved_date)}
                                                </Text>
                                            )}
                                            <Text style={[styles.detailValue, { marginTop: 4, fontStyle: 'italic', fontSize: 12 }]}>
                                                Reason: {item.reject_reason || 'No reason provided'}
                                            </Text>
                                        </>
                                    )}
                                </View>
                            </View>
                        </View>
                    )}
                </View>
            )}
        </View>
    );
});

const StockList = ({
    loading,
    filteredReports,
    selectedFilter,
    formatDate,
    getStatusColor,
}) => {
    return (
        <View style={styles.listSection}>
            <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>{selectedFilter} Records</Text>
                <Text style={styles.sectionSubtitle}>
                    {filteredReports.length} {filteredReports.length === 1 ? 'record' : 'records'}
                </Text>
            </View>

            {loading ? (
                <View style={styles.centerContainer}>
                    <ActivityIndicator size="large" color="#E06C0E" />
                </View>
            ) : filteredReports.length === 0 ? (
                <View style={styles.emptyState}>
                    <Icon name="package" size={48} color="#ccc" />
                    <Text style={styles.emptyStateText}>No stock records found</Text>
                    <Text style={styles.emptyStateSubtext}>
                        Try selecting a different filter
                    </Text>
                </View>
            ) : (
                filteredReports.map((item, index) => (
                    <StockCard
                        key={index}
                        item={item}
                        formatDate={formatDate}
                        getStatusColor={getStatusColor}
                    />
                ))
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    listSection: { marginTop: 8 },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    sectionTitle: { fontSize: 16, fontWeight: '600', color: '#000', marginBottom: 12 },
    sectionSubtitle: { fontSize: 13, color: '#666' },
    centerContainer: { paddingVertical: 40, alignItems: 'center' },
    emptyState: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 60,
    },
    emptyStateText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#666',
        marginTop: 16,
    },
    emptyStateSubtext: { fontSize: 13, color: '#999', marginTop: 4 },

    // Card Styles
    cardContainer: {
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
    cardTouchable: {
        padding: 16,
    },
    cardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    iconCircle: {
        width: 44,
        height: 44,
        borderRadius: 22,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
    },
    productName: { fontSize: 14, fontWeight: '700', color: '#1E293B' },
    dateSub: { fontSize: 12, color: '#64748B', marginTop: 2 },
    statusBadge: {
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 8,
    },
    statusText: { fontSize: 10, fontWeight: '800' },
    divider: {
        height: 1,
        backgroundColor: '#F1F5F9',
        marginBottom: 12,
    },
    cardFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
    },
    footerLabel: {
        fontSize: 10,
        fontWeight: '800',
        color: '#64748B',
        letterSpacing: 0.5,
        textTransform: 'uppercase',
    },
    amountText: { fontSize: 16, fontWeight: '800' },

    // Expanded Content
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
        marginBottom: 8,
    },
    detailHeader: { flexDirection: 'row', alignItems: 'center' },
    miniIconCircle: {
        width: 28,
        height: 28,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
    },
    detailTitle: { fontSize: 11, fontWeight: '700', color: '#64748B', textTransform: 'uppercase' },
    detailValue: { fontSize: 13, color: '#1E293B', fontWeight: '600', marginTop: 2 },
    labelSmall: { fontSize: 10, fontWeight: '700', color: '#94A3B8', textTransform: 'uppercase', marginBottom: 4 },
    subItemsContainer: { width: '100%' },
    sectionHeaderSmall: {
        fontSize: 10,
        fontWeight: '700',
        color: '#94A3B8',
        marginBottom: 8,
        textTransform: 'uppercase',
    },
    subItemRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 6,
        paddingVertical: 2,
    },
    subItemDot: {
        width: 4,
        height: 4,
        borderRadius: 2,
        backgroundColor: '#CBD5E1',
        marginRight: 8,
    },
    subItemName: { flex: 1, fontSize: 13, color: '#334155', fontWeight: '500' },
    subItemQty: { fontSize: 13, fontWeight: '700', color: '#64748B' },
});

export { StockCard };
export default React.memo(StockList);
