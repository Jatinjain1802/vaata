import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TextInput,
    FlatList,
    ActivityIndicator,
    Platform,
    PermissionsAndroid,
    TouchableOpacity,
    Modal,
    Pressable,
    Linking
} from 'react-native';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation } from '@react-navigation/native';
import Share from 'react-native-share';
import { generatePDF } from 'react-native-html-to-pdf';
import RNFS from 'react-native-fs';
import * as XLSX from 'xlsx';
import Icon from 'react-native-vector-icons/Feather';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import { API, BASE_URL } from '../../../Config/api';
import CustomAlert from '../../../Components/Common/CustomAlert';
import { LOGO_BASE64 } from '../../../Images/LogoBase64';

// Components
import MarketingCollateralSummary from './components/MarketingCollateralSummary';
import MarketingCollateralList, { CollateralCard } from './components/MarketingCollateralList';
import MarketingCollateralCharts from './components/MarketingCollateralCharts';
import ReportFilters from '../components/ReportFilters';
import DownloadModal from '../components/DownloadModal';
import SuccessModal from '../components/SuccessModal';
import ReportCalendar from '../components/ReportCalendar';

const REPORT_FILTERS = ['All', 'Daily', 'Weekly', 'Monthly'];

const MarketingCollateralReportScreen = () => {
    const navigation = useNavigation();
    const [selectedFilter, setSelectedFilter] = useState('All');
    const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);

    // Month Picker State
    const [isMonthPickerVisible, setMonthPickerVisible] = useState(false);
    const [pickerYear, setPickerYear] = useState(new Date().getFullYear());

    const [allData, setAllData] = useState([]);
    const [loading, setLoading] = useState(false);

    // Download State
    const [showDownloadDropdown, setShowDownloadDropdown] = useState(false);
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

    // --- EFFECTS ---
    useEffect(() => {
        navigation.setOptions({
            headerRight: () => (
                <TouchableOpacity style={styles.downloadButton} onPress={() => setShowDownloadDropdown(true)}>
                    <Icon name="share-2" size={20} color="#E06C0E" />
                </TouchableOpacity>
            ),
            title: 'Collateral Report',
            headerTitleStyle: {
                fontSize: 18,
                fontWeight: '600',
                color: '#000',
            },
        });
        fetchReportData();
    }, []);

    useEffect(() => {
        if (selectedFilter === 'All') {
            setSelectedDate(new Date().toISOString().split('T')[0]);
        }
    }, [selectedFilter]);

    // --- DATA FETCHING ---
    const fetchReportData = async () => {
        setLoading(true);
        try {
            const token = await AsyncStorage.getItem('token') || await AsyncStorage.getItem('authToken');
            const agentId = await AsyncStorage.getItem('userId');

            // Fetch with a large limit to handle reports locally
            const params = {
                limit: 2000
            };

            const response = await axios.get(API.MARKETING_COLLATERAL_REQUESTS_GET, {
                headers: { Authorization: `Bearer ${token}` },
                params
            });

            if (response.data && response.data.success) {
                const data = response.data.data || [];
                // Pre-process and parse items once
                const myRequests = data
                    .filter(item => String(item.sales_agent_id) === String(agentId))
                    .map(item => {
                        let parsedItems = [];
                        try {
                            parsedItems = typeof item.items === 'string' ? JSON.parse(item.items) : (item.items || []);
                        } catch (e) { parsedItems = []; }
                        return { ...item, parsedItems };
                    });
                setAllData(myRequests);
            } else if (Array.isArray(response.data)) {
                const myRequests = response.data
                    .filter(item => String(item.sales_agent_id) === String(agentId))
                    .map(item => {
                        let parsedItems = [];
                        try {
                            parsedItems = typeof item.items === 'string' ? JSON.parse(item.items) : (item.items || []);
                        } catch (e) { parsedItems = []; }
                        return { ...item, parsedItems };
                    });
                setAllData(myRequests);
            }
        } catch (error) {
            console.log('Error fetching report data:', error);
        } finally {
            setLoading(false);
        }
    };

    // --- DATE LOGIC ---
    const markedDates = useMemo(() => {
        const marked = {};
        const isMonthly = selectedFilter === 'Monthly';

        allData.forEach((item) => {
            const dateStr = item.transaction_date?.split('T')[0];
            if (dateStr) {
                if (!marked[dateStr]) {
                    marked[dateStr] = {
                        dots: [],
                        selected: !isMonthly && dateStr === selectedDate,
                        selectedColor: '#E06C0E',
                    };
                }

                const status = item.status?.toLowerCase();
                let color = '#F57C00'; // pending
                if (status === 'approved') color = '#2E7D32';
                else if (status === 'rejected') color = '#C62828';

                if (!marked[dateStr].dots.find(d => d.color === color)) {
                    marked[dateStr].dots.push({ key: status, color: color, selectedDotColor: '#fff' });
                }
            }
        });

        if (!isMonthly) {
            marked[selectedDate] = {
                ...marked[selectedDate],
                selected: true,
                selectedColor: '#E06C0E',
            };
        }
        return marked;
    }, [allData, selectedFilter, selectedDate]);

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
                dateFiltered = allData.filter(item => {
                    const itemDate = new Date(item.transaction_date);
                    return itemDate >= startDate && itemDate <= endDate;
                });
            }
        }

        // 2. Summary Stats & Category Distribution (Single Pass)
        let totalItems = 0;
        let approvedCount = 0;
        let pendingCount = 0;
        let rejectedCount = 0;
        const categories = {};
        const dateGroups = {};

        dateFiltered.forEach(item => {
            const status = item.status?.toLowerCase();
            if (status === 'approved') approvedCount++;
            else if (status === 'pending') pendingCount++;
            else if (status === 'rejected') rejectedCount++;

            const items = item.parsedItems || [];
            items.forEach(i => {
                const qty = parseInt(i.qty) || 0;
                totalItems += qty;
                const label = i.type || i.name || 'Misc';
                categories[label] = (categories[label] || 0) + qty;
            });

            const dateStr = item.transaction_date.split('T')[0];
            if (!dateGroups[dateStr]) {
                dateGroups[dateStr] = { approved: 0, pending: 0, rejected: 0, count: 0 };
            }
            dateGroups[dateStr].count += 1;
            if (status === 'approved') dateGroups[dateStr].approved += 1;
            else if (status === 'pending') dateGroups[dateStr].pending += 1;
            else if (status === 'rejected') dateGroups[dateStr].rejected += 1;
        });

        const sortedDates = Object.keys(dateGroups).sort((a, b) => new Date(a) - new Date(b));
        const labels = sortedDates.map(d => {
            const date = new Date(d);
            return `${date.getDate()}/${date.getMonth() + 1}`;
        });
        const counts = sortedDates.map(d => dateGroups[d].count);
        const statusTrend = sortedDates.map(d => [
            dateGroups[d].approved,
            dateGroups[d].pending,
            dateGroups[d].rejected
        ]);

        const categoryData = Object.keys(categories).map((label, idx) => ({
            name: label.charAt(0).toUpperCase() + label.slice(1).toLowerCase(),
            population: categories[label],
            color: ['#10B981', '#3B82F6', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#6366F1'][idx % 7],
            legendFontColor: '#64748B',
            legendFontSize: 11,
        }));

        return {
            filteredList: dateFiltered,
            stats: { totalRequests: dateFiltered.length, totalItems, approvedCount, pendingCount, rejectedCount },
            chartData: { labels, counts, statusTrend },
            categoryData
        };
    }, [allData, selectedFilter, selectedDate]);

    // --- DOWNLOAD HANDLER ---
    const handleDownload = async (type) => {
        try {
            if (processedData.filteredList.length === 0) {
                showAlert('No Data', 'No records to download', 'warning');
                return;
            }

            if (Platform.OS === 'android' && Platform.Version < 33) {
                const granted = await PermissionsAndroid.requestMultiple([
                    PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
                    PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE,
                ]);
                if (granted[PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE] !== PermissionsAndroid.RESULTS.GRANTED) return;
            }

            const timestamp = new Date().getTime();
            const fileName = `Marketing_Collateral_Report_${selectedFilter}_${timestamp}`;
            const downloadDir = Platform.OS === 'android' ? RNFS.DownloadDirectoryPath : RNFS.DocumentDirectoryPath;
            let filePath = '';
            let mimeType = '';

            if (type === 'pdf') {
                mimeType = 'application/pdf';

                const userName = await AsyncStorage.getItem('userName') || 'Employee Name';
                const userId = await AsyncStorage.getItem('userId') || 'N/A';
                const userEmail = await AsyncStorage.getItem('userEmail') || 'N/A';

                const generationDate = new Date();
                const dateStr = generationDate.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
                const timeStr = generationDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

                const tableHeaders = `
                    <tr>
                        <th style="width: 12%;">Date</th>
                        <th style="width: 15%;">Request ID</th>
                        <th style="width: 33%;">Items</th>
                        <th style="width: 15%; text-align: center;">Status</th>
                        <th style="width: 25%;">Notes</th>
                    </tr>
                `;

                const tableRows = processedData.filteredList.map(item => {
                    let items = [];
                    try { items = typeof item.items === 'string' ? JSON.parse(item.items) : (item.items || []); } catch (e) { }
                    const itemsText = items.map(i => `<div style="margin-bottom: 2px;">• ${i.name} (x${i.qty})</div>`).join('');

                    const status = item.status?.toLowerCase();
                    let badgeColor = '#F59E0B'; // pending
                    let badgeBg = '#FFFBEB';
                    if (status === 'approved') {
                        badgeColor = '#10B981';
                        badgeBg = '#ECFDF5';
                    } else if (status === 'rejected') {
                        badgeColor = '#EF4444';
                        badgeBg = '#FEF2F2';
                    }

                    return `
                        <tr>
                            <td style="font-weight: 600;">${new Date(item.transaction_date).toLocaleDateString('en-GB')}</td>
                            <td style="color: #64748B;">${item.transaction_id}</td>
                            <td style="font-size: 10px;">${itemsText}</td>
                            <td style="text-align: center;">
                                <div class="status-badge" style="background-color: ${badgeBg}; color: ${badgeColor}; border: 1px solid ${badgeColor}40;">
                                    ${item.status?.toUpperCase()}
                                </div>
                            </td>
                            <td style="font-size: 9px; color: #64748B; font-style: italic;">${item.notes || '-'}</td>
                        </tr>
                    `;
                }).join('');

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

                const htmlContent = `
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
                   background-color: #fff;
                }
                .stat-label { font-size: 9px; font-weight: bold; text-transform: uppercase; margin-bottom: 4px; color: #64748B; }
                .stat-value { font-size: 15px; font-weight: 800; }
                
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
                
                .status-badge {
                  padding: 4px 8px;
                  border-radius: 6px;
                  font-size: 9px;
                  font-weight: 800;
                  display: inline-block;
                }
                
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
                    <img src="${LOGO_BASE64}" class="logo-img" alt="Vaata" />
                    <div style="margin-top: 8px; font-size: 10px; color: #64748B; line-height: 1.4;">
                      4th floor Wescare Towers, 16, Cenotaph Road,<br/>
                      Teynampet, Chennai - 600018<br/>
                      Mobile: 73587 73277
                    </div>
                  </div>
                  <div class="report-title-box">
                    <h1 style="margin-bottom: 4px;">Collateral Report</h1>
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
                      <div class="info-line"><span class="label">Total Records:</span> <span class="value">${processedData.stats.totalRequests}</span></div>
                      <div class="info-line"><span class="label">Exported:</span> <span class="value">PDF Document</span></div>
                    </div>
                  </div>
                </div>

                <div style="display: table; width: 100%; margin-bottom: 25px; border-collapse: separate; border-spacing: 12px 0; margin-left: -12px;">
                  <div style="display: table-cell; width: 25%;">
                    <div class="stat-box" style="border-left: 4px solid #3B82F6;">
                      <div class="stat-label">Total Requests</div>
                      <div class="stat-value" style="color: #1E40AF;">${processedData.stats.totalRequests}</div>
                    </div>
                  </div>
                  <div style="display: table-cell; width: 25%;">
                    <div class="stat-box" style="border-left: 4px solid #10B981;">
                      <div class="stat-label">Approved</div>
                      <div class="stat-value" style="color: #065F46;">${processedData.stats.approvedCount}</div>
                    </div>
                  </div>
                  <div style="display: table-cell; width: 25%;">
                    <div class="stat-box" style="border-left: 4px solid #F59E0B;">
                      <div class="stat-label">Pending</div>
                      <div class="stat-value" style="color: #92400E;">${processedData.stats.pendingCount}</div>
                    </div>
                  </div>
                  <div style="display: table-cell; width: 25%;">
                    <div class="stat-box" style="border-left: 4px solid #EF4444;">
                      <div class="stat-label">Rejected</div>
                      <div class="stat-value" style="color: #991B1B;">${processedData.stats.rejectedCount}</div>
                    </div>
                  </div>
                </div>

                <table>
                  <thead>
                    ${tableHeaders}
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
                } else filePath = file.filePath;

            } else {
                const exportData = processedData.filteredList.map(item => {
                    const items = item.parsedItems || [];
                    return {
                        Date: new Date(item.transaction_date).toLocaleDateString(),
                        RequestID: item.transaction_id,
                        Items: items.map(i => `${i.name} (x${i.qty})`).join(', '),
                        Status: item.status,
                        Notes: item.notes
                    };
                });

                if (type === 'excel') {
                    mimeType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
                    const ws = XLSX.utils.json_to_sheet(exportData);
                    const wb = XLSX.utils.book_new();
                    XLSX.utils.book_append_sheet(wb, ws, "Requests");
                    const wbout = XLSX.write(wb, { type: 'base64', bookType: 'xlsx' });
                    filePath = `${downloadDir}/${fileName}.xlsx`;
                    await RNFS.writeFile(filePath, wbout, 'base64');
                } else if (type === 'csv') {
                    mimeType = 'text/csv';
                    const header = Object.keys(exportData[0]).join(',');
                    const rows = exportData.map(obj => Object.values(obj).map(v => `"${v}"`).join(',')).join('\n');
                    filePath = `${downloadDir}/${fileName}.csv`;
                    await RNFS.writeFile(filePath, `${header}\n${rows}`, 'utf8');
                }
            }

            if (Platform.OS === 'android') await RNFS.scanFile(filePath);
            setDownloadedFile({ filePath, mimeType, type });
            setShowSuccessModal(true);

        } catch (error) {
            console.error(error);
            showAlert('Error', 'Download failed', 'error');
        }
    };

    const handleSuccessShare = useCallback(() => {
        if (downloadedFile) {
            Share.open({ url: `file://${downloadedFile.filePath}`, type: downloadedFile.mimeType })
                .catch(err => console.log(err));
        }
        setShowSuccessModal(false);
    }, [downloadedFile]);

    const handleDownloadAction = useCallback(async () => {
        if (!downloadedFile?.filePath) return;

        if (Platform.OS === 'android') {
            showAlert(
                'Download Complete',
                `File saved to Downloads folder:\n${downloadedFile.filePath.split('/').pop()}`,
                'success',
                () => {
                    hideAlert();
                    setShowSuccessModal(false);
                }
            );
        } else {
            handleSuccessShare();
        }
    }, [downloadedFile, handleSuccessShare]);

    const renderHeader = useCallback(() => (
        <View>
            <ReportFilters
                filters={REPORT_FILTERS} selectedFilter={selectedFilter} onFilterChange={setSelectedFilter}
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

            <MarketingCollateralSummary stats={processedData.stats} />

            <MarketingCollateralCharts
                chartData={processedData.chartData}
                categoryData={processedData.categoryData}
            />

            <View style={styles.listHeaderSection}>
                <Text style={styles.listHeaderTitle}>{selectedFilter || 'All'} Requests</Text>
                <Text style={styles.listHeaderSubtitle}>{processedData.filteredList.length} Records</Text>
            </View>
        </View>
    ), [selectedFilter, selectedDate, processedData, markedDates, handleDateSelect, pickerYear]);

    const renderEmpty = useCallback(() => {
        if (loading) return null;
        return (
            <View style={styles.emptyState}>
                <Icon name="file" size={48} color="#ccc" />
                <Text style={styles.emptyStateText}>No Requests Found</Text>
                <Text style={styles.emptyStateSubtext}>Try adjusting your filters or date range</Text>
            </View>
        );
    }, [loading]);

    const renderItem = useCallback(({ item }) => <CollateralCard item={item} />, []);

    return (
        <View style={styles.container}>
            <DownloadModal visible={showDownloadDropdown} onClose={() => setShowDownloadDropdown(false)} onDownload={handleDownload} />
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
                onClose={hideAlert}
                onConfirm={alertConfig.onConfirm}
                confirmText={alertConfig.confirmText}
                cancelText={alertConfig.cancelText}
            />

            {loading && !processedData.filteredList.length ? (
                <View style={styles.centerLoading}>
                    <ActivityIndicator size="large" color="#E06C0E" />
                </View>
            ) : (
                <FlatList
                    data={processedData.filteredList}
                    renderItem={renderItem}
                    keyExtractor={(item, index) => `${item.id || item.transaction_id}-${index}`}
                    ListHeaderComponent={renderHeader}
                    ListEmptyComponent={renderEmpty}
                    contentContainerStyle={styles.scrollContent}
                    initialNumToRender={10}
                    maxToRenderPerBatch={20}
                    windowSize={15}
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
    },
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
    emptyStateText: { fontSize: 16, fontWeight: '600', color: '#666', marginTop: 16 },
    emptyStateSubtext: { fontSize: 13, color: '#999', marginTop: 4 },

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
        fontWeight: '800',
        color: '#1E293B',
        marginBottom: 16,
    },
    yearSelector: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 20,
        backgroundColor: '#FFF2E8',
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 12,
    },
    yearText: {
        fontSize: 18,
        fontWeight: '700',
        color: '#E06C0E',
    },
    yearArrow: {
        padding: 4,
    },
    monthsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
        justifyContent: 'center',
    },
    monthGridItem: {
        width: '30%',
        paddingVertical: 12,
        alignItems: 'center',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    monthGridItemActive: {
        backgroundColor: '#E06C0E',
        borderColor: '#E06C0E',
    },
    monthGridText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#64748B',
    },
    monthGridTextActive: {
        color: '#fff',
    },
    closePickerButton: {
        marginTop: 24,
        paddingVertical: 12,
        alignItems: 'center',
    },
    closePickerText: {
        fontSize: 16,
        fontWeight: '700',
        color: '#64748B',
    },
});

export default MarketingCollateralReportScreen;
