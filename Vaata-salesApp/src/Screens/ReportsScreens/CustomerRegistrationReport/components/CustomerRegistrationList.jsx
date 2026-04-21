import React from 'react';
import { View, Text, StyleSheet, ActivityIndicator, TouchableOpacity } from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import Ionicons from 'react-native-vector-icons/Ionicons';

const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    return new Date(dateString).toLocaleDateString(undefined, options);
};

const HistoryItem = React.memo(({ item }) => {
    const [isExpanded, setIsExpanded] = React.useState(false);

    return (
        <View style={styles.historyCard}>
            <View style={styles.cardHeader}>
                <View style={styles.headerTop}>
                    <View style={styles.infoRow}>
                        <View style={styles.iconCircle}>
                            <MaterialCommunityIcons name="account-outline" size={20} color="#E06C0E" />
                        </View>
                        <View style={{ flex: 1 }}>
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                                <Text style={styles.customerName} numberOfLines={1}>{item.name}</Text>
                                <View style={[styles.statusBadge, { backgroundColor: item.kyc_status?.toLowerCase() === 'verified' ? '#E8F5E9' : '#FFF3E0' }]}>
                                    <Text style={[styles.statusText, { color: item.kyc_status?.toLowerCase() === 'verified' ? '#4CAF50' : '#FF9800' }]}>
                                        {item.kyc_status || 'Pending'}
                                    </Text>
                                </View>
                            </View>
                            <Text style={styles.customerDate}>
                                {formatDate(item.created_at)}
                            </Text>
                        </View>
                    </View>
                </View>

                <View style={styles.detailsContainer}>
                    <View style={styles.detailItem}>
                        <Ionicons name="finger-print-outline" size={14} color="#6B7280" />
                        <Text style={styles.detailText}>{item.customer_code || 'N/A'}</Text>
                    </View>
                    <View style={styles.detailItem}>
                        <Ionicons name="call-outline" size={14} color="#6B7280" />
                        <Text style={styles.detailText}>{item.phone || 'N/A'}</Text>
                    </View>
                    <View style={styles.detailItem}>
                        <Ionicons name="location-outline" size={14} color="#6B7280" />
                        <Text style={styles.detailText} numberOfLines={1}>
                            {[item.city, item.state].filter(Boolean).join(', ') || 'N/A'}
                        </Text>
                    </View>
                </View>
            </View>

            {/* Shops Section (Toggleable) */}
            {isExpanded && item.shops && item.shops.length > 0 && (
                <View style={styles.shopsSection}>
                    <Text style={styles.sectionLabel}>Registered Shops ({item.shops.length})</Text>
                    <View style={styles.shopList}>
                        {item.shops.map((shop, idx) => (
                            <View key={idx} style={styles.shopItem}>
                                <View style={styles.shopDot} />
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.shopNameText}>{shop.shop_name}</Text>
                                    <View style={styles.shopInfoLine}>
                                        <Ionicons name="location-sharp" size={10} color="#9CA3AF" />
                                        <Text style={styles.shopAddressText} numberOfLines={1}>
                                            {[shop.shop_city, shop.shop_address].filter(Boolean).join(', ') || 'No Address'}
                                        </Text>
                                    </View>
                                    {shop.phone && (
                                        <View style={styles.shopInfoLine}>
                                            <Ionicons name="call" size={10} color="#9CA3AF" />
                                            <Text style={styles.shopAddressText}>{shop.phone}</Text>
                                        </View>
                                    )}
                                </View>
                            </View>
                        ))}
                    </View>
                </View>
            )}

            {/* Actions Section - Only show if shops exist */}
            {item.shops && item.shops.length > 0 && (
                <TouchableOpacity
                    style={styles.actionsContainer}
                    onPress={() => setIsExpanded(!isExpanded)}
                >
                    <View style={styles.detailButton}>
                        <Text style={styles.detailButtonText}>
                            {isExpanded ? 'Hide Shop Info' : `View ${item.shops?.length || 0} Shop Details`}
                        </Text>
                        <Ionicons
                            name={isExpanded ? "chevron-up" : "chevron-down"}
                            size={16}
                            color="#E06C0E"
                        />
                    </View>
                </TouchableOpacity>
            )}
        </View>
    );
});

const CustomerRegistrationList = ({
    loading,
    data,
    selectedFilter,
    onDetail,
}) => {
    if (loading) {
        return (
            <View style={styles.reportsSection}>
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color="#E06C0E" />
                </View>
            </View>
        );
    }

    if (data.length === 0) {
        return (
            <View style={styles.reportsSection}>
                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>{selectedFilter || 'All'} Registrations</Text>
                    <Text style={styles.sectionSubtitle}>0 Records</Text>
                </View>
                <View style={styles.emptyState}>
                    <Icon name="users" size={48} color="#ccc" />
                    <Text style={styles.emptyStateText}>No Customers Found</Text>
                    <Text style={styles.emptyStateSubtext}>Try adjusting filters or date range</Text>
                </View>
            </View>
        );
    }

    return (
        <View style={styles.reportsSection}>
            <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>{selectedFilter || 'All'} Registrations</Text>
                <Text style={styles.sectionSubtitle}>{data.length} Records</Text>
            </View>
            {data.map((item, index) => (
                <HistoryItem key={`${item.id}-${index}`} item={item} onDetail={onDetail} />
            ))}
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
        paddingHorizontal: 4,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#000',
        marginBottom: 12,
        flex: 1,
    },
    sectionSubtitle: { fontSize: 13, color: '#666' },
    loadingContainer: { paddingVertical: 40, alignItems: 'center' },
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

    historyCard: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 16,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: '#E5E7EB',
        marginHorizontal: 4,
    },
    cardHeader: { marginBottom: 0 },
    headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 },
    infoRow: { flexDirection: 'row', alignItems: 'center', flex: 1 },
    iconCircle: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#FFF7ED',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
    },
    customerName: { fontSize: 16, fontWeight: '700', color: '#111827', marginBottom: 2, flex: 1 },
    customerDate: { fontSize: 12, color: '#6B7280' },
    detailsContainer: { gap: 8, paddingLeft: 52, marginBottom: 16 },
    detailItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    detailText: { fontSize: 13, color: '#4B5563', fontWeight: '500' },
    statusBadge: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 12,
    },
    statusText: {
        fontSize: 10,
        fontWeight: '700',
        textTransform: 'capitalize'
    },
    // Shops Section Styles
    shopsSection: {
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
    shopItem: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        marginBottom: 8,
    },
    shopDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: '#E06C0E',
        marginRight: 8,
        marginTop: 6,
    },
    shopNameText: { flex: 1, fontSize: 13, color: '#374151', fontWeight: '700' },
    shopAddressText: { fontSize: 11, color: '#6B7280', marginTop: 1, flex: 1 },
    shopInfoLine: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        marginTop: 2,
    },
    // Action Styles
    actionsContainer: {
        marginTop: 16,
        paddingTop: 12,
        borderTopWidth: 1,
        borderTopColor: '#F3F4F6',
    },
    detailButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 8,
        gap: 6,
    },
    detailButtonText: {
        fontSize: 13,
        fontWeight: '600',
        color: '#E06C0E',
    },
});

export { HistoryItem };
export default React.memo(CustomerRegistrationList);
