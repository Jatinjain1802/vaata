import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    ActivityIndicator,
    Platform,
    PermissionsAndroid,
    TouchableOpacity,
    Modal,
    Pressable,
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

import { API } from '../../../Config/api';
import CustomAlert from '../../../Components/Common/CustomAlert';
import { LOGO_BASE64 } from '../../../Images/LogoBase64';

// Components
import CustomerRegistrationSummary from './components/CustomerRegistrationSummary';
import CustomerRegistrationCharts from './components/CustomerRegistrationCharts';
import CustomerRegistrationList, { HistoryItem } from './components/CustomerRegistrationList';
import ReportFilters from '../components/ReportFilters';
import DownloadModal from '../components/DownloadModal';
import SuccessModal from '../components/SuccessModal';
import ReportCalendar from '../components/ReportCalendar';

const CustomerRegistrationReportScreen = () => {
    const navigation = useNavigation();

    // --- REPORT STATE ---
    const filters = ['All', 'Daily', 'Weekly', 'Monthly'];
    const [selectedFilter, setSelectedFilter] = useState('All');
    const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);

    // Month Picker State
    const [isMonthPickerVisible, setMonthPickerVisible] = useState(false);
    const [pickerYear, setPickerYear] = useState(new Date().getFullYear());

    const [allData, setAllData] = useState([]);
    const [stats, setStats] = useState({ total: 0, verified: 0, pending: 0 });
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
            title: 'Customer Registration Report',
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
            const userId = await AsyncStorage.getItem('userId');
            const token = await AsyncStorage.getItem('authToken');

            // Fetch ALL data for processing
            const response = await axios.get(API.CUSTOMER_BY_EMPLOYEE(userId), {
                headers: { Authorization: `Bearer ${token}` },
                params: { limit: 2000 }
            });

            if (response.data && response.data.success) {
                setAllData(response.data.data || []);
            }

            // Fetch summary stats
            const statsResponse = await axios.get(API.CUSTOMER_STATS, {
                headers: { Authorization: `Bearer ${token}` }
            });

            if (statsResponse.data && statsResponse.data.success) {
                setStats(statsResponse.data.data);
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
            const dateStr = item.created_at?.split('T')[0];
            if (dateStr) {
                if (!marked[dateStr]) {
                    marked[dateStr] = {
                        dots: [],
                        selected: !isMonthly && dateStr === selectedDate,
                        selectedColor: '#E06C0E',
                    };
                }

                const color = '#E06C0E';
                if (!marked[dateStr].dots.find(d => d.color === color)) {
                    marked[dateStr].dots.push({ key: 'registration', color: color, selectedDotColor: '#fff' });
                }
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

    const handleDateSelect = useCallback((day) => {
        setSelectedDate(day.dateString);
        if (selectedFilter === 'Monthly') {
            setSelectedFilter('Daily');
        }
    }, [selectedFilter]);

    // --- DATA PROCESSING ---
    const processedData = useMemo(() => {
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
                    const itemDate = new Date(item.created_at);
                    return itemDate >= startDate && itemDate <= endDate;
                });
            }
        }

        // Summary Stats of Filtered Data
        const total = dateFiltered.length;
        const verified = dateFiltered.filter(i => i.kyc_status?.toLowerCase() === 'verified').length;
        const pending = total - verified;
        const totalShops = dateFiltered.reduce((acc, curr) => acc + (curr.shops?.length || 0), 0);

        // Chart Data (Group by Date)
        const dateGroups = {};
        dateFiltered.forEach(item => {
            const date = item.created_at?.split('T')[0];
            if (!date) return;
            if (!dateGroups[date]) dateGroups[date] = 0;
            dateGroups[date] += 1;
        });

        const sortedDates = Object.keys(dateGroups).sort();
        const labels = sortedDates.map(d => {
            const date = new Date(d);
            return `${date.getDate()}/${date.getMonth() + 1}`;
        });
        const amounts = sortedDates.map(d => dateGroups[d]);

        // Pie Chart Data
        const categoryData = [
            { name: 'Verified', population: verified, color: '#10B981', legendFontColor: '#666', legendFontSize: 12 },
            { name: 'Pending', population: pending, color: '#F59E0B', legendFontColor: '#666', legendFontSize: 12 }
        ];

        return {
            filteredList: dateFiltered,
            stats: { total, verified, pending, totalShops },
            chartData: { labels, amounts },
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
            const fileName = `Customer_Report_${selectedFilter}_${timestamp}`;
            const downloadDir = Platform.OS === 'android' ? RNFS.DownloadDirectoryPath : RNFS.DocumentDirectoryPath;
            let filePath = '';
            let mimeType = '';

            if (type === 'pdf') {
                mimeType = 'application/pdf';

                const userName = await AsyncStorage.getItem('userName') || 'Employee Name';
                const userEmail = await AsyncStorage.getItem('userEmail') || 'employee@vaata.com';
                const userId = await AsyncStorage.getItem('userId') || 'N/A';

                let reportPeriod = 'All Time';
                if (selectedFilter === 'Daily') {
                    reportPeriod = `Daily (${new Date(selectedDate).toLocaleDateString()})`;
                } else if (selectedFilter === 'Weekly') {
                    const today = new Date();
                    const startDate = new Date(today);
                    startDate.setDate(today.getDate() - 6);
                    reportPeriod = `Weekly (${startDate.toLocaleDateString()} - ${today.toLocaleDateString()})`;
                } else if (selectedFilter === 'Monthly') {
                    reportPeriod = `Monthly (${new Date(selectedDate).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })})`;
                }

                const logoBase64 = LOGO_BASE64;
                const generationDate = new Date();
                const dateStr = generationDate.toLocaleDateString();
                const timeStr = generationDate.toLocaleTimeString();

                const tableHeaders = ['Date', 'Name', 'Code', 'Phone', 'Location', 'Shops', 'Status'].map(h => `<th>${h}</th>`).join('');

                // Table Rows
                const tableRows = processedData.filteredList.map(item => {
                    const date = new Date(item.created_at).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
                    const status = item.kyc_status || 'Pending';
                    const statusColor = status.toLowerCase() === 'verified' ? '#10B981' : '#F59E0B';
                    const shopDetails = item.shops && item.shops.length > 0
                        ? item.shops.map(s => `<div style="margin-bottom:2px;">• ${s.shop_name} <span style="color:#64748B; font-size:7px;">(${s.shop_city})</span></div>`).join('')
                        : '-';

                    return `
                    <tr>
                        <td style="white-space: nowrap;">${date}</td>
                        <td style="font-weight:bold; color:#0F172A;">${item.name || '-'}</td>
                        <td style="font-size:7px; color:#64748B;">${item.customer_code || '-'}</td>
                        <td>${item.phone || '-'}</td>
                        <td style="font-size:7px; line-height:1.2;">${item.city || '-'}, ${item.state || '-'}</td>
                        <td style="background-color: #F8FAFC; padding: 4px 6px;">${shopDetails}</td>
                        <td><span class="status-badge" style="background-color: ${statusColor}; color: white;">${status}</span></td>
                    </tr>
                `;
                }).join('');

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
                }
                .stat-label { font-size: 9px; font-weight: bold; text-transform: uppercase; margin-bottom: 4px; color: #64748B; }
                .stat-value { font-size: 15px; font-weight: 800; }
                
                /* Table Section */
                table { width: 100%; border-collapse: collapse; font-size: 9px; table-layout: fixed; }
                th { 
                  background-color: #0F172A; 
                  color: #FFFFFF; 
                  padding: 10px 6px; 
                  text-align: left; 
                  font-weight: 700; 
                  text-transform: uppercase;
                  font-size: 8px;
                  letter-spacing: 0.5px;
                  border: 1px solid #334155;
                }
                td { 
                  padding: 8px 6px; 
                  border: 1px solid #E2E8F0; 
                  vertical-align: top; 
                  word-wrap: break-word; 
                  color: #334155;
                }
                tr:nth-child(even) { background-color: #F8FAFC; }
                
                /* Column Widths */
                th:nth-child(1) { width: 10%; } /* Date */
                th:nth-child(2) { width: 15%; } /* Name */
                th:nth-child(3) { width: 10%; } /* Code */
                th:nth-child(4) { width: 12%; } /* Phone */
                th:nth-child(5) { width: 15%; } /* Location */
                th:nth-child(6) { width: 28%; } /* Shops */
                th:nth-child(7) { width: 10%; } /* Status */

                .status-badge {
                  padding: 3px 6px;
                  border-radius: 4px;
                  font-size: 7px;
                  font-weight: 800;
                  display: inline-block;
                  text-transform: uppercase;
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
                    <img src="${logoBase64}" class="logo-img" alt="Vaata" />
                    <div style="margin-top: 8px; font-size: 10px; color: #64748B; line-height: 1.4;">
                      4th floor Wescare Towers, 16, Cenotaph Road,<br/>
                      Teynampet, Chennai - 600018<br/>
                      Mobile: 73587 73277
                    </div>
                  </div>
                  <div class="report-title-box">
                    <h1 style="margin-bottom: 4px;">Registration Report</h1>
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
                  <div style="display: table-cell; width: 33.33%;">
                    <div class="stat-box" style="border-left: 4px solid #3B82F6;">
                      <div class="stat-label">Total Registered</div>
                      <div class="stat-value" style="color: #1E40AF;">${processedData.stats.total}</div>
                    </div>
                  </div>
                  <div style="display: table-cell; width: 33.33%;">
                    <div class="stat-box" style="border-left: 4px solid #10B981;">
                      <div class="stat-label">Verified KYC</div>
                      <div class="stat-value" style="color: #065F46;">${processedData.stats.verified}</div>
                    </div>
                  </div>
                  <div style="display: table-cell; width: 33.33%;">
                    <div class="stat-box" style="border-left: 4px solid #F59E0B;">
                      <div class="stat-label">Pending Verification</div>
                      <div class="stat-value" style="color: #92400E;">${processedData.stats.pending}</div>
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
                } else filePath = file.filePath;

            } else {
                const exportData = processedData.filteredList.map(item => ({
                    'Registration Date': new Date(item.created_at).toLocaleDateString(),
                    'Customer Name': item.name || '-',
                    'Customer Code': item.customer_code || '-',
                    'Phone Number': item.phone || '-',
                    'City': item.city || '-',
                    'State': item.state || '-',
                    'Registered Shops': item.shops && item.shops.length > 0
                        ? item.shops.map(s => `${s.shop_name} (${s.shop_city})`).join('; ')
                        : 'No Shops',
                    'KYC Status': item.kyc_status || 'Pending'
                }));

                if (type === 'excel') {
                    mimeType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
                    const ws = XLSX.utils.json_to_sheet(exportData);
                    const wb = XLSX.utils.book_new();
                    XLSX.utils.book_append_sheet(wb, ws, "Customers");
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

    const renderHeader = useCallback(() => (
        <View>
            <ReportFilters
                filters={filters} selectedFilter={selectedFilter} onFilterChange={setSelectedFilter}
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

            <CustomerRegistrationSummary stats={processedData.stats} />
            <CustomerRegistrationCharts chartData={processedData.chartData} categoryData={processedData.categoryData} />

            <View style={styles.listHeaderSection}>
                <Text style={styles.listHeaderTitle}>{selectedFilter || 'All'} Registrations</Text>
                <Text style={styles.listHeaderSubtitle}>{processedData.filteredList.length} Records</Text>
            </View>
        </View>
    ), [selectedFilter, selectedDate, processedData, markedDates, handleDateSelect, filters, pickerYear]);

    const renderEmpty = useCallback(() => {
        if (loading) return null;
        return (
            <View style={styles.emptyState}>
                <Icon name="users" size={48} color="#ccc" />
                <Text style={styles.emptyStateText}>No Records Found</Text>
                <Text style={styles.emptyStateSubtext}>Try adjusting filters or date range</Text>
            </View>
        );
    }, [loading]);

    const renderItem = useCallback(({ item }) => (
        <HistoryItem item={item} />
    ), []);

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
                    keyExtractor={(item, index) => `${item.id}-${index}`}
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

            <Modal visible={isMonthPickerVisible} transparent animationType="fade" onRequestClose={() => setMonthPickerVisible(false)}>
                <Pressable style={styles.monthModalOverlay} onPress={() => setMonthPickerVisible(false)}>
                    <View style={styles.monthModalCard}>
                        <View style={styles.pickerHeader}>
                            <Text style={styles.pickerTitle}>Select Month</Text>
                            <View style={styles.yearSelector}>
                                <TouchableOpacity onPress={() => setPickerYear((prev) => prev - 1)} style={styles.yearArrow}>
                                    <MaterialCommunityIcons name="chevron-left" size={24} color="#E06C0E" />
                                </TouchableOpacity>
                                <Text style={styles.yearText}>{pickerYear}</Text>
                                <TouchableOpacity onPress={() => setPickerYear((prev) => prev + 1)} style={styles.yearArrow}>
                                    <MaterialCommunityIcons name="chevron-right" size={24} color="#E06C0E" />
                                </TouchableOpacity>
                            </View>
                        </View>
                        <View style={styles.monthsGrid}>
                            {Array.from({ length: 12 }).map((_, index) => {
                                const monthNum = String(index + 1).padStart(2, '0');
                                const monthValue = `${pickerYear}-${monthNum}-01`;
                                const isSelected = new Date(selectedDate).getMonth() === index && new Date(selectedDate).getFullYear() === pickerYear;
                                const monthName = new Date(pickerYear, index).toLocaleString('default', { month: 'short' });
                                return (
                                    <TouchableOpacity key={index} style={[styles.monthGridItem, isSelected && styles.monthGridItemActive]} onPress={() => { setSelectedDate(monthValue); setMonthPickerVisible(false); }}>
                                        <Text style={[styles.monthGridText, isSelected && styles.monthGridTextActive]}>{monthName}</Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </View>
                        <TouchableOpacity style={styles.closePickerButton} onPress={() => setMonthPickerVisible(false)}>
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
    monthSelectorValue: { fontSize: 16, fontWeight: '700', color: '#1E293B' },
    monthSelectorHint: { fontSize: 12, color: '#64748B', marginTop: 2 },
    sectionTitle: { fontSize: 16, fontWeight: '700', marginBottom: 12, color: '#18181B' },
    listHeaderSection: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 20,
        marginBottom: 12,
        paddingHorizontal: 4,
    },
    listHeaderTitle: { fontSize: 16, fontWeight: '700', color: '#111827' },
    listHeaderSubtitle: { fontSize: 13, color: '#6B7280' },
    centerLoading: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    emptyState: { alignItems: 'center', justifyContent: 'center', paddingVertical: 60 },
    emptyStateText: { fontSize: 16, fontWeight: '600', color: '#666', marginTop: 16 },
    emptyStateSubtext: { fontSize: 13, color: '#999', marginTop: 4 },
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
    },
    pickerHeader: { alignItems: 'center', marginBottom: 24 },
    pickerTitle: { fontSize: 20, fontWeight: '800', color: '#1E293B', marginBottom: 16 },
    yearSelector: { flexDirection: 'row', alignItems: 'center', gap: 20 },
    yearArrow: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#FFF2E8', justifyContent: 'center', alignItems: 'center' },
    yearText: { fontSize: 24, fontWeight: '800', color: '#1E293B' },
    monthsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'center' },
    monthGridItem: { width: '30%', paddingVertical: 12, alignItems: 'center', borderRadius: 12, backgroundColor: '#F8FAFC' },
    monthGridItemActive: { backgroundColor: '#E06C0E' },
    monthGridText: { fontSize: 14, fontWeight: '600', color: '#64748B' },
    monthGridTextActive: { color: '#fff' },
    closePickerButton: { marginTop: 24, width: '100%', paddingVertical: 14, alignItems: 'center' },
    closePickerText: { fontSize: 16, fontWeight: '700', color: '#64748B' },
});

export default CustomerRegistrationReportScreen;
