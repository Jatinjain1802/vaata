import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Icon from 'react-native-vector-icons/Feather';

const LeadsSummary = ({ stats, formatCurrency }) => {
    return (
        <View style={styles.container}>
            {/* Full Width Total Card */}
            <View style={styles.topTotalCard}>
                <View style={[styles.topIconContainer, { backgroundColor: '#EFF6FF' }]}>
                    <Icon name="users" size={24} color="#3B82F6" />
                </View>
                <View style={styles.topInfo}>
                    <Text style={styles.topLabel}>Total Leads Generated</Text>
                    <Text style={styles.topValue}>{stats.total}</Text>
                </View>
            </View>

            {/* Status Row */}
            <View style={styles.statusRow}>
                {[
                    { label: 'New', value: stats.new || 0, color: '#3B82F6', bgColor: '#EFF6FF', icon: 'plus-circle' },
                    { label: 'Contacted', value: stats.contacted || 0, color: '#F59E0B', bgColor: '#FFFBEB', icon: 'clock' },
                    { label: 'Converted', value: stats.converted || 0, color: '#10B981', bgColor: '#ECFDF5', icon: 'check-circle' },
                    { label: 'Lost', value: stats.lost || 0, color: '#EF4444', bgColor: '#FEF2F2', icon: 'x-circle' },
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

export default React.memo(LeadsSummary);
