import React from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

const ReportList = ({
    loading,
    filteredReports,
    selectedFilter,
    formatDate,
    formatCurrency,
    getStatusColor,
}) => {
    return (
        <View style={styles.reportsSection}>
            <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>{selectedFilter} Reports</Text>
                <Text style={styles.sectionSubtitle}>
                    {filteredReports.length}{' '}
                    {filteredReports.length === 1 ? 'record' : 'records'}
                </Text>
            </View>

            {loading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color="#E06C0E" />
                </View>
            ) : filteredReports.length === 0 ? (
                <View style={styles.emptyState}>
                    <Icon name="file" size={48} color="#ccc" />
                    <Text style={styles.emptyStateText}>No reports found</Text>
                    <Text style={styles.emptyStateSubtext}>
                        Try selecting a different date or filter
                    </Text>
                </View>
            ) : (
                filteredReports.map((group) => (
                    <View key={group.date + group.status} style={styles.reportCard}>
                        <View style={styles.reportCardHeader}>
                            <View style={styles.reportDateContainer}>
                                <MaterialCommunityIcons
                                    name="calendar-check"
                                    size={18}
                                    color="#E06C0E"
                                />
                                <Text style={styles.reportDate}>{formatDate(group.date)}</Text>
                            </View>
                            <View
                                style={[
                                    styles.statusBadge,
                                    { backgroundColor: getStatusColor(group.status) + '20' },
                                ]}>
                                <View
                                    style={[
                                        styles.statusDot,
                                        { backgroundColor: getStatusColor(group.status) },
                                    ]}
                                />
                                <Text
                                    style={[
                                        styles.statusText,
                                        { color: getStatusColor(group.status) },
                                    ]}>
                                    {group.status.charAt(0).toUpperCase() +
                                        group.status.slice(1).replace('-', ' ')}
                                </Text>
                            </View>
                        </View>
                        <View style={styles.reportCardBody}>
                            <View style={styles.reportMetric}>
                                <Text style={styles.reportMetricLabel}>Amount:</Text>
                                <Text style={styles.reportMetricValue}>
                                    {formatCurrency(group.total)}
                                </Text>
                            </View>
                            <View style={styles.reportMetric}>
                                <Icon name="file-text" size={16} color="#666" />
                                <Text style={styles.reportMetricLabel}>Records:</Text>
                                <Text style={styles.reportMetricValue}>{group.count}</Text>
                            </View>
                        </View>
                    </View>
                ))
            )}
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
    },
    sectionTitle: { fontSize: 16, fontWeight: '600', color: '#000', marginBottom: 12 },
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
    reportCard: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 16,
        marginBottom: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 3,
    },
    reportCardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    reportDateContainer: { flexDirection: 'row', alignItems: 'center' },
    reportDate: {
        fontSize: 14,
        fontWeight: '600',
        color: '#000',
        marginLeft: 8,
    },
    statusBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12,
    },
    statusDot: { width: 6, height: 6, borderRadius: 3, marginRight: 6 },
    statusText: { fontSize: 11, fontWeight: '500' },
    reportCardBody: { flexDirection: 'row', gap: 24 },
    reportMetric: { flexDirection: 'row', alignItems: 'center' },
    reportMetricLabel: {
        fontSize: 13,
        color: '#666',
        marginLeft: 6,
        marginRight: 4,
    },
    reportMetricValue: { fontSize: 14, fontWeight: '600', color: '#000' },
});

export default ReportList;
