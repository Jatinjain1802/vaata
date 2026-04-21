import React from 'react'
import {
    View,
    FlatList,
    Text,
    StyleSheet,
    TouchableOpacity,
    ActivityIndicator,
    RefreshControl,
} from 'react-native'
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons'
import { useTranslation } from 'react-i18next';

const CustomerList = ({
    customers,
    isLoading,
    error,
    onRefresh,
    onEdit,
    navigation,
    searchText,
    onEndReached,
    loadingMore,
    ListHeaderComponent
}) => {
    const { t } = useTranslation();

    // Helper function to highlight search text
    const highlightText = React.useCallback((text, searchQuery) => {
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
    }, []);

    const renderItem = React.useCallback(({ item }) => (
        <TouchableOpacity
            style={styles.card}
            activeOpacity={0.7}
            onPress={() => navigation?.navigate('CustomerDetail', { customerId: item.id })}
        >
            <View style={styles.cardHeader}>
                <View style={styles.avatar}>
                    <Text style={styles.avatarText}>{item.name ? item.name.charAt(0).toUpperCase() : '?'}</Text>
                </View>
                <View style={styles.headerInfo}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Text style={styles.customerName} numberOfLines={1}>
                            {highlightText(item.name, searchText)}
                        </Text>
                        <TouchableOpacity
                            onPress={() => onEdit && onEdit(item)}
                            style={styles.editIconBtn}
                            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        >
                            <MaterialCommunityIcons name="pencil-outline" size={20} color="#E06C0E" />
                        </TouchableOpacity>
                    </View>
                    <View style={styles.infoMiniRow}>
                        <MaterialCommunityIcons name="identifier" size={14} color="#999" />
                        <Text style={styles.customerCode}>
                            {highlightText(item.customer_code, searchText)}
                        </Text>
                    </View>
                    <View style={styles.infoMiniRow}>
                        <MaterialCommunityIcons name="phone" size={14} color="#999" />
                        <Text style={styles.miniText}>
                            {highlightText(item.phone, searchText)}
                        </Text>
                    </View>
                    <View style={styles.infoMiniRow}>
                        <MaterialCommunityIcons name="calendar-month-outline" size={14} color="#999" />
                        <Text style={styles.miniText}>
                            {item.created_at ? new Date(item.created_at).toLocaleDateString() : 'N/A'}
                        </Text>
                    </View>
                </View>
                <View style={[styles.statusBadge, { backgroundColor: item.kyc_status?.toLowerCase() === 'verified' ? '#E8F5E9' : '#FFF3E0' }]}>
                    <Text style={[styles.statusText, { color: item.kyc_status?.toLowerCase() === 'verified' ? '#4CAF50' : '#FF9800' }]}>
                        {item.kyc_status?.toLowerCase() === 'verified' ? t('customerRegistration.verified') : item.kyc_status?.toLowerCase() === 'pending' ? t('customerRegistration.pending') : item.kyc_status || t('customerRegistration.pending')}
                    </Text>
                </View>
            </View>

            {/* Shop Details Section */}
            {item.shops && item.shops.length > 0 && (
                <View style={styles.shopsSection}>
                    <Text style={styles.shopsTitle}>{t('customerRegistration.registeredShops') || 'Registered Shops'} ({item.shops.length})</Text>
                    {item.shops.slice(0, 2).map((shop, idx) => (
                        <View key={idx} style={styles.shopItem}>
                            <View style={styles.shopDot} />
                            <View style={{ flex: 1 }}>
                                <Text style={styles.shopName} numberOfLines={1}>{shop.shop_name}</Text>
                                <Text style={styles.shopAddress} numberOfLines={1}>{shop.shop_address}, {shop.shop_city}</Text>
                            </View>
                        </View>
                    ))}
                    {item.shops.length > 2 && (
                        <Text style={styles.moreShops}>+ {item.shops.length - 2} {t('customerRegistration.more') || 'more'}</Text>
                    )}
                </View>
            )}

            <View style={styles.cardFooter}>
                <View style={styles.footerItem}>
                    <MaterialCommunityIcons name="map-marker-outline" size={16} color="#E06C0E" />
                    <Text style={styles.footerText} numberOfLines={1}>
                        {highlightText(item.city, searchText)}, {highlightText(item.state, searchText)}
                    </Text>
                </View>
                <MaterialCommunityIcons name="chevron-right" size={20} color="#CCC" />
            </View>
        </TouchableOpacity>
    ), [searchText, navigation, onEdit, highlightText, t]);

    if (isLoading && customers.length === 0) {
        return (
            <View style={styles.centerContainer}>
                <ActivityIndicator size="large" color="#E06C0E" />
            </View>
        )
    }

    if (error && customers.length === 0) {
        return (
            <View style={styles.centerContainer}>
                <Text style={styles.errorText}>{t('customerRegistration.fetchError')}</Text>
                <TouchableOpacity style={styles.retryButton} onPress={onRefresh}>
                    <Text style={styles.retryText}>{t('customerRegistration.retry')}</Text>
                </TouchableOpacity>
            </View>
        )
    }

    return (
        <FlatList
            data={customers}
            renderItem={renderItem}
            keyExtractor={(item) => item.id.toString()}
            contentContainerStyle={styles.listContainer}
            showsVerticalScrollIndicator={false}
            onEndReached={onEndReached}
            onEndReachedThreshold={0.5}
            removeClippedSubviews={true}
            initialNumToRender={10}
            maxToRenderPerBatch={10}
            windowSize={10}
            ListHeaderComponent={ListHeaderComponent}
            refreshControl={
                <RefreshControl refreshing={isLoading && customers.length > 0} onRefresh={onRefresh} colors={['#E06C0E']} />
            }
            ListEmptyComponent={
                <View style={styles.emptyContainer}>
                    <MaterialCommunityIcons name="account-search-outline" size={60} color="#DDD" />
                    <Text style={styles.emptyText}>{t('customerRegistration.empty')}</Text>
                </View>
            }
            ListFooterComponent={
                loadingMore ? <ActivityIndicator size="small" color="#E06C0E" style={{ marginVertical: 20 }} /> : <View style={{ height: 20 }} />
            }
        />
    )
}

