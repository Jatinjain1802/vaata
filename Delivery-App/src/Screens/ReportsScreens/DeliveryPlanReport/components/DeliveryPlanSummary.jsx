import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Icon from 'react-native-vector-icons/Feather';

const DayPlanSummary = ({ stats }) => {
    return (
        <View style={styles.container}>
            {/* Split Top Cards Row */}
            <View style={styles.topCardsRow}>
                {/* Total Delivery Plan Card */}
                <View style={styles.summaryCard}>
                    <View style={[styles.iconContainer, { backgroundColor: '#FFF7ED' }]}>
                        <Icon name="calendar" size={20} color="#E06C0E" />
                    </View>
                    <View style={styles.cardInfo}>
                        <Text style={styles.cardLabel}>Total day plan assigned</Text>
                        <Text style={styles.cardValue}>{stats.totalDayPlans || 0}</Text>
                    </View>
                </View>

                {/* Total Shop Card */}
                <View style={styles.summaryCard}>
                    <View style={[styles.iconContainer, { backgroundColor: '#EFF6FF' }]}>
                        <Icon name="map-pin" size={20} color="#1E88E5" />
                    </View>
                    <View style={styles.cardInfo}>
                        <Text style={styles.cardLabel}>Total shop assigned</Text>
                        <Text style={styles.cardValue}>{stats.totalShops || 0}</Text>
                    </View>
                </View>
            </View>

            {/* Status Row */}
            <View style={styles.statusRow}>
                {[
                    { label: 'Completed', value: stats.completed, color: '#2E7D32', bgColor: '#DCFCE7', icon: 'check-circle' },
                    { label: 'In Progress', value: stats.inProgress, color: '#1E88E5', bgColor: '#EFF6FF', icon: 'clock' },
                    { label: 'Planned', value: stats.planned, color: '#E06C0E', bgColor: '#FFF7ED', icon: 'calendar' },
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
    topCardsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: 12,
        marginBottom: 12,
    },
    summaryCard: {
        flex: 1,
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 12,
        flexDirection: 'row',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 8,
        borderWidth: 1,
        borderColor: '#F0F0F0',
    },
    iconContainer: {
        width: 40,
        height: 40,
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 10,
    },
    cardInfo: {
        flex: 1,
    },
    cardLabel: {
        fontSize: 10,
        color: '#71717A',
        fontWeight: '600',
        marginBottom: 2,
    },
    cardValue: {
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

export default DayPlanSummary;
