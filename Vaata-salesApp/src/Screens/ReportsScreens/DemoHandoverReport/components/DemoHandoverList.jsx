import React from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import Ionicons from 'react-native-vector-icons/Ionicons';

const formatDate = (dateString) => {
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    return new Date(dateString).toLocaleDateString(undefined, options);
};

const formatTime = (dateString) => {
    if (!dateString) return '';
    const options = { hour: '2-digit', minute: '2-digit', hour12: true };
    return new Date(dateString).toLocaleTimeString(undefined, options);
};

const HistoryItem = React.memo(({ item }) => (
    <View style={styles.historyCard}>
        <View style={styles.cardHeader}>
            <View style={styles.headerTop}>
                <View style={styles.shopInfo}>
                    <View style={styles.iconCircle}>
                        <MaterialCommunityIcons name="storefront-outline" size={20} color="#E06C0E" />
                    </View>
                    <View>
                        <Text style={styles.historyTitle}>{item.shop_name}</Text>
                        <Text style={styles.historyDate}>
                            {formatDate(item.handover_date)} <Text style={styles.dotSeparator}>•</Text> {formatTime(item.created_at)}
                        </Text>
                    </View>
                </View>
            </View>

            <View style={styles.contactContainer}>
                <View style={styles.contactRow}>
                    <Ionicons name="person-outline" size={14} color="#6B7280" />
                    <Text style={styles.contactText}>{item.owner_name}</Text>
                </View>
                {item.mobile_no && (
                    <View style={styles.contactRow}>
                        <Ionicons name="call-outline" size={14} color="#6B7280" />
                        <Text style={styles.contactText}>{item.mobile_no}</Text>
                    </View>
                )}
            </View>
        </View>

        <View style={styles.productsSection}>
            <Text style={styles.sectionLabel}>Products Overview</Text>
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
));

const DemoHandoverList = ({
    loading,
    data,
    selectedFilter,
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
                    <Text style={styles.sectionTitle}>{selectedFilter || 'All'} Handovers</Text>
                    <Text style={styles.sectionSubtitle}>0 Records</Text>
                </View>
                <View style={styles.emptyState}>
                    <Icon name="file" size={48} color="#ccc" />
                    <Text style={styles.emptyStateText}>No Handovers Found</Text>
                    <Text style={styles.emptyStateSubtext}>Try adjusting filters or date range</Text>
                </View>
            </View>
        );
    }

    return (
        <View style={styles.reportsSection}>
            <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>{selectedFilter || 'All'} Handovers</Text>
                <Text style={styles.sectionSubtitle}>{data.length} Records</Text>
            </View>
            {/* 
                Note: Mapping here is still used if this component is rendered inside a ScrollView.
                However, for better performance, the parent should use FlatList and HistoryItem directly.
                I will optimize the parent to use FlatList.
            */}
            {data.map((item, index) => (
                <HistoryItem key={`${item.id}-${index}`} item={item} />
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

    // History Item Styles
    historyCard: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 16,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: '#E5E7EB',
        marginHorizontal: 4, // Aligned with container
    },
    cardHeader: { marginBottom: 16 },
    headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 },
    shopInfo: { flexDirection: 'row', alignItems: 'center', flex: 1 },
    iconCircle: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#FFF7ED',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
    },
    historyTitle: { fontSize: 16, fontWeight: '700', color: '#111827', marginBottom: 2 },
    historyDate: { fontSize: 12, color: '#6B7280' },
    dotSeparator: { color: '#D1D5DB', marginHorizontal: 4 },
    contactContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, paddingLeft: 52 },
    contactRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    contactText: { fontSize: 13, color: '#4B5563', fontWeight: '500' },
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
    productNameText: { flex: 1, fontSize: 13, color: '#374151', fontWeight: '500' },
    productQtyBadge: {
        fontSize: 12,
        color: '#4B5563',
        fontWeight: '600',
        backgroundColor: '#E5E7EB',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 4,
    },
});

export { HistoryItem };
export default React.memo(DemoHandoverList);
