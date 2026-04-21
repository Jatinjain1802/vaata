import React, { useState, useEffect, useMemo } from 'react';
import {
    View,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    Dimensions,
    Platform,
    PermissionsAndroid,
} from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import Share from 'react-native-share';
import { generatePDF } from 'react-native-html-to-pdf';
import RNFS from 'react-native-fs';
import * as XLSX from 'xlsx';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API } from '../../../Config/api';

// Components
import DownloadModal from '../components/DownloadModal';
import ReportFilters from '../components/ReportFilters';
import ReportSummary from '../components/ReportSummary';
import ReportCharts from '../components/ReportCharts';
import ReportCalendar from '../components/ReportCalendar';
import ReportList from '../components/ReportList';
import CustomAlert from '../../../Components/Common/CustomAlert';

const SalesReportScreen = ({ route, navigation }) => {
    const { report } = route.params || {};
    const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
    const [selectedFilter, setSelectedFilter] = useState('Weekly');
    const [markedDates, setMarkedDates] = useState({});
    const [dailyReports, setDailyReports] = useState([]);
    const [loading, setLoading] = useState(false);
    const [showDownloadDropdown, setShowDownloadDropdown] = useState(false);
    const [agentId, setAgentId] = useState(null);
    const [alertConfig, setAlertConfig] = useState({
        visible: false,
        title: '',
        message: '',
        type: 'info',
        onConfirm: null,
        confirmText: 'OK',
        cancelText: 'Cancel',
    });

    const showAlert = (title, message, type = 'info', onConfirm = null, confirmText = 'OK', cancelText = 'Cancel') => {
        setAlertConfig({
            visible: true,
            title,
            message,
            type,
            onConfirm,
            confirmText,
            cancelText,
        });
    };

    const hideAlert = () => {
        setAlertConfig(prev => ({ ...prev, visible: false }));
    };

    useEffect(() => {
        const getUserId = async () => {
            const id = await AsyncStorage.getItem('userId');
            if (id) setAgentId(id);
        };
        getUserId();
    }, []);

    useEffect(() => {
        navigation.setOptions({
            title: report?.title || 'Sales Report',
            headerRight: () => (
                <TouchableOpacity style={styles.downloadButton} onPress={() => setShowDownloadDropdown(true)}>
                    <Icon name="download" size={20} color="#E06C0E" />
                </TouchableOpacity>
            ),
        });
    }, [report, navigation]);

    useEffect(() => {
        if (agentId) loadReportData();
    }, [selectedDate, selectedFilter, agentId]);

    const loadReportData = async () => {
        if (!agentId) return;
        setLoading(true);
        try {
            const url = API.SALES_TARGET_EMPLOYEE(new Date().getMonth() + 1, agentId);
            const response = await axios.get(url);
            const rawData = Array.isArray(response.data) ? response.data :
                (response.data.data && Array.isArray(response.data.data) ? response.data.data : []);

            const processedData = rawData.map((item) => ({
                date: item.date || new Date().toISOString().split('T')[0],
                total: item.achieved_amount || item.amount || 0,
                count: 1,
                status: 'completed',
            }));

            setDailyReports(processedData);
            updateMarkedDates(processedData);
        } catch (error) {
            console.error('Error loading sales report:', error);
            showAlert('Error', 'Failed to load sales report', 'error');
        } finally {
            setLoading(false);
        }
    };

    const updateMarkedDates = (data) => {
        const marked = {};
        data.forEach((item) => {
            marked[item.date] = {
                marked: true,
                dotColor: '#2E7D32',
                selected: item.date === selectedDate,
                selectedColor: '#E06C0E',
            };
        });
        setMarkedDates(marked);
    };

    const formatCurrency = (amount) => `₹${amount.toLocaleString('en-IN')}`;
    const formatDate = (dateString) => new Date(dateString).toLocaleDateString();

    // Redirect common logic (simplified for placeholder)
    const filteredReports = dailyReports; // Should apply filters similar to Expense
    const stats = { approved: 0, pending: 0, rejected: 0, total: 0 }; // Placeholder
    const chartData = { labels: [], amounts: [], counts: [] };

    return (
        <View style={styles.container}>
            <DownloadModal visible={showDownloadDropdown} onClose={() => setShowDownloadDropdown(false)} onDownload={() => { }} />
            <CustomAlert
                visible={alertConfig.visible}
                title={alertConfig.title}
                message={alertConfig.message}
                type={alertConfig.type}
                onClose={hideAlert}
                onConfirm={alertConfig.onConfirm}
                confirmText={alertConfig.confirmText}
                cancelText={alertConfig.cancelText}
            />
            <ScrollView contentContainerStyle={styles.scrollContent}>
                <ReportFilters filters={['Weekly', 'Monthly', 'Daily', 'All']} selectedFilter={selectedFilter} onFilterChange={setSelectedFilter} />
                <ReportSummary report={report} stats={stats} totalAmount={0} totalCount={0} formatCurrency={formatCurrency} />
                <ReportCharts report={report} filteredReports={filteredReports} chartData={chartData} chartWidth={300} screenWidth={300} />
                <ReportCalendar selectedDate={selectedDate} onDateSelect={(day) => setSelectedDate(day.dateString)} markedDates={markedDates} />
                <ReportList loading={loading} filteredReports={filteredReports} report={report} />
            </ScrollView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F5F5F5' },
    scrollContent: { padding: 16, paddingBottom: 100 },
    downloadButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#FFF2E8', justifyContent: 'center', alignItems: 'center', marginRight: 16 },
});

export default SalesReportScreen;
