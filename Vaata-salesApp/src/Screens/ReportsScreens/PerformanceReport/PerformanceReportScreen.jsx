import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import DownloadModal from '../components/DownloadModal';
import ReportFilters from '../components/ReportFilters';
import ReportSummary from '../components/ReportSummary';
import ReportCharts from '../components/ReportCharts';
import ReportList from '../components/ReportList';

const PerformanceReportScreen = ({ route, navigation }) => {
    const { report } = route.params || {};
    const [selectedFilter, setSelectedFilter] = useState('Weekly');
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        navigation.setOptions({
            title: report?.title || 'Performance Report',
        });
    }, [report, navigation]);

    return (
        <View style={styles.container}>
            <ScrollView contentContainerStyle={styles.scrollContent}>
                <ReportFilters filters={['Weekly', 'Monthly', 'Daily', 'All']} selectedFilter={selectedFilter} onFilterChange={setSelectedFilter} />
                <ReportSummary report={report} stats={{ total: 0 }} totalAmount={0} totalCount={0} formatCurrency={(a) => a} />
                <ReportCharts report={report} filteredReports={[]} chartData={{ labels: [], amounts: [], counts: [] }} chartWidth={300} screenWidth={300} />
                <ReportList loading={loading} filteredReports={[]} report={report} />
            </ScrollView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F5F5F5' },
    scrollContent: { padding: 16, paddingBottom: 100 },
});

export default PerformanceReportScreen;