const styles = StyleSheet.create({
    listContainer: {
        paddingHorizontal: 20,
        paddingBottom: 24,
    },
    card: {
        backgroundColor: '#fff',
        borderRadius: 16,
        marginBottom: 15,
        borderWidth: 1,
        borderColor: '#E5E7EB',
        overflow: 'hidden',
    },
    cardHeader: {
        flexDirection: 'row',
        padding: 15,
        alignItems: 'center',
    },
    avatar: {
        width: 50,
        height: 50,
        borderRadius: 25,
        backgroundColor: '#FFF2E8',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    avatarText: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#E06C0E',
    },
    headerInfo: {
        flex: 1,
    },
    customerName: {
        fontSize: 16,
        fontWeight: '700',
        color: '#333',
        marginBottom: 4,
    },
    infoMiniRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 2,
    },
    customerCode: {
        fontSize: 12,
        color: '#999',
        marginLeft: 4,
    },
    miniText: {
        fontSize: 12,
        color: '#666',
        marginLeft: 4,
    },
    editIconBtn: {
        padding: 4,
    },
    statusBadge: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 12,
        position: 'absolute',
        top: 15,
        right: 15,
    },
    statusText: {
        fontSize: 10,
        fontWeight: '700',
    },
    cardFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 15,
        paddingVertical: 10,
        backgroundColor: '#F9FAFB',
        borderTopWidth: 1,
        borderTopColor: '#F0F0F0',
    },
    footerItem: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 0.9,
    },
    footerText: {
        fontSize: 12,
        color: '#666',
        marginLeft: 6,
    },
    centerContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 50,
    },
    emptyContainer: {
        alignItems: 'center',
        marginTop: 100,
    },
    emptyText: {
        marginTop: 10,
        color: '#999',
        fontSize: 16,
    },
    errorText: {
        color: '#FF5252',
        marginBottom: 10,
    },
    retryButton: {
        backgroundColor: '#E06C0E',
        paddingHorizontal: 20,
        paddingVertical: 8,
        borderRadius: 20,
    },
    retryText: {
        color: '#fff',
        fontWeight: '600',
    },
    highlightedText: {
        backgroundColor: '#FFE0B2',
        color: '#E06C0E',
        fontWeight: 'bold',
    },
    shopsSection: {
        paddingHorizontal: 15,
        paddingBottom: 15,
        backgroundColor: '#fff',
    },
    shopsTitle: {
        fontSize: 11,
        fontWeight: '700',
        color: '#9CA3AF',
        textTransform: 'uppercase',
        marginBottom: 8,
        letterSpacing: 0.5,
    },
    shopItem: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        marginBottom: 6,
        paddingLeft: 4,
    },
    shopDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: '#E06C0E',
        marginRight: 8,
        marginTop: 6,
    },
    shopName: {
        fontSize: 13,
        fontWeight: '600',
        color: '#374151',
    },
    shopAddress: {
        fontSize: 11,
        color: '#6B7280',
    },
    moreShops: {
        fontSize: 11,
        color: '#E06C0E',
        fontWeight: '600',
        marginTop: 2,
        marginLeft: 18,
    },
});

export default CustomerList;
