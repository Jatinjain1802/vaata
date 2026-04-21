import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Icon from 'react-native-vector-icons/Feather';

const StockSummary = ({ stats, formatCurrency }) => {
    return (
        <View style={styles.container}>
            {/* Full Width Total Card */}
            <View style={styles.topTotalCard}>
                <View style={[styles.topIconContainer, { backgroundColor: '#EFF6FF' }]}>
                    <Icon name="package" size={24} color="#3B82F6" />
                </View>
                <View style={styles.topInfo}>
                    <Text style={styles.topLabel}>Net Stock Quantity</Text>
                    <Text style={[styles.topValue, { color: stats.totalQuantity < 0 ? '#EF4444' : '#18181B' }]}>
                        {formatCurrency(Math.abs(stats.totalQuantity || 0))}
                    </Text>
                </View>
            </View>

            {/* Status Row */}
            <View style={styles.statusRow}>
                {[
                    { label: 'Stock Returned', value: stats.stockIn || 0, color: '#10B981', bgColor: '#ECFDF5', icon: 'arrow-down-left' },
                    { label: 'Stock Received', value: stats.stockOut || 0, color: '#EF4444', bgColor: '#FEF2F2', icon: 'arrow-up-right' },
                    { label: 'Transactions', value: stats.transactionCount, color: '#F59E0B', bgColor: '#FFFBEB', icon: 'activity' },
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
        width: 48,
        height: 48,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 16,
    },
    topInfo: {
        flex: 1,
    },
    topLabel: {
        fontSize: 12,
        color: '#71717A',
        fontWeight: '500',
        marginBottom: 4,
    },
    topValue: {
        fontSize: 24,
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
        fontSize: 10,
        color: '#71717A',
        fontWeight: '600',
        marginBottom: 2,
    },
    statusValue: {
        fontSize: 12,
        fontWeight: '700',
    },
});

export default StockSummary;
