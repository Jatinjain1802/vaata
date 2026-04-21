import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API } from '../../../Config/api';
import ReportFilters from '../components/ReportFilters';
import ReportSummary from '../components/ReportSummary';
import ReportCalendar from '../components/ReportCalendar';
import ReportList from '../components/ReportList';

const VisitReportScreen = ({ route, navigation }) => {
    const { report } = route.params || {};
    const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
    const [selectedFilter, setSelectedFilter] = useState('Weekly');
    const [markedDates, setMarkedDates] = useState({});
    const [dailyReports, setDailyReports] = useState([]);
    const [loading, setLoading] = useState(false);
    const [agentId, setAgentId] = useState(null);

    useEffect(() => {
        const getUserId = async () => {
            const id = await AsyncStorage.getItem('userId');
            if (id) setAgentId(id);
        };
        getUserId();
    }, []);

    useEffect(() => {
        navigation.setOptions({
            title: report?.title || 'Visit Report',
        });
    }, [report, navigation]);

    useEffect(() => {
        if (agentId) loadReportData();
    }, [selectedDate, selectedFilter, agentId]);

    const loadReportData = async () => {
        if (!agentId) return;
        setLoading(true);
        try {
            const url = API.SHOP_VISIT_BY_EMPLOYEE(agentId);
            const response = await axios.get(url);
            const rawData = response.data.success ? (response.data.data || []) : (Array.isArray(response.data) ? response.data : []);

            const processedData = rawData.map(item => ({
                date: (item.visit_date || item.created_at || item.createdAt || '').split('T')[0],
                total: 0, // No amount for visits usually
                count: 1,
                status: item.status?.toLowerCase() || 'completed',
                shopName: item.shop_name || 'N/A'
            })).filter(item => item.date);

            // Group by date to show counts in calendar
            const grouped = {};
            processedData.forEach(item => {
                const key = `${item.date}_${item.status}`;
                if (!grouped[key]) {
                    grouped[key] = { date: item.date, count: 0, total: 0, status: item.status, items: [] };
                }
                grouped[key].count++;
                grouped[key].items.push(item);
            });

            setDailyReports(Object.values(grouped));
            updateMarkedDates(Object.values(grouped));
        } catch (error) {
            console.error('Error loading visit report:', error);
        } finally {
            setLoading(false);
        }
    };

    const formatDate = (dateString) => {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
    };

    const getStatusColor = (status) => {
        return '#666'; // Default color
    };

    const updateMarkedDates = (data) => {
        const marked = {};
        data.forEach((item) => {
            if (!marked[item.date]) {
                marked[item.date] = {
                    dots: [],
                    selected: item.date === selectedDate,
                    selectedColor: '#E06C0E',
                };
            }

            const color = '#E06C0E';
            if (!marked[item.date].dots.find(d => d.color === color)) {
                marked[item.date].dots.push({ key: item.status, color: color, selectedDotColor: '#fff' });
            }
        });

        if (!marked[selectedDate]) {
            marked[selectedDate] = {
                selected: true,
                selectedColor: '#E06C0E',
            };
        } else {
            marked[selectedDate].selected = true;
            marked[selectedDate].selectedColor = '#E06C0E';
        }
        setMarkedDates(marked);
    };

    return (
        <View style={styles.container}>
            <ScrollView contentContainerStyle={styles.scrollContent}>
                <ReportFilters filters={['Weekly', 'Monthly', 'Daily', 'All']} selectedFilter={selectedFilter} onFilterChange={setSelectedFilter} />
                <ReportSummary report={report} stats={{ total: dailyReports.length }} totalAmount={0} totalCount={dailyReports.reduce((s, i) => s + i.count, 0)} formatCurrency={(a) => a} />
                <ReportCalendar selectedDate={selectedDate} onDateSelect={(day) => setSelectedDate(day.dateString)} markedDates={markedDates} />
                <ReportList
                    loading={loading}
                    filteredReports={dailyReports}
                    report={report}
                    formatDate={formatDate}
                    formatCurrency={(a) => a}
                    getStatusColor={getStatusColor}
                    selectedFilter={selectedFilter}
                />
            </ScrollView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F5F5F5' },
    scrollContent: { padding: 16, paddingBottom: 100 },
});

export default VisitReportScreen;
