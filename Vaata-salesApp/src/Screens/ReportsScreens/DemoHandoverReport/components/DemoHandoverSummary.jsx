import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Icon from 'react-native-vector-icons/Feather';

const DemoHandoverSummary = ({ stats }) => {
    return (
        <View style={styles.container}>
            {/* Full Width Total Card */}
            <View style={styles.topTotalCard}>
                <View style={[styles.topIconContainer, { backgroundColor: '#FFF2E8' }]}>
                    <Icon name="package" size={24} color="#E06C0E" />
                </View>
                <View style={styles.topInfo}>
                    <Text style={styles.topLabel}>Total Products Handed Over</Text>
                    <Text style={styles.topValue}>{stats.totalProducts || 0}</Text>
                </View>
            </View>

            {/* Status Row */}
            <View style={styles.statusRow}>
                {[
                    { label: 'Total Handovers', value: stats.totalHandovers || 0, color: '#10B981', bgColor: '#ECFDF5', icon: 'check-circle' },
                    { label: 'Avg Products/Handover', value: stats.avgProducts || 0, color: '#3B82F6', bgColor: '#EFF6FF', icon: 'bar-chart-2' },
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
        fontSize: 9,
        color: '#71717A',
        fontWeight: '600',
        marginBottom: 2,
        textAlign: 'center',
    },
    statusValue: {
        fontSize: 16,
        fontWeight: '700',
        textAlign: 'center',
    },
});

export default DemoHandoverSummary;
