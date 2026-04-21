import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
    View,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    Dimensions,
    Platform,
    PermissionsAndroid,
    Text,
    ActivityIndicator,
    Modal,
    Pressable,
} from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import Share from 'react-native-share';
import { generatePDF } from 'react-native-html-to-pdf';
import RNFS from 'react-native-fs';
import * as XLSX from 'xlsx';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { API, BASE_URL } from '../../../Config/api';
import CustomAlert from '../../../Components/Common/CustomAlert';
import { LOGO_BASE64 } from '../../../Images/LogoBase64';
import DownloadModal from '../components/DownloadModal';
import ReportFilters from '../components/ReportFilters';
import DeliveryPlanSummary from './components/DeliveryPlanSummary';
import DeliveryPlanCharts from './components/DeliveryPlanCharts';
import ReportCalendar from '../components/ReportCalendar';
import { DeliveryPlanGroupCard } from './components/DeliveryPlanList';
import SuccessModal from '../components/SuccessModal';

// Helper functions outside component scope for performance
const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
        case 'completed':
        case 'success':
            return '#2E7D32';
        case 'in progress':
        case 'in-progress':
            return '#1E88E5';
        case 'planned':
        case 'pending':
            return '#F57C00';
        case 'cancelled':
        case 'rejected':
            return '#C62828';
        default:
            return '#666';
    }
};

const formatDate = (dateString) => {
    const date = new Date(dateString);
    const day = date.getDate();
    const month = date.toLocaleString('en-US', { month: 'short' });
    const year = date.getFullYear();
    return `${day} ${month}, ${year}`;
};

const formatTime = (timeString) => {
    if (!timeString) return '-';
    const date = new Date(timeString);
    return date.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
    });
};

