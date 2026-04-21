import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Icon from 'react-native-vector-icons/Feather';

const AttendanceSummary = ({ stats, formatHours }) => {
    return (
        <View style={styles.container}>
            {/* Full Width Total Card */}
            <View style={styles.topTotalCard}>
                <View style={[styles.topIconContainer, { backgroundColor: '#EFF6FF' }]}>
                    <Icon name="clock" size={24} color="#3B82F6" />
                </View>
                <View style={styles.topInfo}>
                    <Text style={styles.topLabel}>Total Work Hours</Text>
                    <Text style={styles.topValue}>{formatHours(stats.totalHours)}</Text>
                </View>
            </View>

            {/* Status Grid */}
            <View style={styles.statusGrid}>
                <View style={styles.statusRow}>
                    {[
                        { label: 'Present', value: stats.present, color: '#10B981', bgColor: '#ECFDF5', icon: 'check-circle' },
                        { label: 'Half Day', value: stats.halfDay, color: '#F59E0B', bgColor: '#FFFBEB', icon: 'alert-circle' },
                        { label: 'Absent', value: stats.absent, color: '#EF4444', bgColor: '#FEF2F2', icon: 'x-circle' },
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
                <View style={styles.statusRow}>
                    {[
                        { label: 'Leave', value: stats.leave, color: '#3B82F6', bgColor: '#EFF6FF', icon: 'slash' },
                        { label: 'Holiday', value: stats.holiday, color: '#8B5CF6', bgColor: '#F5F3FF', icon: 'umbrella' },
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
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        marginBottom: 24,
    },
    topTotalCard: {
        backgroundColor: '#fff',
        borderRadius: 24,
        padding: 24,
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
        shadowColor: '#64748B',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.1,
        shadowRadius: 20,
        borderWidth: 1,
        borderColor: '#F1F5F9',
    },
    topIconContainer: {
        width: 56,
        height: 56,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 20,
    },
    topInfo: {
        flex: 1,
    },
    topLabel: {
        fontSize: 14,
        color: '#64748B',
        fontWeight: '600',
        marginBottom: 4,
    },
    topValue: {
        fontSize: 28,
        fontWeight: '800',
        color: '#0F172A',
    },
    statusGrid: {
        gap: 12,
    },
    statusRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: 12,
    },
    statusCard: {
        flex: 1,
        backgroundColor: '#fff',
        borderRadius: 20,
        padding: 16,
        alignItems: 'center',
        shadowColor: '#64748B',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 12,
        borderWidth: 1,
        borderColor: '#F1F5F9',
    },
    statusIconContainer: {
        width: 36,
        height: 36,
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 10,
    },
    statusLabel: {
        fontSize: 10,
        color: '#64748B',
        fontWeight: '700',
        marginBottom: 4,
        textAlign: 'center',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    statusValue: {
        fontSize: 18,
        fontWeight: '800',
        textAlign: 'center',
    },
});

export default AttendanceSummary;

