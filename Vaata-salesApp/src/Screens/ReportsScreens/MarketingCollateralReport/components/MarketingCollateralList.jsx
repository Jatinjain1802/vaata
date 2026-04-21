import React, { useState, memo } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, TouchableOpacity, LayoutAnimation, Platform, UIManager } from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

if (Platform.OS === 'android') {
    if (UIManager.setLayoutAnimationEnabledExperimental) {
        UIManager.setLayoutAnimationEnabledExperimental(true);
    }
}

const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
        case 'approved': return '#10B981';
        case 'pending': return '#F59E0B';
        case 'rejected': return '#EF4444';
        default: return '#6B7280';
    }
};

const formatDate = (dateString) => {
    const date = new Date(dateString);
    return `${date.getDate()} ${date.toLocaleString('en-US', { month: 'short' })}, ${date.getFullYear()}`;
};

const CollateralCardBase = ({ item }) => {
    const [expanded, setExpanded] = useState(false);
    let items = [];
    try {
        items = typeof item.items === 'string' ? JSON.parse(item.items) : (item.items || []);
    } catch (e) { items = []; }

    const toggleExpand = () => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setExpanded(!expanded);
    };



    return (
        <View style={styles.proCard}>
            <TouchableOpacity
                activeOpacity={0.8}
                onPress={toggleExpand}
                style={styles.cardTouchable}>

                <View style={styles.proHeader}>
                    <View style={styles.iconCircle}>
                        <MaterialCommunityIcons name="package-variant-closed" size={24} color="#E06C0E" />
                    </View>
                    <View style={{ flex: 1, marginLeft: 12 }}>
                        <Text style={styles.requestId}>{item.transaction_id || 'N/A'}</Text>
                        <Text style={styles.dateSub}>
                            {formatDate(item.transaction_date)} • {new Date(item.transaction_date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </Text>
                    </View>
                    <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) + '15' }]}>
                        <Text style={[styles.statusText, { color: getStatusColor(item.status) }]}>
                            {item.status?.toUpperCase()}
                        </Text>
                    </View>
                    <View style={{ marginLeft: 8 }}>
                        <Icon name={expanded ? "chevron-up" : "chevron-down"} size={16} color="#999" />
                    </View>
                </View>

                <View style={styles.proDivider} />

                <View style={styles.proFooter}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <Icon name="layers" size={14} color="#E06C0E" />
                        <Text style={styles.itemCountLabel}>
                            {items.length} TYPES OF COLLATERALS
                        </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                        <Text style={styles.totalQtyLabel}>
                            Total Qty: <Text style={{ color: '#0F172A' }}>{items.reduce((sum, i) => sum + (parseInt(i.qty) || 0), 0)}</Text>
                        </Text>
                    </View>
                </View>
            </TouchableOpacity>

            {expanded && (
                <View style={styles.expandedContent}>
                    {/* Items Section */}
                    <View style={styles.detailCard}>
                        <Text style={styles.sectionHeaderSmall}>Requested Items</Text>
                        <View style={styles.itemsList}>
                            {items.map((i, idx) => (
                                <View key={idx} style={styles.itemRow}>
                                    <View style={styles.itemDot} />
                                    <Text style={styles.itemName}>{i.name}</Text>
                                    <View style={styles.qtyBadge}>
                                        <Text style={styles.qtyText}>x{i.qty}</Text>
                                    </View>
                                </View>
                            ))}
                        </View>
                    </View>

                    {/* Status Details */}
                    {(item.approved_by || item.status?.toLowerCase() === 'approved') && (
                        <View style={styles.detailCard}>
                            <View style={styles.detailHeader}>
                                <View style={[styles.statusIconCircle, { backgroundColor: '#F0FDF4', borderColor: '#DCFCE7' }]}>
                                    <Icon name="check" size={14} color="#16A34A" />
                                </View>
                                <View style={{ flex: 1, marginLeft: 10 }}>
                                    <Text style={styles.detailTitle}>
                                        Approved by {item.approved_by_name || 'Admin'}
                                    </Text>
                                    {item.approved_date && (
                                        <Text style={styles.detailSubDate}>
                                            {formatDate(item.approved_date)}
                                        </Text>
                                    )}
                                </View>
                            </View>
                        </View>
                    )}

                    {item.status?.toLowerCase() === 'rejected' && (
                        <View style={styles.detailCard}>
                            <View style={styles.detailHeader}>
                                <View style={[styles.statusIconCircle, { backgroundColor: '#FEF2F2', borderColor: '#FECACA' }]}>
                                    <Icon name="x" size={14} color="#DC2626" />
                                </View>
                                <View style={{ flex: 1, marginLeft: 10 }}>
                                    <Text style={[styles.detailTitle, { color: '#DC2626' }]}>Rejected</Text>
                                    {item.approved_date && (
                                        <Text style={styles.detailSubDate}>{formatDate(item.approved_date)}</Text>
                                    )}
                                </View>
                            </View>
                            {item.rejection_reason && (
                                <View style={{ marginTop: 8 }}>
                                    <Text style={styles.reasonLabel}>REASON</Text>
                                    <Text style={styles.reasonValue}>{item.rejection_reason}</Text>
                                </View>
                            )}
                        </View>
                    )}

                    {/* Notes */}
                    {item.notes && (
                        <View style={styles.detailCard}>
                            <Text style={styles.sectionHeaderSmall}>Notes</Text>
                            <Text style={styles.notesValue}>{item.notes}</Text>
                        </View>
                    )}
                </View>
            )}
        </View>
    );
};