const DeliveryPlanReportScreen = ({ route, navigation }) => {
    const { report } = route.params || {};
    const [selectedDate, setSelectedDate] = useState(
        new Date().toISOString().split('T')[0]
    );
    const [selectedFilter, setSelectedFilter] = useState('All');
    const [allData, setAllData] = useState([]); // Raw flattened visits
    const [loading, setLoading] = useState(false);
    const [showDownloadDropdown, setShowDownloadDropdown] = useState(false);
    const [selectedStatus, setSelectedStatus] = useState('All');

    // Month Picker State
    const [isMonthPickerVisible, setMonthPickerVisible] = useState(false);
    const [pickerYear, setPickerYear] = useState(new Date().getFullYear());

    // Download State
    const [showSuccessModal, setShowSuccessModal] = useState(false);
    const [downloadedFile, setDownloadedFile] = useState(null);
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

    const filters = ['All', 'Daily', 'Weekly', 'Monthly'];

    // --- EFFECTS ---
    useEffect(() => {
        navigation.setOptions({
            title: report?.title || 'Delivery Plan Report',
            headerBackTitleVisible: false,
            headerTitleStyle: {
                fontSize: 18,
                fontWeight: '600',
                color: '#000',
            },
            headerRight: () => (
                <TouchableOpacity
                    style={styles.downloadButton}
                    onPress={() => setShowDownloadDropdown(true)}>
                    <Icon name="share-2" size={20} color="#E06C0E" />
                </TouchableOpacity>
            ),
        });
        fetchReportData();
    }, []); // Fetch only on mount

    useEffect(() => {
        if (selectedFilter === 'All') {
            setSelectedDate(new Date().toISOString().split('T')[0]);
        }
    }, [selectedFilter]);

    // --- DATA FETCHING (once on mount) ---
    const fetchReportData = async () => {
        setLoading(true);
        try {
            const agentId = await AsyncStorage.getItem('userId');
            if (!agentId) return;

            const url = API.DAY_PLAN_GET_ALL(agentId);
            const response = await axios.get(url);

            const dayPlans = response.data.success ? response.data.data : (Array.isArray(response.data) ? response.data : []);

            const visitsData = [];

            // Flatten plans into individual visits/leads
            dayPlans.forEach(plan => {
                if (plan.leads && Array.isArray(plan.leads)) {
                    plan.leads.forEach(lead => {
                        let status = 'Planned';
                        if (lead.checkOutTime) {
                            status = 'Completed';
                        } else if (lead.checkInTime) {
                            status = 'In Progress';
                        }

                        visitsData.push({
                            ...lead,
                            id: lead.id,
                            visit_date: plan.plan_date,
                            checkin_time: lead.checkInTime,
                            checkout_time: lead.checkOutTime,
                            shop_name: lead.shop_name,
                            location: lead.address || (lead.city ? `${lead.city}, ${lead.state || ''}` : ''),
                            status: status,
                            vehicle_details: plan.vehicle_number ? `${plan.vehicle_number} (${plan.vehicle_type || 'Unknown'})` : 'No Vehicle'
                        });
                    });
                }
            });

            // Group by date and status
            const grouped = {};
            visitsData.forEach((visit) => {
                const dateStr = visit.visit_date || '';
                const date = dateStr.includes('T')
                    ? dateStr.split('T')[0]
                    : dateStr.split(' ')[0];
                if (!date) return;

                const status = visit.status || 'Planned';
                const key = `${date}_${status.toLowerCase()}`;

                if (!grouped[key])
                    grouped[key] = {
                        date,
                        total: 0,
                        count: 0,
                        status,
                        items: [],
                    };
                grouped[key].count += 1;
                grouped[key].items.push(visit);
            });

            setAllData(Object.values(grouped));
        } catch (error) {
            console.log('Error loading delivery plan report:', error.message);
        } finally {
            setLoading(false);
        }
    };

    // --- COMPUTED: markedDates ---
    const markedDates = useMemo(() => {
        const marked = {};
        const isMonthly = selectedFilter === 'Monthly';

        allData.forEach((item) => {
            if (!marked[item.date]) {
                marked[item.date] = {
                    dots: [],
                    selected: !isMonthly && item.date === selectedDate,
                    selectedColor: '#E06C0E',
                };
            }

            const color = getStatusColor(item.status);
            if (!marked[item.date].dots.find(d => d.color === color)) {
                marked[item.date].dots.push({ key: item.status, color: color, selectedDotColor: '#fff' });
            }
        });

        if (!isMonthly) {
            marked[selectedDate] = {
                ...marked[selectedDate],
                selected: true,
                selectedColor: '#E06C0E',
                marked: marked[selectedDate]?.marked || false,
            };
        }
        return marked;
    }, [allData, selectedFilter, selectedDate]);

    // --- DATE/FILTER HANDLERS ---
    const handleDateSelect = useCallback((day) => {
        setSelectedDate(day.dateString);
        if (selectedFilter === 'Monthly') {
            setSelectedFilter('Daily');
        }
    }, [selectedFilter]);

    // --- DATA PROCESSING ---
    const processedData = useMemo(() => {
        // 1. Date Filtering
        let dateFiltered = allData;

        if (selectedFilter !== 'All') {
            const today = new Date();
            let startDate, endDate;

            switch (selectedFilter) {
                case 'Daily':
                    startDate = new Date(selectedDate);
                    startDate.setHours(0, 0, 0, 0);
                    endDate = new Date(selectedDate);
                    endDate.setHours(23, 59, 59, 999);
                    break;
                case 'Weekly':
                    endDate = new Date(today);
                    endDate.setHours(23, 59, 59, 999);
                    startDate = new Date(today);
                    startDate.setDate(today.getDate() - 6);
                    startDate.setHours(0, 0, 0, 0);
                    break;
                case 'Monthly':
                    const mDate = new Date(selectedDate);
                    startDate = new Date(mDate.getFullYear(), mDate.getMonth(), 1);
                    endDate = new Date(mDate.getFullYear(), mDate.getMonth() + 1, 0);
                    endDate.setHours(23, 59, 59, 999);
                    break;
            }

            if (startDate && endDate) {
                dateFiltered = allData.filter((item) => {
                    const itemDate = new Date(item.date);
                    return itemDate >= startDate && itemDate <= endDate;
                });
            }
        }

        // 2. Status Filtering
        let statusFiltered = dateFiltered;
        if (selectedStatus !== 'All') {
            statusFiltered = dateFiltered.filter(
                (item) => item.status?.toLowerCase() === selectedStatus.toLowerCase()
            );
        }

        // 3. Stats
        let completed = 0, inProgress = 0, planned = 0, totalShops = 0;
        const todayStr = new Date().toISOString().split('T')[0];

        // 1. Get unique days for "Today Day Plan"
        const todayDays = new Set(allData.filter(group => group.date === todayStr).map(group => group.date));
        const todayDayPlans = todayDays.size;

        // 2. Get unique days for "Total Day Plans" in selected period
        const totalDaysRef = new Set(dateFiltered.map(group => group.date));
        const totalDayPlans = totalDaysRef.size;

        dateFiltered.forEach((group) => {
            const status = group.status?.toLowerCase();
            if (status === 'completed') completed += group.count;
            else if (status === 'in progress' || status === 'in-progress') inProgress += group.count;
            else if (status === 'planned') planned += group.count;
            totalShops += group.count;
        });
        const stats = { completed, inProgress, planned, totalShops, totalDayPlans, todayDayPlans };

        // 4. Chart Data
        const dateGroups = {};
        statusFiltered.forEach(item => {
            if (!dateGroups[item.date]) {
                dateGroups[item.date] = { completed: 0, inProgress: 0, planned: 0 };
            }
            const status = item.status?.toLowerCase();
            if (status === 'completed') dateGroups[item.date].completed += item.count;
            else if (status === 'in progress' || status === 'in-progress') dateGroups[item.date].inProgress += item.count;
            else if (status === 'planned') dateGroups[item.date].planned += item.count;
        });

        const sortedDates = Object.keys(dateGroups).sort((a, b) => new Date(a) - new Date(b));
        const labels = sortedDates.map((d) => {
            const date = new Date(d);
            return `${date.getDate()}/${date.getMonth() + 1}`;
        });
        const counts = sortedDates.map(d => {
            return statusFiltered
                .filter(r => r.date === d)
                .reduce((sum, r) => sum + r.count, 0);
        });
        const statusTrend = sortedDates.map(d => [
            dateGroups[d].completed,
            dateGroups[d].inProgress,
            dateGroups[d].planned
        ]);
        const chartData = { labels, counts, statusTrend };

        // 5. Grouped by date for FlatList
        const groups = {};
        statusFiltered.forEach(cluster => {
            if (cluster.items) {
                cluster.items.forEach(item => {
                    const date = item.visit_date || item.planned_date || cluster.date;
                    const dateKey = date.includes('T') ? date.split('T')[0] : (date.includes(' ') ? date.split(' ')[0] : date);
                    if (!groups[dateKey]) groups[dateKey] = [];
                    groups[dateKey].push(item);
                });
            }
        });

        const groupedByDate = Object.keys(groups)
            .sort((a, b) => new Date(b) - new Date(a))
            .map(date => ({
                date,
                items: groups[date]
            }));

        return {
            filteredReports: statusFiltered,
            stats,
            chartData,
            groupedByDate,
        };
    }, [allData, selectedFilter, selectedDate, selectedStatus]);

    const screenWidth = Dimensions.get('window').width - 32;
    const chartWidth = useMemo(
        () => Math.max(screenWidth, processedData.chartData.labels.length * 60),
        [processedData.chartData, screenWidth]
    );

    // --- DOWNLOAD HANDLER ---
    const handleDownload = async (type) => {
        try {
            if (processedData.filteredReports.length === 0) {
                showAlert('No Data', 'There are no records to download.', 'warning');
                return;
            }

            if (Platform.OS === 'android' && Platform.Version < 33) {
                const granted = await PermissionsAndroid.requestMultiple([
                    PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
                    PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE,
                ]);
                if (granted[PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE] !== PermissionsAndroid.RESULTS.GRANTED) {
                    return;
                }
            }

            const timestamp = new Date().getTime();
            const fileName = `DeliveryPlan_Report_${selectedFilter}_${timestamp}`;

            const headers = [
                'Date', 'Shop Name', 'Location', 'Vehicle Details',
                'Status', 'Check-in Time', 'Check-out Time', 'Duration'
            ];

            const dataForExport = [];

            processedData.filteredReports.forEach((group) => {
                if (group.items && group.items.length > 0) {
                    group.items.forEach((item) => {
                        let duration = '-';
                        if (item.checkin_time && item.checkout_time) {
                            const start = new Date(item.checkin_time);
                            const end = new Date(item.checkout_time);
                            const diff = Math.abs(end - start);
                            const hours = Math.floor(diff / 3600000);
                            const minutes = Math.floor((diff % 3600000) / 60000);
                            duration = `${hours}h ${minutes}m`;
                        }

                        dataForExport.push({
                            Date: formatDate(item.visit_date || item.planned_date || group.date),
                            'Shop Name': item.shop_name || '-',
                            Location: item.location || '-',
                            'Vehicle Details': item.vehicle_details || '-',
                            Status: item.status || 'Planned',
                            'Check-in Time': item.checkin_time ? formatTime(item.checkin_time) : '-',
                            'Check-out Time': item.checkout_time ? formatTime(item.checkout_time) : '-',
                            Duration: duration,
                            Feedback: item.feedback || '-',
                            Purpose: item.purpose || '-'
                        });
                    });
                }
            });

            const downloadDir = Platform.OS === 'android'
                ? RNFS.DownloadDirectoryPath
                : RNFS.DocumentDirectoryPath;

            let filePath = '';
            let mimeType = '';

            if (type === 'pdf') {
                mimeType = 'application/pdf';
                const tableHeaders = headers.map(h => `<th>${h}</th>`).join('');

                const tableRows = dataForExport.map(row => {
                    const cells = headers.map(header => {
                        let val = row[header];
                        return `<td>${val}</td>`;
                    }).join('');
                    return `<tr>${cells}</tr>`;
                }).join('');

                const userName = await AsyncStorage.getItem('userName') || 'Employee Name';
                const userEmail = await AsyncStorage.getItem('userEmail') || 'employee@vaata.com';
                const userId = await AsyncStorage.getItem('userId') || 'N/A';

                let reportPeriod = 'All Time';
                if (selectedFilter === 'Daily') {
                    const date = new Date(selectedDate);
                    reportPeriod = `Daily (${date.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })})`;
                } else if (selectedFilter === 'Weekly') {
                    const today = new Date();
                    const startDate = new Date(today);
                    startDate.setDate(today.getDate() - 6);
                    const options = { month: 'short', day: 'numeric' };
                    reportPeriod = `Weekly (${startDate.toLocaleDateString('en-US', options)} - ${today.toLocaleDateString('en-US', options)})`;
                } else if (selectedFilter === 'Monthly') {
                    const date = new Date(selectedDate);
                    reportPeriod = `Monthly (${date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })})`;
                }

                const logoBase64 = LOGO_BASE64;
                const generationDate = new Date();
                const dateStr = generationDate.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
                const timeStr = generationDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

                let htmlContent = `
          <html>
            <head>
              <style>
                @page { margin: 30px; }
                body { 
                  font-family: 'Helvetica', 'Arial', sans-serif; 
                  margin: 0; 
                  padding: 0; 
                  color: #1E293B; 
                  background-color: #FFFFFF;
                }
                .container { padding: 20px; }
                
                /* Header Section */
                .header-container { 
                  display: flex; 
                  justify-content: space-between; 
                  align-items: center; 
                  border-bottom: 3px solid #E06C0E; 
                  padding-bottom: 15px; 
                  margin-bottom: 25px; 
                }
                .logo-img { height: 45px; width: auto; }
                .report-title-box { text-align: right; }
                .report-title-box h1 { 
                  margin: 0; 
                  font-size: 24px; 
                  color: #0F172A; 
                  text-transform: uppercase;
                  letter-spacing: 1px;
                }
                .report-meta { font-size: 11px; color: #64748B; margin-top: 4px; }

                /* Info Grid */
                .info-grid { 
                  display: table; 
                  width: 100%; 
                  margin-bottom: 25px; 
                  border-collapse: separate; 
                  border-spacing: 15px 0;
                  margin-left: -15px;
                }
                .info-col { display: table-cell; width: 50%; vertical-align: top; }
                .card { 
                  background-color: #F8FAFC; 
                  border: 1px solid #E2E8F0; 
                  border-radius: 12px; 
                  padding: 15px; 
                }
                .card-header { 
                  font-size: 12px; 
                  font-weight: 800; 
                  color: #E06C0E; 
                  text-transform: uppercase; 
                  margin-bottom: 10px; 
                  border-bottom: 1px solid #CBD5E1;
                  padding-bottom: 5px;
                  letter-spacing: 0.5px;
                }
                .info-line { 
                  display: flex; 
                  justify-content: space-between; 
                  align-items: center;
                  margin-bottom: 6px; 
                  font-size: 13px; 
                }
                .label { color: #64748B; font-weight: 500; }
                .value { color: #0F172A; font-weight: 700; text-align: right; }

                /* Summary Badges */
                .stat-box { 
                   padding: 12px; 
                   border-radius: 10px; 
                   text-align: center;
                   border: 1px solid #E2E8F0;
                }
                .stat-label { font-size: 10px; font-weight: bold; text-transform: uppercase; margin-bottom: 4px; color: #64748B; }
                .stat-value { font-size: 16px; font-weight: 800; }
                
                /* Table Section */
                table { width: 100%; border-collapse: collapse; font-size: 10px; table-layout: fixed; }
                th { 
                  background-color: #0F172A; 
                  color: #FFFFFF; 
                  padding: 12px 8px; 
                  text-align: left; 
                  font-weight: 700; 
                  text-transform: uppercase;
                  font-size: 9px;
                  letter-spacing: 0.5px;
                  border: 1px solid #334155;
                }
                td { 
                  padding: 10px 8px; 
                  border: 1px solid #E2E8F0; 
                  vertical-align: top; 
                  word-wrap: break-word; 
                  color: #334155;
                }
                tr:nth-child(even) { background-color: #F8FAFC; }
                
                /* Column Widths */
                th:nth-child(1), td:nth-child(1) { width: 10%; }
                th:nth-child(2), td:nth-child(2) { width: 15%; }
                th:nth-child(3), td:nth-child(3) { width: 20%; }
                th:nth-child(4), td:nth-child(4) { width: 12%; }
                th:nth-child(5), td:nth-child(5) { width: 10%; }
                th:nth-child(6), td:nth-child(6) { width: 11%; }
                th:nth-child(7), td:nth-child(7) { width: 11%; }
                th:nth-child(8), td:nth-child(8) { width: 11%; }

                .footer { 
                  margin-top: 40px; 
                  padding-top: 20px; 
                  border-top: 1px solid #E2E8F0;
                  text-align: center; 
                  font-size: 10px; 
                  color: #94A3B8; 
                  font-style: italic;
                }
              </style>
            </head>
            <body>
              <div class="container">
                <div class="header-container" style="align-items: flex-start;">
                  <div class="logo-box">
                    <img src="${logoBase64}" class="logo-img" alt="Vaata" onerror="this.style.display='none'; this.nextElementSibling.style.display='block';" />
                    <div style="display: none; font-size: 24px; font-weight: bold; color: #E06C0E;">Vaata</div>
                    <div style="margin-top: 8px; font-size: 10px; color: #64748B; line-height: 1.4;">
                      4th floor Wescare Towers, 16, Cenotaph Road,<br/>
                      Teynampet, Chennai - 600018<br/>
                      Mobile: 73587 73277
                    </div>
                  </div>
                  <div class="report-title-box">
                    <h1 style="margin-bottom: 4px;">Day Plan Report</h1>
                    <div class="report-meta" style="font-weight: 700; color: #1E293B;">Generated on ${dateStr}</div>
                    <div class="report-meta">${timeStr}</div>
                  </div>
                </div>

                <div class="info-grid">
                  <div class="info-col">
                    <div class="card">
                      <div class="card-header">Employee Details</div>
                      <div class="info-line"><span class="label">Name:</span> <span class="value">${userName}</span></div>
                      <div class="info-line"><span class="label">ID:</span> <span class="value">${userId}</span></div>
                      <div class="info-line"><span class="label">Email:</span> <span class="value">${userEmail}</span></div>
                    </div>
                  </div>
                  <div class="info-col">
                    <div class="card">
                      <div class="card-header">Report Parameters</div>
                      <div class="info-line"><span class="label">Period:</span> <span class="value">${reportPeriod}</span></div>
                      <div class="info-line"><span class="label">Filter:</span> <span class="value">${selectedFilter}</span></div>
                      <div class="info-line"><span class="label">Exported:</span> <span class="value">PDF Document</span></div>
                    </div>
                  </div>
                </div>

                <div style="display: table; width: 100%; margin-bottom: 25px; border-collapse: separate; border-spacing: 12px 0; margin-left: -12px;">
                  <div style="display: table-cell; width: 20%;">
                    <div class="stat-box" style="border-left: 4px solid #E06C0E;">
                      <div class="stat-label">Day Plans</div>
                      <div class="stat-value" style="color: #9A3412;">${processedData.stats.totalDayPlans}</div>
                    </div>
                  </div>
                  <div style="display: table-cell; width: 20%;">
                    <div class="stat-box" style="border-left: 4px solid #3B82F6;">
                      <div class="stat-label">Total Shops</div>
                      <div class="stat-value" style="color: #1E40AF;">${processedData.stats.totalShops}</div>
                    </div>
                  </div>
                  <div style="display: table-cell; width: 20%;">
                    <div class="stat-box" style="border-left: 4px solid #10B981;">
                      <div class="stat-label">Completed</div>
                      <div class="stat-value" style="color: #065F46;">${processedData.stats.completed}</div>
                    </div>
                  </div>
                  <div style="display: table-cell; width: 20%;">
                    <div class="stat-box" style="border-left: 4px solid #3B82F6;">
                      <div class="stat-label">In Progress</div>
                      <div class="stat-value" style="color: #1E40AF;">${processedData.stats.inProgress}</div>
                    </div>
                  </div>
                  <div style="display: table-cell; width: 20%;">
                    <div class="stat-box" style="border-left: 4px solid #F59E0B;">
                      <div class="stat-label">Planned</div>
                      <div class="stat-value" style="color: #92400E;">${processedData.stats.planned}</div>
                    </div>
                  </div>
                </div>

                <table>
                  <thead>
                    <tr>${tableHeaders}</tr>
                  </thead>
                  <tbody>${tableRows}</tbody>
                </table>

                <div class="footer">
                  This is a system-generated report from the Vaata Sales Application.
                </div>
              </div>
            </body>
          </html>
        `;

                const file = await generatePDF({ html: htmlContent, fileName, directory: 'Documents' });
                if (Platform.OS === 'android') {
                    const destPath = `${downloadDir}/${fileName}.pdf`;
                    await RNFS.copyFile(file.filePath, destPath);
                    filePath = destPath;
                } else {
                    filePath = file.filePath;
                }

            } else if (type === 'excel') {
                mimeType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

                dataForExport.push({});
                dataForExport.push({ 'Shop Name': 'REPORT SUMMARY' });
                dataForExport.push({ 'Shop Name': 'Total Day Plans', Location: processedData.stats.totalDayPlans });
                dataForExport.push({ 'Shop Name': 'Total Shop Assigned', Location: processedData.stats.totalShops });
                dataForExport.push({ 'Shop Name': 'Completed', Location: processedData.stats.completed });
                dataForExport.push({ 'Shop Name': 'In Progress', Location: processedData.stats.inProgress });
                dataForExport.push({ 'Shop Name': 'Planned', Location: processedData.stats.planned });

                const ws = XLSX.utils.json_to_sheet(dataForExport);
                const wb = XLSX.utils.book_new();
                XLSX.utils.book_append_sheet(wb, ws, "Visits");
                const wbout = XLSX.write(wb, { type: 'base64', bookType: 'xlsx' });
                filePath = `${downloadDir}/${fileName}.xlsx`;
                await RNFS.writeFile(filePath, wbout, 'base64');

            } else if (type === 'csv') {
                mimeType = 'text/csv';
                const csvRows = [headers.join(',')];

                dataForExport.forEach(row => {
                    const values = headers.map(header => {
                        let val = row[header];
                        const stringVal = String(val || '').replace(/"/g, '""');
                        return `"${stringVal}"`;
                    });
                    csvRows.push(values.join(','));
                });

                filePath = `${downloadDir}/${fileName}.csv`;
                await RNFS.writeFile(filePath, csvRows.join('\n'), 'utf8');
            }

            if (Platform.OS === 'android') {
                await RNFS.scanFile(filePath);
            }

            setDownloadedFile({ filePath, mimeType, type });
            setShowSuccessModal(true);

        } catch (error) {
            console.error('Download error:', error);
            showAlert('Error', 'Download failed', 'error');
        }
    };

    const handleSuccessShare = () => {
        if (downloadedFile) {
            Share.open({ url: `file://${downloadedFile.filePath}`, type: downloadedFile.mimeType })
                .catch(err => console.log(err));
        }
        setShowSuccessModal(false);
    };

    const handleDownloadAction = async () => {
        if (!downloadedFile?.filePath) return;

        if (Platform.OS === 'android') {
            setAlertConfig({
                visible: true,
                title: 'Download Complete',
                message: `File saved to Downloads folder:\n${downloadedFile.filePath.split('/').pop()}`,
                type: 'success',
                onConfirm: () => {
                    setAlertConfig(prev => ({ ...prev, visible: false }));
                    setShowSuccessModal(false);
                }
            });
        } else {
            handleSuccessShare();
        }
    };

    // --- FLATLIST RENDER FUNCTIONS ---
    const renderHeader = useCallback(() => (
        <View>
            <ReportFilters
                filters={filters}
                selectedFilter={selectedFilter}
                onFilterChange={setSelectedFilter}
                selectedStatus={selectedStatus}
                onStatusChange={setSelectedStatus}
                getStatusColor={getStatusColor}
            />

            {selectedFilter === 'Monthly' && (
                <View style={styles.monthSelectorContainer}>
                    <Text style={styles.sectionTitle}>Select Month</Text>
                    <TouchableOpacity
                        style={styles.monthSelectorInput}
                        onPress={() => {
                            const currentYear = new Date(selectedDate).getFullYear();
                            setPickerYear(currentYear);
                            setMonthPickerVisible(true);
                        }}>
                        <View>
                            <Text style={styles.monthSelectorValue}>
                                {new Date(selectedDate).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                            </Text>
                            <Text style={styles.monthSelectorHint}>Tap to change month</Text>
                        </View>
                        <Icon name="chevron-down" size={20} />
                    </TouchableOpacity>
                </View>
            )}

            {selectedFilter === 'Weekly' && (() => {
                const today = new Date();
                const startDate = new Date(today);
                startDate.setDate(today.getDate() - 6);

                const options = { month: 'short', day: 'numeric' };
                const range = `${startDate.toLocaleDateString('en-US', options)} to ${today.toLocaleDateString('en-US', options)}`;

                return (
                    <View style={styles.monthSelectorContainer}>
                        <Text style={styles.sectionTitle}>Weekly Breakdown</Text>
                        <Text style={{ fontSize: 16, color: '#4B5563', fontWeight: '500' }}>
                            {range}
                        </Text>
                    </View>
                );
            })()}

            {(selectedFilter === 'Daily' || selectedFilter === 'Monthly') && (
                <ReportCalendar
                    selectedDate={selectedDate}
                    onDateSelect={handleDateSelect}
                    markedDates={markedDates}
                    hideArrows={selectedFilter === 'Monthly'}
                    disableMonthChange={selectedFilter === 'Monthly'}
                    hideExtraDays={selectedFilter === 'Monthly'}
                />
            )}

            <DeliveryPlanSummary stats={processedData.stats} />

            <DeliveryPlanCharts
                chartData={processedData.chartData}
                chartWidth={chartWidth}
            />

            <View style={styles.listHeaderSection}>
                <Text style={styles.listHeaderTitle}>{selectedFilter || 'All'} Day Plans</Text>
                <Text style={styles.listHeaderSubtitle}>{processedData.groupedByDate.length} days active</Text>
            </View>
        </View>
    ), [selectedFilter, selectedDate, processedData, markedDates, handleDateSelect, filters, selectedStatus, chartWidth, pickerYear]);

    const renderEmpty = useCallback(() => {
        if (loading) return null;
        return (
            <View style={styles.emptyState}>
                <MaterialCommunityIcons name="map-marker-path" size={48} color="#CBD5E1" />
                <Text style={styles.emptyStateText}>No delivery plans found</Text>
                <Text style={styles.emptyStateSubtext}>Try selecting a different date or filter</Text>
            </View>
        );
    }, [loading]);

    const renderItem = useCallback(({ item }) => (
        <DeliveryPlanGroupCard
            date={item.date}
            items={item.items}
            formatDate={formatDate}
            formatTime={formatTime}
            getStatusColor={getStatusColor}
        />
    ), []);

    return (
        <View style={styles.container}>
            <DownloadModal
                visible={showDownloadDropdown}
                onClose={() => setShowDownloadDropdown(false)}
                onDownload={handleDownload}
            />

            <SuccessModal
                visible={showSuccessModal}
                onClose={() => setShowSuccessModal(false)}
                onShare={handleSuccessShare}
                onDownload={handleDownloadAction}
                message="Report generated successfully"
            />

            <CustomAlert
                visible={alertConfig.visible}
                title={alertConfig.title}
                message={alertConfig.message}
                type={alertConfig.type}
                onConfirm={alertConfig.onConfirm}
                onClose={hideAlert}
                confirmText={alertConfig.confirmText}
                cancelText={alertConfig.cancelText}
            />

            {loading && !processedData.groupedByDate.length ? (
                <View style={styles.centerLoading}>
                    <ActivityIndicator size="large" color="#E06C0E" />
                </View>
            ) : (
                <FlatList
                    data={processedData.groupedByDate}
                    renderItem={renderItem}
                    keyExtractor={(item, index) => `${item.date}-${index}`}
                    ListHeaderComponent={renderHeader}
                    ListEmptyComponent={renderEmpty}
                    contentContainerStyle={styles.scrollContent}
                    initialNumToRender={10}
                    maxToRenderPerBatch={10}
                    windowSize={5}
                    removeClippedSubviews={Platform.OS === 'android'}
                    showsVerticalScrollIndicator={false}
                />
            )}

            {/* MONTH PICKER MODAL */}
            <Modal
                visible={isMonthPickerVisible}
                transparent
                animationType="fade"
                onRequestClose={() => setMonthPickerVisible(false)}>
                <Pressable
                    style={styles.monthModalOverlay}
                    onPress={() => setMonthPickerVisible(false)}>
                    <View style={styles.monthModalCard}>
                        <View style={styles.pickerHeader}>
                            <Text style={styles.pickerTitle}>Select Month</Text>
                            <View style={styles.yearSelector}>
                                <TouchableOpacity
                                    onPress={() => setPickerYear((prev) => prev - 1)}
                                    style={styles.yearArrow}>
                                    <MaterialCommunityIcons name="chevron-left" size={24} color="#E06C0E" />
                                </TouchableOpacity>
                                <Text style={styles.yearText}>{pickerYear}</Text>
                                <TouchableOpacity
                                    onPress={() => setPickerYear((prev) => prev + 1)}
                                    style={styles.yearArrow}>
                                    <MaterialCommunityIcons name="chevron-right" size={24} color="#E06C0E" />
                                </TouchableOpacity>
                            </View>
                        </View>

                        <View style={styles.monthsGrid}>
                            {Array.from({ length: 12 }).map((_, index) => {
                                const monthNum = String(index + 1).padStart(2, '0');
                                const monthValue = `${pickerYear}-${monthNum}-01`;
                                const isSelected =
                                    new Date(selectedDate).getMonth() === index &&
                                    new Date(selectedDate).getFullYear() === pickerYear;
                                const date = new Date(pickerYear, index);
                                const monthName = date.toLocaleString('default', {
                                    month: 'short',
                                });

                                return (
                                    <TouchableOpacity
                                        key={index}
                                        style={[
                                            styles.monthGridItem,
                                            isSelected && styles.monthGridItemActive,
                                        ]}
                                        onPress={() => {
                                            setSelectedDate(monthValue);
                                            setMonthPickerVisible(false);
                                        }}>
                                        <Text
                                            style={[
                                                styles.monthGridText,
                                                isSelected && styles.monthGridTextActive,
                                            ]}>
                                            {monthName}
                                        </Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </View>

                        <TouchableOpacity
                            style={styles.closePickerButton}
                            onPress={() => setMonthPickerVisible(false)}>
                            <Text style={styles.closePickerText}>Cancel</Text>
                        </TouchableOpacity>
                    </View>
                </Pressable>
            </Modal>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F3F4F6' },
    scrollContent: { padding: 16, paddingBottom: 100 },
    downloadButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#FFF2E8',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 16,
        borderWidth: 1,
        borderColor: '#FFE0B2',
    },

    // Month/Date Selector Styles
    monthSelectorContainer: {
        marginBottom: 16,
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 16,
        borderWidth: 1,
        borderColor: '#F0F0F0',
    },
    monthSelectorInput: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#F8FAFC',
        borderRadius: 12,
        padding: 12,
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    monthSelectorValue: {
        fontSize: 16,
        fontWeight: '700',
        color: '#1E293B',
    },
    monthSelectorHint: {
        fontSize: 12,
        color: '#64748B',
        marginTop: 2,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '700',
        marginBottom: 12,
        color: '#18181B',
    },
    listHeaderSection: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 20,
        marginBottom: 12,
        paddingHorizontal: 4,
    },
    listHeaderTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#111827',
    },
    listHeaderSubtitle: {
        fontSize: 13,
        color: '#6B7280',
    },
    centerLoading: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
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
    emptyStateSubtext: {
        fontSize: 13,
        color: '#999',
        marginTop: 4,
    },

    // Month Picker Modal Styles
    monthModalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    monthModalCard: {
        backgroundColor: '#fff',
        borderRadius: 24,
        padding: 24,
        width: '100%',
        maxWidth: 340,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 12,
    },
    pickerHeader: {
        alignItems: 'center',
        marginBottom: 24,
    },
    pickerTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#111827',
        marginBottom: 16,
    },
    yearSelector: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#FFF7ED',
        borderRadius: 30,
        paddingHorizontal: 12,
        paddingVertical: 8,
        width: 180,
    },
    yearArrow: {
        padding: 4,
        backgroundColor: '#FFF',
        borderRadius: 16,
    },
    yearText: {
        fontSize: 18,
        fontWeight: '700',
        color: '#E06C0E',
        textAlign: 'center',
    },
    monthsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        gap: 12,
        marginBottom: 24,
    },
    monthGridItem: {
        width: '30%',
        height: 48,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#E5E7EB',
        backgroundColor: '#fff',
    },
    monthGridItemActive: {
        backgroundColor: '#E06C0E',
        borderColor: '#E06C0E',
    },
    monthGridText: {
        fontSize: 14,
        fontWeight: '500',
        color: '#4B5563',
    },
    monthGridTextActive: {
        color: '#FFF',
        fontWeight: '700',
    },
    closePickerButton: {
        paddingVertical: 14,
        alignItems: 'center',
        borderRadius: 12,
        backgroundColor: '#F3F4F6',
    },
    closePickerText: {
        fontSize: 15,
        color: '#374151',
        fontWeight: '600',
    },
});

export default DeliveryPlanReportScreen;
