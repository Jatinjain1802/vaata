import React, { memo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

const MarketingCollateralSummary = ({ stats }) => {
    return (
        <View style={styles.container}>
            {/* Full Width Total Card */}
            <View style={styles.topTotalCard}>
                <View style={[styles.topIconContainer, { backgroundColor: '#EFF6FF' }]}>
                    <Icon name="file-text" size={24} color="#3B82F6" />
                </View>
                <View style={styles.topInfo}>
                    <Text style={styles.topLabel}>Total Requests</Text>
                    <Text style={styles.topValue}>{stats.totalRequests}</Text>
                </View>
                <View style={[styles.topIconContainer, { backgroundColor: '#FFF7ED', marginLeft: 12 }]}>
                    <MaterialCommunityIcons name="package-variant-closed" size={24} color="#E06C0E" />
                </View>
                <View style={styles.topInfo}>
                    <Text style={styles.topLabel}>Total Items</Text>
                    <Text style={styles.topValue}>{stats.totalItems}</Text>
                </View>
            </View>

            {/* Status Row */}
            <View style={styles.statusRow}>
                {[
                    { label: 'Approved', value: stats.approvedCount, color: '#10B981', bgColor: '#ECFDF5', icon: 'check-circle' },
                    { label: 'Pending', value: stats.pendingCount, color: '#F59E0B', bgColor: '#FFFBEB', icon: 'clock' },
                    { label: 'Rejected', value: stats.rejectedCount || 0, color: '#EF4444', bgColor: '#FEF2F2', icon: 'x-circle' },
                ].map((item, index) => (
                    <View key={index} style={styles.statusCard}>
                        <View style={[styles.statusIconContainer, { backgroundColor: item.bgColor }]}>
                            <Icon name={item.icon} size={14} color={item.color} />
                        </View>
                        <Text style={styles.statusLabel}>{item.label}</Text>
                        <Text style={[styles.statusValue, { color: item.color }]}>
                            {item.value}
                        </Text>
                    </View>
                ))}
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        marginBottom: 20,
    },
    topTotalCard: {
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 16,
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 8,
        borderWidth: 1,
        borderColor: '#F0F0F0',
    },
    topIconContainer: {
        width: 44,
        height: 44,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 10,
    },
    topInfo: {
        flex: 1,
    },
    topLabel: {
        fontSize: 11,
        color: '#71717A',
        fontWeight: '500',
        marginBottom: 2,
    },
    topValue: {
        fontSize: 18,
        fontWeight: '800',
        color: '#18181B',
    },
    statusRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: 8,
    },
    statusCard: {
        flex: 1,
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 10,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 4,
        borderWidth: 1,
        borderColor: '#F0F0F0',
    },
    statusIconContainer: {
        width: 32,
        height: 32,
        borderRadius: 8,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 8,
    },
    statusLabel: {
        fontSize: 9,
        color: '#71717A',
        fontWeight: '600',
        marginBottom: 2,
        textAlign: 'center',
    },
    statusValue: {
        fontSize: 12,
        fontWeight: '700',
        textAlign: 'center',
    },
});

export default memo(MarketingCollateralSummary);
