import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Icon from 'react-native-vector-icons/Feather';

const ReportSummary = ({
    totalAmount,
    totalCount,
    formatCurrency,
}) => {

    return (
        <View style={styles.summaryContainer}>
            <View style={styles.summaryCard}>
                <View
                    style={[
                        styles.summaryIconContainer,
                        { backgroundColor: '#E3F2FD' },
                    ]}>
                    <Icon name="trending-up" size={20} color="#1E88E5" />
                </View>
                <View style={styles.summaryInfo}>
                    <Text style={styles.summaryLabel}>Total Amount</Text>
                    <Text style={styles.summaryValue}>{formatCurrency(totalAmount)}</Text>
                </View>
            </View>
            <View style={styles.summaryCard}>
                <View
                    style={[
                        styles.summaryIconContainer,
                        { backgroundColor: '#E8F5E9' },
                    ]}>
                    <Icon name="file-text" size={20} color="#2E7D32" />
                </View>
                <View style={styles.summaryInfo}>
                    <Text style={styles.summaryLabel}>Total Records</Text>
                    <Text style={styles.summaryValue}>{totalCount}</Text>
                </View>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    summaryContainer: {
        flexDirection: 'row',
        marginBottom: 16,
        gap: 12,
    },
    summaryCard: {
        flex: 1,
        flexDirection: 'row',
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 16,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 3,
    },
    summaryIconContainer: {
        width: 48,
        height: 48,
        borderRadius: 24,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    summaryInfo: { flex: 1 },
    summaryLabel: { fontSize: 12, color: '#666', marginBottom: 4 },
    summaryValue: { fontSize: 18, fontWeight: 'bold', color: '#000' },
});

export default ReportSummary;