export const CollateralCard = memo(CollateralCardBase);

const MarketingCollateralList = ({ loading, data, selectedFilter }) => {
    return (
        <View style={styles.reportsSection}>
            <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>{selectedFilter} Requests</Text>
                <Text style={styles.sectionSubtitle}>{data.length} Records</Text>
            </View>

            {loading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color="#E06C0E" />
                </View>
            ) : data.length === 0 ? (
                <View style={styles.emptyState}>
                    <Icon name="file" size={48} color="#ccc" />
                    <Text style={styles.emptyStateText}>No Requests Found</Text>
                    <Text style={styles.emptyStateSubtext}>Try adjusting your filters or date range</Text>
                </View>
            ) : (
                data.map((item, index) => (
                    <CollateralCard key={item.id || index} item={item} />
                ))
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    reportsSection: { marginTop: 8 },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    sectionTitle: { fontSize: 16, fontWeight: '600', color: '#000' },
    sectionSubtitle: { fontSize: 13, color: '#666' },
    loadingContainer: { paddingVertical: 40, alignItems: 'center' },
    emptyState: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 60,
    },
    emptyStateText: { fontSize: 16, fontWeight: '600', color: '#666', marginTop: 16 },
    emptyStateSubtext: { fontSize: 13, color: '#999', marginTop: 4 },
    proCard: {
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
    proHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
    iconCircle: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: '#FFF7ED',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#FFEDD5',
    },
    requestId: { fontSize: 14, fontWeight: '700', color: '#1E293B' },
    dateSub: { fontSize: 12, color: '#64748B', marginTop: 2 },
    statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
    statusText: { fontSize: 10, fontWeight: '800' },
    proDivider: { height: 1, backgroundColor: '#F1F5F9', marginBottom: 12 },
    proFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    itemCountLabel: {
        fontSize: 10,
        fontWeight: '800',
        color: '#E06C0E',
        marginLeft: 4,
        letterSpacing: 0.5,
    },
    totalQtyLabel: { fontSize: 12, fontWeight: '600', color: '#64748B' },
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
        marginBottom: 10,
    },
    sectionHeaderSmall: {
        fontSize: 10,
        fontWeight: '700',
        color: '#94A3B8',
        marginBottom: 8,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    itemsList: { gap: 8 },
    itemRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    itemDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: '#E06C0E' },
    itemName: { flex: 1, fontSize: 13, color: '#334155', fontWeight: '500' },
    qtyBadge: { backgroundColor: '#F1F5F9', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
    qtyText: { fontSize: 11, fontWeight: '700', color: '#0F172A' },
    detailHeader: { flexDirection: 'row', alignItems: 'center' },
    statusIconCircle: {
        width: 32,
        height: 32,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
    },
    detailTitle: { fontSize: 13, fontWeight: '700', color: '#1E293B' },
    detailSubDate: { fontSize: 11, color: '#64748B', marginTop: 2 },
    reasonLabel: { fontSize: 9, fontWeight: '700', color: '#EF4444', marginBottom: 2 },
    reasonValue: { fontSize: 12, color: '#334155' },
    notesValue: { fontSize: 13, color: '#475569', fontStyle: 'italic' },
});

export default memo(MarketingCollateralList);
