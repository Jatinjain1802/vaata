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
import DemoHandoverSummary from './components/DemoHandoverSummary';
import DemoHandoverCharts from './components/DemoHandoverCharts';
import DemoHandoverList, { HistoryItem } from './components/DemoHandoverList';
import ReportFilters from '../components/ReportFilters';
import DownloadModal from '../components/DownloadModal';
import SuccessModal from '../components/SuccessModal';
import ReportCalendar from '../components/ReportCalendar';

const DemoHandoverReportScreen = () => {
    const navigation = useNavigation();

    // --- REPORT STATE ---
    const filters = ['All', 'Daily', 'Weekly', 'Monthly'];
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
            title: 'Demo Handover Report',
            headerTitleStyle: {
                fontSize: 18,
                fontWeight: '600',
                color: '#000',
            },
        });
        fetchReportData();
    }, []); // Fetch only on mount

    useEffect(() => {
        if (selectedFilter === 'All') {
            setSelectedDate(new Date().toISOString().split('T')[0]);
        }
    }, [selectedFilter]);

    // --- DATA FETCHING ---
    const fetchReportData = async () => {
        setLoading(true);
        try {
            const token = await AsyncStorage.getItem('token');
            // Fetch ALL data
            const params = {
                limit: 2000
            };

            const response = await axios.get(API.DEMO_PRODUCT_HANDOVER_MY_HANDOVERS, {
                headers: { Authorization: `Bearer ${token}` },
                params
            });

            if (response.data && response.data.success) {
                const data = response.data.data || [];
                setAllData(data);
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
            const dateStr = item.handover_date?.split('T')[0];
            if (dateStr) {
                if (!marked[dateStr]) {
                    marked[dateStr] = {
                        dots: [],
                        selected: !isMonthly && dateStr === selectedDate,
                        selectedColor: '#E06C0E',
                    };
                }

                const color = '#E06C0E'; // Default theme color for handovers
                if (!marked[dateStr].dots.find(d => d.color === color)) {
                    marked[dateStr].dots.push({ key: 'handover', color: color, selectedDotColor: '#fff' });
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
                    const itemDate = new Date(item.handover_date);
                    return itemDate >= startDate && itemDate <= endDate;
                });
            }
        }

        // Summary Stats
        const totalHandovers = dateFiltered.length;
        const totalProducts = dateFiltered.reduce((sum, item) => {
            const itemTotal = item.products?.reduce((pSum, p) => pSum + (parseInt(p.quantity) || 0), 0) || 0;
            return sum + itemTotal;
        }, 0);
        const avgProducts = totalHandovers > 0 ? (totalProducts / totalHandovers).toFixed(1) : 0;

        // Chart Data (Group by Date)
        const dateGroups = {};
        const productCounts = {};

        dateFiltered.forEach(item => {
            const date = item.handover_date?.split('T')[0];
            if (!date) return;

            const itemQty = item.products?.reduce((pSum, p) => pSum + (parseInt(p.quantity) || 0), 0) || 0;

            if (!dateGroups[date]) dateGroups[date] = 0;
            dateGroups[date] += itemQty;

            // Product Category Logic
            item.products?.forEach(p => {
                const pName = p.name || 'Unknown';
                if (!productCounts[pName]) productCounts[pName] = 0;
                productCounts[pName] += (parseInt(p.quantity) || 0);
            });
        });

        const sortedDates = Object.keys(dateGroups).sort();
        const labels = sortedDates.map(d => {
            const date = new Date(d);
            return `${date.getDate()}/${date.getMonth() + 1}`;
        });
        const amounts = sortedDates.map(d => dateGroups[d]);

        // Pie Chart Data
        const pieColors = ['#10B981', '#3B82F6', '#F59E0B', '#EF4444', '#8B5CF6'];
        const categoryData = Object.keys(productCounts).map((name, idx) => ({
            name,
            population: productCounts[name],
            color: pieColors[idx % pieColors.length],
            legendFontColor: '#666',
            legendFontSize: 12,
        }));

        return {
            filteredList: dateFiltered,
            stats: { totalHandovers, totalProducts, avgProducts },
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
            const fileName = `Handover_Report_${selectedFilter}_${timestamp}`;
            const downloadDir = Platform.OS === 'android' ? RNFS.DownloadDirectoryPath : RNFS.DocumentDirectoryPath;
            let filePath = '';
            let mimeType = '';

            if (type === 'pdf') {
                mimeType = 'application/pdf';

                // User Details
                const userName = await AsyncStorage.getItem('userName') || 'Employee Name';
                const userEmail = await AsyncStorage.getItem('userEmail') || 'employee@vaata.com';
                const userId = await AsyncStorage.getItem('userId') || 'N/A';

                // Report Period Logic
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

                // Summary Stats
                const totalHandovers = processedData.stats.totalHandovers;
                const totalProducts = processedData.stats.totalProducts;

                const tableHeaders = ['Date', 'Shop Name', 'Owner Details', 'Address', 'Products Handed Over'].map(h => `<th>${h}</th>`).join('');

                // Table Rows
                const tableRows = processedData.filteredList.map(item => {
                    const date = new Date(item.handover_date).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
                    const shop = item.shop_name || '-';
                    const owner = `<b>${item.owner_name || '-'}</b><br/><span style="color:#64748B; font-size:7px;">${item.mobile_no || '-'}</span>`;
                    const address = item.address || '-';

                    let productsHtml = '-';
                    if (item.products && item.products.length > 0) {
                        productsHtml = item.products.map(p =>
                            `<div style="margin-bottom:2px; font-size: 7px; color:#334155;">• ${p.name} <span style="font-weight:bold; color:#0F172A;">(x${p.quantity})</span></div>`
                        ).join('');
                    }

                    return `
                    <tr>
                        <td style="white-space: nowrap;">${date}</td>
                        <td style="font-weight:bold; color:#0F172A;">${shop}</td>
                        <td>${owner}</td>
                        <td style="font-size:7px; color:#475569; line-height:1.2;">${address}</td>
                        <td style="background-color: #F8FAFC;">${productsHtml}</td>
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
                th:nth-child(2) { width: 18%; } /* Shop Name */
                th:nth-child(3) { width: 17%; } /* Owner Name */
                th:nth-child(4) { width: 25%; } /* Address */
                th:nth-child(5) { width: 30%; } /* Products Handed Over */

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
                    <h1 style="margin-bottom: 4px;">Handover Report</h1>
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

                <div style="display: table; width: 100%; margin-bottom: 25px; border-collapse: separate; border-spacing: 15px 0; margin-left: -15px;">
                  <div style="display: table-cell; width: 50%;">
                    <div class="stat-box" style="border-left: 4px solid #3B82F6;">
                      <div class="stat-label">Total Handovers</div>
                      <div class="stat-value" style="color: #1E40AF;">${totalHandovers}</div>
                    </div>
                  </div>
                  <div style="display: table-cell; width: 50%;">
                    <div class="stat-box" style="border-left: 4px solid #10B981;">
                      <div class="stat-label">Total Products Distributed</div>
                      <div class="stat-value" style="color: #065F46;">${totalProducts} Units</div>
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
                const exportData = processedData.filteredList.map(item => {
                    const prods = item.products?.map(p => `${p.name} (x${p.quantity})`).join(', ');
                    return {
                        Date: new Date(item.handover_date).toLocaleDateString(),
                        Shop: item.shop_name,
                        Owner: item.owner_name,
                        Mobile: item.mobile_no,
                        Products: prods,
                        Address: item.address
                    };
                });

                if (type === 'excel') {
                    mimeType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
                    const ws = XLSX.utils.json_to_sheet(exportData);
                    const wb = XLSX.utils.book_new();
                    XLSX.utils.book_append_sheet(wb, ws, "Handovers");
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
            // iOS: Share sheet allows "Save to Files"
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

            <DemoHandoverSummary stats={processedData.stats} />
            <DemoHandoverCharts chartData={processedData.chartData} categoryData={processedData.categoryData} />

            <View style={styles.listHeaderSection}>
                <Text style={styles.listHeaderTitle}>{selectedFilter || 'All'} Handovers</Text>
                <Text style={styles.listHeaderSubtitle}>{processedData.filteredList.length} Records</Text>
            </View>
        </View>
    ), [selectedFilter, selectedDate, processedData, markedDates, handleDateSelect, filters, pickerYear]);

    const renderEmpty = useCallback(() => {
        if (loading) return null;
        return (
            <View style={styles.emptyState}>
                <Icon name="file" size={48} color="#ccc" />
                <Text style={styles.emptyStateText}>No Handovers Found</Text>
                <Text style={styles.emptyStateSubtext}>Try adjusting filters or date range</Text>
            </View>
        );
    }, [loading]);

    const renderItem = useCallback(({ item }) => <HistoryItem item={item} />, []);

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

    // Month/Date Selector Styles (Copied from ExpenseReport)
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

export default DemoHandoverReportScreen;
